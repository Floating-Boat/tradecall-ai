//! Stable knowledge-retrieval boundary for TradeCall reply suggestions.
//!
//! The default intentionally uses `NoKnowledgeRetriever`: reply
//! suggestions use only the live transcript and explicit prompt context. A
//! later retrieval implementation can be injected without changing the reply
//! generator or exposing provider-specific storage details to it.

use async_trait::async_trait;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct KnowledgeQuery {
    pub text: String,
    pub workspace_id: Option<String>,
    pub limit: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct KnowledgeHit {
    pub id: String,
    pub title: String,
    pub excerpt: String,
    pub score: f32,
    pub source: String,
}

#[async_trait]
pub trait ReplyKnowledgeRetriever: Send + Sync {
    async fn retrieve(&self, query: &KnowledgeQuery) -> Result<Vec<KnowledgeHit>, String>;
}

/// Intentional no-op used until the knowledge-base milestone is started.
#[derive(Debug, Default, Clone, Copy)]
pub struct NoKnowledgeRetriever;

#[async_trait]
impl ReplyKnowledgeRetriever for NoKnowledgeRetriever {
    async fn retrieve(&self, _query: &KnowledgeQuery) -> Result<Vec<KnowledgeHit>, String> {
        Ok(Vec::new())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn disabled_retriever_is_safe_and_empty() {
        let hits = NoKnowledgeRetriever
            .retrieve(&KnowledgeQuery {
                text: "customer asks about delivery".into(),
                workspace_id: Some("demo".into()),
                limit: 3,
            })
            .await
            .unwrap();
        assert!(hits.is_empty());
    }
}


// A dedicated loopback client; knowledge is displayed locally, not inserted into the model prompt.
pub const CREDENTIAL_SLOT: &str = "tradeknowledge-reply";
pub const CONFIG_FILE: &str = "tradeknowledge-reply.json";

#[derive(Debug, Deserialize)]
pub struct LocalReplyConfig {
    pub endpoint: String,
}

/// This initial pilot can request only public, product-level search topics.
pub fn approved_topic(text: &str) -> Option<&'static str> {
    let tail: String = text.chars().rev().take(600).collect::<Vec<_>>().into_iter().rev().collect();
    let lower = tail.to_lowercase();
    let rules: &[(&str, &[&str])] = &[
        ("strapping machine", &["strapping machine", "绑带机", "flejadora"]),
        ("double-layer conveyor", &["double-layer conveyor", "双层输送线"]),
        ("foaming machine", &["foaming machine", "发泡机", "máquina de espumado"]),
        ("solar water heater production line turnkey solution", &["solar water heater production line", "太阳能热水器产线"]),
        ("electric water heater production line turnkey solution", &["electric water heater production line", "电热水器产线"]),
        ("heat exchanger", &["heat exchanger", "换热器", "热交换器", "intercambiador de calor"]),
        ("heat pump accessories", &["heat pump accessories", "heat pump parts", "热泵配件", "accesorios para bombas de calor"]),
    ];
    rules.iter().filter_map(|(topic, names)| {
        names.iter().filter_map(|name| lower.rfind(name)).max().map(|i| (i, *topic))
    }).max_by_key(|(i, _)| *i).map(|(_, topic)| topic)
}

pub struct LocalReplyRetriever {
    endpoint: reqwest::Url,
    key: String,
    client: reqwest::Client,
}

impl LocalReplyRetriever {
    pub fn new(endpoint: &str, key: String) -> Result<Self, String> {
        let endpoint = reqwest::Url::parse(endpoint).map_err(|_| "invalid knowledge endpoint")?;
        if endpoint.scheme() != "http" || endpoint.host_str() != Some("127.0.0.1")
            || endpoint.port().is_none() || !endpoint.username().is_empty()
            || endpoint.password().is_some() || endpoint.path() != "/tradecall"
            || endpoint.query().is_some() || endpoint.fragment().is_some()
            || key.len() != 64 || !key.bytes().all(|c| c.is_ascii_hexdigit())
        {
            return Err("invalid knowledge endpoint or credential".into());
        }
        let client = reqwest::Client::builder()
            .no_proxy().redirect(reqwest::redirect::Policy::none())
            .timeout(std::time::Duration::from_millis(1000))
            .build().map_err(|_| "cannot create knowledge client")?;
        Ok(Self { endpoint, key, client })
    }
}

#[derive(Deserialize)]
struct GatewayResponse { results: Vec<GatewayHit> }
#[derive(Deserialize)]
struct GatewayHit {
    verification: String,
    excerpt: String,
    citation: GatewayCitation,
}
#[derive(Deserialize)]
struct GatewayCitation {
    relative_path: String,
    locator: serde_json::Value,
}

#[async_trait]
impl ReplyKnowledgeRetriever for LocalReplyRetriever {
    async fn retrieve(&self, query: &KnowledgeQuery) -> Result<Vec<KnowledgeHit>, String> {
        let Some(topic) = approved_topic(&query.text) else { return Ok(Vec::new()); };
        let mut response = self.client.post(self.endpoint.clone())
            .header("X-API-Key", &self.key)
            .json(&serde_json::json!({"query": topic}))
            .send().await.map_err(|_| "knowledge unavailable")?;
        if !response.status().is_success() {
            return Err("knowledge unavailable".into());
        }
        let mut bytes = Vec::new();
        while let Some(chunk) = response.chunk().await.map_err(|_| "knowledge unavailable")? {
            if bytes.len() + chunk.len() > 8192 { return Err("knowledge response too large".into()); }
            bytes.extend_from_slice(&chunk);
        }
        let data: GatewayResponse = serde_json::from_slice(&bytes)
            .map_err(|_| "invalid knowledge response")?;
        Ok(data.results.into_iter().filter_map(|hit| {
            let path = hit.citation.relative_path.trim();
            let excerpt = hit.excerpt.trim();
            let locator = hit.citation.locator.to_string();
            if hit.verification != "source_excerpt" || path.is_empty() || path.len() > 180
                || path.contains(['/', '\\', ':']) || path.contains("..") || path.chars().any(char::is_control)
                || excerpt.is_empty() || excerpt.chars().count() > 200 || excerpt.chars().any(char::is_control)
                || !(hit.citation.locator.is_object() || hit.citation.locator.is_string()) || locator.len() > 240
            {
                return None;
            }
            Some(KnowledgeHit {
                id: format!("{path}:{locator}"), title: path.to_owned(), excerpt: excerpt.to_owned(),
                source: format!("{path} {locator}"), score: 1.0,
            })
        }).take(query.limit.min(2)).collect())
    }
}

#[cfg(test)]
mod pilot_tests {
    use super::*;

    #[test]
    fn sends_only_canonical_topics_not_customer_text() {
        assert_eq!(approved_topic("Customer Jane asks: Do you have a heat exchanger?"), Some("heat exchanger"));
        assert_eq!(approved_topic("先问发泡机，后来又问换热器"), Some("heat exchanger"));
        assert_eq!(approved_topic("Who is calling, and what is the price?"), None);
    }

    #[test]
    fn rejects_external_or_credential_bearing_urls() {
        for url in ["https://example.org:443/tradecall", "http://127.0.0.1:8000/admin",
                    "http://name@127.0.0.1:8000/tradecall", "http://127.0.0.1:8000/tradecall?q=s"] {
            assert!(LocalReplyRetriever::new(url, "a".repeat(64)).is_err());
        }
    }

    #[tokio::test]
    async fn one_local_request_contains_topic_only_and_honors_sources() {
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let endpoint = format!("http://{}/tradecall", listener.local_addr().unwrap());
        let server = tokio::spawn(async move {
            let (mut stream, _) = listener.accept().await.unwrap();
            let mut received = Vec::new();
            let mut buf = [0u8; 512];
            while !String::from_utf8_lossy(&received).contains(r#"{"query":"heat exchanger"}"#) {
                let n = stream.read(&mut buf).await.unwrap();
                if n == 0 { break; }
                received.extend_from_slice(&buf[..n]);
            }
            let request = String::from_utf8_lossy(&received);
            assert!(!request.contains("Customer Jane"));
            assert!(request.to_ascii_lowercase().contains("x-api-key: "));
            let body = r#"{"results":[{"verification":"source_excerpt","excerpt":"Fixture excerpt","citation":{"relative_path":"Fixture original p01.txt","locator":{"start_line":1}}}]}"#;
            let wire = format!("HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len());
            stream.write_all(wire.as_bytes()).await.unwrap();
        });
        let client = LocalReplyRetriever::new(&endpoint, "a".repeat(64)).unwrap();
        let hits = client.retrieve(&KnowledgeQuery { text: "Customer Jane asks about a heat exchanger".into(), workspace_id: Some("general".into()), limit: 1 }).await.unwrap();
        assert_eq!(hits.len(), 1);
        assert!(hits[0].source.contains("original p01"));
        server.await.unwrap();
    }
}

#[cfg(test)]
mod timeout_test {
    use super::*;
    #[tokio::test]
    async fn unavailable_server_is_bounded() {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}/tradecall", listener.local_addr().unwrap());
        let peer = tokio::spawn(async move {
            let (_stream, _) = listener.accept().await.unwrap();
            tokio::time::sleep(std::time::Duration::from_secs(3)).await;
        });
        let client = LocalReplyRetriever::new(&url, "a".repeat(64)).unwrap();
        let t = std::time::Instant::now();
        let result = client.retrieve(&KnowledgeQuery { text: "strapping machine".into(), workspace_id: Some("general".into()), limit: 2 }).await;
        assert!(result.is_err());
        assert!(t.elapsed() < std::time::Duration::from_millis(1800));
        peer.abort();
    }
}

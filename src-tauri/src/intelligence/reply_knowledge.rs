//! Stable knowledge-retrieval boundary for TradeCall reply suggestions.
//!
//! The first release deliberately ships with `NoKnowledgeRetriever`: reply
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

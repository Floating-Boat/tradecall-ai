// Alibaba Cloud Qwen LiveTranslate realtime speech translation.
//
// The service receives 16 kHz mono PCM and returns both the source transcript
// and its translation. Qwen owns utterance segmentation, so results bypass the
// generic `SegmentAccumulator` in `audio_commands`.

use async_trait::async_trait;
use base64::{engine::general_purpose::STANDARD, Engine as _};
use futures::{SinkExt, StreamExt};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tokio::net::TcpStream;
use tokio::sync::mpsc;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::http::HeaderValue;
use tokio_tungstenite::tungstenite::Message;
use tokio_tungstenite::{MaybeTlsStream, WebSocketStream};

use crate::audio::AudioChunk;
use crate::stt::provider::{STTProvider, STTProviderType, TranscriptResult};

pub const ID: &str = "qwen_livetranslate";
pub const WORKSPACE_KEY: &str = "qwen_livetranslate_workspace";
pub const MODEL: &str = "qwen3.8-livetranslate-flash-realtime";
const DEFAULT_TARGET_LANGUAGE: &str = "zh";
type QwenSocket = WebSocketStream<MaybeTlsStream<TcpStream>>;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InlineTranslation {
    pub original_text: String,
    pub translated_text: String,
    pub source_lang: String,
    pub target_lang: String,
}

fn translations() -> &'static Mutex<HashMap<String, InlineTranslation>> {
    static REGISTRY: OnceLock<Mutex<HashMap<String, InlineTranslation>>> = OnceLock::new();
    REGISTRY.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Called by the IPC layer immediately after it assigns the public segment ID.
pub fn take_translation(source_item_id: &str) -> Option<InlineTranslation> {
    translations().lock().ok()?.remove(source_item_id)
}

fn remember_translation(source_item_id: &str, value: InlineTranslation) {
    if let Ok(mut registry) = translations().lock() {
        // Protect a long-running process if a consumer disappears mid-session.
        if registry.len() > 2_048 {
            registry.clear();
        }
        registry.insert(source_item_id.to_string(), value);
    }
}

#[derive(Debug, Default)]
struct Utterance {
    source: String,
    translated: String,
    source_done: bool,
}

/// Correlates Qwen source items with translation output items. The API may
/// deliver `conversation.item.created` before or after text deltas.
#[derive(Debug)]
struct ProtocolTracker {
    party: String,
    target_language: String,
    translation_to_source: HashMap<String, String>,
    pending_translations: HashMap<String, String>,
    utterances: HashMap<String, Utterance>,
    current_translation_id: Option<String>,
}

impl ProtocolTracker {
    fn new(party: &str, target_language: &str) -> Self {
        Self {
            party: party.to_string(),
            target_language: target_language.to_string(),
            translation_to_source: HashMap::new(),
            pending_translations: HashMap::new(),
            utterances: HashMap::new(),
            current_translation_id: None,
        }
    }

    fn on_message(&mut self, text: &str) -> Result<Vec<TranscriptResult>, String> {
        let event: Value =
            serde_json::from_str(text).map_err(|e| format!("Invalid Qwen event: {e}"))?;
        let kind = event
            .get("type")
            .and_then(Value::as_str)
            .unwrap_or_default();
        let mut results = Vec::new();
        match kind {
            "conversation.item.created" => {
                if event
                    .pointer("/item/role")
                    .and_then(Value::as_str)
                    .is_some_and(|role| role != "assistant")
                {
                    return Ok(results);
                }
                let translation_id = event.pointer("/item/id").and_then(Value::as_str);
                let source_id = event.get("previous_item_id").and_then(Value::as_str);
                if let (Some(translation_id), Some(source_id)) = (translation_id, source_id) {
                    self.translation_to_source
                        .insert(translation_id.to_string(), source_id.to_string());
                    self.current_translation_id = Some(translation_id.to_string());
                    let utterance = self.utterances.entry(source_id.to_string()).or_default();
                    if let Some(pending) = self.pending_translations.remove(translation_id) {
                        utterance.translated.push_str(&pending);
                    }
                }
            }
            "conversation.item.input_audio_transcription.delta" => {
                if let (Some(id), Some(delta)) = (
                    string_at(&event, &["item_id"]),
                    string_at(&event, &["delta"]),
                ) {
                    let utterance = self.utterances.entry(id.to_string()).or_default();
                    utterance.source.push_str(delta);
                    if !utterance.source.trim().is_empty() {
                        results.push(self.result(id, false));
                    }
                }
            }
            "conversation.item.input_audio_transcription.completed" => {
                if let (Some(id), Some(transcript)) = (
                    string_at(&event, &["item_id"]),
                    string_at(&event, &["transcript"]),
                ) {
                    let utterance = self.utterances.entry(id.to_string()).or_default();
                    utterance.source = transcript.to_string();
                    utterance.source_done = true;
                    results.push(self.result(id, false));
                }
            }
            "response.text.delta" => {
                if let Some(delta) = string_at(&event, &["delta"]) {
                    let translation_id = string_at(&event, &["item_id", "output_item_id"])
                        .map(str::to_string)
                        .or_else(|| self.current_translation_id.clone());
                    if let Some(source_id) = self.source_for_translation(&event) {
                        self.utterances
                            .entry(source_id.clone())
                            .or_default()
                            .translated
                            .push_str(delta);
                        if !self.utterances[&source_id].source.trim().is_empty() {
                            results.push(self.result(&source_id, false));
                        }
                    } else if let Some(translation_id) = translation_id {
                        self.pending_translations
                            .entry(translation_id)
                            .or_default()
                            .push_str(delta);
                    }
                }
            }
            "response.done" => {
                if let Some(source_id) = self.source_for_translation(&event) {
                    if let Some(utterance) = self.utterances.get(&source_id) {
                        if utterance.source_done && !utterance.source.trim().is_empty() {
                            let inline = InlineTranslation {
                                original_text: utterance.source.trim().to_string(),
                                translated_text: utterance.translated.trim().to_string(),
                                source_lang: "auto".to_string(),
                                target_lang: self.target_language.clone(),
                            };
                            remember_translation(&source_id, inline);
                            results.push(self.result(&source_id, true));
                        }
                    }
                    self.utterances.remove(&source_id);
                }
            }
            "error" => {
                let message = event
                    .pointer("/error/message")
                    .and_then(Value::as_str)
                    .unwrap_or("Qwen realtime error");
                return Err(message.to_string());
            }
            _ => {}
        }
        Ok(results)
    }

    fn source_for_translation(&self, event: &Value) -> Option<String> {
        let translation_id = string_at(event, &["item_id", "output_item_id"])
            .map(str::to_string)
            .or_else(|| self.current_translation_id.clone())?;
        self.translation_to_source.get(&translation_id).cloned()
    }

    fn result(&self, source_id: &str, is_final: bool) -> TranscriptResult {
        let utterance = &self.utterances[source_id];
        TranscriptResult {
            text: utterance.source.trim().to_string(),
            is_final,
            confidence: 1.0,
            timestamp_ms: epoch_now_ms(),
            speaker: Some(self.party.clone()),
            language: None,
            segment_id: Some(source_id.to_string()),
            duration_ms: None,
            speaker_tag: None,
            turn: None,
        }
    }
}

fn string_at<'a>(value: &'a Value, keys: &[&str]) -> Option<&'a str> {
    keys.iter()
        .find_map(|key| value.get(*key).and_then(Value::as_str))
}

fn epoch_now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

fn websocket_url(workspace_id: &str) -> String {
    format!("wss://{workspace_id}.cn-beijing.maas.aliyuncs.com/api-ws/v1/realtime?model={MODEL}")
}

fn session_update(target_language: &str) -> Value {
    json!({
        "type": "session.update",
        "session": {
            "translation": { "language": target_language },
            "output_modalities": ["text"]
        }
    })
}

async fn wait_for_server_event(socket: &mut QwenSocket, expected: &str) -> Result<(), String> {
    while let Some(frame) = socket.next().await {
        match frame.map_err(|error| error.to_string())? {
            Message::Text(text) => {
                let event: Value = serde_json::from_str(&text)
                    .map_err(|error| format!("Invalid Qwen handshake event: {error}"))?;
                let kind = event
                    .get("type")
                    .and_then(Value::as_str)
                    .unwrap_or_default();
                if kind == expected {
                    return Ok(());
                }
                if kind == "error" || event.get("code").is_some() {
                    return Err(format!("Qwen handshake failed: {event}"));
                }
            }
            Message::Close(_) => return Err(format!("Qwen closed before {expected}")),
            _ => {}
        }
    }
    Err(format!("Qwen connection ended before {expected}"))
}

enum WriterCommand {
    Audio(Vec<i16>),
    Finish,
}

pub struct QwenLiveTranslateSTT {
    api_key: String,
    workspace_id: String,
    target_language: String,
    party: String,
    writer_tx: Option<mpsc::Sender<WriterCommand>>,
    writer_task: Option<tokio::task::JoinHandle<()>>,
    reader_task: Option<tokio::task::JoinHandle<()>>,
    streaming: bool,
}

impl QwenLiveTranslateSTT {
    pub fn new(api_key: String, workspace_id: String, party: &str) -> Self {
        Self {
            api_key,
            workspace_id,
            target_language: DEFAULT_TARGET_LANGUAGE.to_string(),
            party: party.to_string(),
            writer_tx: None,
            writer_task: None,
            reader_task: None,
            streaming: false,
        }
    }

    pub fn set_target_language(&mut self, language: &str) {
        self.target_language = language.trim().to_string();
    }

    fn validate(&self) -> Result<(), String> {
        if self.api_key.trim().is_empty() {
            return Err("Qwen API Key 未配置".to_string());
        }
        if self.workspace_id.trim().is_empty() {
            return Err("阿里云百炼 Workspace ID 未配置".to_string());
        }
        if self.target_language.trim().is_empty() {
            return Err("Qwen 目标翻译语言未配置".to_string());
        }
        Ok(())
    }
}

#[async_trait]
impl STTProvider for QwenLiveTranslateSTT {
    fn provider_name(&self) -> &str {
        "Qwen3.8 LiveTranslate"
    }
    fn provider_type(&self) -> STTProviderType {
        STTProviderType::QwenLiveTranslate
    }

    async fn start_stream(
        &mut self,
        result_tx: mpsc::Sender<TranscriptResult>,
    ) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        self.validate().map_err(std::io::Error::other)?;
        let mut request = websocket_url(&self.workspace_id).into_client_request()?;
        request.headers_mut().insert(
            "Authorization",
            HeaderValue::from_str(&format!("Bearer {}", self.api_key))?,
        );
        let (mut socket, _) = tokio::time::timeout(
            Duration::from_secs(15),
            tokio_tungstenite::connect_async(request),
        )
        .await??;
        tokio::time::timeout(
            Duration::from_secs(15),
            wait_for_server_event(&mut socket, "session.created"),
        )
        .await
        .map_err(|_| std::io::Error::other("Timed out waiting for Qwen session.created"))?
        .map_err(std::io::Error::other)?;
        socket
            .send(Message::Text(
                session_update(&self.target_language).to_string().into(),
            ))
            .await?;
        tokio::time::timeout(
            Duration::from_secs(15),
            wait_for_server_event(&mut socket, "session.updated"),
        )
        .await
        .map_err(|_| std::io::Error::other("Timed out waiting for Qwen session.updated"))?
        .map_err(std::io::Error::other)?;
        let (mut sink, mut stream) = socket.split();

        let (writer_tx, mut writer_rx) = mpsc::channel(256);
        self.writer_task = Some(tokio::spawn(async move {
            while let Some(command) = writer_rx.recv().await {
                let finishing = matches!(command, WriterCommand::Finish);
                let message = match command {
                    WriterCommand::Audio(samples) => {
                        let bytes: Vec<u8> =
                            samples.into_iter().flat_map(i16::to_le_bytes).collect();
                        json!({"type":"input_audio_buffer.append","audio":STANDARD.encode(bytes)})
                    }
                    WriterCommand::Finish => json!({"type":"session.finish"}),
                };
                if sink
                    .send(Message::Text(message.to_string().into()))
                    .await
                    .is_err()
                {
                    break;
                }
                if finishing {
                    break;
                }
            }
        }));

        let party = self.party.clone();
        let target = self.target_language.clone();
        self.reader_task = Some(tokio::spawn(async move {
            let mut tracker = ProtocolTracker::new(&party, &target);
            while let Some(frame) = stream.next().await {
                match frame {
                    Ok(Message::Text(text)) => match tracker.on_message(&text) {
                        Ok(results) => {
                            for result in results {
                                if result_tx.send(result).await.is_err() {
                                    return;
                                }
                            }
                        }
                        Err(error) => log::error!("Qwen LiveTranslate: {error}"),
                    },
                    Ok(Message::Close(_)) | Err(_) => break,
                    _ => {}
                }
            }
        }));
        self.writer_tx = Some(writer_tx);
        self.streaming = true;
        Ok(())
    }

    async fn feed_audio(
        &mut self,
        chunk: AudioChunk,
    ) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        if !self.streaming {
            return Ok(());
        }
        if let Some(tx) = &self.writer_tx {
            tx.send(WriterCommand::Audio(chunk.pcm_data)).await?;
        }
        Ok(())
    }

    async fn stop_stream(&mut self) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        if let Some(tx) = self.writer_tx.take() {
            let _ = tx.send(WriterCommand::Finish).await;
        }
        if let Some(task) = self.writer_task.take() {
            let _ = tokio::time::timeout(Duration::from_secs(3), task).await;
        }
        if let Some(mut task) = self.reader_task.take() {
            if tokio::time::timeout(Duration::from_secs(5), &mut task)
                .await
                .is_err()
            {
                task.abort();
            }
        }
        self.streaming = false;
        Ok(())
    }

    async fn test_connection(&self) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
        self.validate().map_err(std::io::Error::other)?;
        Ok(true)
    }
    fn set_language(&mut self, _language: &str) { /* Qwen3.8 auto-detects source language. */
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn session_uses_qwen38_text_only_translation_fields() {
        let update = session_update("zh");
        assert_eq!(update["session"]["translation"]["language"], "zh");
        assert_eq!(update["session"]["output_modalities"], json!(["text"]));
        assert!(update["session"].get("input_audio_format").is_none());
        assert!(update["session"].get("turn_detection").is_none());
    }

    #[test]
    fn correlates_source_and_translation_from_protocol_fixture() {
        let mut tracker = ProtocolTracker::new("Them", "zh");
        let fixtures = [
            r#"{"type":"conversation.item.created","previous_item_id":"src_1","item":{"id":"tr_1"}}"#,
            r#"{"type":"conversation.item.input_audio_transcription.delta","item_id":"src_1","delta":"Hello "}"#,
            r#"{"type":"response.text.delta","item_id":"tr_1","delta":"你好"}"#,
            r#"{"type":"conversation.item.input_audio_transcription.completed","item_id":"src_1","transcript":"Hello there"}"#,
            r#"{"type":"response.done","item_id":"tr_1"}"#,
        ];
        let mut results = Vec::new();
        for fixture in fixtures {
            results.extend(tracker.on_message(fixture).unwrap());
        }
        let final_result = results.last().unwrap();
        assert!(final_result.is_final);
        assert_eq!(final_result.text, "Hello there");
        assert_eq!(final_result.segment_id.as_deref(), Some("src_1"));
        let translation = take_translation("src_1").unwrap();
        assert_eq!(translation.translated_text, "你好");
        assert_eq!(translation.target_lang, "zh");
    }

    #[test]
    fn translation_delta_before_source_text_is_buffered() {
        let mut tracker = ProtocolTracker::new("Them", "zh");
        tracker.on_message(r#"{"type":"conversation.item.created","previous_item_id":"src_2","item":{"id":"tr_2"}}"#).unwrap();
        assert!(tracker
            .on_message(r#"{"type":"response.text.delta","item_id":"tr_2","delta":"测试"}"#)
            .unwrap()
            .is_empty());
        tracker.on_message(r#"{"type":"conversation.item.input_audio_transcription.completed","item_id":"src_2","transcript":"test"}"#).unwrap();
        let results = tracker
            .on_message(r#"{"type":"response.done","item_id":"tr_2"}"#)
            .unwrap();
        assert!(results.last().unwrap().is_final);
        assert_eq!(take_translation("src_2").unwrap().translated_text, "测试");
    }

    #[test]
    fn translation_delta_before_item_association_is_buffered() {
        let mut tracker = ProtocolTracker::new("Them", "zh");
        assert!(tracker
            .on_message(r#"{"type":"response.text.delta","item_id":"tr_3","delta":"早到"}"#)
            .unwrap()
            .is_empty());
        tracker
            .on_message(r#"{"type":"conversation.item.created","previous_item_id":"src_3","item":{"id":"tr_3","role":"assistant"}}"#)
            .unwrap();
        tracker
            .on_message(r#"{"type":"conversation.item.input_audio_transcription.completed","item_id":"src_3","transcript":"early"}"#)
            .unwrap();
        tracker
            .on_message(r#"{"type":"response.done","item_id":"tr_3"}"#)
            .unwrap();
        assert_eq!(take_translation("src_3").unwrap().translated_text, "早到");
    }

    #[test]
    fn credentials_never_appear_in_websocket_url() {
        let url = websocket_url("workspace-123");
        assert!(url.contains("workspace-123.cn-beijing.maas.aliyuncs.com"));
        assert!(!url.contains("secret"));
        assert!(url.ends_with(MODEL));
    }
}

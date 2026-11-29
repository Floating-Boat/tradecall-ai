# TradeCall AI engineering decisions

## 2026-11-29 — Preserve NexQ and use incremental adapters

NexQ remains the base because its audio, provider, workspace, retrieval, overlay and packaging layers substantially match the target. Framework replacement would add risk without solving the unverified Phone Link route.

## 2026-11-29 — Hardware audio is a release gate

No cloud translation or business feature can compensate for missing or mixed phone audio. A consenting test call must validate the selected-output loopback and microphone channels before broad product development.

## 2026-11-29 — Qwen translates; DeepSeek advises

`qwen3.8-livetranslate-flash-realtime` is the intended realtime speech translation provider. DeepSeek receives stable dialogue turns plus scoped retrieval results and produces advisory analysis and bilingual reply suggestions. Retrieval itself is performed locally through structured queries, FTS and optional embeddings; DeepSeek is not treated as the database search engine.

## 2026-11-29 — No paid calls during automated validation

Provider tests use protocol fixtures and mocks. A real API connection test is an explicit user action because it may incur charges and transmit audio or business text to a cloud provider.

## 2026-11-30 — Qwen owns transcript/translation pairing

Qwen LiveTranslate bypasses NexQ's generic segment accumulator. The provider's source item ID is preserved through the public transcript segment, and the paired translation is emitted with that same ID. This prevents original/translation drift and lets the frontend skip a second translation request.

The first vertical slice targets Chinese (`zh`) for the live translation display. Bidirectional spoken output and per-party target-language controls remain a separate product slice; they must not be inferred from the source STT language.

## 2026-11-30 — Cloud secrets stay in Windows Credential Manager

The Qwen API key is write-only over frontend IPC after it is saved. The Alibaba Cloud Bailian Workspace ID is stored under a separate credential key. Neither value belongs in source files, logs, URLs, application settings JSON, or Git history.

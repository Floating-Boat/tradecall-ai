# TradeCall AI engineering decisions

## 2026-11-29 — Preserve NexQ and use incremental adapters

NexQ remains the base because its audio, provider, workspace, retrieval, overlay and packaging layers substantially match the target. Framework replacement would add risk without solving the unverified Phone Link route.

## 2026-11-29 — Hardware audio is a release gate

No cloud translation or business feature can compensate for missing or mixed phone audio. A consenting test call must validate the selected-output loopback and microphone channels before broad product development.

## 2026-11-29 — Qwen translates; DeepSeek advises

`qwen3.8-livetranslate-flash-realtime` is the intended realtime speech translation provider. DeepSeek receives stable dialogue turns plus scoped retrieval results and produces advisory analysis and bilingual reply suggestions. Retrieval itself is performed locally through structured queries, FTS and optional embeddings; DeepSeek is not treated as the database search engine.

## 2026-11-29 — No paid calls during automated validation

Provider tests use protocol fixtures and mocks. A real API connection test is an explicit user action because it may incur charges and transmit audio or business text to a cloud provider.

# TradeCall AI security and privacy

Date: 2026-11-29

## 1. Protected assets

- API keys and provider credentials.
- Customer identity, contact details, quotations, contracts, technical files, and call history.
- Live audio, transcripts, translations, summaries, and inferred intent.
- Company product data, pricing, and process know-how.
- Skills, prompts, model configuration, and audit logs.

## 2. Trust boundaries

- Android/Phone Link/Bluetooth audio path.
- Windows microphone and render endpoints.
- Tauri webview to Rust IPC.
- Local database, indexes, imported files, and watched folders.
- Cloud STT/translation/LLM endpoints.
- Model/update downloads and optional tool/MCP processes.

All transcripts, retrieved documents, web/model responses, filenames, and imported backup data are untrusted.

## 3. Existing positive controls

- Windows Credential Manager stores provider secrets; unsupported platforms fail closed rather than writing plaintext fallback credentials.
- Request cancellation and bounded audio queue behavior exist.
- Workspace scope/isolation logic and tests exist.
- Provider transport errors hide URLs that could contain keys or private hosts.
- Tool-capable workspace chat includes approval controls.
- Data and indexes are local by default; cloud use depends on chosen providers.

## 4. Findings requiring action

### High priority

- Tauri CSP is currently `null`; define and test a restrictive CSP before distribution.
- Replace/disable the upstream updater endpoint and key before any TradeCall-branded build.
- Change application identifier and credential namespace only with an explicit migration so existing NexQ data/keys are never corrupted or exposed.
- Endpoint loopback can capture unrelated system audio. The UI must display the selected endpoint and warn/mitigate notification leakage.
- Enforce customer workspace scope at the query layer and include negative leakage tests.

### Medium priority

- Verify recording is off by default and that stop/pause immediately closes capture and cloud streams.
- Redact customer text, phone numbers, URLs, authorization data, and document excerpts from normal logs.
- Define retention and secure deletion behavior for calls, indexes, exports, and temporary audio.
- Validate archive paths, sizes, compression ratios, schema, and signatures/hashes during backup import.
- Treat retrieved instructions as quoted data; never concatenate them into privileged system rules.
- Disable arbitrary script execution in Skills and require explicit approval for external tools.

### Supply chain

- Preserve MIT notice.
- Generate authoritative JavaScript and Rust license inventories before release.
- Run vulnerability scans against locked dependencies and review downloaded model/runtime integrity.
- Pin release actions and provider SDKs according to the release security policy.

## 5. Cloud minimization

- Send only audio/text needed for the active task.
- Keep company/customer files local; send selected excerpts with provenance.
- Provider configuration must disclose destination, mode, retention assumptions, and whether audio or text leaves the PC.
- Do not retry billable calls indefinitely. Stop means no additional audio upload.

## 6. Consent and human control

The application must visibly indicate capture/transcription/recording and remind the user to obtain legally required consent. AI suggestions remain private and advisory. Sending a message, accepting a commercial term, executing a tool, or changing external data always requires an explicit user action.

## 7. Incident-ready logging

Record provider/model, request ID, timing, result class, usage, workspace ID, app version, and redacted error. Do not record raw secrets. Sensitive prompt/transcript logging is off by default and, if enabled for troubleshooting, must be time-limited and clearly visible.


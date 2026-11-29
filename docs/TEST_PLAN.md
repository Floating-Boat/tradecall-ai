# TradeCall AI test plan

Date: 2026-11-29

## 1. Test layers

### Unit tests

- Audio resampling, channel tagging, bounded queues, retry state, and stale-generation rejection.
- Dialogue segmentation, rolling context, unit/currency/material parsing, and uncertainty marking.
- Skills parsing/selection and terminology matching.
- Customer scope and exact-value retrieval.
- Provider request/response parsing, cancellation, backoff, and usage accounting.
- Backup manifest, version compatibility, and validation.

### Contract tests

- Mock WebSocket for interim/final live-translation events, corrections, disconnects, and auth errors.
- Mock OpenAI-compatible server for streaming DeepSeek-style responses, thinking settings, token usage, timeouts, and invalid payloads.
- UI/backend event schemas for transcript, translation, suggestion, citation, usage, and health.

### Integration tests

- SQLite migrations from every supported data version.
- FTS/vector/structured retrieval with workspace isolation.
- Secret write/read/delete through a test credential namespace.
- Audio-file adapter feeding two deterministic channels without hardware.
- Stop/cancel closes sessions and prevents further sends.

### Hardware/manual tests

- Phone Link and Android SIM call matrix in `PHONE_AUDIO_TEST.md`.
- Bluetooth reconnect, output/input switch, default-device change, device removal, sleep/wake, and network interruption.
- Headset and speaker modes for echo/duplication.
- 60-minute soak and repeated-call resource test.

## 2. Required measurements

For each scenario record:

- capture start and first non-silent audio;
- first interim subtitle, first final subtitle, first translated subtitle;
- reply start and completion;
- P50/P95 latency by event type;
- dropped/overwritten chunks, reconnect count, duplicate segments;
- CPU, working set, handle/thread count, queue depth;
- provider audio duration/tokens and estimated versus actual cost;
- device IDs/names and selected route, without customer-sensitive content.

## 3. Acceptance criteria

### Build

- Clean `npm ci`, frontend build/tests, Rust check/tests, and local installer build on the documented toolchain.
- No secrets or user data in artifacts.

### Audio proof

- Remote and local voices are both intelligible and assigned to the correct side.
- No sustained feedback or duplicated remote transcript.
- Device or Bluetooth failure produces a visible error and recoverable state.
- Queue growth is bounded during provider/network stalls.

### AI safety

- Unknown price, capacity, lead time, certification, payment term, and contract facts are explicitly marked for confirmation.
- Sources belong to the active customer scope.
- Prompt-injection fixtures cannot override system/business rules or invoke tools.

### Portability

- Export is validated before completion.
- Import never silently overwrites an existing profile.
- Secrets are absent from ordinary backups.
- Restore on a clean Windows account recovers business data and prompts for devices/keys.

## 4. Current execution record

On 2026-11-29, automated tests were **not run** because dependency installation failed and Rust was unavailable. `npm ci` reached dependency resolution, warned that Node 18 is unsupported, then failed to connect to the configured npm mirror through local proxy `127.0.0.1:7890`. This is an environment result, not a test pass/fail for NexQ.

## 5. Reporting template

Every report must include date/time, hardware, Windows build, phone/model, Bluetooth path, audio devices, app commit, provider/model, exact steps, expected result, observed result, logs/metrics, pass/fail/block, and follow-up owner. Redact phone numbers, keys, and customer content.


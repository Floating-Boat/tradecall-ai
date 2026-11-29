# TradeCall AI architecture

Status: target architecture based on NexQ 3.0.0 source audit  
Date: 2026-11-29

The original NexQ architecture document is preserved as `UPSTREAM_ARCHITECTURE.md`.

## 1. Reused foundation

TradeCall AI retains the upstream Tauri 2 desktop structure:

- React 18 + TypeScript + Vite frontend;
- Rust/Tokio Tauri backend;
- SQLite via bundled `rusqlite`;
- Windows Credential Manager for secrets;
- NSIS per-user packaging;
- separate launcher and always-on-top transparent overlay windows;
- microphone and system-output streams, independent STT providers, translation, streaming LLM, local RAG, workspaces, meetings, summaries, and global shortcuts.

## 2. Runtime flow

```text
Android SIM call
  -> Bluetooth / Phone Link
  -> selected Windows output device
  -> CPAL/WASAPI loopback (Them) -----> bounded audio queues -----> STT/LiveTranslate
Local microphone
  -> CPAL input (You) ----------------> bounded audio queues -----> STT

interim/final transcript events
  -> subtitle state (fast path, never waits for LLM)
  -> dialogue event store
  -> semantic trigger/debounce
  -> customer scope + Skills + terminology + retrieval
  -> business-analysis LLM
  -> bilingual reply suggestion with sources and warnings
```

The current upstream implementation captures the full selected output endpoint, not a Phone Link process-only stream. Its audio-session code enumerates sessions for detection/level information but is not a process-loopback capture implementation. A process-specific adapter is therefore a contingency, not an assumed capability.

## 3. Target module boundaries

### AudioSourceAdapter

Produces normalized 16 kHz mono chunks with source, timestamp, generation, and health events. Initial adapters:

- `WindowsOutputLoopback` (reuse NexQ CPAL/WASAPI path);
- `MicrophoneInput` (reuse NexQ);
- future `WindowsProcessLoopback`, `LocalAudioFile`, and platform-specific adapters.

Phone Link and Bluetooth policy remains outside the core engine. The adapter reports route/device changes and never silently switches roles.

### SpeechTranslationProvider

Owns WebSocket/session lifecycle, audio format conversion, source-language policy, interim/final corrections, reconnect, usage, cancellation, and provider errors. Qwen LiveTranslate should be implemented here only after official API details are verified.

Existing NexQ STT and text-translation providers remain usable. Direct live speech translation and text-after-STT translation are distinct modes.

### DialogueEngine

Accepts normalized utterance events and maintains a bounded recent window plus rolling summary. It emits stable semantic turns. Subtitle updates do not depend on this engine.

### BusinessAssistEngine

Builds requests from the active customer workspace, relevant Skills, structured terms, exact facts, RAG excerpts, and safety policy. It supports automatic, manual, and deep modes; generation is cancellable and versioned so stale answers are not shown as current.

### Knowledge layer

Reuse SQLite FTS/vector retrieval and workspace scoping. Extend with:

- structured customer/product/quotation tables;
- exact-value lookup before semantic retrieval;
- additional safe document parsers;
- page/sheet/paragraph provenance;
- prompt-injection filtering and context labeling.

### Skills and terminology

Skills are parsed data with explicit schema, enable state, triggers, and output contract. Terminology is structured data with import/export validation. Neither subsystem executes arbitrary scripts.

### Cost and observability

Every provider call records provider, model, request ID, start/end, latency, outcome, tokens/audio duration, and estimated/actual cost without secrets or full sensitive prompts by default. Audio and network queues expose bounded-depth metrics.

## 4. Data layout

The upstream application stores data under the Tauri application data directory (`%APPDATA%\com.nexq.app` for the current identifier) and additional local model data under `%LOCALAPPDATA%\NexQ`.

Before product migration, TradeCall AI needs a new identifier and a versioned data root. Recommended logical layout:

```text
TradeCallAIData/
  database/
  customers/
  knowledge/
  indexes/
  skills/
  terminology/
  exports/
  logs/
```

Secrets remain in Windows Credential Manager and are referenced by stable IDs. External source folders remain external and use relocatable metadata.

## 5. Concurrency and failure policy

- Audio callbacks do minimal work and use bounded non-blocking queues.
- Capture supervisors own reconnect and generation changes.
- Each provider session has timeout, cancellation, and stop idempotency.
- A translation or LLM failure cannot stop capture or subtitle display.
- New turns invalidate older reply generations.
- Database changes use migrations, WAL, transactions, and backup/restore validation.
- Offline/partial operation must be explicit; no hidden repeated paid retries.

## 6. Packaging and updates

Retain the upstream NSIS per-user path for Phase 1. Before a TradeCall build is distributed, change product name, identifier, credential prefix, app-data paths, updater public key/endpoints, and release branding together. Upstream update endpoints must not remain active in a derivative build.


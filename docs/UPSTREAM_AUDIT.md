# NexQ upstream audit

Audit date: 2026-11-29  
Audited snapshot: user-downloaded `main.zip`, package version 3.0.0  
Local repository baseline: `b4e873872eb4d7e6a87be8e158f5a961a686380d`  
Upstream URL: `https://github.com/naxhq/NexQ`

## 1. Provenance limitation

The command-line environment could not access GitHub. The source was imported from the official `main.zip`; ZIP archives do not include `.git`, and the contemporaneous upstream SHA could not be reliably recovered from cached web pages. The upstream SHA is therefore **unverified** and must be filled after network access is restored by comparing the snapshot with a real clone.

The imported snapshot was committed on local branch `upstream-main-snapshot`; development continues on `tradecall-ai/development`. The `origin` URL is configured but not fetched.

## 2. License

The repository license is MIT, copyright 2026 Vahid Alizadeh. The notice and permission text must remain in all substantial copies.

The JavaScript lock contains 454 package entries. Declared lock metadata includes MIT, Apache-2.0, MPL-2.0, BSD, ISC, CC-BY-4.0 and combined expressions; 232 lock entries omit a license field, which is not by itself proof of an unlicensed package. The Rust lock contains 712 package records but no authoritative license metadata. A release-grade third-party notice remains blocked on `cargo-about`/`cargo-deny` and a package-metadata license scan.

## 3. Actual technology stack

- Tauri 2 desktop application.
- Rust 2021, Tokio, reqwest, tokio-tungstenite, windows-rs, CPAL, rusqlite, ONNX Runtime, Whisper, and WebRTC AEC3 through Sonora.
- React 18, TypeScript, Vite, Zustand, Tailwind, TipTap, Vitest.
- SQLite database with migrations, WAL-oriented reader support, FTS and vector retrieval.
- Windows Credential Manager and macOS Keychain.
- Windows NSIS per-user installer; macOS is also supported upstream.

## 4. Existing reusable capabilities

### Audio

- Separate `Mic` and `System` logical sources.
- Selectable input and output devices.
- Windows output loopback implemented as a CPAL input stream opened on the output device.
- Resampling to 16 kHz mono, bounded/non-blocking delivery, stream supervision, device recovery, waveform/levels, recording mixer, and AEC3 echo cancellation.
- Windows audio-session enumeration and call-app detection for several apps.

The code does not implement Phone Link-specific routing or proven process-level loopback capture. Phone Link, Bluetooth HFP behavior, echo, and role separation remain hardware tests.

### Speech and translation

The provider abstraction includes Web Speech, Windows Native, Deepgram, Whisper API, Azure Speech, Azure MAI Streaming, Groq Whisper, Cartesia, Whisper.cpp, Sherpa-ONNX, ORT Streaming, and Parakeet TDT paths. Availability and language coverage vary and were not executed in this audit.

Text translation supports Microsoft, Google, DeepL, local OPUS-MT, and an LLM path. This is not the requested Qwen LiveTranslate speech-WebSocket adapter.

### LLM and real-time assistance

- Streaming, cancellation, per-request parameters, thinking controls, token/latency statistics, prompt/source events, question detection, transcript buffering, actions, summaries, live notes, and a meeting brief.
- OpenAI-compatible/custom paths, OpenAI, Anthropic, Gemini, Groq/OpenRouter-related support, Ollama/LM Studio, and subscription CLI agents.
- Configurable models and provider connection paths.

DeepSeek is not a first-class branded provider but may be reachable through the OpenAI-compatible/custom mechanism after compatibility testing.

### Workspaces and knowledge

- Workspaces, strict/borrowed scope controls, meeting history, memory, files/folders, local indexing, citations, and workspace chat.
- Local RAG uses FTS plus embeddings and has isolation/property tests.
- Current documented document support centers on PDF, DOCX, TXT, and Markdown. The requested Excel/CSV/JSON ingestion and business-specific exact data model are not confirmed.

### UI, packaging, and privacy

- Launcher plus transparent always-on-top overlay, saved placement, global shortcuts, hide-from-screen-share support, system tray, settings, device tests, meeting history, and NSIS packaging.
- Keys use OS credential storage. Error handling removes URLs that may contain keys.
- Upstream states no telemetry; source inspection found update checks and configured provider/model downloads, but no evidence in this pass of a general analytics SDK.

## 5. Build attempt

Environment observed:

- Node.js 18.16.0 and npm 9.5.1.
- Upstream CI uses Node.js 24.
- Rust/Cargo not installed or not available on PATH.
- Visual Studio 2022 exists at `E:\VS2022`; the developer environment was not loaded.

`npm ci` was attempted through `cmd.exe`. It reported many unsupported-engine warnings because dependencies require Node 20/22/24, then failed downloading from `registry.npmmirror.com` because the local proxy connection to `127.0.0.1:7890` failed. A partial ignored `node_modules` directory may remain. No frontend build, test, Rust check, or installer build was claimed successful.

## 6. Security and operational findings

- Positive: native credential store, request cancellation, bounded audio delivery, workspace isolation tests, local-first data, permission checks around tools, URL redaction in transport errors.
- Risk: Tauri CSP is `null`; a production derivative should define a restrictive CSP.
- Risk: updater endpoint and public key still target NexQ releases and must be replaced or disabled before derivative builds.
- Risk: current identifier, data paths, credential prefix, and product branding are still NexQ.
- Risk: the selected-output loopback captures all audio on that endpoint, potentially including unrelated apps and notifications.
- Risk: recording exists upstream even though TradeCall requires recording off by default; default and consent behavior must be verified in a running build.
- Unknown: full dependency vulnerability/license status, because required toolchains and network were unavailable.

## 7. External services and network behavior

Network activity is provider-dependent. Potential destinations include configured STT, translation, LLM, subscription-agent and model-download services, plus GitHub release/update checks. Local engines can avoid cloud audio/LLM transfer. No API calls were made during this audit.

## 8. Audit conclusion

NexQ is a strong architectural base: it already contains most generic meeting-assistant infrastructure and a mature two-sided audio/AI/workspace design. The decisive unknown is not general WASAPI support but whether Phone Link ordinary-call audio reaches the selected render endpoint in a stable, separable form. Product work should remain gated on `PHONE_AUDIO_TEST.md`.


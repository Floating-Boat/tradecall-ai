# TradeCall AI progress

## 2026-11-29 — Phase 1 source import and audit

### Completed

- Confirmed `D:\TradeCall-AI` did not previously exist.
- Imported the user-downloaded official NexQ `main.zip` into `D:\TradeCall-AI`.
- Preserved the MIT license and upstream source.
- Initialized local Git because the ZIP contained no history.
- Created baseline branch `upstream-main-snapshot` and baseline commit `b4e873872eb4d7e6a87be8e158f5a961a686380d`.
- Created and switched to `tradecall-ai/development`.
- Configured `origin` as `https://github.com/naxhq/NexQ.git` without fetching.
- Audited framework, build configuration, CI/release workflow, audio capture, STT/translation/LLM providers, credentials, database/RAG/workspaces, overlay, packaging, update path, and license metadata.
- Produced the Phase 1 requirements, architecture, upstream audit, gap analysis, plan, test plan, security review, and Phone Link validation plan.

### Build attempts and real results

- Node.js: 18.16.0; npm: 9.5.1 (npm visible through `cmd.exe`).
- Upstream CI: Node.js 24.
- Rust/Cargo: not installed or unavailable on PATH.
- Visual Studio 2022 detected at `E:\VS2022`; developer environment not loaded.
- `npm ci`: **failed**. It reported unsupported-engine warnings and then could not download from `registry.npmmirror.com` through `127.0.0.1:7890` (`connect UNKNOWN`).
- `npm run build`: not run because dependencies were incomplete and Node was unsupported.
- `npm test`: not run for the same reason.
- `cargo check` / `cargo test`: not run because Cargo was unavailable.
- Installer build: not run.
- Phone Link call test: not run.

No paid API calls were made. No build or hardware success is claimed.

### Key findings

- NexQ 3.0.0 is a strong reusable Tauri/Rust/React base with separate mic/system streams, provider abstractions, streaming/cancellation, workspaces, local RAG, history, summary, overlay, shortcuts, credential storage, and NSIS packaging.
- Windows system audio is selected-output endpoint loopback through CPAL/WASAPI. Audio sessions are enumerated, but process-specific capture is not implemented.
- Phone Link compatibility remains the highest-priority unknown.
- Qwen LiveTranslate, foreign-trade Skills, a structured terminology module, Chinese-first UI, complete cost budgets, and TradeCall-specific customer/business schema are missing or partial.
- The derivative must replace/disable upstream updater configuration and define a CSP before release.

### Files added or replaced by this audit

- `AGENTS.md`
- `docs/REQUIREMENTS.md`
- `docs/ARCHITECTURE.md` (TradeCall target; original preserved as `docs/UPSTREAM_ARCHITECTURE.md`)
- `docs/UPSTREAM_AUDIT.md`
- `docs/GAP_ANALYSIS.md`
- `docs/DEVELOPMENT_PLAN.md`
- `docs/TEST_PLAN.md`
- `docs/SECURITY.md`
- `docs/PHONE_AUDIO_TEST.md`
- `docs/PROGRESS.md`

### Unresolved blockers

1. Exact upstream SHA is unknown because the source arrived as a ZIP and network fetch was unavailable.
2. Node.js must be upgraded to 24.
3. Stable Rust MSVC must be installed and added to PATH.
4. npm/Cargo/Git proxy/network access must be repaired.
5. Dependency license/vulnerability reports remain incomplete.
6. Real Phone Link and Android hardware validation requires user participation after a successful build.

### Next actions

1. Restore toolchain/network and reproduce upstream CI locally.
2. Fetch `origin/main`, identify the snapshot SHA, and reconcile history safely.
3. Run the Phone Link test plan with a consenting test caller.
4. Decide whether endpoint loopback is sufficient before implementing any new audio capture path.

## 2026-11-29 — Build recovery and Phone Link gate instrumentation

### Completed

- Installed and manually verified Node.js `v24.22.3`, npm `11.19.1`, Rust `1.100.1`, Cargo `1.100.1`, Visual Studio 2022 C++ tools and LLVM/libclang.
- Built and launched the upstream Tauri application on the target Windows PC. The first-run NexQ UI was observed running.
- Confirmed `libclang.dll` at `E:\VS2022\VC\Tools\Llvm\x64\bin\libclang.dll` and documented the required `LIBCLANG_PATH` setup.
- Added a Phone Link audio gate card to Meeting Audio settings. It detects known Phone Link session names, checks the selected remote endpoint, and reports signal presence on both selected channels.
- Added deterministic unit tests for the Phone Link gate classifier and readiness rules.
- Added `docs/PROJECT_OVERVIEW.md` and `docs/DECISIONS.md`.

### Files changed

- `src/settings/MeetingAudioSettings.tsx`
- `src/settings/phoneLinkGate.ts`
- `src/settings/phoneLinkGate.test.ts`
- `docs/PROJECT_OVERVIEW.md`
- `docs/DECISIONS.md`
- `docs/PHONE_AUDIO_TEST.md`
- `docs/PROGRESS.md`

### Verification status

- Application launch: **PASS**, observed by the user.
- Frontend build and new unit test in the Codex execution process: **not run** because Node 24 aborts there during crypto initialization; the same Node installation works in the user's interactive PowerShell.
- Real Phone Link call: **PASS for the Phase 1 routing gate, user-observed on 2026-11-30**. Phone Link carried the ordinary mobile call to the PC, TradeCall received both selected channels, and the user reported no duplication, cross-talk or interruption during the check. Long-duration and fault-matrix cases remain pending.
- No paid API calls were made and no token was stored in the repository.

### Next action

Implement the Qwen LiveTranslate adapter with protocol fixtures and mocked WebSocket tests. Do not make a paid live request until the user explicitly starts a provider connection test.


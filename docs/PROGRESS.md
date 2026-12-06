# DealLingo progress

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

## 2026-11-30 — Qwen LiveTranslate vertical slice

### Completed

- Added the `qwen_livetranslate` STT/translation provider for `qwen3.8-livetranslate-flash-realtime`.
- Added Alibaba Cloud realtime WebSocket authentication, session configuration, 16 kHz mono PCM/Base64 audio frames, graceful `session.finish`, and source-language auto-detection.
- Correlated Qwen source transcript item IDs with translated response item IDs, including out-of-order translation deltas.
- Routed Qwen's source transcript and translation to the same public segment ID and bypassed the generic line accumulator so the pair cannot drift apart.
- Marked Qwen segments as already translated so the normal translation hook does not send them to a second provider or incur duplicate cost.
- Added Qwen API Key and Alibaba Cloud Bailian Workspace ID settings. The API key is write-only from the frontend and both values use the existing Windows credential manager.
- Added the provider to both per-party audio selectors and Auto language detection.

### Verification

- Qwen protocol harness: **PASS, 5/5 tests**. Covered session configuration, source/translation correlation, translation-before-source buffering, translation-before-association buffering, and keeping credentials out of the URL.
- `git diff --check`: **PASS** after removing an accidental large formatting-only diff.
- No paid Qwen request was made and no secret was printed or written into the repository.
- Full Rust workspace check: **blocked before application compilation by existing `whisper-rs-sys` native build failures**. MSVC first failed with `D8037`; the Ninja/clang-cl fallback reached whisper.cpp but failed because its C++ exceptions were disabled. The isolated Qwen module compiled and tested successfully.
- Frontend TypeScript build in the Codex execution process: **blocked by Node 24 CSPRNG initialization assertion**. The same installed Node works in the user's interactive PowerShell.

### Next actions

1. Run the frontend build and application from the user's interactive PowerShell.
2. Enter the Qwen API Key and Bailian Workspace ID in Settings → Speech-to-Text.
3. Select `Qwen3.8 实时翻译` for the remote `Them` channel and perform one short, explicitly authorized live call test.
4. After Qwen is verified, implement the DeepSeek advisory/RAG orchestration slice.

## 2026-11-30 — DeepSeek reply suggestions and Chinese-first UI

### Completed

- Added DeepSeek as a first-class OpenAI-compatible LLM provider with streamed chat completions, model discovery, secure credential lookup, provider switching, and automatic-model catalog support.
- Kept the endpoint overrideable in `ProviderConfig`; no API key or model ID is embedded in source code.
- Reworked the built-in “What to Say” prompt for international industrial-equipment sales calls. It produces a concise ready-to-speak answer and explicitly forbids invented prices, specifications, certifications, dates, and commitments.
- Added the `ReplyKnowledgeRetriever` interface and `NoKnowledgeRetriever` default. The new knowledge-base milestone is intentionally not implemented and the no-op implementation returns no results.
- Added Chinese text for the first-run wizard, DeepSeek configuration, settings navigation, launcher header, core workspace controls, and built-in live AI actions.
- Renamed the visible product shell from NexQ to TradeCall AI while preserving upstream package/license identifiers.

### Verification

- `git diff --check`: **PASS**.
- Rust source parsing through `rustfmt --check`: **PASS for syntax**; the repository has extensive pre-existing formatting differences, so whole-tree format cleanliness is not claimed.
- `cargo check --lib`: **blocked before application compilation** because the running application held a Tauri build output file (`os error 32`). The application was not closed automatically.
- Frontend build: **blocked in the Codex execution account** by the known Node 24 `ncrypto::CSPRNG` initialization assertion. The same Node installation works in the user's interactive PowerShell.
- No DeepSeek or Alibaba Cloud request was made. No credential was read, logged, or committed.

### Next actions

1. In the user's PowerShell, run `npm run build` and then `npm run tauri dev`.
2. In 设置 → AI 回复模型, select DeepSeek, enter the DeepSeek API key, test the connection, load models, and choose a model.
3. Perform one short, explicitly authorized reply-suggestion test during a call and record latency and output quality.
4. Continue translating inherited low-frequency/advanced NexQ panels; the setup and primary TradeCall workflow are Chinese-first in this milestone.

### Reply-suggestion prompt refinement

- Changed the TradeCall “回复建议” contract to detect the other party's latest original spoken language and return exactly two matching sections: `对方语言（检测到的语言）` for the ready-to-speak reply and `中文：` for its faithful Chinese translation.
- The detector is instructed to ignore Chinese translation lines and the user's own speech when deciding the source language, and to fall back to English only when genuinely uncertain.
- Limited the suggested reply to one best option, normally 1–3 spoken sentences, with no analysis or alternatives.
- Added a migration rule: saved built-in prompts marked as unmodified automatically receive the new bilingual default, while user-customized prompts remain untouched.

## 2026-11-30 — DeepSeek 模型配置回显与错误提示修复

### Completed

- 根据应用日志定位 `Couldn't generate AI response`：DeepSeek 已启用，但活动模型为空；后端实际返回 `No active model selected`，前端此前丢弃了 Tauri 的字符串错误。
- 回复建议与问题卡片现在保留后端错误，并对未选模型、鉴权失败、余额/额度不足和限流给出中文提示。
- 模型选择继续采用自动保存；重新进入设置时，即使模型目录尚未重新加载，也会显示当前已保存模型。
- 在服务商之间切换查看时，会恢复各服务商上次选择的模型，而不是把选择框清空。
- DeepSeek API Key 失焦后自动保存；如果 DeepSeek 正在使用，新密钥会立即同步到后端。
- 模型 ID 仍来自服务商模型目录，没有在产品代码中硬编码默认模型。

### Verification

- 日志检查：**PASS**。确认 2026-11-30 22:36:59 启用了 DeepSeek，且此前没有任何 `Active model set to` 记录。
- 静态代码检查：**PASS**。确认模型回显、自动保存说明、错误映射和恢复逻辑均已写入。
- 前端自动测试与构建：**受执行环境限制未运行**。Codex 沙箱中的 Node 24 在 npm 启动时触发既有 `ncrypto::CSPRNG` 断言；同一 Node 安装在用户 PowerShell 中可运行。
- 没有调用 DeepSeek 或阿里云付费接口，没有读取或输出任何 Token。

### Manual acceptance

1. 在用户 PowerShell 中重新启动 `npm run tauri dev`。
2. 打开“设置 → AI 回复模型 → DeepSeek”，点击“加载模型”并选择一个模型。
3. 离开设置后重新进入，确认出现“当前模型（自动保存）”且名称保持不变。
4. 开始一次测试通话，点击“回复建议”；若失败，界面应显示具体中文原因，而不是统一英文错误。

## 2026-12-06 — 产品品牌统一为 DealLingo

### Completed

- 将应用窗口、启动向导、设置页、悬浮层、托盘菜单、运行时提示和错误信息中的产品名称统一为 `DealLingo`。
- 将 Tauri 产品名、窗口标题、托盘提示和更新地址切换到 DealLingo / `Floating-Boat/tradecall-ai`。
- 更新项目 README 和当前产品文档中的品牌名称，并明确保留 NexQ 的 MIT 许可与上游归属。
- 为兼容已保存的 Token、设置和本地数据，保留 `com.nexq.app`、系统凭据前缀、内部包名及本地数据目录名称。

### Verification

- 静态残留检查：界面及运行时源码中不再使用 NexQ 或 TradeCall AI 作为当前产品名称。
- 更新地址不再指向上游 NexQ 发布页，避免衍生版本意外接收上游安装包。
- 未读取、输出或修改任何 DeepSeek / 阿里云 Token。
- `git diff --check`：**PASS**；`src-tauri/tauri.conf.json` JSON 解析：**PASS**。
- 前端测试：**受执行环境限制未运行**。Codex 沙箱启动 Node 24 时触发既有 `ncrypto::CSPRNG` 断言。
- Rust `cargo check --lib`：**受本机环境限制未完成**。当前会话未找到 `libclang.dll`，`whisper-rs-sys` 在 bindgen 阶段停止；本次修改仅涉及字符串与配置文本。

## 2026-12-06 — DealLingo Windows 便携版构建

### Completed

- 将已生成前端资源中的旧品牌文本同步为 DealLingo，并确认未残留旧的界面品牌名称。
- 使用 Visual Studio LLVM `clang-cl`、`libclang.dll` 和 Windows MSVC ABI 完成 Release 构建。
- 生成便携版 `D:\TradeCall-AI\DealLingo.exe`，版本 `3.0.0`，文件大小约 50.19 MB。
- SHA-256：`2109537E6AFAFB4BEFD6390AE6535DE6A5DBEC5B5B69D4F4C7DF30D197E28694`。

### Notes

- 当前产物是无需安装的便携 EXE，不是 NSIS 安装程序。
- 产物尚未使用商业代码签名证书签名，Windows 首次运行时可能显示未知发布者提示。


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



## 2026-12-06 — 本机 TradeKnowledge 回复建议试点

- “回复建议”的手动入口额外带上显式标记。只有当前通话、知识开关打开、General 工作区和现有无状态写稿路径才查。自动回复、分隔客户工作区、录音、转写、实时翻译和发声不变。
- 后端只对最后两条已定稿的对方文本提取批准的通用产品检索词；不发送通话、录音、完整转写、原始客户问题或工作区标识。收到的短摘和出处只显示在本机来源区，不混进云模型的提示。无命中或检索超过 1 秒按旧逻辑回复。
- 本机独立网关只监听 127.0.0.1；项目源码没有账号凭证。配置文件只保存回环地址，独立密钥存 Windows 凭证管理器，与现有模型和 n8n 凭证分开。
- 用临时 Rust 环境编译实际检索模块，5 个测试通过。真实本机知识索引合成测试验证了中英文两条产品查询、来源、无匹配和错误凭证。Windows 主机也独立验证了回环入口的两条命中。没有读取真实通话或触发任何付费模型。
**前端验证**：临时 Node 24 环境运行 autoAnswer、ipc、userAction 共 40 项通过，前端构建通过。两处既有跟进问题的英文标签测试预期已与应用中文配置对齐。

- 待验收：目标 Windows 未检测到 Cargo 和 MSVC C++ / Windows SDK。安装后编译并运行桌面版，在 General 打开知识开关，用无客户数据的测试会话点击“回复建议”，确认来源芯片、超时回退、关闭开关和自动回复都不会触发本机检索。暂不声称 Windows 桌面按钮、Phone Link 或硬件实话已经跑通。

# TradeCall AI gap analysis

Date: 2026-11-29

| Capability | Status | Evidence / decision | Required work |
|---|---|---|---|
| Windows desktop framework | Reuse | Tauri 2, React/TS, Rust | Keep; rebrand incrementally |
| Separate microphone/system streams | Reuse, hardware validation required | `AudioSource::Mic/System`, CPAL capture | Validate with Phone Link and Bluetooth HFP |
| Output-device loopback | Reuse | Input stream opened on selected output device | Add diagnostics; process-loopback only if endpoint capture fails |
| Phone Link ordinary-call audio | Unverified | No Phone Link-specific code/test | Execute real-call matrix before AI integration |
| Process-specific audio capture | Not implemented as capture | Sessions are enumerated for detection/peaks | Prototype Windows process loopback only if necessary |
| Echo cancellation | Reuse, tune | Sonora/WebRTC AEC3 and tests | Measure Phone Link/HFP echo and delay drift |
| Independent STT per side | Reuse | Provider/router and side swap logic | Configure language policy and error UI |
| Live Chinese translation | Partial | Text translation and multiple STT engines exist | Add Qwen speech-translation adapter or verified STT+translation chain |
| Qwen LiveTranslate | Missing | No Qwen provider found | Verify official API; implement WebSocket lifecycle/usage/reconnect |
| Bilingual reply suggestions | Partial | Streaming actions, prompts, transcript context exist | Add foreign-trade response schema and stale-generation policy |
| DeepSeek | Partial | OpenAI-compatible/custom provider can likely connect | Add tested preset/config without hard-coding; verify thinking controls |
| Provider management | Mostly reusable | Models, keys, custom endpoints, parameters, connection tests | Add fallback and daily/monthly budget policies |
| Customer workspaces | Mostly reusable | Workspace scoping, memory, history, library | Add customer fields, project stage, quotations, tasks |
| Knowledge base | Partial | PDF/DOCX/TXT/MD, FTS + embeddings, citations | Excel/CSV/JSON, structured exact facts, richer provenance |
| Workspace isolation | Reuse and extend | Scope and isolation tests exist | Add TradeCall cross-customer regression tests |
| Foreign-trade Skills | Missing | General scenarios/prompts are not directory Skills | Implement safe `SKILL.md` parser, registry, selector, editor |
| Structured terminology | Missing | No dedicated multilingual term model | Add schema, import/export, contextual correction |
| Call summary | Partial | Summary/action items/history exist | Add fact-vs-inference fields, commitments, follow-up drafts |
| Cost accounting | Partial | Token/latency call log exists | Audio minutes, price tables, call/day/month totals, budgets |
| Backup and migration | Partial/unclear | DB migrations and local paths exist | Versioned export/import ZIP with validation and secret exclusion |
| Chinese-first UI | Missing | Upstream UI is primarily English | Introduce i18n; Simplified Chinese default |
| Overlay and shortcuts | Reuse | Separate transparent always-on-top window | Adapt layout for bilingual subtitles/replies |
| Recording off by default | Needs runtime verification | Recording feature exists | Verify defaults, consent, retention and deletion |
| API key security | Reuse | Windows Credential Manager | Change credential namespace; audit every new provider |
| Telemetry policy | Mostly meets | No general analytics SDK found in pass | Preserve opt-out/no-telemetry; document update/model traffic |
| Installer | Reuse later | NSIS current-user installer | Rebrand, replace updater keys/endpoints, sign release |
| Real build on this PC | Blocked | Node 18, no Rust, proxy failure | Install Node 24 + Rust; restore registry access; rerun CI commands |
| Upstream commit provenance | Blocked | Imported ZIP has no `.git` | Fetch origin and match snapshot when network is restored |

## Priority order

1. Restore reproducible toolchain and build upstream unchanged.
2. Complete Phone Link real-call audio gate.
3. Stabilize audio adapter/diagnostics only where tests show a gap.
4. Prototype Qwen live translation independently of the reply engine.
5. Add customer schema, Skills, terminology, and DeepSeek business assistance in small vertical slices.


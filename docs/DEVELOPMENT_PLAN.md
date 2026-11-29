# TradeCall AI development plan

Date: 2026-11-29

## Stage 0 — Reproducible baseline

Deliverables:

- Install Node.js 24, stable Rust MSVC, CMake, and required Windows SDK/build tools.
- Restore npm/Cargo/Git network access.
- Fetch `origin/main`, identify the exact upstream snapshot SHA, and reconcile the local snapshot without discarding audit work.
- Run `npm ci`, frontend build/tests, ONNX staging, `cargo check`, Rust tests, and an unsigned local NSIS build.
- Produce machine-readable JavaScript and Rust license/security reports.

Exit criteria: all upstream CI-equivalent checks either pass or have a reproducible upstream issue recorded.

## Stage 1 — Phone Link audio proof

Deliverables:

- Instrumented device/session inspector and local audio test mode if the existing Settings device test is insufficient.
- Real ordinary-call test across the matrix in `PHONE_AUDIO_TEST.md`.
- Captured metrics for start/reconnect, gaps, echo, device changes, and 60-minute stability.
- Decision record: endpoint loopback reuse, process-loopback prototype, alternate routing, or external/SIP contingency.

Exit criteria: both sides are intelligible and correctly attributed, or a specific blocking mechanism is demonstrated with logs.

## Stage 2 — TradeCall domain shell

Deliverables:

- Product identifier/branding migration plan and data migration safeguards.
- Simplified Chinese i18n foundation.
- Customer/project schema layered onto existing workspaces.
- TradeCall live-call screen using existing capture/transcript data.

Exit criteria: local demo with two simulated channels and no cloud API can exercise the customer-scoped UI.

## Stage 3 — Live translation provider

Deliverables:

- Provider-neutral `SpeechTranslationProvider` contract.
- Qwen LiveTranslate adapter after official documentation verification.
- Interim/final correction, language detection/manual override, reconnect, cancellation, usage, and mock-server tests.
- Terminology hints where supported; preserved original text in all cases.

Exit criteria: scripted audio corpus produces measurable transcripts/translations; failures do not block capture.

## Stage 4 — Business-assist vertical slice

Deliverables:

- OpenAI-compatible DeepSeek preset with connection test and secure key reference.
- Semantic-turn trigger and stale-answer cancellation.
- Concise Chinese/English output schema with confirmation questions, warnings, and citations.
- First Skills: demand analysis, quotation safety, negotiation, and payment terms.

Exit criteria: scripted foreign-trade conversations pass safety and latency acceptance tests without invented commitments.

## Stage 5 — Knowledge, terminology, and customer history

Deliverables:

- Structured product/customer/quotation data and exact-value retrieval.
- Safe CSV/JSON/Excel import; richer document provenance.
- Multilingual terminology registry and import/export templates.
- Workspace isolation and prompt-injection regression suite.

Exit criteria: answers cite the correct customer/company sources and cross-customer leakage tests pass.

## Stage 6 — Summary, costs, backup, and release hardening

Deliverables:

- TradeCall call summary schema and follow-up drafts.
- Audio/token/call/day/month usage and budget enforcement.
- Versioned backup/export/import with secret exclusion.
- Restrictive CSP, updater replacement/disablement, dependency notices, signed installer process, user guide, and migration guide.

Exit criteria: release checklist, security review, 60-minute soak, restore-on-clean-PC test, and unsigned/signed artifact verification are complete.

## Working rules

- Each stage is a separate commit or short commit series.
- A failed gate blocks dependent stages but does not prevent isolated mock-based work.
- Provider models, endpoints, and pricing are configuration data verified against current official documentation during implementation.
- No paid API call is part of automated tests.


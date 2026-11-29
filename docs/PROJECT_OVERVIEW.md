# TradeCall AI project overview

TradeCall AI is a Windows 11 desktop assistant for human-led international trade calls. It captures the local microphone and the remote call audio routed through Microsoft Phone Link, shows low-latency source-language and Simplified Chinese subtitles, and provides evidence-aware bilingual reply suggestions. It does not place calls, speak for the user, or make commercial commitments automatically.

## Phase-one runtime

```text
Android SIM call -> Phone Link -> Windows audio endpoints
  -> separate microphone and output-loopback capture
  -> Qwen LiveTranslate realtime source transcript + Chinese translation
  -> bounded dialogue context
  -> customer workspace + exact/FTS retrieval + selected business Skills
  -> DeepSeek business analysis and Chinese/English reply suggestions
```

The fast translation path and the business-assistance path are independent. Translation must continue when DeepSeek, retrieval, or reply generation is unavailable.

## Reused NexQ foundation

- Tauri 2, Rust, React and TypeScript desktop application.
- Separate microphone and selected-output capture.
- Provider abstractions, streaming cancellation and transcript events.
- SQLite workspaces, local retrieval, citations, meeting history and summaries.
- Always-on-top overlay, global shortcuts and NSIS packaging.
- Windows Credential Manager for secrets.

## TradeCall-specific work

- Validate Phone Link ordinary-call routing on real Windows/Android hardware.
- Add a Qwen LiveTranslate WebSocket provider with two independent audio sessions.
- Add a tested DeepSeek preset and foreign-trade response contract.
- Add customer/project fields, structured terminology, editable Markdown/YAML Skills, exact-fact retrieval, fact/inference separation, cost budgets, Chinese-first UI and portable backup/restore.

## Non-negotiable product rules

- API keys are never committed or logged.
- Cloud calls require explicit user configuration and are off in automated tests.
- Customer workspaces are isolated by default.
- Prices, delivery dates, technical capabilities and commercial terms require traceable evidence or an explicit “needs confirmation” warning.
- Raw recording is off by default; the user controls capture and retention.
- AI output is advisory and cannot perform external actions automatically.

## Current gate

The upstream application builds and launches on the target PC. The next release decision depends on a real Phone Link call proving that the remote party is captured on the selected output loopback and the local user is captured on the microphone without role swapping, duplication, unacceptable echo or instability. Until that evidence exists, Phone Link compatibility remains unverified.

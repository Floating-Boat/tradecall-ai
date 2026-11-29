# TradeCall AI requirements

Status: audited draft for Phase 1  
Date: 2026-11-29

## 1. Product statement

TradeCall AI is a Windows desktop assistant for foreign-trade sales calls. An Android phone continues to use its SIM card and existing number. Windows Phone Link carries the call to the PC. The application captures both sides, shows live Simplified Chinese translation, tracks the full dialogue, and proposes concise bilingual replies for the human user to speak.

The product is not an autonomous calling agent and must not speak, send messages, make commitments, or execute external actions without the user.

## 2. Phase 1 scope

Phase 1 is limited to:

- importing and preserving the NexQ source snapshot;
- identifying licenses, dependencies, architecture, data paths, external services, and privacy behavior;
- reproducing the upstream build when a valid toolchain is present;
- determining how Windows system audio and microphone audio are captured and separated;
- creating an executable Phone Link ordinary-call test plan;
- documenting reuse, gaps, risks, and the gated development plan.

Large-scale UI redesign, Qwen/DeepSeek integration, CRM implementation, Skills, terminology management, and production packaging are explicitly deferred.

## 3. Functional requirements for the target product

### 3.1 Live call

- Select a customer workspace before or during a call.
- Capture the selected microphone and the Windows output carrying the remote caller as separate logical streams.
- Preserve role, timestamp, original transcript, translated text, final/interim status, and confidence where available.
- Detect or explicitly select the remote language; default output language is Simplified Chinese.
- Update subtitles independently of reply generation.
- Generate short Chinese and English reply suggestions from final or semantically stable utterances.
- Cancel or mark stale suggestions when the customer changes the question.
- Show audio level, device, network, provider, and error state.
- Allow pause and stop; stopping must close audio and provider sessions and stop billable traffic.

### 3.2 AI behavior

- Use a provider-neutral configuration containing base URL, key reference, model ID, timeout, output limit, temperature, thinking mode, and fallback.
- Prefer Qwen LiveTranslate for the first dedicated live speech-translation adapter and an OpenAI-compatible DeepSeek adapter for business analysis, subject to official API verification at implementation time.
- Never invent price, lead time, capacity, certification, technical performance, payment terms, or contract terms.
- Mark uncertainty and list facts that require confirmation.
- Keep low-latency subtitle processing separate from retrieval and LLM processing.

### 3.3 Knowledge and customer isolation

- Maintain separate customer workspaces with customer facts, files, meetings, decisions, quotations, and tasks.
- Default to strict isolation. Borrowing another workspace or General content must be visible and deliberate.
- Support local indexing of PDF, DOCX, TXT, and Markdown by reusing NexQ; add CSV, JSON, and Excel only after safe parsers and tests are selected.
- Prefer exact structured lookup for model numbers, materials, dimensions, quantities, and prices.
- Attach file/page/sheet/paragraph provenance to company-data answers where extraction supports it.

### 3.4 Skills and terminology

- Load business Skills from user-editable directories containing `SKILL.md` and optional references.
- Skills are declarative business rules; arbitrary local script execution is disabled by default.
- Select only relevant Skills for a request.
- Store multilingual terminology as structured records with synonyms, domain, preferred rendering, explanation, and enabled state.
- Avoid global string replacement; terminology correction must preserve original transcript and translation.

### 3.5 After-call and portability

- Generate a fact/inference-separated summary, confirmed and unconfirmed requirements, commitments, tasks, follow-up timing, and bilingual follow-up draft.
- Keep program binaries separate from business data.
- Export and validate a versioned ZIP backup. API keys are excluded by default.
- Restore into a new installation without requiring a development environment; device bindings and secrets are reconfigured locally.

## 4. Security, privacy, and consent

- Raw recording is off by default.
- The UI must clearly show capture state and provide immediate pause/stop.
- The user is reminded to obtain required consent for transcription and cloud processing.
- Secrets use OS secure storage and are excluded from logs and ordinary backups.
- Only the minimum relevant excerpts are sent to cloud providers.
- Customer data deletion and retention must be controllable and auditable.
- Documents and transcripts are untrusted prompt content.

## 5. Performance objectives (not yet validated)

- First Chinese subtitle: target 1-3 seconds.
- Simple reply suggestion: target 1-3 seconds.
- Knowledge-grounded reply: target 2-5 seconds.
- Continuous call: target at least 60 minutes.
- Record first interim, first final, suggestion latency, reconnect time, drops, CPU, memory, and P50/P95.

These are evaluation targets, not current capabilities.

## 6. Phase gates

1. **Build gate:** upstream frontend and Rust checks pass on the documented Windows toolchain.
2. **Audio gate:** a real Phone Link call produces intelligible remote and microphone streams with correct role separation.
3. **Stability gate:** reconnect, device switch, echo, and a 60-minute call are measured.
4. **Translation gate:** a provider prototype meets the agreed latency/accuracy test set without blocking capture.
5. **Business gate:** bilingual replies obey confirmation and citation rules on a representative scripted corpus.


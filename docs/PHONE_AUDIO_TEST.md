# Phone Link ordinary-call audio validation

Status: plan only; no real call has been tested  
Date: 2026-11-29

## 1. Decision to validate

Can an Android SIM call routed through Windows Phone Link be captured by NexQ's selected-output CPAL/WASAPI loopback while the user's microphone is captured separately, with stable role separation and acceptable latency?

NexQ already opens a loopback stream on a selected Windows output endpoint and a separate microphone stream. It does not contain a Phone Link-specific adapter or process-loopback capture. Success therefore depends on the real Windows/Bluetooth route.

## 2. Required setup

- Windows 11 PC with Bluetooth and Phone Link configured.
- Android phone paired for calls, using a test number/consenting participant.
- A headset is preferred for the first test; speakers are a separate echo scenario.
- TradeCall/NexQ build from the audited branch after the build gate passes.
- A non-sensitive test script and a stopwatch/metrics log.

Do not use a real customer call for initial validation. Do not enable cloud STT or paid APIs until raw channel capture is proven locally.

## 3. Preflight

1. Confirm Phone Link can place and receive an ordinary SIM call through the PC.
2. In Windows Volume Mixer, identify the Phone Link render endpoint and verify remote speech is audible.
3. In the app, select that output endpoint for `Them` and the intended microphone for `You`.
4. Use the built-in device tests to confirm levels before starting a meeting.
5. Record Windows version, Phone Link version, phone model/Android version, Bluetooth adapter/driver, input/output device IDs and formats.

## 4. Core test

The remote participant reads ten numbered English sentences containing dates, currency, units, and model-like codes. The local user reads ten different numbered Chinese sentences. Include alternating turns, overlap, two seconds of silence, and one 20-second continuous remote turn.

Observe and record:

- whether remote audio appears only on `Them`;
- whether local audio appears only on `You`;
- duplication, swapped roles, clipping, gaps, jitter, echo, feedback, and volume;
- first audio and transcript timestamps;
- interim/final behavior if local/offline STT is enabled;
- device/session state reported by the app.

A pass requires both channels to be intelligible and correctly attributed. Transcript accuracy is secondary in this gate.

## 5. Fault matrix

Run separate cases for:

- incoming and outgoing calls;
- headset and speaker output;
- Phone Link window foreground/background/minimized;
- default output versus explicitly selected output;
- Bluetooth off/on and phone disconnect/reconnect;
- output device switch during a call;
- microphone switch during a call;
- network interruption where applicable;
- two consecutive calls and a 60-minute call;
- Windows sleep/wake between calls.

For each case record recovery time and whether manual restart is required.

## 6. Diagnostic branches

### Remote audio is audible but loopback is silent

- Confirm the exact render endpoint using Volume Mixer and CPAL device enumeration.
- Test endpoint-exclusive/shared mode conflicts and format changes.
- Run a minimal loopback capture utility against that endpoint.
- Inspect whether Phone Link uses a communications/virtual endpoint not exposed normally.
- Only then prototype Windows process-loopback capture using the Phone Link process/session.

### Both voices are mixed into one stream

- Verify Windows communications routing and whether Phone Link returns microphone sidetone into the render endpoint.
- Test headset mode and echo cancellation.
- Determine whether role separation is possible by routing, not by speaker diarization assumptions.

### Bluetooth HFP degrades or reroutes audio

- Record endpoint changes and sample formats before/after call connection.
- Verify capture supervisor recovery.
- If Windows/Phone Link cannot expose a stable route, document the limit before considering hardware bridge or SIP alternatives.

## 7. Evidence template

```text
Test ID:
Date/time:
Windows / Phone Link / Android versions:
Call direction:
Input device:
Output device:
Headset or speakers:
Expected:
Observed:
Remote/local channel result:
Start/reconnect latency:
Drops/echo/duplication:
Logs/metrics path:
PASS / FAIL / BLOCKED:
Follow-up:
```

## 8. Current result

**PASS — basic routing gate, user-observed 2026-11-30.** Phone Link successfully connected the Android ordinary mobile call to the PC. TradeCall received the selected microphone and remote-output channels, and the user reported no problem during the basic check. This validates endpoint loopback as the Phase 2 starting point; process-specific loopback is not currently required.

The extended matrix (incoming versus outgoing, device switching, reconnect, speaker echo and a 60-minute call) is still pending and must be completed before a production release. The current result does not claim measured latency, long-duration stability or compatibility with every Bluetooth route.


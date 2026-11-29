import type { AudioSessionInfo } from "../lib/types";

const PHONE_LINK_MARKERS = [
  "phoneexperiencehost",
  "yourphone",
  "phone link",
  "crossdevice",
  "手机连接",
];

export interface PhoneLinkGateResult {
  activeSession: AudioSessionInfo | null;
  sessionDetected: boolean;
  outputMatched: boolean;
  microphoneSignal: boolean;
  remoteSignal: boolean;
  readyForManualCallTest: boolean;
}

export function isPhoneLinkSession(session: AudioSessionInfo): boolean {
  const haystack = `${session.process_name} ${session.display_name}`.toLocaleLowerCase();
  return PHONE_LINK_MARKERS.some((marker) => haystack.includes(marker));
}

export function evaluatePhoneLinkGate(
  sessions: AudioSessionInfo[],
  selectedOutputName: string | null,
  microphoneLevel: number,
  remoteLevel: number,
): PhoneLinkGateResult {
  const activeSession = sessions.find((session) => session.is_active && isPhoneLinkSession(session)) ?? null;
  const sessionDetected = activeSession !== null;
  const outputMatched = !!activeSession && !!selectedOutputName && activeSession.device_name === selectedOutputName;
  const microphoneSignal = microphoneLevel > 0.005;
  const remoteSignal = remoteLevel > 0.005;

  return {
    activeSession,
    sessionDetected,
    outputMatched,
    microphoneSignal,
    remoteSignal,
    readyForManualCallTest: sessionDetected && outputMatched && microphoneSignal && remoteSignal,
  };
}

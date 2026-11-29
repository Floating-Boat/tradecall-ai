import { describe, expect, it } from "vitest";
import type { AudioSessionInfo } from "../lib/types";
import { evaluatePhoneLinkGate, isPhoneLinkSession } from "./phoneLinkGate";

const session = (overrides: Partial<AudioSessionInfo> = {}): AudioSessionInfo => ({
  pid: 42,
  process_name: "PhoneExperienceHost.exe",
  display_name: "Phone Link",
  device_name: "Headphones",
  is_active: true,
  ...overrides,
});

describe("Phone Link audio gate", () => {
  it("recognizes current and legacy Phone Link process names", () => {
    expect(isPhoneLinkSession(session())).toBe(true);
    expect(isPhoneLinkSession(session({ process_name: "YourPhone.exe", display_name: "" }))).toBe(true);
    expect(isPhoneLinkSession(session({ process_name: "music.exe", display_name: "Player" }))).toBe(false);
  });

  it("is ready only when the active session uses the selected output and both sides have signal", () => {
    expect(evaluatePhoneLinkGate([session()], "Headphones", 0.1, 0.2).readyForManualCallTest).toBe(true);
    expect(evaluatePhoneLinkGate([session()], "Speakers", 0.1, 0.2).readyForManualCallTest).toBe(false);
    expect(evaluatePhoneLinkGate([session()], "Headphones", 0.1, 0).readyForManualCallTest).toBe(false);
  });

  it("ignores inactive Phone Link sessions", () => {
    const result = evaluatePhoneLinkGate([session({ is_active: false })], "Headphones", 0.1, 0.2);
    expect(result.sessionDetected).toBe(false);
  });
});

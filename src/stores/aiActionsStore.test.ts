import { beforeEach, describe, expect, it, vi } from "vitest";

const disk = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@tauri-apps/plugin-store", () => ({
  load: async () => ({ get: async () => disk.saved, set: async () => {} }),
}));
vi.mock("../lib/ipc", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/ipc")>()),
  updateActionConfigs: vi.fn(() => Promise.resolve()),
  setCustomInstructions: vi.fn(() => Promise.resolve()),
}));

import { useAIActionsStore } from "./aiActionsStore";

describe("a new install", () => {
  it("detects questions, and leaves answering them to you", () => {
    expect(useAIActionsStore.getState().configs.globalDefaults).toMatchObject({
      questionDetection: true,
      autoTrigger: false,
    });
  });
});

describe("loadConfigs with saved settings", () => {
  beforeEach(() => {
    // The shape versions before Question Detection saved.
    disk.saved = {
      actions: {},
      globalDefaults: { autoTrigger: false, ragTopK: 9, temperature: 0.7, transcriptWindowSeconds: 120 },
    };
  });

  it("turns on a setting that didn't exist when they were saved", async () => {
    await useAIActionsStore.getState().loadConfigs();
    expect(useAIActionsStore.getState().configs.globalDefaults.questionDetection).toBe(true);
  });

  it("keeps what was saved", async () => {
    await useAIActionsStore.getState().loadConfigs();
    expect(useAIActionsStore.getState().configs.globalDefaults).toMatchObject({
      autoTrigger: false,
      ragTopK: 9,
      temperature: 0.7,
      transcriptWindowSeconds: 120,
    });
  });

  it("keeps Auto-Answer on when it was saved on", async () => {
    disk.saved = { actions: {}, globalDefaults: { autoTrigger: true } };
    await useAIActionsStore.getState().loadConfigs();
    expect(useAIActionsStore.getState().configs.globalDefaults.autoTrigger).toBe(true);
  });

  it("keeps Question Detection off when it was saved off", async () => {
    disk.saved = { actions: {}, globalDefaults: { questionDetection: false, autoTrigger: false } };
    await useAIActionsStore.getState().loadConfigs();
    expect(useAIActionsStore.getState().configs.globalDefaults.questionDetection).toBe(false);
  });

  it("upgrades an untouched reply prompt to auto-detect the source language and translate to Chinese", async () => {
    const saved = structuredClone(useAIActionsStore.getState().configs);
    saved.actions.WhatToSay.systemPrompt = "old built-in prompt";
    saved.actions.WhatToSay.isDefaultPrompt = true;
    disk.saved = saved;

    await useAIActionsStore.getState().loadConfigs();
    const prompt = useAIActionsStore.getState().configs.actions.WhatToSay.systemPrompt;
    expect(prompt).toContain("Detect the language");
    expect(prompt).toContain("对方语言（<detected language name>）：");
    expect(prompt).toContain("中文：");
  });

  it("preserves a user-customized reply prompt", async () => {
    const saved = structuredClone(useAIActionsStore.getState().configs);
    saved.actions.WhatToSay.systemPrompt = "MY CUSTOM REPLY RULE";
    saved.actions.WhatToSay.isDefaultPrompt = false;
    disk.saved = saved;

    await useAIActionsStore.getState().loadConfigs();
    expect(useAIActionsStore.getState().configs.actions.WhatToSay.systemPrompt)
      .toBe("MY CUSTOM REPLY RULE");
  });
});

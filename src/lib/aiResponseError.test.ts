import { describe, expect, it } from "vitest";
import { aiResponseError } from "./aiResponseError";

describe("aiResponseError", () => {
  it("explains the missing-model failure returned by Tauri as a string", () => {
    expect(aiResponseError("No active model selected")).toContain("尚未选择 AI 模型");
  });

  it("keeps an actionable backend message that has no special translation", () => {
    expect(aiResponseError("Connection timed out")).toBe("Connection timed out");
  });
});

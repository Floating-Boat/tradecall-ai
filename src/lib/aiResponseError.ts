import { plainError } from "./plainError";

/** Turn backend/Tauri failures into useful Chinese UI messages without hiding details. */
export function aiResponseError(error: unknown): string {
  const message = plainError(error, "无法生成 AI 回复，请重试。");
  if (/no active model selected/i.test(message)) {
    return "尚未选择 AI 模型。请在“设置 → AI 模型”中选择模型后重试。";
  }
  if (/401|403|unauthori[sz]ed|authentication|invalid api key/i.test(message)) {
    return "DeepSeek 身份验证失败，请检查 API Key 后重试。";
  }
  if (/402|insufficient balance|balance.*insufficient|quota/i.test(message)) {
    return "DeepSeek 账户余额或额度不足，请充值或检查额度后重试。";
  }
  if (/429|rate.?limit|too many requests/i.test(message)) {
    return "DeepSeek 请求过于频繁，请稍后重试。";
  }
  return message;
}

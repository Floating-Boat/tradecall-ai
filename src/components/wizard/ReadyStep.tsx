import {
  Mic,
  Keyboard,
  Rocket,
  ArrowRight,
  FileText,
  CheckCircle,
  Volume2,
  Globe,
} from "lucide-react";
import { useConfigStore } from "../../stores/configStore";
import { RESERVED_SHORTCUTS, formatShortcut } from "../../lib/shortcutLabel";

interface ReadyStepProps {
  onStartMeeting: () => void;
  onGoToLauncher: () => void;
  onOpenContext: () => void;
}

function useShortcuts() {
  const hotkeys = useConfigStore((s) => s.hotkeys);
  const assistShortcut = useConfigStore((s) => s.assistShortcut);
  return [
    { keys: hotkeys.mode_assist, action: "触发 AI 助手", context: "通话中" },
    { keys: formatShortcut(assistShortcut), action: "从任意应用调用助手", context: "通话中" },
    { keys: formatShortcut("CmdOrCtrl+M"), action: "开始 / 结束通话", context: "全局" },
    { keys: formatShortcut("CmdOrCtrl+B"), action: RESERVED_SHORTCUTS["CmdOrCtrl+B"], context: "全局" },
    { keys: hotkeys.mode_say, action: "回复建议", context: "通话中" },
    { keys: hotkeys.mode_shorten, action: "缩短表达", context: "通话中" },
    { keys: hotkeys.mode_followup, action: "跟进问题", context: "通话中" },
    { keys: hotkeys.mode_recap, action: "通话回顾", context: "通话中" },
    { keys: hotkeys.mode_ask, action: "向 AI 提问", context: "通话中" },
    { keys: formatShortcut("CmdOrCtrl+,"), action: "打开设置", context: "全局" },
  ];
}

export function ReadyStep({
  onStartMeeting,
  onGoToLauncher,
  onOpenContext,
}: ReadyStepProps) {
  const SHORTCUTS = useShortcuts();
  const meetingAudioConfig = useConfigStore((s) => s.meetingAudioConfig);

  return (
    <div className="flex flex-col items-center">
      {/* Success header */}
      <div className="mb-8 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10">
          <CheckCircle className="h-8 w-8 text-success" />
        </div>
        <h2 className="text-2xl font-semibold text-foreground">
          设置完成
        </h2>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          TradeCall AI 已可以开始辅助您的外贸通话。
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          使用转写或录音前，请确认符合当地法律并告知通话参与者。
        </p>
      </div>

      <div className="w-full max-w-lg space-y-6">
        {/* Configured Parties Summary */}
        {meetingAudioConfig && (
          <div className="rounded-xl border border-border/40 bg-secondary/20 p-4 space-y-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              音频配置
            </p>
            <div className="flex items-center gap-2 text-xs">
              <Mic className="h-3.5 w-3.5 text-primary" />
              <span className="font-medium text-foreground">我方：</span>
              <span className="text-muted-foreground">
                {meetingAudioConfig.you.stt_provider === "web_speech"
                  ? "Web Speech API"
                  : meetingAudioConfig.you.stt_provider.replace("_", " ")}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Volume2 className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="font-medium text-foreground">对方：</span>
              <span className="text-muted-foreground">
                {meetingAudioConfig.them.stt_provider === "web_speech"
                  ? "Web Speech API"
                  : meetingAudioConfig.them.stt_provider.replace("_", " ")}
              </span>
            </div>
          </div>
        )}

        {/* Keyboard Shortcuts Reference */}
        <div className="rounded-xl border border-border/40 bg-secondary/20 overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-border/20 px-5 py-3">
            <Keyboard className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-semibold text-foreground">
              快捷键
            </p>
          </div>
          <div className="max-h-52 overflow-y-auto p-1.5">
            <table className="w-full">
              <tbody>
                {SHORTCUTS.map((s) => (
                  <tr
                    key={s.action}
                    className="group border-b border-border/20 last:border-0"
                  >
                    <td className="px-3 py-1.5">
                      <kbd className="inline-flex items-center rounded border border-border/50 bg-background px-1.5 py-0.5 font-mono text-xs text-foreground">
                        {s.keys}
                      </kbd>
                    </td>
                    <td className="px-2 py-1.5 text-xs text-foreground">
                      {s.action}
                    </td>
                    <td className="px-3 py-1.5 text-right text-meta text-muted-foreground/60">
                      {s.context}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {/* Primary: Start Meeting */}
          <button
            onClick={onStartMeeting}
            className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground shadow-md shadow-primary/10 transition-all duration-200 hover:shadow-lg hover:shadow-primary/20"
          >
            <Mic className="h-5 w-5" />
            开始通话
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>

          {/* Secondary: Go to Launcher */}
          <button
            onClick={onGoToLauncher}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-border/40 bg-secondary/20 px-6 py-3.5 text-sm font-semibold text-foreground transition-all duration-200 hover:bg-secondary/40"
          >
            <Rocket className="h-4 w-4 text-muted-foreground" />
            返回主页
          </button>
        </div>

        {/* Upload Resume Link */}
        <div className="text-center">
          <button
            onClick={onOpenContext}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            <FileText className="h-3.5 w-3.5" />
            添加企业资料以便后续生成更个性化的回复
          </button>
        </div>
      </div>
    </div>
  );
}

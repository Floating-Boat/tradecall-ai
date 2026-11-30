import { useState, useEffect, useCallback } from "react";
import { useConfigStore } from "../../stores/configStore";
import { useAgentStore } from "../../stores/agentStore";
import { showToast } from "../../stores/toastStore";
import {
  listModels,
  storeApiKey,
  testLLMConnection,
  openCliLoginTerminal,
} from "../../lib/ipc";
import {
  CODEX_API_KEY_NOTE,
  apiBilledNoteFor,
  isApiBilled,
  isApiKeyLogin,
  isOutdated,
  outdatedLine,
  outdatedNote,
} from "../../lib/agentUsage";
import { CLI_AGENTS, cliAgentInfo, isCliAgent } from "../../lib/cliAgents";
import { ProviderLogo } from "../icons/ProviderLogos";
import type { LLMProviderType, ModelInfo } from "../../lib/types";
import {
  Server,
  Cloud,
  CheckCircle,
  XCircle,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  Zap,
  Brain,
  RefreshCw,
  Terminal,
} from "lucide-react";

interface LLMSetupStepProps {
  ollamaRunning: boolean;
  ollamaModels: string[];
  lmStudioRunning: boolean;
  lmStudioModels: string[];
}

type ConnectionStatus = "idle" | "testing" | "success" | "error";

interface ProviderCard {
  type: LLMProviderType;
  label: string;
  description: string;
  icon: React.ReactNode;
  recommended?: boolean;
  requiresKey: boolean;
}

const CLOUD_PROVIDERS: ProviderCard[] = [
  {
    type: "deepseek",
    label: "DeepSeek",
    description: "实时生成通话回复建议",
    icon: <Sparkles className="h-5 w-5" />,
    recommended: true,
    requiresKey: true,
  },
  {
    type: "anthropic",
    label: "Anthropic",
    description: "Claude Sonnet, Opus, Haiku",
    icon: <Brain className="h-5 w-5" />,
    requiresKey: true,
  },
  {
    type: "openai",
    label: "OpenAI",
    description: "GPT-4o, GPT-4, etc.",
    icon: <Sparkles className="h-5 w-5" />,
    requiresKey: true,
  },
  {
    type: "groq",
    label: "Groq",
    description: "Ultra-fast inference",
    icon: <Zap className="h-5 w-5" />,
    requiresKey: true,
  },
];

export function LLMSetupStep({
  ollamaRunning,
  ollamaModels,
  lmStudioRunning,
  lmStudioModels,
}: LLMSetupStepProps) {
  const llmProvider = useConfigStore((s) => s.llmProvider);
  const llmModel = useConfigStore((s) => s.llmModel);
  const activateLLMProvider = useConfigStore((s) => s.activateLLMProvider);

  const hasLocalLLM = ollamaRunning || lmStudioRunning;

  // Subscription CLIs on this PC (Claude Code, Antigravity, Codex): offered as providers once detected.
  const agentStatuses = useAgentStore((s) => s.statuses);
  const agentChecking = useAgentStore((s) => s.checking);
  const refreshAgentStatus = useAgentStore((s) => s.refreshStatus);
  useEffect(() => {
    for (const { id } of CLI_AGENTS) void refreshAgentStatus(id, { refresh: true });
  }, [refreshAgentStatus]);
  const installedAgents = CLI_AGENTS.filter((a) => !!agentStatuses[a.id]?.installed);

  const [selectedProvider, setSelectedProvider] = useState<LLMProviderType>(
    hasLocalLLM
      ? ollamaRunning
        ? "ollama"
        : "lm_studio"
      : "anthropic"
  );
  const [selectedModel, setSelectedModel] = useState(llmModel || "");
  const [apiKey, setApiKeyValue] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("idle");
  const [connectionMessage, setConnectionMessage] = useState("");
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);

  // Auto-load models for local providers
  useEffect(() => {
    if (selectedProvider === "ollama" && ollamaRunning) {
      handleLoadModels();
    } else if (selectedProvider === "lm_studio" && lmStudioRunning) {
      handleLoadModels();
    }
  }, [selectedProvider]); // eslint-disable-line react-hooks/exhaustive-deps

  const requiresApiKey = ["openai", "deepseek", "anthropic", "groq", "gemini", "openrouter"].includes(
    selectedProvider
  );
  const isCliProvider = isCliAgent(selectedProvider);
  const agent = isCliAgent(selectedProvider) ? cliAgentInfo(selectedProvider) : null;
  const agentStatus = isCliAgent(selectedProvider) ? agentStatuses[selectedProvider] : undefined;
  // A Claude that is too old can't start, whatever its login says.
  const agentOutdated = isOutdated(agentStatus);
  const agentLoggedIn = !!agentStatus?.auth?.logged_in && !agentOutdated;
  const agentChecked = isCliAgent(selectedProvider) && !!agentChecking[selectedProvider];

  // A CLI agent has no model to pick (Fast / Deep come from its settings); the
  // backend still needs one, so the Fast model fills the slot.
  async function handleUseAgent() {
    if (!isCliAgent(selectedProvider)) return;
    try {
      await activateLLMProvider(selectedProvider);
    } catch (err) {
      setConnectionStatus("error");
      setConnectionMessage(err instanceof Error ? err.message : `无法切换到 ${cliAgentInfo(selectedProvider).name}`);
    }
  }

  const buildProviderConfig = useCallback(() => {
    const config: Record<string, unknown> = {
      provider_type: selectedProvider,
    };
    if (apiKey) config.api_key = apiKey;
    return JSON.stringify(config);
  }, [selectedProvider, apiKey]);

  async function handleProviderSelect(provider: LLMProviderType) {
    setSelectedProvider(provider);
    setSelectedModel("");
    setModels([]);
    setConnectionStatus("idle");
    setConnectionMessage("");
  }

  async function handleLoadModels() {
    setModelsLoading(true);
    setModels([]);
    try {
      if (apiKey) {
        await storeApiKey(selectedProvider, apiKey).catch(() => {});
      }
      const configJson = buildProviderConfig();
      const modelList = await listModels(configJson);
      setModels(modelList);
    } catch (err) {
      console.warn("[LLMSetupStep] Failed to load models:", err);
    } finally {
      setModelsLoading(false);
    }
  }

  async function handleTestConnection() {
    setConnectionStatus("testing");
    setConnectionMessage("");
    try {
      if (apiKey) {
        await storeApiKey(selectedProvider, apiKey).catch(() => {});
      }
      const configJson = buildProviderConfig();
      const success = await testLLMConnection(configJson);
      if (success) {
        setConnectionStatus("success");
        setConnectionMessage("连接成功");
      } else {
        setConnectionStatus("error");
        setConnectionMessage("连接失败");
      }
    } catch (err) {
      setConnectionStatus("error");
      setConnectionMessage(
        err instanceof Error ? err.message : "连接失败"
      );
    }
  }

  async function handleModelSelect(modelId: string) {
    setSelectedModel(modelId);
    try {
      // Choosing a model is the explicit confirm: activate the provider now.
      await activateLLMProvider(selectedProvider, { model: modelId, providerConfig: buildProviderConfig() });
    } catch (err) {
      setConnectionStatus("error");
      setConnectionMessage(err instanceof Error ? err.message : "无法切换 AI 服务");
    }
  }

  async function handleSaveApiKey() {
    if (!apiKey) return;
    try {
      await storeApiKey(selectedProvider, apiKey);
    } catch {
      // Silently handle
    }
  }

  return (
    <div className="flex flex-col items-center">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 shadow-md shadow-primary/10">
          <Brain className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">AI 模型设置</h2>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          选择用于生成实时回复建议的 AI 模型。
        </p>
      </div>

      <div className="w-full max-w-lg space-y-6">
        {/* Local LLM Detection Banner */}
        {hasLocalLLM && (
          <div className="rounded-xl border border-success/20 bg-success/5 px-5 py-4">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-success" />
              <p className="text-sm font-medium text-success">
                已检测到本地大模型
              </p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {ollamaRunning &&
                `Ollama 正在运行，可用模型 ${ollamaModels.length} 个。`}
              {lmStudioRunning &&
                `LM Studio 正在运行，可用模型 ${lmStudioModels.length} 个。`}
              数据保留在本机。
            </p>
          </div>
        )}

        {/* Local Provider Cards */}
        {hasLocalLLM && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              本地模型服务
            </p>
            <div className="grid gap-2">
              {ollamaRunning && (
                <ProviderButton
                  label="Ollama"
                  description={`可用模型 ${ollamaModels.length} 个`}
                  icon={<Server className="h-5 w-5" />}
                  selected={selectedProvider === "ollama"}
                  recommended
                  onClick={() => handleProviderSelect("ollama")}
                />
              )}
              {lmStudioRunning && (
                <ProviderButton
                  label="LM Studio"
                  description={`可用模型 ${lmStudioModels.length} 个`}
                  icon={<Server className="h-5 w-5" />}
                  selected={selectedProvider === "lm_studio"}
                  onClick={() => handleProviderSelect("lm_studio")}
                />
              )}
            </div>
          </div>
        )}

        {/* Subscription (local CLI): the agents found on this PC */}
        {installedAgents.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              订阅账号 <span className="ml-1 normal-case tracking-normal text-warning">测试版</span>
            </p>
            {installedAgents.map((a) => {
              const st = agentStatuses[a.id];
              return (
                <ProviderButton
                  key={a.id}
                  label={a.name}
                  description={
                    isOutdated(st)
                      ? `${outdatedLine(st)}: update it to use it`
                      : st?.auth?.logged_in
                        ? `Your ${a.name} login${st.auth.email ? ` (${st.auth.email})` : ""}`
                        : `${a.id === "claude_cli" ? "Claude Code" : a.name} found — log in to use it`
                  }
                  icon={<ProviderLogo id={a.logo} className="h-5 w-5" />}
                  selected={selectedProvider === a.id}
                  onClick={() => handleProviderSelect(a.id)}
                />
              );
            })}
          </div>
        )}

        {agent && (
          <div className="space-y-3 rounded-xl border border-border/30 bg-secondary/20 px-5 py-4">
            <p className="text-xs text-muted-foreground">
              使用本机已有的 {agent.name} 登录信息，TradeCall AI 不会读取您的凭据。
            </p>
            {agentOutdated && (
              <p className="text-xs font-medium text-warning">
                {outdatedLine(agentStatus)}. {outdatedNote(agentStatus)}
              </p>
            )}
            {isApiBilled(agentStatus) && !agentOutdated && (
              <p className="text-xs font-medium text-warning">{apiBilledNoteFor(agent.name)}</p>
            )}
            {isApiKeyLogin(agentStatus) && (
              <p className="text-xs font-medium text-warning">{CODEX_API_KEY_NOTE}</p>
            )}
            {agentLoggedIn ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleUseAgent}
                  className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                >
                  <CheckCircle className="h-3.5 w-3.5" />
                  使用 {agent.name}
                </button>
                {llmProvider === agent.id && (
                  <span className="flex items-center gap-1 text-xs text-success">
                    <CheckCircle className="h-3 w-3" />
                    当前 AI 服务：{agent.name}
                  </span>
                )}
                {connectionStatus === "error" && (
                  <span className="flex items-center gap-1 text-xs text-destructive">
                    <XCircle className="h-3 w-3" />
                    {connectionMessage}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                {!agentOutdated && (
                  <button
                    onClick={() =>
                      openCliLoginTerminal(agent.id).catch((e) =>
                        showToast(`Couldn't open a terminal: ${e instanceof Error ? e.message : String(e)}`, "error")
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-border/40 bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    打开终端登录
                  </button>
                )}
                <button
                  onClick={() => refreshAgentStatus(agent.id, { refresh: true })}
                  disabled={agentChecked}
                  className="inline-flex items-center gap-2 rounded-xl border border-border/40 bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {agentChecked ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                  重新检查
                </button>
              </div>
            )}
          </div>
        )}

        {/* Cloud Provider Cards */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            云端 AI 服务
          </p>
          <div className="grid gap-2">
            {CLOUD_PROVIDERS.map((p) => (
              <ProviderButton
                key={p.type}
                label={p.label}
                description={p.description}
                icon={p.icon}
                selected={selectedProvider === p.type}
                recommended={!hasLocalLLM && p.recommended}
                onClick={() => handleProviderSelect(p.type)}
              />
            ))}
          </div>
        </div>

        {/* API Key Input */}
        {requiresApiKey && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              API 密钥
            </label>
            <div className="relative">
              <input
                type={showApiKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKeyValue(e.target.value)}
                onBlur={handleSaveApiKey}
                placeholder={`请输入 ${selectedProvider === "deepseek" ? "DeepSeek" : selectedProvider === "anthropic" ? "Anthropic" : selectedProvider === "openai" ? "OpenAI" : "Groq"} API 密钥`}
                aria-label="API 密钥"
                className="w-full rounded-xl border border-border/40 bg-background px-4 py-3 pr-11 text-sm text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
              />
              <button
                onClick={() => setShowApiKey(!showApiKey)}
                aria-label={showApiKey ? "隐藏 API 密钥" : "显示 API 密钥"}
                aria-pressed={showApiKey}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              >
                {showApiKey ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              密钥将安全保存在 Windows 凭据管理器中
            </p>
          </div>
        )}

        {/* Test Connection & Load Models */}
        {!isCliProvider && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleTestConnection}
              disabled={
                connectionStatus === "testing" ||
                (requiresApiKey && !apiKey)
              }
              className="inline-flex items-center gap-2 rounded-xl border border-border/40 bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {connectionStatus === "testing" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle className="h-3.5 w-3.5" />
              )}
              测试连接
            </button>
            <button
              onClick={handleLoadModels}
              disabled={modelsLoading || (requiresApiKey && !apiKey)}
              className="inline-flex items-center gap-2 rounded-xl border border-border/40 bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {modelsLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              加载模型
            </button>
            {connectionStatus === "success" && (
              <span className="flex items-center gap-1 text-xs text-success">
                <CheckCircle className="h-3 w-3" />
                {connectionMessage}
              </span>
            )}
            {connectionStatus === "error" && (
              <span className="flex items-center gap-1 text-xs text-destructive">
                <XCircle className="h-3 w-3" />
                {connectionMessage}
              </span>
            )}
          </div>
        )}

        {/* Model Selection */}
        {!isCliProvider && models.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              选择模型
            </label>
            <select
              value={selectedModel}
              onChange={(e) => handleModelSelect(e.target.value)}
              className="w-full rounded-xl border border-border/40 bg-background px-4 py-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20"
            >
              <option value="">请选择模型…</option>
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {m.context_window
                    ? ` (${Math.round(m.context_window / 1000)}K ctx)`
                    : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Recommendation */}
        <div className="rounded-xl border border-border/20 bg-secondary/20 px-5 py-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            <span className="font-medium text-foreground">提示：</span>
            {hasLocalLLM
              ? "如需更强的隐私保护和更低延迟，可使用已安装的本地模型。"
              : "当前建议使用 DeepSeek 生成实时回复；如需完全离线，可稍后安装 Ollama。"}
          </p>
        </div>
      </div>
    </div>
  );
}

function ProviderButton({
  label,
  description,
  icon,
  selected,
  recommended,
  onClick,
}: {
  label: string;
  description: string;
  icon: React.ReactNode;
  selected: boolean;
  recommended?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex items-center gap-4 rounded-xl border px-5 py-4 text-left transition-all duration-150 ${
        selected
          ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm"
          : "border-border/40 hover:border-border/60 hover:bg-accent/20"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          selected
            ? "bg-primary/10 text-primary"
            : "bg-secondary/40 text-muted-foreground"
        }`}
      >
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {recommended && (
        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-meta font-medium text-primary">
          Recommended
        </span>
      )}
      {selected && (
        <CheckCircle className="h-4 w-4 shrink-0 text-primary" />
      )}
    </button>
  );
}

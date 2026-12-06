# DealLingo

DealLingo 是一款面向外贸业务的 Windows 桌面通话助手，用于实时获取双方音频、生成中文翻译，并根据通话上下文给出中英文对照的回复建议。

> 当前项目处于开发与个人验证阶段，不建议直接用于生产环境。使用录音、转写或 AI 辅助前，请确认已获得通话参与者同意并符合当地法律及平台规则。

## 当前能力

- 分离采集麦克风与系统音频，支持 Windows 手机连接通话场景。
- 使用阿里云实时语音翻译服务，将自动识别的对方语言翻译为中文。
- 使用 DeepSeek 生成简洁、可直接表达的双语回复建议。
- 支持工作区、历史通话、摘要、提示词、快捷键和悬浮层。
- 为本地知识库检索预留扩展位置；该模块尚未完成。
- API Key 使用系统凭据存储，不应写入源码或提交到 Git。

## 开发环境

- Windows 10/11
- Node.js 24
- Rust stable（MSVC 工具链）
- LLVM/Clang（构建 whisper-rs 时需要）
- Microsoft Visual Studio Build Tools

## 本地运行

```powershell
git clone https://github.com/Floating-Boat/tradecall-ai.git
cd tradecall-ai
npm install
npm run tauri dev
```

如果 Node.js 安装在自定义目录，可先在当前 PowerShell 会话中加入 PATH：

```powershell
$env:Path = "D:\Node 24;$env:Path"
```

## 构建安装包

```powershell
npm run tauri build
```

构建结果通常位于 `src-tauri\target\release\bundle\`。

## 配置说明

首次启动后，在设置中配置：

1. DeepSeek API Key 与回复建议模型。
2. 阿里云实时语音翻译服务的 Endpoint、Token/Key 和模型。
3. 麦克风与电脑播放设备。
4. 对方语音自动识别，目标翻译语言设为中文。

请勿把真实 Token、API Key、录音或客户资料提交到仓库。

## 项目文档

- [项目概览](docs/PROJECT_OVERVIEW.md)
- [开发计划](docs/DEVELOPMENT_PLAN.md)
- [架构说明](docs/ARCHITECTURE.md)
- [测试计划](docs/TEST_PLAN.md)
- [开发进度](docs/PROGRESS.md)
- [安全说明](docs/SECURITY.md)

## 开源基础与许可

DealLingo 基于开源项目 [NexQ](https://github.com/naxhq/NexQ) 二次开发，并保留其 MIT 许可、版权声明和上游归属。项目代码继续按照仓库中的 [LICENSE](LICENSE) 发布。

为兼容现有设置和系统凭据，部分内部包名、应用标识、数据目录及凭据命名仍保留 NexQ 字样；这些不是当前产品的界面品牌。

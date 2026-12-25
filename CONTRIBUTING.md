[简体中文](CONTRIBUTING.md) · [English](CONTRIBUTING.en.md)

# 参与贡献 (Contributing Guide)

感谢你对 **KeyMouseRank（键鼠趣味榜）** 的兴趣！无论是报告缺陷、完善跨平台文档、改进界面交互还是提交端云新特性，我们都非常欢迎。

---

## 贡献前的核心准则

在修改代码或文档前，请务必阅读项目约束 [`AGENTS.md`](AGENTS.md) 与 [安全及隐私政策](SECURITY.md)。以下几条红线适用于所有客户端与服务端改动：

1. **绝不越界的隐私边界**
   - 不保存或上传原始按键序列、逐次事件时间或光标轨迹。应用统计默认关闭。应用标识、排除规则、授权和按日汇总仅在本机加密保存，逐键统计需逐款同意，快捷键和时长另行授权。历史保留至手动清理。应用数据和任务记录不上传，不进入好友榜、同步、导出或分享卡。
   - macOS 端须保持只读事件监听（`.listenOnly`），并在 `IsSecureEventInputEnabled()` 为真时静默跳过按键。
   - Windows 端须保持在锁屏 / 睡眠等会话不可用状态下暂停采集，且不记录原始坐标轨迹。
2. **双端协同对齐原则**
   - 若改动涉及**统计口径、键名映射（`VK_*` 与 `Activity.swift`）、备份格式（v2）、或好友榜 `/v1/*` 协议**，请尽量同步适配 **macOS（`App/`）**、**Windows（`Windows/`）** 与 **服务端（`Server/server.py`）**，或在 PR 中明确说明平台覆盖范围。
3. **好友榜分级共享与即时撤回**
   - 默认只上传日期、总按键与光标逻辑距离；挑战统计与设备平台标识必须为可选项，关闭对应开关后须立即撤回服务端记录。
4. **回环安全与时间口径**
   - `Server/server.py` 默认仅监听 `127.0.0.1`。
   - 跨日划分、挑战统计与历史回看均以 **北京时间（`Asia/Shanghai`，UTC+8）** 为准。

---

## 开发环境与本地验证

提交 Pull Request 前，请按你改动涉及的模块执行对应测试：

### 1. macOS 客户端（需 macOS 13+ 与 Xcode）

```bash
# 编译 macOS 应用
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build

# 运行 macOS 单元测试 (KeyMouseRankTests)
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' test
```

### 2. Windows 客户端（Node.js + Rust + Tauri 2）

```bash
# 前端类型检查与构建
cd Windows
npm ci
npm run build

# Rust 核心逻辑单元测试
cd src-tauri
cargo test
```

> [!NOTE]
> 在 Windows 主机打包桌面安装包可在 `Windows/` 目录下执行 `npm run tauri build`；全局 Raw Input 监控与系统托盘行为建议在真实 Windows 桌面环境中手动验证。

### 3. 好友榜服务端（Python 3）

```bash
python3 -m unittest discover -s Server -v
```

### 4. 改动后的必查清单

- 授权未授予 / 用户手动暂停 / 安全输入 / 锁屏状态切换是否稳定；
- 北京时间零点切日时今日与昨日统计是否准确切分；
- 好友榜离线重试去重与非组员访问隔离；
- 分享卡片上的可选字段（挑战、排名、设备平台等）在关闭时是否干净隐藏；
- 新增或修改文档时，同步更新对应的 `.en.md` / `.md` 语言版本并避免使用本机绝对路径。

---

## Pull Request 流程

1. 从 `main` 分支创建特性分支（如 `feat/xxx` 或 `fix/xxx`）。
2. 确保本地对应测试全部通过，提交信息清晰描述修改范围与原因。
3. 使用仓库内置的 [Pull Request 模板](.github/PULL_REQUEST_TEMPLATE.md) 填写改动说明、影响平台与自测结果。
4. 若提出破坏性协议变更或跨平台行为调整，建议先发起 [Feature Request Issue](.github/ISSUE_TEMPLATE/feature_request.yml) 讨论方案。

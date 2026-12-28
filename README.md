<div align="center">

# 键鼠趣味榜 (KeyMouseRank)

**跨平台隐私优先的本机键鼠趣味统计与好友排行榜（macOS + Windows + 自建服务）**

[简体中文](README.md) · [English](README.en.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-macOS%2013%2B%20%7C%20Windows-informational)](docs/v1.5.2/roadmap_and_spec.md)
[![Version](https://img.shields.io/badge/Release-v1.7.5-success)](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.5)
[![Server](https://img.shields.io/badge/Server-Python%20Stdlib%20%2B%20SQLite-yellow)](Server/server.py)

</div>

---

**键鼠趣味榜（KeyMouseRank）** 是一款注重隐私的桌面应用，在 **macOS 13+**（AppKit + SwiftUI + WidgetKit）与 **Windows**（Tauri + Rust + React）上以只读方式实时汇总每天的敲击次数、鼠标移动距离、点击、滚轮与常用键帽分布，并可选择与好友组队参加每日排行榜和每周趣味挑战。

**[下载 v1.7.5](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.5)** · [macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/KeyMouseRank-1.7.5-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/KeyMouseRank-1.7.5-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/KeyMouseRank_1.7.5_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/SHA256SUMS.txt)

**v1.7.5** 新增按北京日期浏览的本机手账与桌面伙伴轮班（支持固定、每日随机、每周排班、轮流上班与单独同意的昨日冠军），并大幅降低伙伴浮窗与后台待机的 CPU 占用。[更新日志](CHANGELOG.md#v175) · [实施与待验项](docs/v1.7.5/implementation.md)

**v1.7.4** 侧栏整合为 3 组 7 项。今日概览、统计洞察、键鼠秒表与隐私中心统一导航，macOS 使用 SwiftUI，Windows 使用 React 与 TypeScript。[更新日志](CHANGELOG.md#v174) · [实施与待验项](docs/v1.7.4/implementation.md)

**v1.7.3（源码已归档，未发布安装包）** 在键鼠秒表中按北京结算日复盘、分类汇总、跨页对比 2–4 张结算单，支持常用类别单独加密置顶与系统菜单快捷控制。 [实施与验证](docs/v1.7.3/implementation.md) · [更新日志](CHANGELOG.md#v173)

**v1.7.2** 在键帽风云榜查看常用键的变化，按周对比应用使用情况，回顾上一完整周的个人报告。 [更新日志](CHANGELOG.md#v172)

应用统计默认关闭。应用标识、排除规则、授权和按日汇总仅在本机加密保存，逐键统计需逐款同意，快捷键和时长另行授权。历史保留至手动清理。

V1.7.5 随附的 Python 好友榜服务使用 1.7 协议，支持隐私回执。自建服务若仍运行 1.5 版，请先备份再升级。只有收到与本次撤回请求及授权版本匹配的回执，才能确认服务端已删除相应数据。

## 核心特性

- **本机即算、严守隐私红线**
  - 不保存或上传原始按键序列、逐次事件时间或光标轨迹。应用数据和任务记录不上传，不进入好友榜、同步、导出或分享卡。
  - macOS 使用 `CGEvent.tapCreate(..., options: .listenOnly)`，并在 `IsSecureEventInputEnabled()` 开启（如密码框输入）时自动静默跳过；Windows 使用 Raw Input（`RIDEV_INPUTSINK`）并配合锁屏/睡眠状态监听暂停统计。
- **丰富的日常洞察与年度报告**
  - [V1.7.3 归档源码](docs/v1.7.3/implementation.md) 在键鼠秒表中按北京结算日复盘，查看分类汇总与每日趋势，跨页对比 2–4 张结算单；计时、任务和常用类别仅保留在本机。
  - 今日实时面板、历史趋势与活跃热力图、物理趣味换算（操场圈数 / 按键做功）、节律 15 分钟峰值、快捷键图鉴、个人键帽馆、年度总结以及多风格分享卡片。
  - **个人成长与探索（v1.4）**：本地派生个人键鼠档案与五维雷达图、历史数据双区间自由对比、个人纪录与里程碑时间轴、按平台隔离的快捷键养成计划、多设备贡献分析，以及 5 套隐私优先 3× PNG 分享卡模板。
  - **成长与收藏（v1.5）**。基于北京时间去重的本机历史每日计 10 XP、7 个系列共 48 枚个人徽章（支持最多 3 枚置顶，第 33 枚需服务端周参与确认）以及 17 种本机排版 PNG 分享卡片（含静态徽章插图，敏感字段默认不带入）。
  - **桌面伙伴与可选悬浮窗（v1.5.1）**。提供 102 位键帽伙伴角色专属矢量动画与 30 件配饰，悬浮窗默认关闭并支持紧凑数字、仅伙伴或两者显示，仅伙伴模式下悬停不显示统计数字。支持拖动伙伴或数字并记住位置，保存穿搭后自动在桌面展示，按可见轮廓与装扮贴边且透明区域可穿透。追踪开启时支持按角色回应摸头与点身体、双击打开衣橱、三击彩蛋，持续按压松手可按蓄力弹起约自身高度的 1.5 到 3 倍（受可用空间与减弱动态效果限制），并支持向边缘推入躲藏与拉回重逢、可调对白频率及右键菜单选项，贴边自动躲藏默认关闭。
  - **光标路径里程与滚动细分（v1.5.2）**。按各显示器物理尺寸或原始 DPI 分段统计光标路径并隔离授权与暂停边界，缺失尺寸时回退估算且不记录坐标轨迹。滚动统计区分普通滚轮格数与连续滚动量，其中 macOS 统计点数并过滤系统惯性，Windows 依赖驱动报告的原始滚轮增量识别非整格输入。
  - **macOS 桌面小组件**（WidgetKit Small / Medium）实时展示今日按键、鼠标距离、连续工作日与好友榜摘要。
- **跨平台好友榜与小组挑战**
  - 支持多小组并行、8 位邀请码（`/join/<CODE>` 落地页）、小组内昵称修改、群主转让，以及**跨设备 7 天一次性恢复口令（`KMR-REC-...`）**。
  - 支持可选展示跨平台设备标识（`macOS` / `Windows`）、每日好友点赞互动、10 秒前后台自动刷新、协议 v1.4 小组自定义挑战（`key_set` / `cursor_relay` / `scroll_climb` / `everyone` / `matching`），以及协议 v1.5 双人「猜默契」（`pair_guess_v1` 逐局单独同意、第三人不可见、旧服务自动降级）、四周主题、历史奖章与初次使用引导。
  - 默认仅同步日期、当日按键总数与光标逻辑距离；挑战扩展指标、平台标识均需单独开启，关闭共享立即撤回服务端个人记录。
- **个人备份 v2、同步目录与数据可靠性**
  - 支持导出 JSON 个人历史备份，在同一份历史数据上进行「仅增量合并」或「覆盖导入」，兼容多设备同步目录自动合账；v1.4 升级 5 步原子跨年归档校验、只读数据体检及覆盖恢复前可预览回滚副本。
- **零外部依赖的好友榜后端（支持自建）**
  - 内置开箱即用的好友榜端点，同时提供纯 Python 标准库 + SQLite WAL 实现的 [`Server/server.py`](Server/server.py)，可一条命令本地启动或配合 Caddy / Docker 部署到局域网与云服务器。

## 数据与隐私口径

- **按北京时间（UTC+8）划分自然日**，避免跨时区切换或午夜节点对榜单产生偏差。
- **鼠标移动距离与滚动**。光标按各显示器物理尺寸或原始 DPI 分段统计路径里程，仅用于单日长度估算，不记录坐标轨迹，也不与按键或屏幕位置关联回放。滚动与中键点击不掺入光标里程，滚动米数为估算值且不同于页面实际滚动像素。
- **密钥与传输安全**：
  - 组员身份凭证分别保存在 macOS Keychain 或 Windows 凭据管理器（Credential Manager）中。
  - 远程好友榜通信强制使用 HTTPS（仅允许 `127.0.0.1` / `localhost` 在本地联调时使用 HTTP），且所有端云客户端均显式禁用 HTTP 重定向。

## 项目结构

| 目录 / 文件 | 说明 |
| --- | --- |
| [`App/`](App) | macOS 客户端源码（AppKit 菜单栏与窗口管理、SwiftUI 页面、本地监控与同步） |
| [`Widget/`](Widget) | macOS WidgetKit 桌面小组件扩展 |
| [`Tests/`](Tests) | macOS 单元测试（`KeyMouseRankTests`） |
| [`Windows/`](Windows) | Windows 客户端源码（`src-tauri/` Rust 后端与 Raw Input 监听，`src/` React + TypeScript 前端） |
| [`Server/`](Server) | 纯 Python 标准库好友榜服务端、Dockerfile、Docker Compose、Caddy 配置示例与服务端单元测试 |
| [`scripts/`](scripts) | macOS Universal（`arm64 + x86_64`）打包与公证脚本 |
| [`docs/`](docs) | 版本规范、部署运维指南、架构文档及历史设计归档 |

## 本地构建与运行

### 1. macOS 客户端（Xcode / macOS 13+）

```bash
# 构建主程序
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build

# 运行 macOS 单元测试
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' test
```

> [!NOTE]
> 首次运行并开启真实全局键鼠统计前，请在 macOS **「系统设置 → 隐私与安全性 → 输入监控」** 中为应用授予权限。打包通用安装包可执行 [`scripts/package_release.sh`](scripts/package_release.sh)。

### 2. Windows 客户端（Tauri 2 + Rust + Node.js）

```bash
# 前端类型检查与构建
cd Windows
npm ci
npm run build

# 运行 Rust 单元测试
cd src-tauri
cargo test

# 在 Windows 主机打包 NSIS 安装包
cd ..
npm run tauri build
```

### 3. 自建好友榜服务端（Python 3）

服务端默认仅在回环地址 `127.0.0.1:8765` 启动，无需额外第三方依赖：

```bash
# 直接运行测试服务（默认 127.0.0.1:8765）
python3 Server/server.py --db ./leaderboard.sqlite3

# 运行服务端回归测试
python3 -m unittest discover -s Server -v
```

局域网多设备 HTTPS（Caddy）、Docker 容器部署、SQLite 在线快照备份、恢复及 V1.1 → V1.2 升级完整说明，请查看：

- **[好友榜服务本地部署指南（V1.2）](docs/v1.2.0/local_deployment_guide.md)**（[English](docs/v1.2.0/local_deployment_guide.en.md)）

## 文档导航

- **版本变更记录**：[CHANGELOG.md](CHANGELOG.md)（[English](CHANGELOG.en.md)）
- **V1.5.2 需求规范与实现记录** — [docs/v1.5.2/roadmap_and_spec.md](docs/v1.5.2/roadmap_and_spec.md)、[实现与验收记录](docs/v1.5.2/implementation.md)
- **V1.5.1 需求规范、动效原型与实现记录** — [docs/v1.5.1/roadmap_and_spec.md](docs/v1.5.1/roadmap_and_spec.md)、[伙伴动效原型](docs/v1.5.1/companion_motion.html)、[实现与验收记录](docs/v1.5.1/implementation.md)
- **V1.5.0 需求规范、原型与验收记录** — [docs/v1.5.0/roadmap_and_spec.md](docs/v1.5.0/roadmap_and_spec.md)、[交互 UI 原型](docs/v1.5.0/ui_design.html)、[伙伴动效原型](docs/v1.5.0/companion_motion.html)、[开发与验收记录](docs/v1.5.0/implementation.md)
- **V1.4 需求规范与 UI 原型**：[docs/v1.4.0/roadmap_and_spec.md](docs/v1.4.0/roadmap_and_spec.md)（[交互 UI 原型](docs/v1.4.0/ui_design.html)）
- **V1.3 需求规范与 UI 原型**：[docs/v1.3.0/roadmap_and_spec.md](docs/v1.3.0/roadmap_and_spec.md)（[交互 UI 原型](docs/v1.3.0/ui_design.html)）
- **V1.2 统一规范与双端架构**：[docs/v1.2.0/roadmap_and_spec.md](docs/v1.2.0/roadmap_and_spec.md)（[English](docs/v1.2.0/roadmap_and_spec.en.md)）
- **V1.2 本地 / Docker / Caddy 部署指南**：[docs/v1.2.0/local_deployment_guide.md](docs/v1.2.0/local_deployment_guide.md)（[English](docs/v1.2.0/local_deployment_guide.en.md)）
- **参与贡献指南**：[CONTRIBUTING.md](CONTRIBUTING.md)（[English](CONTRIBUTING.en.md)）
- **安全政策与隐私边界**：[SECURITY.md](SECURITY.md)（[English](SECURITY.en.md)）
- **行为准则**：[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)（[English](CODE_OF_CONDUCT.en.md)）
- **历史设计文档归档**：[`docs/v1.1.0/`](docs/v1.1.0/requirements_backlog.md)、[`docs/v1.0.0/`](docs/v1.0.0/requirements_backlog.md)

## 开源协议

本项目基于 **[MIT License](LICENSE)** 开源。

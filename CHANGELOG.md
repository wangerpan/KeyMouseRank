[简体中文](CHANGELOG.md) · [English](CHANGELOG.en.md)

# 更新日志 (Changelog)

最新正式版为 [v1.7.5](#v175)。[安装包与校验文件](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.5) · [对应源码](https://github.com/wangerpan/KeyMouseRank/tree/v1.7.5)

---

## [v1.7.5]

**2026-12-28**　macOS 构建 184 · Windows x64

- **手账**　在「统计洞察 → 节奏与趋势 → 历史趋势 → 手账」按北京日期查看本机月历、当日键盘热图、并列代表键、最忙 15 分钟、可核实的本地解锁与去年同日。原趋势设备范围和筛选保持不变，任务按结算日进入，应用列表默认匿名，跳转任务或应用详情前先确认。
- **伙伴轮班**　在「伙伴与收藏 → 桌面伙伴 → 轮班」支持固定、每日随机、每周排班、轮流上班和昨日冠军（须另行同意，且不递补第二名）。支持七天预览、按角色保存穿搭、排除候选与只固定今天至北京零点，保存排班不自动打开浮窗。
- **浮窗渲染与功耗优化（构建 184）**　鼠标移动仅更新距离，不触发打字动画；连续按键合并被动动画，待机逐步降低绘制频率并在贴边静置后停止无用重绘。关闭主窗口时停止后台首页渲染与额外轮询，保留紧急隐藏、统计通知与休息提醒。
- **隐私与服务端**　复用既有只读输入监听与本机加密存储，未新增联网同步、值班日志或共享字段。随附的 Python 好友榜服务继续使用 1.7 协议并支持隐私回执；自建服务若仍运行 1.5 版，请先备份再升级。

macOS 13 及以上可选通用 DMG 或 ZIP，支持 Apple 芯片和 Intel。Windows 请用 x64 安装包。macOS 应用使用临时签名，未经 Apple 公证，Windows 安装包未签名。安装前请对照 `SHA256SUMS.txt` 校验文件。构建 184 已通过 214 项基础测试（macOS XCTest 77、Rust 87、TypeScript 19、Python 31）及 Mac 安装后 5 组 CPU 目标复测。Windows 实机安装、真实输入、跨屏拖动与覆盖升级仍有待验项，详见[验证记录](docs/v1.7.5/implementation.md)。

## [v1.7.4]

**2026-12-27**　macOS 构建 180 · Windows x64

- **导航与界面**　侧栏收为 3 组 7 项。今日概览、隐私中心、应用统计、键鼠秒表、键帽风云榜和周报在 macOS 上使用 SwiftUI，在 Windows 上使用 React 与 TypeScript。
- **任务复盘**　从 v1.7.2 升级后，可在键鼠秒表中按北京结算日查看分类汇总与每日趋势，跨页选择 2–4 张结算单进行对比。任务记录仅保留在本机。
- **隐私与分享**　滚动首页时仍能看到安全栏。离开首页或窗口失焦时，临时显示的应用名会重新隐藏。改选周报内容、关闭预览或来源数据变化后，之前的输出请求失效。应用统计仍默认关闭。
- **兼容性**　修复了 Xcode 26.6 编译好友榜共享预览时的超时问题。原源码标签指向 2449748，现已更新到 7db44cc。此次编译修复未改变统计口径。

macOS 13 及以上可选通用 DMG 或 ZIP，支持 Apple 芯片和 Intel。Windows 请用 x64 安装包。macOS 应用使用临时签名，未经 Apple 公证，Windows 安装包未签名。安装前请对照 SHA256SUMS.txt 校验文件。实机输入与覆盖升级仍有待验项，详见[验证记录](docs/v1.7.4/implementation.md)。

V1.7.4 随附的 Python 好友榜服务使用 1.7 协议，支持隐私回执。自建服务若仍运行 1.5 版，请先备份再升级。只有收到与本次撤回请求及授权版本匹配的回执，才能确认服务端已删除相应数据。

## [v1.7.3]

**2026-12-25**　macOS 构建 179 · Windows x64（源码归档，未发布正式安装包）

当时的正式安装包为 [v1.7.2](#v172)。本版源码已本地归档并同步至仓库 `main`，未打正式发布标签。

自建用户请注意，仓库随附的 1.5 版好友榜服务不支持新版隐私回执。缺少匹配回执时，不能确认服务端已删除数据。

- **复盘看板** 在键鼠秒表中新增「复盘」视图，默认按北京结算日统计本周截至今日的完成数、净计时、按键与点击，提供分类时长占比环图、分类汇总表与按月分段的每日趋势。
- **筛选与翻单** 支持按全部、今天、本周、本月或自定义北京结算日，多选类别与净时长区间组合筛选，以及并列最长任务钻取；结算单支持跨页「上一条」「下一条」「再来一次」（仅带入类别、计数归零）。
- **跨页对比** 支持跨页勾选 2–4 张不同记录 ID 的结算单进行对比，默认首项为基准且可切换；差值按原始值计算，不足 1 秒不计算频率，展示编号复用不会误命中旧记录。
- **常用类别与系统菜单** 计时页支持手动置顶 8 个预设类别，偏好单独加密存储（`task-favorites-v1`）且不侵入旧账本结构；macOS 菜单栏与 Windows 托盘复用原生校验进行开始、暂停、继续与结束，并在操作后即时刷新状态。
- **保护边界与跨端一致性** 演示保护（紧急隐藏）仅由用户主动开启，与锁屏、休眠、会话切换解耦；Windows 宿主补齐按日跳转合法性校验与参数净化，Rust 查询补齐 JSON `null` 容错，临时文件写入失败时自动清理 `pending.bin`。

---

## [v1.7.2]

**2026-12-25**　macOS 构建 178 · Windows x64

本次发布使用核验过的客户端恢复源码，由 GitHub Actions 重新构建。原始开发提交未留存。

自建用户请注意，仓库随附的 1.5 版好友榜服务不支持新版隐私回执。缺少匹配回执时，不能确认服务端已删除数据。

- **键帽风云榜** 从侧栏或今日概览的常用键区域打开，查看冠军、飙升、新晋和连冠四个榜单。选择一个按键可看最近 7、30 或 90 天的使用变化。
- **应用变化分析** 在应用统计中对比两周的按键、点击、光标移动、滚轮格数、连续滚动量、活跃时长和前台时长。可点进应用核对每天的读数，仅使用已有的授权数据。
- **本机周报** 从个人报告打开，默认显示按北京时间计算的上一个完整周，包括代表键、峰值日期、每日统计和键盘热力图。
- **分享周报** 预览默认只勾选按键总数，可加选点击、光标移动和滚轮，再复制图片或保存 PNG。分享图不包含具体按键、应用或任务明细。

---

## [v1.7.1]

**2026-12-25**　macOS 构建 177 · Windows x64

本次发布使用核验过的客户端恢复源码，由 GitHub Actions 重新构建。原始开发提交未留存。

自建用户请注意，仓库随附的 1.5 版好友榜服务不支持新版隐私回执。缺少匹配回执时，不能确认服务端已删除数据。

- **应用对比** 可同时查看最多 4 款应用的趋势，区分实际为零、缺少记录和记录不完整的日期。
- **键鼠秒表** 无需开启应用统计即可计时并生成任务结算单。净时长扣除暂停时间，跨午夜仍算同一任务，中断后需手动继续。任务记录仅保存在本机。
- **好友榜共享** 可按小组暂停，保留授权和已上传成绩。已发出的请求仍可能送达。联网核对后继续共享，只累计恢复后的新活动。
- **撤回与重新授权** 撤回后本机先停发，收到匹配的服务端回执才确认删除。核实身份不会自动恢复共享，重新授权须本人确认。
- **界面** 今日概览、键鼠秒表、隐私中心和应用统计的导航、菜单与弹窗统一采用各自平台的交互方式。

---

## [v1.7.0]

**2026-12-25**　macOS 构建 173 · Windows x64

本次发布使用核验过的客户端恢复源码，由 GitHub Actions 重新构建。原始开发提交未留存。

自建用户请注意，仓库随附的 1.5 版好友榜服务不支持新版隐私回执。缺少匹配回执时，不能确认服务端已删除数据。

- **隐私与安全** 在今日概览查看统计和共享状态，进入隐私中心调整授权、排除指定应用或预览清理范围。首页应用排行默认隐藏名称。
- **应用统计** 默认关闭。主动开启后，按应用和北京时间自然日汇总按键、点击、光标移动与滚动。逐键统计需逐款授权，快捷键和时长需另行开启。
- **本机存储** 应用识别所需的最少信息、授权配置及汇总仅在本机加密保存，历史保留至手动清理。应用数据不上传，也不进入好友榜、个人同步、导出或分享卡。
- **性能与识别** 减少统计期间的界面重复刷新和后台写入。Windows 在本机核验应用的发布者签名，辅助识别应用。

---

## [v1.5.2]

### 统计口径与换算

- **分屏光标路径里程**。统计光标在屏幕上的移动路径里程，按各显示器物理尺寸或原始 DPI 分段计算，重叠区域不重复计入，缺失物理尺寸时回退估算。
- **跨视图统一换算**。新增里程在相同设备、统计范围与共享时段下的概览、历史、分享、好友榜与挑战中保持统一换算，并隔离授权与暂停状态边界。
- **滚轮格数与连续输入**。普通鼠标滚轮显示格数，连续输入另行统计，macOS 记录点数并过滤惯性滚动，Windows 按原始滚轮增量识别非整格并累计等效点，不保证能识别所有驱动。滚动米数标明为估算值，不同于页面实际滚动像素。

### 兼容性与下载

- **数据与协议兼容**。v1.5.2（2026-12-18）面向 macOS 13+ 与 Windows x64，保留旧数据不重算且不补写历史缺失分项。本地新增可选聚合项，不记录坐标轨迹，沿用好友榜协议 1.5，无服务端改动或新增上传字段。

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/KeyMouseRank-1.5.2-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/KeyMouseRank-1.5.2-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/KeyMouseRank_1.5.2_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/SHA256SUMS.txt)

[上一版 v1.5.1](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.5.1) · [查看代码差异](https://github.com/wangerpan/KeyMouseRank/compare/v1.5.1...v1.5.2) · [English](https://github.com/wangerpan/KeyMouseRank/blob/v1.5.2/CHANGELOG.en.md)

---

## [v1.5.1]

### 桌面伙伴交互

- **102 位键帽伙伴按角色回应**。开启追踪时支持摸头、点身体、双击打开衣橱与三击彩蛋，并可调节伙伴对白频率。
- **蓄力弹跳与边缘躲藏**。持续按压并松手可按蓄力弹起约自身高度的 1.5 到 3 倍（受可用空间与减少动态效果限制），支持拖动贴边、向边缘推入躲藏以及拉回重逢。贴边自动躲藏默认关闭。
- **悬浮窗轮廓与模式细节**。按可见轮廓与装扮贴边，透明区域可穿透，仅伙伴模式下悬停不显示统计数字。

### 修复

- **Windows 好友榜滚动**。修复 Windows 端好友榜滚动时「双人赛 · 猜默契」卡片重复堆积的问题。

### 兼容性与下载

- **协议与数据兼容**。v1.5.1（2026-12-18）面向 macOS 13+ 与 Windows x64，沿用好友榜协议 1.5 与本地数据格式，无服务端改动或新增共享字段。

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/KeyMouseRank-1.5.1-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/KeyMouseRank-1.5.1-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/KeyMouseRank_1.5.1_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/SHA256SUMS.txt)

[上一版 v1.5.0](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.5.0) · [查看代码差异](https://github.com/wangerpan/KeyMouseRank/compare/v1.5.0...v1.5.1) · [English](https://github.com/wangerpan/KeyMouseRank/blob/v1.5.1/CHANGELOG.en.md)

---

## [v1.5.0]

### 新增与改进

- **成长等级与 48 枚个人徽章**。基于北京时间去重的本机历史计算成长经验，已结束的记录日每天计 10 XP，今日进度单独预览，历史无法读取时不发新奖励。7 个系列共提供 48 枚个人徽章，其中 31 枚可从已结算日汇总回算，17 枚需实际操作或本人参与确认，第 33 枚「拼齐一排」需服务端返回本人当周有效参与确认。支持最多 3 枚徽章置顶与收藏分享，旧版 8 枚徽章的达成日期与置顶顺序保持不变。
- **桌面伙伴与悬浮窗**。新增 102 个原创角色专属矢量动画与 30 件配饰，支持七组筛选、键盘选角、剪影、招牌搭配与本机推荐，同一颗键帽的多个符号共用角色，试穿不改动已保存名片。悬浮窗默认关闭，可切换紧凑数字、仅伙伴或两者同时显示，支持拖动伙伴或数字并记住位置，保存穿搭后自动在桌面展示。追踪开启时支持单击打招呼、双击打开衣橱、右键快捷选项及减弱动态效果。
- **双人「猜默契」与好友榜引导（协议 v1.5）**。新增好友双人「猜默契」玩法，支持邀请、接受、撤销、退出、删除与复玩，每局均需单独同意，新活动不带入旧报名或成绩，第三人不可见对局。好友榜新增四周主题、历史奖章与缺少滚轮能力时的回退（可在设置中隐藏），并补齐初次使用与入组引导、本机自检、主机与组名核对及同步状态展示。
- **17 种分享卡片模板**。统一 17 种分享卡片的本机排版与 PNG 导出流程，新增与徽章收藏馆对应的静态徽章插图。精确时段、昵称、排名、组名与邀请码默认不带入分享图。
- **双端窗口与交互细节**。macOS 分享中心使用独立窗口并支持原生配色选择器与 `⌘W` 关闭，Windows 端同步独立窗口与任务焦点控制，破坏性操作均需明确确认且不绑定默认回车。

### 升级、隐私与下载

- **隐私边界**。不采集或上传逐次输入事件、原始按键序列或前台应用信息，不根据团队成绩补发个人徽章。
- **服务兼容与升级**。官方托管 Worker 与自建 Python 服务端均已升级至协议 1.5，`pair_guess_v1` 需逐局主动加入。旧版服务端缺少新能力时客户端自动降级并保留原有榜单与挑战功能，未收到服务端确认前保留离线撤回。自建服务需先备份 SQLite 数据库，再同步更新 `Server/server.py` 与 `Server/pair_games.py`。

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/KeyMouseRank-1.5.0-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/KeyMouseRank-1.5.0-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/KeyMouseRank_1.5.0_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/SHA256SUMS.txt)

[上一版 v1.4.1](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.4.1) · [查看代码差异](https://github.com/wangerpan/KeyMouseRank/compare/v1.4.1...v1.5.0) · [English](https://github.com/wangerpan/KeyMouseRank/blob/v1.5.0/CHANGELOG.en.md)

---

## [v1.4.1]

### 修复

- **macOS 输入监控提醒**。应用运行期间被更新或重新构建后，菜单栏、今日概览和设置页会提示权限可能失效。请先退出并重新打开应用，仍无统计时再到系统设置中重新授权。应用不会自动修改权限。
- **Windows 版本显示**。侧栏和设置页改为读取实际打包版本，修复仍显示 v1.3.0 和把旧版误报为新版的问题。
- **双端检查更新**。手动检查时，若官方更新地址返回 HTTP 404，客户端会向本项目的 GitHub Releases 查询最新正式版标签。请求不附带小组凭证或键鼠统计。
- **Python 自建好友榜**。修复小组获得滚轮奖章后旧版 macOS 客户端可能无法解析周挑战的问题，改善多人同时刷新榜单和挑战时的连接稳定性。

### 兼容性与下载

官方好友榜已升级至协议 1.4，保留已有成员和成绩。自定义挑战逐场确认报名，群主取消活动时可正确处理托管网关转发的空请求体。自建服务建议先备份 SQLite 数据库，再升级服务端。

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/KeyMouseRank-1.4.1-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/KeyMouseRank-1.4.1-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/KeyMouseRank_1.4.1_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/SHA256SUMS.txt)

[上一版 v1.4.0](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.4.0) · [查看代码差异](https://github.com/wangerpan/KeyMouseRank/compare/v1.4.0...v1.4.1) · [English](https://github.com/wangerpan/KeyMouseRank/blob/v1.4.1/CHANGELOG.en.md)

## [v1.4.0]

### 新增与改进
- **个人键鼠档案、自由对比与纪录里程碑（macOS / Windows）**：
  - 新增本地派生的五维雷达图、趣味人格称号（带证据链追溯）与连续变化历史，支持 7 / 30 / 90 天与设备范围切换，并在旧记录缺少 `observedSeconds` 时基于 `rhythm` 活跃分钟降级估算可比日。
  - 新增历史数据双区间自由对比（双线趋势、键位占比差异与 24 小时节奏对比）及单日纪录 / 累计里程碑 / 使用天数 / 键帽纪念时间轴。
- **快捷键养成计划、多设备分析与趣味分享卡**：
  - 支持按平台收藏与每周最多 3 项快捷键练习目标（清空历史时保留收藏，支持单独清空收藏）；多设备分析页支持本机、单设备与全部设备贡献对账。
  - 新增人格、纪录、键盘磨损对比、年度纪念与双设备对比 5 套 3× PNG 分享卡片模板，可选细节默认关闭且不写入文件名/无障碍旁路文本。
- **好友小组自定义挑战（协议 v1.4）与桌面实时悬浮窗**：
  - 新增 `custom_challenges` 能力协商与 5 类自定义小组活动（`key_set` / `cursor_relay` / `scroll_climb` / `everyone` / `matching`），含 24 小时补传结算期、逐场确认报名与重连优先撤回队列。
  - 新增可选只读桌面实时悬浮窗（默认关闭），支持大小、透明度、置顶、鼠标穿透（重启不保留）及菜单栏/托盘恢复入口。
- **新用户体验与归档可靠性**：
  - 新增首周输入自检引导、5 步原子跨年归档校验（含旧归档 `.previous` 备份与冲突保护）、只读数据体检及覆盖前可预览回滚副本。

---

## [v1.3.0]

### 新增与跨平台演进
- **中英双语国际化（macOS / WidgetKit / Windows / Server `/join`）**：
  - 双端支持「跟随系统 / 简体中文 / English」即时切换；`/join/<CODE>` 邀请落地页根据 `Accept-Language` 自动适配并支持页面内语言切换。
  - 底层本地存储与服务端协议保持中文规范键名不变，仅在 UI 展示层映射本地化键帽名称，确保中英文用户同组参加「键帽收集」与「默契键」100% 互通。
- **多设备「同步目录」自动合账与冷热数据归档**：
  - 支持将同步目录指向 iCloud Drive / OneDrive / NAS 文件夹，每台设备独立原子写入 `device-<deviceId>.json`（Backup v2 Schema），自动扫描合并同组其他设备至 `externalDevices`（严格隔离，绝不混入本机 `days` 或好友榜）。
  - 跨入北京自然新一年时自动将往年每日汇总封存至 `archive-YYYY.json`，保持 `activity.json` 轻量流畅。
- **好友榜与端云协议 v1.3（向后兼容 v1.0–v1.2）**：
  - 服务端数据留存窗口由 30 天扩展至 **65 天**，新增自然月榜单 `GET /v1/board?month=YYYY-MM`。
  - 新增纯手动小组状态标签 `PUT /v1/membership/status`（次日北京时间零点自动清空，关闭共享立即撤回，绝不探测前台应用）。
  - 新增周挑战「滚轮冲浪手」（100 m 小组目标与周趣榜奖项），`PUT /v1/challenge-scores` 扩展可选 `scrollMeters` 与 `scrollNotches`。
- **每日轻目标、反内卷护手上限与 Windows 体验对齐**：
  - 双端及 macOS WidgetKit 新增每日按键轻目标与护手上限温和提醒（不阻断输入）。
  - Windows 端补齐 15 分钟节律生物钟（`RhythmView`）、每日画像标签（`DayTags`）、周报/月报/年报统一视图与手动检查更新。
  - 双端热力图新增 `60%` / `MacBook` / `75%` / `TKL 87` / `全尺寸 104` 五种键盘布局切换。
- **自建服务 Webhook 播报与开源分发模板**：
  - `Server/server.py` 新增可选 `--webhook-config` / `KMR_WEBHOOK_CONFIG` 与 `--test-webhook`，支持飞书、企业微信、Slack、Discord 定时脱敏播报。
  - 新增 `packaging/` 下的 Homebrew Cask、Scoop 与 WinGet 分发清单模板，以及 [V1.3.0 设计规范](docs/v1.3.0/roadmap_and_spec.md) 与 [交互 UI 原型](docs/v1.3.0/ui_design.html)。

---

## [v1.2.1] (包含别名标签 `v1.2`)

### 新增与跨平台能力
- **全新 Windows 桌面客户端（Tauri + Rust + React）**：
  - 使用 Windows Raw Input 引擎（`RIDEV_INPUTSINK`）采集全局键鼠聚合统计，配合屏幕 DPI 与多屏裁剪逻辑使光标移动距离与 macOS 参考体系保持一致。
  - 将 Windows 虚拟键码（`VK_*`）完整映射为与 `App/Activity.swift` 一致的中文键名，实现跨平台同组「键帽收集」与「默契键」数据互通。
  - 支持系统托盘常驻、Windows 凭据管理器存储组员 Token、锁屏/休眠自动暂停与恢复，以及全部主要功能页面（今日、历史、年度报告、图鉴、好友榜、设置）。
- **macOS 桌面小组件（WidgetKit）**：新增 Small / Medium 规格小组件，通过共享快照文件展示今日敲击、光标距离、连续工作日及好友榜摘要。
- **年度总结（Annual Report）**：支持按年份汇总全年键鼠统计、月度分布、常用键 Top 与快捷键掌握进展，可导出年度报告长图。
- **个人备份 v2（多设备合并）**：支持多设备之间以增量合并或覆盖方式导入/导出个人历史备份，降低跨设备同屏办公时的统计割裂。
- **好友榜跨平台社交互动（协议 v1.2）**：
  - 支持成员独立选择是否在组内展示设备平台标识（`macOS` / `Windows`），关闭共享即时撤回。
  - 支持在小组排行榜中对成员每日表现点赞及取消点赞（`/v1/kudos`）。
- **好友榜与本地部署完善**：
  - 统一默认官方托管地址，并支持进入好友榜页面时自动刷新与 10 秒轮询刷新。
  - 更新 macOS 与 Windows 应用图标、补齐 Windows NSIS 安装包英文命名与默认安装目录，新增 GitHub Actions Windows 构建工作流。
  - 新增完备的 [V1.2 本地 / Docker / Caddy 部署指南](docs/v1.2.0/local_deployment_guide.md)。

### 修复
- 修复好友榜「展示设备平台」与「点赞」请求在旧版 `v1.1` 服务端返回 `404` 时前置校验与错误提示不明确的问题（macOS 与 Windows 端同步修复）。
- 修复 macOS `FriendsView` 滚动布局与按钮排版，补齐本地测试与回归校验。

---

## [v1.1.0]

### 新增与优化
- **好友榜跨公网双模式（官方托管 + 私有自建）**：新增服务模式切换，支持自定义 HTTPS 自建端点与非标准端口邀请链接解析。
- **多小组并行与成员生命周期管理**：支持同时加入多个小组并按 `memberID` 隔离 Keychain 凭证及共享数据；新增组内改名、群主转让与 **7 天一次性跨设备恢复口令（`KMR-REC-...`）**。
- **性能与隐私加固**：
  - 在 `IsSecureEventInputEnabled()` 返回 `true` 时显式静默丢弃按键事件；降低后台高频输入刷新与落盘开销。
  - `Server/server.py` 启用 SQLite WAL 模式并优化读锁与 `/join/<CODE>` 邀请落地页隐私保护。
- **全尺寸小键盘热力图与健康轻提醒**：支持包含小键盘区的热力图布局切换与可选久坐/节律提醒。
- **自动化测试与发布脚本**：新增 `KeyMouseRankTests`、`Server/test_server.py` 与 `scripts/package_release.sh`。

---

## [v1.0.0]

### 初始公开发布里程碑
- 完成 macOS 13+ 单窗口主工作台（`MainWorkspaceView`）与轻量菜单栏弹出层重构。
- 提供 5 套视觉主题（海湾蓝、赛博霓虹、抹茶绿、琥珀金、樱花物语）与浅/深外观跟随。
- 上线「今日趣味」物理换算、键盘热力图、快捷键图鉴、个人键帽馆、15 分钟工作节律、多风格分享卡片，以及首版局域网好友榜与小组挑战。

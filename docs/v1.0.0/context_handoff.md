> **历史归档文档（v1.0.0）** · 返回项目主页：[简体中文 README](../../README.md) · [English README](../../README.en.md)

# KeyMouseRank（键鼠趣味榜）项目上下文交接（v1.0.0）

> 本文档整理自开发与设计重构对话，便于在新会话或跨项目环境中直接引用完整背景、已完成改动、高保真设计稿与后续优化清单。

## 1. 同目录配套文档索引（`docs/v1.0.0/`）
- [`requirements_backlog.md`](./requirements_backlog.md)：功能需求梳理与迭代 Backlog。
- [`desktop_homepage_design.html`](./desktop_homepage_design.html)：单桌面主工作台首页高保真 HTML 设计稿。
- [`atlas_and_pages_design.html`](./atlas_and_pages_design.html)：快捷键图鉴、个人键帽馆与多主题视觉规范高保真 HTML 设计稿。
- [`v2_polish_design.html`](./v2_polish_design.html)：分享卡片主题跟随、使用节奏分析扩展、个人报告右栏平衡、侧栏信息卡与暂停开关收口的高保真 HTML 设计稿。

## 2. 项目概况与核心约束（AGENTS.md）
- **技术栈**：macOS 13+，AppKit 管理菜单栏及窗口，SwiftUI 绘制界面。
- **隐私红线（必须严格遵守）**：
  - 本机数据与只读输入监听位于 `App/Activity.swift`（`CGEvent.tapCreate` `.listenOnly`）。
  - 跨应用输入事件只在内存即时聚合计数，**严禁落盘或上传原始按键、逐次时间、前台应用信息与坐标轨迹**。
- **好友榜与本地联调服务**：
  - 客户端同步位于 `App/Friends.swift`（Token 存 macOS Keychain，远程强制 HTTPS 且禁用重定向），联调服务位于 `Server/server.py`（默认仅监听回环地址 `127.0.0.1`）。
  - 默认仅同步日期与两项累计值；成员单独同意后才同步挑战所需的每日最常用键及次数、有效按键总数、光标米数和左右键点击总数；关闭对应共享须撤回服务器个人记录。
- **本地构建命令**：
  `xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build`
- **改动后必核对项**：授权与暂停、北京时间零点切日、离线重试去重、非组员访问隔离、分享卡可选字段；真实全局输入需由测试者授予系统「输入监控」权限后验证。

## 3. Git 与 GitHub 仓库现状
- **仓库根目录**：开源仓库根目录（`KeyMouseRank/`）
- **GitHub 私有仓库**：`https://github.com/wangerpan/KeyMouseRank`（`origin` 已绑定，私有可见性 `isPrivate: true`）
- **分支状态**：
  - `main`：GitHub 默认分支，追踪 `origin/main`（初始提交 `8bada56`）。
  - `v1.0.0`：版本分支，追踪 `origin/v1.0.0`，包含源码及 `docs/v1.0.0/` 下全部文档。
  - `.gitignore` 已忽略 `.DS_Store`、`DerivedData/`、`xcuserdata/`、`__pycache__/`、`*.sqlite3*`。

## 4. 已完成的功能与 UI 重构（v1.0.0，已编译通过）
1. **单窗口主工作台重构**：将原菜单栏分散的独立窗口统一收口到单桌面主窗口（`MainWorkspaceView`），通过左侧分组导航切换各模块；MenuBar Popover 保持轻量紧凑入口。
2. **多主题与浅/深外观体系**（`App/AppTheme.swift`）：
   - 支持 5 套配色主题（海湾蓝、赛博霓虹、抹茶绿、琥珀金、樱花物语）与跟随系统/浅色/深色外观；新增 `lightPosterBackground` 与 `darkCardBackground`。
3. **图鉴成就与键帽馆重构**：快捷键图鉴与个人键帽馆接入可视化键盘，支持探索未点亮的快捷键组合。
4. **分享卡片跟随主题**（`App/ShareView.swift`）：
   - 「经典海报」「收工小票」「键盘热力图」三套模板全面跟随当前主题，支持预览弹窗内即时切换主题（窗口 `520 × 620`）。
5. **使用节奏分析扩展**（`App/Rhythm.swift`）：
   - 「今日时间轴」下方新增三块本地分时分析：`全天四大时段能量分布`、`今日高能冲刺 Top 3`（点击可联动定位上方时段明细）、`连续专注波段（Flow Blocks）`。
6. **个人报告右栏平衡与主题长图**（`App/PersonalGrowth.swift`）：
   - 宽屏右栏底部补充 `本期每日趋势` 柱状图与 `本期常用键 Top 5`；导出长图 `exportCard` 背景改用 `theme.darkCardBackground`。
7. **暂停统计收口至设置页**：
   - 移除主窗口左侧栏底部「暂停统计」按钮，在「设置 -> 统计」顶部新增实时状态卡 `TrackingStatusBanner`；**MenuBar Popover 保留一键暂停/恢复按钮**。
8. **左侧菜单栏与全应用弹框主题全同步**：
   - 将侧栏 `List(.sidebar)` 替换为自定义 `SidebarTabButton`，未选中图标与选中胶囊均跟随 `theme.current.primary`；侧栏底部补充 `SidebarFocusCard`（今日专注环）、`SidebarLiveStatsCard`（工作日连胜/今日按键/操场跑圈）、`SidebarShortcutTipCard`（本周推荐快捷键，点击跳转图鉴成就）。
   - 全量排查并同步主题与浅/深外观：分享预览 `.sheet`、引导窗口 `makeAuxiliaryWindow(.welcome)`、好友榜全部 `.sheet`（挑战管理、`GroupAwardsView`、`GroupInvitationView`、`GroupRecapView`、`MarathonTrack`），以及 `DayTagPanel`、`HistoryView`、`FunInsights` 中遗留的固定蓝色。

## 5. 已评估但暂未实施的后续优化清单（按优先级）
- **性能（客户端 `App/Activity.swift`）**：
  1. 高刷鼠标 `.mouseMoved` 当前在主线程逐帧触发且每次新建 `RankDay.calendar`：建议缓存静态 `Calendar` 与当日 key，合并高频位移或移至独立后台 RunLoop。
  2. 长期使用（3～5 年后）优化：每 5 秒主线程全量写 `activity.json` 改为后台线程写盘 + 冷热按年归档；`applicationWillTerminate` 补一次 `save()` 避免丢失最后 5 秒。
  3. 拆分 `@Published` 的今日实时计数与历史 `days`，降低主窗口每秒全量刷新与连胜/标签重算开销。
- **安全与隐私加固**：
  1. `InputListener.receive` 入口加 `IsSecureEventInputEnabled()`，在密码框安全输入期应用层显式静默。
  2. `activity.json` 写盘后显式设置 `0o600` 文件权限。
  3. `FriendsStore.storeToken` 写入 Keychain 增加覆盖保护与 `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`。
  4. 若未来公网部署 `Server/server.py`：开启 SQLite WAL、区分 `GET /v1/challenges` 读写锁，并在反向代理层统一限流与 TLS。

## 6. 待实机验收项
- 启动编译产物 `KeyMouseRank.app`，授予系统「输入监控」权限后，切换 5 套主题与浅/深色实机核对：侧栏图标、分享卡、好友榜各弹窗、使用节奏冲刺联动、个人报告、设置状态卡与菜单栏 Popover。

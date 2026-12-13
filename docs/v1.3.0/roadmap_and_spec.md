# 键鼠趣味榜（KeyMouseRank）v1.3.0 需求与详细技术设计文档

> 本文档在 [v1.2.0/v1.2.1 跨平台与功能演进规范](../v1.2.0/roadmap_and_spec.md) 与 [v1.1.0 需求清单](../v1.1.0/requirements_backlog.md) 基础上制定，完整定义 **v1.3.0** 单一大版本的全部功能需求、数据结构、端云协议（v1.3）、隐私边界、双端 UI 规范及分阶段交付验收清单。
>
> 配套可交互 UI 原型见：[ui_design.html](ui_design.html)（支持实时切换中/英文、5 套主题配色、浅/深外观与 6 大核心页面）。

> [!IMPORTANT]
> **隐私与架构红线（全量继承并严格对齐 [AGENTS.md](../../AGENTS.md)）**
> 1. **系统与技术栈**：macOS 最低部署版本维持 `macOS 13.0`（AppKit 管理菜单栏与窗口，SwiftUI 绘制页面，WidgetKit 提供桌面小组件）；Windows 端维持 `Windows/`（Tauri 2 + Rust 原生后台 + React/TypeScript UI）。
> 2. **零隐私越界**：跨应用键盘/鼠标/滚轮输入仅在内存即时计数聚合，**严禁落盘或上传原始按键序列、逐次时间戳、前台应用/窗口标题与鼠标坐标轨迹**。
>    - v1.3.0 新增的小组「手动状态标签」仅允许用户手动选择预设枚举或清空，**严禁通过前台进程/窗口自动探测状态**。
>    - v1.3.0 新增的「个人轻目标与护手提醒」与「多设备同步目录」均完全在本地或用户指定目录运行，**不新增任何云端行为上报**。
> 3. **北京时间零点**：切日、自然周（周一至周日）、自然月（`YYYY-MM`）、年度归档及服务端挑战/状态过期结算严格按 `Asia/Shanghai`（UTC+8）执行。
> 4. **分级共享与即时撤回**：好友榜默认仅同步日期、按键总次数与光标逻辑距离；挑战扩展指标、平台徽标与手动状态均需独立设置/确认；关闭共享立即撤回服务端个人记录（含分数、点赞、平台标、手动状态与挑战阶段记录）。
> 5. **本地合账与社交隔离**：多设备「同步目录」导入的其他设备数据仅保存在 `externalDevices` 用于个人历史/周/月/年报告合并展示，**绝不混入本机 `days` 或好友榜上报**。
> 6. **联调服务默认回环**：[Server/server.py](../../Server/server.py) 默认仍只在 `127.0.0.1` 启动；Webhook 播报默认关闭，仅在管理员显式配置后启用，且只播报已开启共享成员的汇总名次。

---

## 1. 版本定位与交付总览

**v1.3.0 核心定位**：「开源全球化（中英双语） × 无感多设备同步 × 双端体验对齐 × 好友榜/护手/自建生态升级」。

| 模块编号 | 功能模块 | 影响端 | 协议/存储影响 | 优先级 |
| :--- | :--- | :--- | :--- | :--- |
| **M1** | 中英双语国际化（i18n） | macOS / Widget / Windows / Server | 客户端本地偏好 `appLanguage`；`/join/<code>` 落地页双语 | P0 |
| **M2** | 多设备「同步目录」自动合账 | macOS / Windows | 复用 Backup v2 Schema，`device-<deviceId>.json` | P0 |
| **M3** | Windows 端核心体验对齐 | Windows | `DailyActivity.rhythm` 落盘，5 套主题、DayTags、久坐提醒、自启 | P0 |
| **M4** | 好友榜与端云协议 v1.3 | macOS / Windows / Server | `GET /health` v1.3、`?month=` 月榜、手动状态、滚轮挑战、65 天留存 | P1 |
| **M5** | 周报 / 月报自动回顾与护手轻目标 | macOS / Widget / Windows | `DailyGoalsConfig`、统一周期报告视图与 3x PNG 长图导出 | P1 |
| **M6** | 自建服务 Webhook 播报 | Server | 可选 `--webhook-config` / 环境变量，飞书/企微/Slack/Discord | P1 |
| **M7** | 开源分发与轻量更新检查 | macOS / Windows / CI | Homebrew Cask / WinGet / Scoop 模板 + 只读 GitHub Release 检查 | P2 |
| **M8** | 长期数据冷热归档 | macOS / Windows | `archive-YYYY.json` 按自然年归档与懒加载 | P2 |
| **M9** | 键盘热力图多布局扩展 | macOS / Windows | 60% / 75% / TKL(87) / 全尺寸(104) / MacBook 紧凑布局 | P2 |

---

## 2. 详细模块设计

### M1：中英双语国际化（i18n）

#### 1.1 语言偏好与生效范围
- 新增应用级设置 `AppLanguage`：
  - `system`（跟随系统，`Locale.preferredLanguages` / `navigator.language`，前缀为 `zh` 时使用简体中文，否则使用 `en`）
  - `zhHans`（简体中文）
  - `en`（English）
- 生效范围：
  - **macOS**：主窗口（`KeyMouseRank.swift`、`FriendsView.swift`、`HistoryView.swift`、`FunInsights.swift`、`Rhythm.swift`、`DayTags.swift`、`PersonalGrowth.swift`、`ShareView.swift`）、菜单栏 Popover 与右键菜单、WidgetKit 小组件、本地通知文案。
  - **Windows**：React 全部页面与弹窗、托盘菜单（Rust `tray.rs` 动态重建菜单项）、Windows Toast 通知。
  - **Server 落地页**：`GET /join/<CODE>` 根据 `Accept-Language` 请求头自动默认显示中文或英文，同时在页面右上角提供无刷新的 `中文 / EN` 切换按钮。

#### 1.2 标准键名红线与展示层映射（核心兼容性约束）
为确保中文界面用户与英文界面用户在同一个好友榜小组中参与「键帽收集」和「默契键」时 100% 互通，**底层存储与协议层禁止翻译键名**：
1. `activity.json`、`LocalHistoryBackup` v2、`device-*.json` 以及服务端 `challenge_scores` 的 `top_key` / `alt_key` **继续保持既有中文规范键名**（如 `"回车"`、`"空格"`、`"退格"`、`"向前删除"`、`"反引号"`、`"反斜杠"`、`"⌃ Control"`、`"小键盘 0"`）。
2. 仅在 UI 展示、分享卡渲染、周/月/年报文本生成时，通过 `LocalizedKeyName.display(_ canonical: String, language: ResolvedLanguage)` 映射为本地化显示名称（例如 `"回车"` → `"Return"` / `"Enter"`，`"空格"` → `"Space"`，`"退格"` → `"Backspace"`，`"反引号"` → ``"`"``，`"反斜杠"` → `"\\"`）。

#### 1.3 技术实现约定
- **macOS**：引入 `Resources/Localizable.xcstrings`（String Catalog）+ 轻量 `AppLocalization` helper（当用户手动覆盖语言时切换对应 `.lproj` Bundle 或 `.environment(\.locale, ...)`）；`WidgetSnapshot` 中新增可选原始字段（例如 `statusKey`、`topKey`）以便 Widget 扩展独立按主应用语言设置渲染。
- **Windows**：在 `Windows/src/i18n/` 建立强类型字典 `zh-CN.ts` 与 `en-US.ts` 及 `useI18n()` Hook；Rust 侧 `tray.rs` 通过 Tauri command `set_language(lang)` 更新托盘菜单标题与提示词。

---

### M2：多设备「同步目录」自动合账（Sync Folder）

#### 2.1 设计目标
解决 macOS + Windows 双持用户每次需手动导出导入 `backup-v2.json` 的繁琐操作。利用用户现有的**任意本地同步目录**（iCloud Drive、OneDrive、Dropbox、Syncthing、局域网挂载盘等）实现去中心化、免账号自动合账。

#### 2.2 文件命名与数据结构
- 在用户选定的同步目录下固定采用如下布局（不与其他无关文件冲突）：
  ```text
  <SyncFolder>/
  ├── device-<deviceId>.json      # 当前设备的完整 Backup v2 快照
  └── device-<otherId>.json       # 其他设备的 Backup v2 快照
  ```
- 文件格式直接复用 **Backup Schema v2**（与 `LocalHistoryBackup` 完全一致）：
  ```json
  {
    "version": 2,
    "exportedAt": "2026-12-12T14:20:00Z",
    "deviceId": "8f2b9a10c4d1...",
    "deviceLabel": "MacBook Pro 14",
    "platform": "macos",
    "days": { "...": "..." },
    "unlockedShortcuts": { "copy": "2026-12-01" }
  }
  ```
- **导出合账范围**：若本机已开启 M8 冷热归档（`archive-YYYY.json`），写入 `device-<deviceId>.json` 时自动汇总当前年 + 历史归档年（全量只读摘要），确保新设备加入同步目录后可一次拉取完整跨年历史。

#### 2.3 读写机制与防冲突保障
1. **每台设备只写自己的 `device-<deviceId>.json`**：天然零写入冲突，不会出现两台电脑同时改写同一个文件导致同步盘冲突副本（`conflicted copy`）的问题。
2. **原子写入与权限**：先写同目录隐藏临时文件 `.device-<deviceId>.json.tmp`，`fsync` 后原子 `rename` 替换；macOS 端对写入文件设置 `0o600` 权限。
3. **写盘节流策略**：
   - 仅当 `days` 有变化且距离上次写入 ≥ **60 秒** 时触发后台异步写入；
   - 跨过北京时间零点、点击「立即同步」或应用正常退出时强制刷新写入一次。
4. **目录访问与监听**：
   - **macOS**：通过 `NSOpenPanel` 选择目录，将 Security-Scoped Bookmark 持久化至 `UserDefaults`（启动时 `startAccessingSecurityScopedResource()`）；使用 `DispatchSource.makeFileSystemObjectSource` 监听目录变更，并配合每 120 秒兜底扫描（兼容部分云盘先建临时文件再重命名的事件延迟）。
   - **Windows**：使用 Tauri dialog 选择目录并持久化路径；Rust 后台线程结合 `notify` 目录监听或 60 秒轮询扫描读取其他 `device-*.json`。
5. **合并与校验策略**：
   - 导入其他 `device-*.json` 时严格复用 `BackupValidator`（校验 `version`、北京日期 `YYYY-MM-DD`、非负边界），损坏文件跳过并记录非致命提示（例如同步盘尚未下载完的占位文件），不破坏既有 `externalDevices`。
   - 对同一 `deviceId` 的快照按 `exportedAt`（或同日 `max(presses)` 兜底）更新 `ActivityFile.externalDevices[deviceId]`。
   - **严禁污染本机与好友榜**：`externalDevices` 仅在「历史趋势」与「周/月/年个人报告」叠加展示（可勾选开关是否包含其他设备），**绝不写入 `days`、绝不上报好友榜**。

---

### M3：Windows 端核心体验对齐（macOS Parity）

对照 [App/](../../App) 与 [Windows/src/](../../Windows/src)，v1.3.0 将 Windows 客户端补齐以下 4 项关键体验：

1. **5 套视觉主题与深/浅外观切换**：
   - 在 `Windows/src/styles.css` 与设置页完整落地与 [App/AppTheme.swift](../../App/AppTheme.swift) 一致的 5 套主题色 Token 与浅/深/跟随系统模式：
     - **深海极客（Ocean）**：`primary #2E70F0`、`secondary #1AB3A8`、`highlight #F0703D`
     - **赛博霓虹（Cyber）**：`primary #8F4DF5`、`secondary #14C2E0`、`highlight #F53D9E`
     - **森系抹茶（Matcha）**：`primary #29A370`、`secondary #70BD57`、`highlight #DB8F33`
     - **暖阳琥珀（Amber）**：`primary #E67A24`、`secondary #EBB32E`、`highlight #E0424D`
     - **樱花物语（Sakura）**：`primary #E66194`、`secondary #9470EB`、`highlight #F58F5C`
2. **15 分钟工作节律（Rhythm）采集与生物钟视图**：
   - 在 `Windows/src-tauri/src/model.rs` 的 `DailyActivity` 中补齐 `rhythm: Option<BTreeMap<u8, RhythmBucket>>`（键为 `0...95` 的北京时间 15 分钟槽位，结构对齐 [App/Rhythm.swift](../../App/Rhythm.swift#L3-L15)）。
   - 在 `win_input.rs` 内存聚合窗口中按当前北京时间槽位累计 `presses`、`meters`、`activeMinutes`、`mouseClicks`。
   - 前端新增「使用节奏（Rhythm）」页面：展示今日 96 槽 15 分钟脉冲柱状图、高效时段 Peak、与近期均值对比及「数字生物钟」时段分布。
3. **每日画像标签（DayTags）**：
   - 在前端或 Rust 侧实现与 [App/DayTags.swift](../../App/DayTags.swift) 同口径的标签规则引擎，为今日与历史单日生成趣味标签（如「键盘交响家」「光标游侠」「快捷键魔术师」「夜猫子输出」等），并在今日概览与历史详情中展示。
4. **健康轻提醒与开机自启完善**：
   - 支持配置可选的「连续活跃久坐提醒」（例如连续活跃超过 45 / 60 分钟时发出温和 Windows 系统 Toast 通知）与「每日护手提醒上限」（见 M5）。
   - 完善设置页「登录时自动启动（开机自启）」开关，接入 Tauri `tauri-plugin-autostart` 或 Windows 注册表 `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` 写入 `--minimized` 静默托盘启动参数。

---

### M4：好友榜与端云协议 v1.3（向后兼容 v1.0–v1.2）

#### 4.1 协议版本与能力探测
`GET /health` 返回升级为：
```json
{
  "ready": true,
  "version": "1.3",
  "capabilities": [
    "multi_group",
    "recovery",
    "platform_badge",
    "kudos",
    "monthly_board",
    "member_status",
    "scroll_challenge"
  ]
}
```
> 客户端在调用 `monthly_board` / `member_status` / 滚轮挑战扩展字段前，必须检查服务端 `capabilities`（或对 `404` 给出清晰升级提示），保持对 `v1.1` / `v1.2` 自建服务端的优雅降级。

#### 4.2 数据留存窗口扩展（30 天 → 65 天）
- 为支持完整的「本月榜单」与「上月复盘」（自然月最多 31 天，跨月回看需覆盖完整前月与当前月），[Server/server.py](../../Server/server.py) 的 `retained(day)` 窗口由 `29` 天（30 天窗口）调整为 **`64` 天（65 天窗口）**。
- `PUT /v1/scores` 与 `PUT /v1/challenge-scores` 单次提交仍限制不超过 `30` 条且仅保留 `retained(day)` 窗口内的日期；超出 65 天的历史数据在下次写入时自动物理清理；**关闭共享时仍立即全量删除该成员服务端全部个人记录**。

#### 4.3 好友榜月度视图（`GET /v1/board?month=YYYY-MM`）
- **请求**：`GET /v1/board?month=2026-12`（Bearer Token 鉴权）。
- **校验**：`month` 必须匹配 `^\d{4}-\d{2}$`，且该自然月至少有 1 天落入当前 65 天留存窗口（`retained`），否则返回 `400`。
- **响应结构**：
  ```json
  {
    "month": "2026-12",
    "members": [
      {
        "id": "a1b2...",
        "nickname": "阿攀",
        "presses": 184200,
        "distance": 421500.0,
        "activeDays": 11,
        "kudosMonth": 18,
        "platform": "macos",
        "status": "coding"
      }
    ]
  }
  ```
- 客户端「好友榜」页签切换条扩展为：**`今日` | `本周` | `本月`**（注：当前已支持日榜及挑战周榜，v1.3.0 正式为排行榜提供统一的三段式周期切换：`今日` 展示单日榜单、`本周` 展示周一至周日累计榜单、`本月` 请求 `/v1/board?month=YYYY-MM` 展示自然月累计榜单，均按 `presses` / `distance` 排序并标注活跃天数）。

#### 4.4 小组手动状态标签（`PUT /v1/membership/status`）
- **隐私红线**：状态**仅由用户手动点击选择**，绝不检测、推断或上传任何前台应用/窗口信息。
- **数据库迁移**：`members` 表通过 `ALTER TABLE` 增量新增 `status TEXT` 与 `status_day TEXT`。
- **接口定义**：
  - `PUT /v1/membership/status`（Bearer Token）
  - 请求体：`{"status": "coding" | "grinding" | "chilling" | "meeting" | "focus" | null}`
  - 预设枚举说明：
    | 枚举值 | 中文显示 | 英文显示 | 徽标 |
    | :--- | :--- | :--- | :--- |
    | `coding` | 专注编码 | Coding | `💻` |
    | `grinding` | 疯狂赶需求 | Shipping | `🔥` |
    | `meeting` | 开会沟通中 | In Meeting | `🎙️` |
    | `chilling` | 摸鱼充电中 | Chilling | `☕` |
    | `focus` | 勿扰冲刺 | Deep Focus | `🎧` |
    | `null` | 清除状态 | Clear | — |
- **自动过期与撤回规则**：
  - 设置状态时记录服务端当前北京日期 `status_day = today().isoformat()`；
  - `GET /v1/board` 返回成员 `status` 时判断：`m.sharing = 1 AND m.status_day = <today>` 时才返回 `m.status`，否则返回 `null`（即**次日北京时间零点自动清空，不隔夜残留**）；
  - 当成员关闭共享（`PUT /v1/sharing` `enabled: false`）时，立即执行 `UPDATE members SET status = NULL, status_day = NULL WHERE id = ?`。

#### 4.5 滚轮周挑战：「滚轮冲浪手」（协议扩展）
- **数据库迁移**：`challenge_scores` 表新增：
  ```sql
  ALTER TABLE challenge_scores ADD COLUMN scroll_meters REAL NOT NULL DEFAULT 0;
  ALTER TABLE challenge_scores ADD COLUMN scroll_notches INTEGER NOT NULL DEFAULT 0;
  ```
- **上报接口扩展（`PUT /v1/challenge-scores`）**：
  - 请求对象新增可选字段：`scrollMeters`（`Float`, `0 <= v <= 10^6`）与 `scrollNotches`（`Int`, `0 <= v <= 10^8`）。
  - 老版本客户端缺省不传时默认按 `0` 处理，完全向后兼容。
  - SQL `ON CONFLICT` 合并规则保持幂等 `max(scroll_meters, excluded.scroll_meters)` 与 `max(scroll_notches, excluded.scroll_notches)`。
- **挑战与周趣榜结算（`GET /v1/challenges`）**：
  - 仅对已加入 `challenge_members` 且 `sharing = 1` 的成员统计本周累计滚轮米数（`scrollMeters`）；关闭挑战共享时随 `challenge_scores` 一并撤回。
  - 小组周累计滚轮里程碑目标：默认小组协作冲刺 **`100 米`**（`SCROLL_SURFER_GOAL = 100.0`，并在 `awards` 新增 `kind = "scroll_surfer"` 团队徽章）。
  - `weekly_fun_awards` 新增周趣榜奖项：**「滚轮冲浪手」**（本周滚轮米数最高且 `> 0` 的挑战成员，detail 展示 `本周滚轮 XX.X 米 · N 格`）。

---

### M5：周报 / 月报自动回顾与个人轻目标（反内卷护手）

#### 5.1 统一周期报告（周报 / 月报 / 年度报告）
- macOS [PersonalGrowth.swift](../../App/PersonalGrowth.swift) 与 Windows 端对齐统一提供 **「周报」「月报」「年度报告」** 三视图，支持切换「本周 / 上周」「本月 / 上月」「今年 / 往年」。
- 展示维度：总按键、光标米数、滚轮米数、活跃天数、日均/峰值、Top 5 常用键、生物钟高峰时段、期间新解锁快捷键、趣味物理对比、以及可选「合并其他同步设备数据」开关。
- **一键长图导出**：支持生成周报 / 月报 3x PNG 分享长图（可独立开关是否包含滚轮、中键、同步设备合并标记）。
- **温和本地回顾提示**：仅在本地判断（不涉及服务端），默认关闭或可选开启：每周五晚间 18:00 后（或次周一首次打开主窗口时）展示一张可一键关闭的「上周键鼠周报已生成」轻量横幅；每月 1 日展示「上月总结已就绪」。

#### 5.2 个人轻目标与反内卷护手上限（`DailyGoalsConfig`）
不同于传统内卷型打卡，KeyMouseRank v1.3.0 同时支持**正向轻目标**与**健康护手上限**：
```json
{
  "dailyPressGoal": 12000,
  "dailyCursorGoalMeters": 150,
  "handCarePressCap": 25000,
  "sedentaryMinutesCap": 50,
  "remindersEnabled": true
}
```
- **轻量进度环**：在 macOS 菜单栏 Popover、WidgetKit Medium 小组件与 Windows 今日面板/托盘提示中，以温和进度条/环形图展示今日节奏（例如 `6,840 / 12,000 键`）。
- **护手提醒机制**：
  - 当连续活跃分钟数达到 `sedentaryMinutesCap`（且中间无 ≥ 3 分钟自然停顿）时，触发一次本地轻提示（`"连续输入已达 50 分钟，起身喝口水、活动一下手腕吧"`），同一连续窗口内不重复轰炸；
  - 当单日总按键超过 `handCarePressCap` 时，仪表盘状态环转为柔和琥珀护眼色，提示「今日输出已达护手上限，注意让手指休息」，**绝不强行锁死或阻断用户正常办公输入**。

---

### M6：自建服务 Webhook 播报（Server）

面向团队自建用户（局域网 / Docker / Caddy），在 [Server/server.py](../../Server/server.py) 中增加零第三方依赖的 Webhook 播报模块（使用 Python 标准库 `urllib.request`）：

1. **安全与默认关闭**：
   - 默认不启用，需通过启动参数 `--webhook-config /path/to/webhooks.json` 或环境变量 `KMR_WEBHOOK_CONFIG` 显式开启；
   - 仅允许向配置的 `https://` URL（或回环测试地址）发起 POST，禁用重定向并设置 5 秒超时，不阻塞主请求线程。
2. **配置文件结构（`webhooks.json`）**：
   ```json
   {
     "schedules": [
       {
         "groupId": "e4f1...",
         "provider": "feishu",
         "url": "https://open.feishu.cn/open-apis/bot/v2/hook/xxx",
         "dailyTime": "18:30",
         "weeklyTime": "FRI 18:00",
         "language": "zh-Hans",
         "enabled": true
       }
     ]
   }
   ```
3. **支持平台模板**：`feishu`（飞书交互卡片/富文本）、`wecom`（企业微信 Markdown）、`slack`（Slack Block Kit）、`discord`（Discord Embed）。
4. **播报内容与隐私边界**：
   - 仅统计当前 `sharing = 1` 的成员今日或本周排行 Top 5、小组总敲击与已完成的周挑战奖章；
   - **绝不包含任何成员 Token、设备标识、非共享成员记录或原始键位分布细节**。
5. **调度与调试能力**：
   - 服务端内嵌轻量调度器（每 30 秒检查一次北京时间 `HH:MM` 与去重标记 `last_sent_key`，避免重复发送）；
   - 提供 CLI 调试命令：`python3 Server/server.py --db ./leaderboard.sqlite3 --webhook-config ./webhooks.json --test-webhook`。

---

### M7：开源分发体验与轻量更新检查

1. **包管理器分发模板与 CI 自动化**：
   - 新增 `packaging/homebrew/keymouserank.rb`（Homebrew Cask 模板，指向 Universal `.dmg` 与 `sha256`）。
   - 新增 `packaging/winget/` 与 `packaging/scoop/keymouserank.json`（Windows 包管理器清单模板，指向 NSIS `.exe` 安装包）。
   - 扩展 `.github/workflows/` 发布工作流：打 Tag（如 `v1.3.0`）时自动生成 macOS Universal DMG、Windows NSIS Setup、Checksum 与包管理器清单校验。
2. **双端手动「检查更新」**：
   - 设置页新增「检查更新」按钮（不自动静默后台上报任何机器码、系统版本或统计数据）。
   - 点击后仅对 GitHub Releases API（`https://api.github.com/repos/<owner>/KeyMouseRank/releases/latest`）发起一次只读 `GET` 请求，比对本地 `CFBundleShortVersionString` / `package.json` 版本号，若存在新版本则展示 Release Notes 摘要与下载链接。

---

### M8：长期数据冷热归档（`archive-YYYY.json`）

延续 [docs/v1.1.0/requirements_backlog.md](../v1.1.0/requirements_backlog.md) 的预留设计，解决长期使用 1～3 年以上后主数据文件 `activity.json` 持续膨胀导致序列化耗时增长的问题：

1. **目录与文件分层**（macOS `Application Support/KeyMouseRank/` 与 Windows `%APPDATA%/KeyMouseRank/` 一致）：
   ```text
   KeyMouseRank/
   ├── activity.json           # 热数据：当前北京自然年 days + shared/challenge/externalDevices/unlockedShortcuts
   ├── archive-2025.json       # 冷数据：已封存的自然年 DailyActivity 字典（仅含该年 days）
   └── archive-2024.json
   ```
2. **归档触发时机**：
   - 应用启动加载或跨入北京时间新一年（`1月1日 00:00:00 +08:00`）时，检查 `activity.json` 中是否存在早于当前年份的 `YYYY-MM-DD` 键；
   - 若存在，按年份拆出后原子写入 `archive-<YYYY>.json`（macOS 设置 `0o600` 权限，若已存在则按同日 `max` 安全合并后落盘），再从 `activity.json` 的热 `days` 中移除，确保主循环每 5 秒写盘仅序列化当年的轻量化数据。
3. **懒加载与透明合并**：
   - 应用日常运行（今日概览、菜单栏、好友榜上报）只读写内存中的当前年热数据；
   - 当用户打开「历史趋势」「图鉴成就（累计里程碑）」「年度报告（切往年）」或执行「导出个人备份 v2 / Sync Folder 写入」时，按需读取并缓存对应年份的 `archive-YYYY.json`；
   - 导入历史备份（合并/覆盖模式）时，若包含往年日期，自动路由写回对应的 `archive-YYYY.json`。

---

### M9：键盘热力图多布局扩展

在现有 `紧凑布局（60%）` 与 `全尺寸（含小键盘）` 基础上，为 macOS [FunInsights.swift](../../App/FunInsights.swift) 与 Windows [KeyboardHeatmap.tsx](../../Windows/src/components/KeyboardHeatmap.tsx) 统一新增多布局切换器：

| 布局枚举 | 适用键盘 | 关键分区 |
| :--- | :--- | :--- |
| `compact60` | 60% 紧凑布局 | 主字母数字区 + 基础修饰键（延续 v1.0 极简结构） |
| `macbook` | MacBook 笔记本布局 | 含独立 F1–F12 行、`fn/Control/Option/Command` 及倒 T 方向键 |
| `ansi75` | 75% 紧凑配列 | 含 F 功能行 + 右侧导航列（`Delete / Home / PgUp / PgDn / End`）+ 方向键 |
| `tkl87` | 80% TKL（87 键） | 标准 60% + F 区 + 独立六键编辑区（`Insert/Home/PgUp/Del/End/PgDn`）+ 方向键 |
| `full104` | 全尺寸（104 键） | TKL 87 键 + 右侧独立小键盘区（`小键盘 0–9`、`+ - * / .`） |

> 所有布局仅决定键帽渲染拓扑，底层统计与 `KeySpec.keyName` 均引用同一套规范键名字典；用户切换的默认布局持久化至本地偏好。

---

## 3. 数据模型与端云接口兼容性矩阵

| 层级 | v1.3.0 新增/变更项 | 向后兼容策略 |
| :--- | :--- | :--- |
| **本地 `activity.json` & `archive-YYYY.json`** | `ActivityFile` 保持既有字段，往年 `days` 自动拆入 `archive-YYYY.json`；配置层新增 `appLanguage`、`syncFolderBookmark/Path`、`dailyGoals`、`keyboardLayoutMode` | 所有新配置均有默认值；启动时自动检测老 `activity.json` 中的跨年记录并平滑拆档，零数据丢失 |
| **Windows `DailyActivity`** | 补齐 `rhythm: Option<BTreeMap<u8, RhythmBucket>>` | `#[serde(default)]` 兼容 v1.2.1 已有 `activity.json` 与 `backup-v2.json` |
| **本地备份 v2 / 同步目录** | 复用 `version: 2` Schema，导出时透明合并热数据与归档年 | 100% 兼容 v1.2.1 导入导出格式，无需升级备份版本号 |
| **SQLite `leaderboard.sqlite3`** | `members` 新增 `status TEXT, status_day TEXT`；`challenge_scores` 新增 `scroll_meters REAL DEFAULT 0, scroll_notches INTEGER DEFAULT 0`；保留期 30 天 → 65 天 | 服务启动时通过 `PRAGMA table_info` 检测缺失列并安全执行 `ALTER TABLE` 增量迁移 |
| **REST API `/v1/*`** | `/health` 升级 `1.3`；`/v1/board` 支持 `?month=YYYY-MM` 并新增可选 `status`；新增 `PUT /v1/membership/status`；`PUT /v1/challenge-scores` 新增可选 `scrollMeters` / `scrollNotches` | v1.0–v1.2 客户端连接 v1.3 服务端完全正常；v1.3 客户端连接 v1.1/v1.2 服务端自动根据 `/health.capabilities` 降级 |

---

## 4. 建议研发实施阶段（Phase 1 → Phase 4）

| 阶段 | 包含内容 | 核心里程碑与验证重点 |
| :--- | :--- | :--- |
| **Phase 1：基础底座与跨端核心** | M8 冷热归档 + M2 同步目录 + M1 双语基础框架 | 归档拆解压测、Backup v2 跨年无损导出、同步目录双设备互通与隔离测试、规范键名映射单测 |
| **Phase 2：服务端 v1.3 与 Webhook** | M4 服务端协议扩展 + M6 Webhook 播报 + `/join` 双语页 | `Server/test_server.py` 覆盖 65 天窗口、月榜、状态次日过期、滚轮挑战与撤回、`--test-webhook` |
| **Phase 3：双端体验与玩法升级** | M3 Windows 对齐（5 主题/Rhythm/DayTags/提醒/自启） + M4 客户端接入 + M5 周/月报与护手目标 + M9 多布局热力图 | macOS `xcodebuild test`、Windows `cargo test` & `npm run build`、双端 UI 视觉与交互验收 |
| **Phase 4：开源分发与发布收口** | M7 包管理器模板、更新检查、CI 自动发布、中英文档更新 | 全平台回归测试、端云联调验收清单逐项打勾、Release Tag 发布 |

---

## 5. 全版本统一验收清单（对照 [AGENTS.md](../../AGENTS.md)）

1. **构建与自动化测试**：
   - macOS 主程序构建零错误：`xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build`
   - macOS 单测通过：`xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' test`
   - Windows 前端与 Rust 单测通过：`cd Windows && npm run build && cd src-tauri && cargo test`
   - 服务端单测通过：`python3 -m unittest discover -s Server -v`
2. **授权与安全输入期**：未授权、暂停、锁屏、休眠以及系统安全输入期（`IsSecureEventInputEnabled()`）均零新增计数；手动状态标签绝不探测前台应用。
3. **北京时间零点边界**：跨日、跨周、跨月（月榜统计）、跨年（自动冷热归档）以及手动状态跨日自动失效严格按 `Asia/Shanghai` 执行。
4. **离线重试、去重与隔离**：断网恢复后重复上传保持 `max` 幂等；关闭单组共享即时撤回该组服务端分数、点赞、平台标、状态及滚轮挑战；同步目录 `externalDevices` 绝不混入好友榜。
5. **分享卡与导出隐私**：周报/月报/日分享卡保持默认最小化且可选字段独立开关；所有本地 JSON/CSV/同步文件均不含原始按键、时间戳或坐标轨迹。

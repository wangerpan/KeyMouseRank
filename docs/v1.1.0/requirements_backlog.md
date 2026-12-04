# 键鼠趣味榜（KeyMouseRank）v1.1.0 需求规划与优化清单

> 本文档在 [v1.0.0 需求清单](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.0.0/requirements_backlog.md) 与 [v1.0.0 上下文交接](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.0.0/context_handoff.md) 的基础上，结合代码现状审计与跨公网好友榜需求梳理而成。本轮规划按 **P0 → P1 → P2 → P3** 四个阶段编排，确认范围后再进入研发实现。

> [!IMPORTANT]
> **隐私与架构红线（全阶段必须遵守，对齐 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)）**
> - **系统与架构**：最低部署版本为 macOS 13；客户端使用 AppKit 管理菜单栏及窗口，SwiftUI 绘制页面。
> - **零隐私越界**：本机数据与只读输入监听位于 [Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift)。跨应用输入事件只在内存即时计数，**严禁落盘或上传原始按键序列、逐次时间、前台应用信息与坐标轨迹**。
> - **好友榜分级共享与即时撤回**：默认仅同步日期、每日按键总次数与光标总距离；成员单独确认参加挑战后，才累计和同步挑战所需的每日最常用键及次数（含备选常用键）、有效按键总数、光标米数与左右键点击总数。关闭对应共享须立即撤回服务端个人记录。
> - **联调默认回环**：本地联调服务 [server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) 默认只在回环地址 `127.0.0.1` 启动。
> - **向后兼容**：所有本地 `activity.json`、`UserDefaults` 与服务端 `leaderboard.sqlite3` 新增字段与表结构须平滑兼容 v1.0.0 已有记录。

---

## 版本定位与阶段总览

**v1.1.0 核心定位**：「常驻性能与隐私加固 × 好友榜跨公网与功能完善 × 高频体验补齐 × 工程测试奠基」。

| 阶段 | 主题 | 核心目标 | 涉及范围 |
| :--- | :--- | :--- | :--- |
| **P0** | 核心性能、安全隐私加固与已知缺陷修复 | 降低长期后台常驻功耗与内存扩散，补齐安全输入期静默与文件/钥匙串权限，修复状态卡误报与服务端读锁竞争 | [Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift)、[Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift)、[KeyMouseRank.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/KeyMouseRank.swift)、[server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) |
| **P1** | 好友榜跨公网架构（方案 A）与功能完善 | 打破局域网/自建门槛，采用「官方公网默认 + 私有自建」架构；优先完善端云功能与协议，国内云轻量主机部署后置 | [Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift)、[FriendsView.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/FriendsView.swift)、[GroupChallenges.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/GroupChallenges.swift)、[server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py)（详见 [friends_architecture.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.1.0/friends_architecture.md)） |
| **P2** | 高频体验打磨与个人数据自主 | 增强菜单栏日常可达性，补齐个人汇总备份导出/导入与全尺寸键盘展示细节 | [KeyMouseRank.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/KeyMouseRank.swift)、[FunInsights.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/FunInsights.swift)、[HistoryView.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/HistoryView.swift) |
| **P3** | 工程质量与发布分发体系 | 为 `AGENTS.md` 核心边界补齐端云自动化测试；规范签名/公证与轻量更新检查 | `KeyMouseRankTests`、`Server/test_server.py`、[package_release.sh](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/scripts/package_release.sh) |

---

## P0：核心性能、安全隐私加固与已知缺陷修复（必做）

### P0-1：高频输入采集、渲染与落盘性能优化
- **现状问题**（见 [Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift)）：
  1. 高刷鼠标 `.mouseMoved` 在主线程 RunLoop 逐帧回调 `receive()`，且 `RankDay.calendar` 为计算属性，每次调用 `RankDay.key()` / `record()` 都重复构造 `Calendar` 实例。
  2. `ActivityStore.publish()` 每秒全量比较与广播 `@Published var days: [String: DailyActivity]`，输入活跃期会驱动整个主窗口及侧栏全量 SwiftUI diff 与连胜/标签重算。
  3. `ActivityStore.save()` 每 5 秒在主线程同步 `JSONEncoder().encode(data)` 并全量覆盖 `activity.json`；随着使用年限增长（1～3 年以上），主线程写盘停顿会逐步放大。
- **优化规格**：
  1. **静态日历与当日 key 缓存**：将 `RankDay.calendar` 改为静态缓存常量；缓存当前 `cachedDayKey` 与零点时间戳边界，常规事件直接命中缓存，仅在跨过北京时间零点时刷新。
  2. **高频光标位移节流与后台采样评估**：对连续 `.mouseMoved` 位移在内存做短窗累加或最小步长聚合后落表（不存储原始点序列），或将 `CGEvent` 监听 RunLoop 迁至专用后台输入线程并在毫秒级窗口内向 `@MainActor` 合并投递。
  3. **拆分实时发布粒度**：将 `@Published` 状态拆分为「今日实时摘要（`todaySnapshot`）」与「历史归档字典（`historicalDays`）」，输入活跃期仅刷新今日快照，历史页与图鉴页不再每秒跟随整张 `days` 字典重绘。
  4. **后台原子写盘与冷热归档预留**：将 `JSONEncoder` 序列化与原子写盘移至串行后台 I/O 队列（带快照拷贝防竞态），同时保留 `applicationWillTerminate` 的同步写盘兜底防止丢失最后 5 秒数据；评估并预留按年份拆分归档文件（如 `archive-YYYY.json`）的读取兼容结构。
- **验收标准**：连续高速晃动高回报率鼠标与高频打字期间主界面无掉帧卡顿；切过北京时间零点时今日快照与历史字典无缝切换；强退或正常退出不丢当日累计值。

### P0-2：安全与隐私边界加固
- **现状问题**：
  1. 密码框等系统安全输入期，应用依赖系统层拦截，未在应用层显式静默；
  2. `activity.json` 创建所在目录为 `0o700`，但原子写盘后文件本身未显式收紧为 `0o600`；
  3. [Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift#L582-L586) `storeToken(_:for:)` 直接调用 `SecItemAdd`，未先清理同账号残留项且未指定访问控制属性。
- **加固规格**：
  1. **安全输入期显式静默**：在 [Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift#L726-L752) `InputListener.receive` 入口检测 `IsSecureEventInputEnabled()`，返回 `true` 时立即静默丢弃（仅允许处理 `tapDisabledByTimeout` 等恢复状态，不累计按键与快捷键）。
  2. **本地文件权限收紧**：`activity.json` 每次写入成功后显式设置 POSIX 权限 `0o600`（仅当前用户可读写）。
  3. **Keychain 存储加固**：`FriendsStore.storeToken` 写入前先 `SecItemDelete` 同 `kSecAttrAccount` 旧凭证防止 `errSecDuplicateItem`，并显式配置 `kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`（仅限当前设备、首次解锁后可读，不随 iCloud 钥匙串误同步至其他设备）。
- **验收标准**：在系统密码输入框场景下统计计数不增长；`ls -l` 验证 `activity.json` 权限为 `-rw-------`；重复加入/恢复小组不会因 Keychain 残留导致存储失败。

### P0-3：修复统计状态 `.unavailable` 误报绿点 Bug
- **现状问题**：[KeyMouseRank.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/KeyMouseRank.swift#L1593-L1630) 中 `TrackingStatusBanner` 将 `.unavailable` 与 `.active` 合并在同一 `case` 中，导致系统事件 Tap 创建失败或暂时不可用时，仍显示绿色圆点、标题「正在统计本机键鼠输入」与「暂停统计」按钮；`MenuBarPopoverView` 同样在 `trackingAction` 中把 `.unavailable` 归为「暂停统计」。
- **修复规格**：
  1. 将 `.unavailable` 从 `.active` 分支拆出：状态指示色改为橙色/红色警示态，标题明确为「输入监听暂不可用」，说明文引导用户检查系统输入监控授权或点击重试；
  2. 按钮动作支持触发重试重新挂载 `CGEvent` Tap（或重置监听状态），同步修正 `MenuBarPopoverView` 的文案与图标。
- **验收标准**：模拟或触发 `.unavailable` 状态时，设置页状态卡与 MenuBar Popover 均显示清晰的异常提示与可恢复操作，不再误报绿点运行中。

### P0-4：服务端 SQLite 并发与锁竞争优化
- **现状问题**：[server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py#L214-L216) 当前使用默认 journal mode，且 `GET /v1/challenges` 每次请求都执行 `BEGIN IMMEDIATE` 写锁，高并发刷新时容易互相阻塞触发 `503`。
- **优化规格**：
  1. 数据库初始化与连接开启 `PRAGMA journal_mode=WAL`、`PRAGMA synchronous=NORMAL` 与合理的 `PRAGMA busy_timeout`。
  2. 将 `GET /v1/challenges` 中的纯查询逻辑与按需补写 `awards` / `personal_tier_milestones` 的写入动作解耦：先以只读事务检查，仅在确需写入新奖章或里程碑时再升级/获取写锁并做幂等插入。
- **验收标准**：多线程并发请求 `/v1/board` 与 `/v1/challenges` 无无故 `503` 锁超时；已有数据与奖章结算语义保持完全一致。

---

## P1：好友榜跨公网架构（方案 A）与功能完善

> 详细协议设计、接口定义、数据结构演进与客户端交互流程见专项设计文档：[friends_architecture.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.1.0/friends_architecture.md)。

- **路线决策**：采用 **方案 A（官方公网默认 + 私有自建）**。推进策略为**先完善好友榜功能与端云协议，官方公网国内云轻量主机（Docker + Python 服务端 + SQLite WAL + Caddy 自动 HTTPS）部署上线放最后一步**，并保持本机回环联调 `http://127.0.0.1:8765` 全程可用。
- **核心需求清单**：
  - **P1-1 双模式接入与连接诊断**：内置官方默认服务地址占位/配置入口，入组首页免填 URL 开箱即用；「自定义/自建服务」折叠至设置页与高级选项；提供 `/health` 连通性与延迟诊断，并在界面明确标注「官方托管」或「自定义自建」。
  - **P1-2 邀请链接升级与落地页**：官方模式支持 `https://<host>/join/<code>` 邀请链接与轻量服务端 HTML 落地页（自动唤起 `keymouserank://join?invite=<code>`，未安装时提供引导）；私有模式兼容附带 `server=` 参数的 `keymouserank://` 链接，并评估兼容带端口的自建 HTTPS 服务。
  - **P1-3 修改组内昵称**：新增 `PUT /v1/membership/nickname`，允许已入组成员随时修改昵称（1–24 可见字符校验），榜单、个人标识与本周趣榜实时生效。
  - **P1-4 群主身份转让与防误解散**：新增 `POST /v1/group/transfer-owner`，允许群主在小组管理页将群主权限移交至其他组员；群主点击「退出小组」时若组内仍有其他成员，引导选择先转让群主再退出，或显式二次确认解散。
  - **P1-5 轻量化身份恢复（免注册换机迁移）**：不引入手机号/邮箱账号体系，支持生成一次性恢复凭证并在新 Mac 上通过 `POST /v1/membership/recover` 恢复小组身份并自动轮换吊销旧 Token，解决重装/换机掉出小组与丢失群主权限的问题。
  - **P1-6 多小组支持（正式纳入 v1.1.0）**：将 `FriendsStore` 从单小组 `State?` 升级为多小组 `WorkspaceState`，支持同时加入并快速切换多个小组（如「同事组」「朋友组」）；每组独立保存 Keychain 凭证、独立榜单共享与挑战共享开关，支持在不同小组使用不同昵称；[Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift) 按 `memberID` 隔离各组共享与挑战累计数据，关闭或退出单组时互不影响；分享卡排名与设置页管理按当前活跃小组及各组维度清晰展示，并自动无损迁移 v1.0.0 单组 `friendsState`。

---

## P2：高频体验打磨与个人数据自主（纯客户端）

### P2-1：菜单栏状态栏增强
- **目标**：让用户无需点开 Popover 即可在系统顶部菜单栏感知当日输入状态与趣味进度。
- **功能规格**：
  1. 在设置页「外观与主题 / 统计」增加菜单栏显示样式选项（默认「仅图标」，可选「图标 + 今日按键数」「图标 + 今日光标米数」）。
  2. 状态视觉区分：`.paused` / `.unauthorized` / `.unavailable` 时通过半透明或状态符号徽标直观区分，避免误以为仍在统计。
  3. 支持菜单栏图标右键快捷菜单（一键暂停/恢复、打开主窗口、生成分享卡、退出应用）。
- **验收标准**：菜单栏数字刷新节流得当、不触发高 CPU 占用；深色/浅色系统菜单栏下对比度清晰。

### P2-2：本机汇总数据备份、导入与 CSV 导出
- **目标**：补齐长期数据的用户自主权与换机迁移能力，彻底解决目前只有「清除本机历史…」而无导出通道的痛点。
- **功能规格**：
  1. **JSON 全量汇总备份/恢复**：在设置页提供「导出本机备份…」与「导入本机备份…」，导出 `ActivityFile` 中的个人每日汇总与已解锁快捷键记录（不含临时共享缓存，严守零原始按键/零时间戳红线）。
  2. **导入校验与策略**：导入时校验 JSON Schema 与北京日期格式，支持「合并（同日保留较大值或提示选择）」与「覆盖」模式，不破坏当前进行中的当天计数。
  3. **CSV 统计表导出**：导出按日排列的 CSV（日期、按键数、光标米数、左右键点击、活跃分钟、快捷键总数），方便用户做个人表格分析。
- **验收标准**：导出文件权限安全；导入损坏或非法文件时报错回滚，不污染现有 `activity.json`。

### P2-3：全尺寸键盘热力图选项与自定义区间对比
- **目标**：覆盖外接全尺寸键盘用户，并增强历史页的周期对比能力。
- **功能规格**：
  1. 在 [FunInsights.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/FunInsights.swift) 的 `KeyboardHeatmapView` 增加「含小键盘区」布局切换开关（复用 [Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift#L790-L794) 已统计的 `小键盘 0`–`小键盘 9`、`小键盘回车` 等键名）。
  2. 在 [HistoryView.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/HistoryView.swift) 增加对比提示（如最近 7 天 vs 上个 7 天同指标环比变化）。
- **验收标准**：切换键盘布局不引起窗口溢出或裁剪；无小键盘使用记录时视觉仍保持自然可读。

---

## P3：工程质量与发布分发体系

### P3-1：补齐端云自动化测试套件
- **现状问题**：当前 `KeyMouseRank.xcodeproj` 仅包含单一 App Target，[Server/server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) 也无自动化测试脚本，每次改动主要依赖人工验证。
- **功能规格**：
  1. **服务端测试（`Server/test_server.py`）**：基于标准库 `unittest` 覆盖建组/入组/查组、非组员 401/403 隔离、限流、30 天窗口裁剪、挑战共享二次确认与撤回彻底性、幂等 `max` 合并、键帽替补与阶梯马拉松结算、以及 v1.1.0 新增的改昵称/群主转让/身份恢复/WAL 并发读写。
  2. **客户端单元测试（`KeyMouseRankTests`）**：覆盖 `RankDay` 北京时间切日、`DailyActivity` 编解码向后兼容、`FunMetrics` 边界除零防护、`GroupInvitation.parse` 链接安全校验、`ShareView` 可选字段默认关闭及工作日连胜跨周末/跨年边界。
- **验收标准**：`python3 -m unittest discover -s Server` 与 `xcodebuild test` 均可稳定通过。

### P3-2：发布签名、公证支持与轻量更新检查
- **现状问题**：[package_release.sh](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/scripts/package_release.sh) 目前仅使用 `CODE_SIGN_IDENTITY="-"` 临时签名，新版本覆盖安装时 macOS TCC「输入监控」权限会失效，需要用户重新开关授权。
- **功能规格**：
  1. 在 [package_release.sh](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/scripts/package_release.sh) 中增加可选环境变量支持（如 `DEVELOPER_ID_APP` 与 `NOTARY_PROFILE`），有证书时自动执行稳定签名与 `xcrun notarytool` 公证装订，无证书时优雅回退 ad-hoc 打包。
  2. 在设置页或关于弹窗提供手动「检查更新」按钮（仅请求只读 Release 元数据，无后台静默上传行为），提示新版本发布说明与下载指引。

---

## 数据模型与接口兼容性总览

| 层级 | 变更项 | 兼容策略 |
| :--- | :--- | :--- |
| 本地 `activity.json` | 优化读写与预留按年归档结构；导入/导出基于已有 `ActivityFile` 汇总结构；按 `memberID` 隔离多小组共享/挑战累计（如 `groupShared` / `groupChallenge`） | 所有新增字段采用 `decodeIfPresent` 可选解码，原有单组 `shared` / `challenge` 自动挂接到旧单组 `memberID` 下，100% 兼容 v1.0.0 文件 |
| 本地 `UserDefaults` | 菜单栏展示偏好、默认/自定义服务模式切换字段、多小组 `WorkspaceState` 配置 | 首次加载时检测旧版单组 `friendsState`，自动无损迁移为单元素多小组 `WorkspaceState` |
| 服务端 `leaderboard.sqlite3` | 开启 WAL；扩展成员/恢复相关表或列（详见 [friends_architecture.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.1.0/friends_architecture.md)） | 启动时自动 `CREATE TABLE IF NOT EXISTS` 与 `ALTER TABLE` 增量迁移，不破坏现有组与奖章 |
| REST API `/v1/*` | 保留既有 `/v1/board`、`/v1/scores`、`/v1/challenges` 等全部接口，新增改昵称、转让、恢复及 `/join/<code>` 落地页 | 老版 v1.0.0 客户端连接新服务端继续正常运行，新接口做好版本兼容兜底 |

---

## 全阶段统一验收清单（对照 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)）

1. **构建与测试**：`xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build` 零错误通过；服务端与客户端单元测试全绿。
2. **授权与暂停**：无输入监控权限、暂停统计、休眠、锁屏、会话切换以及**系统安全输入期**均不产生任何新计数；`.unavailable` 状态提示准确不误报。
3. **北京时间零点**：跨日切日、今日快照重置、贡献日历、连胜与服务端挑战结算严格按 `Asia/Shanghai` 执行。
4. **离线重试、去重与多小组隔离**：断网恢复后补传累计值保持 `max` 幂等合并；关闭单组榜单共享或挑战共享后仅撤回该组服务端个人记录与阶段章，其他小组数据与累计互不干扰。
5. **非组员隔离与身份边界**：非组员 Token 无法读取榜单、挑战、周报或执行改名/转让/踢人操作；身份恢复后旧凭证立即失效。
6. **分享卡与导出隐私**：分享卡扩展字段维持默认最小化且可独立取消；本地 JSON/CSV 导出仅包含每日统计汇总，绝不泄露原始按键或时间序列。

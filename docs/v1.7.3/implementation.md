# V1.7.3 · 我的工作记录

[开发基线](roadmap_and_spec.md) · [R1 原型存档](PRODUCT.md) · [跨版本验收](../v1.7/review.md) · [English](#english-summary)

macOS 和 Windows 客户端开发版本为 1.7.3，Mac 主程序与小组件构建号 179。保留原有单份草稿和结算单格式。未增加输入监听、系统权限、上传字段或服务协议。此记录只覆盖开发与本地测试，未打包、覆盖安装或发布。

## 体验路径

| 从哪里开始 | 可以核对什么 |
| --- | --- |
| 键鼠秒表 → 复盘 | 默认北京本周截至今天。按类别、日期和净时长筛选，切换每日完成数与时长，点日期、环图、图例或分类行查看原单。并列最长可以一起查看 |
| 键鼠秒表 → 任务记录 | 默认全部。每页 10 份，最近结算的在前。详情可以跨页翻单，删除后看相邻项。已有草稿时返回当前任务，否则可用原类别开始一份空白任务 |
| 对比结算单 | 跨页勾选 2–4 份。更换基准不重排，点击原单只沿勾选顺序翻看，返回保留基准和位置。删除所选原单后退出对比 |
| 计时 → 常用类别 | 手动置顶类别，其他类别仍可用。菜单栏或托盘按固定预设次序开始任务，不展示常用标记、已有类别或历史。结束时打开相应结算单 |

## 数据与交互约定

- [Swift 查询](../../App/TaskReview.swift)和[Rust 查询](../../Windows/src-tauri/src/task_query.rs)在同一份本机历史快照上按北京结束日筛选。先算全量，再返回当前页、至多 31 个日值和指定明细。趋势分段不缩小总数。重复、缺失或不属于结果的 ID 不能作为对比或翻单目标。
- [Mac 宿主](../../App/Activity.swift)和[Windows 宿主](../../Windows/src-tauri/src/privacy_api.rs)在后台计算后重验修订、日期和保护状态。[共享界面](../../Tests/fixtures/v173/privacy.js)只对仍可见的当前请求应用结果。复盘静止时定期检查状态，不随计时重算历史。日期切换、历史变化或主动操作会重新查询。
- [Mac 结算](../../App/AppPrivacy.swift)与[Windows 计时](../../Windows/src-tauri/src/task_clock.rs)复用现有计时器。菜单和主窗口按修订与目标 ID 复核。全局暂停或监听不可用时只允许读取可信历史。紧急隐藏会清除内容并中断任务，恢复后需手动继续。完全排除规则在隐藏、恢复、重读后仍有效。
- 常用类别只存八个预设的选中位。[Mac 加密存储](../../App/PrivacyVault.swift)与[Windows 加密存储](../../Windows/src-tauri/src/win_vault.rs)分开保存偏好和账本，写入后回读核对。偏好损坏回到默认顺序。清空全部单据保留未结算任务和常用类别，健康重置应用授权保留任务与偏好。清空本机历史或放弃损坏原库重建才一并删除。
- 原样确认筛选保留「仅看最长任务」。少于两份时对比不可用，提示调整条件。差值按原始数据计算，微小变化显示方向和精度界限，不足一秒不算频率。键盘逐行移动时避开底部多选栏，低高度窗口让选择栏随内容滚动。
- V1.7.4 为[导航与视觉层级整合](../v1.7.4/roadmap_and_spec.md)。顺延后的 V1.7.5 可通过同一天的起止日期打开任务记录，目的页自行核验和读取。V1.7.6 伙伴不读取任务。V1.7.7 沿用匿名秒表状态与入口。尚未增加后续版本的页面。任务、常用类别与复盘结果不进入周报、好友榜、分享、同步、导出、组件或日志。

## 紧急隐藏仅由用户开启

- 在 macOS 和 Windows 端，点击「紧急隐藏」或使用已启用的 Option / Alt + Shift + H 才会进入演示保护。「同时暂停全部」独立控制统计。
- 锁屏、休眠和用户会话切换期间停止统计，关闭敏感弹窗并收起临时显示的名称。等所有中断都解除后，默认返回匿名首页，不用手动退出保护。已开启的演示保护和暂停仍按各自规则生效。中断的秒表需要手动继续。
- 本次回归通过 63 项 macOS 测试、71 项 Rust 宿主测试、17 项前端测试、68 组 Chromium 和 63 组 WKWebView 检查。Windows 前端构建与 x64 MSVC 交叉检查通过。会话事件使用模拟输入，覆盖多项中断叠加、回执迟到和主动隐藏保留。真实锁屏、系统睡眠及远程桌面断开仍需实机验证。

## 首轮验证

| 检查 | 本机结果 |
| --- | --- |
| [macOS XCTest](../../Tests/KeyMouseRankTests.swift) | 61 项通过。包含临时加密库、模拟输入、真实 Swift 与 WKWebView 消息、暂停恢复、结算及指定日期跳转。另做未签名 Release 构建，确认含 arm64 和 x86_64，内置界面脚本与样式和源文件一致 |
| [Rust](../../Windows/src-tauri/src/privacy_tests.rs) | 70 项通过。使用隔离账本与测试存储。Windows x86_64 MSVC 目标通过 cargo xwin check |
| Windows 前端 | 17 项通过，生产构建通过。Vite 提示有压缩前超过 500 kB 的代码块 |
| [共享界面](../../Tests/privacy_ui.cjs) | Chromium 67 组，非持久 [WKWebView](../../Tests/privacy_ui_wk.cjs) 63 组，均通过。新增 R73-A 至 D 使用合成快照，覆盖筛选、四选、删除、失效确认与迟到回包 |
| [周报](../../Tests/weekly_ui.cjs)与[本地服务](../../Server) | 两个浏览器内核各 57 项周报检查通过。Python 本地服务 31 项通过 |
| 补充交互检查 | Chromium 离线加载正式界面，分别以两个平台样式、中英文、350 至 1,150 像素六档宽度检查复盘、选择、四选、对比及详情，未见页面横向溢出。用 Tab 和空格操作 10 行，检查焦点和底部栏的相对位置 |

### 对应主验收与组合场景

| 关联 | 已验证的结果 | 保留的实机检查 |
| --- | --- | --- |
| R73-01、02、08、X73-01 | 跨年同时跨月和跨周，单日 2 份共 1,200 秒、150 键、15 次点击，编程 900 秒占 75%。未结任务不入表。旧修订不能重复结算 | 真实旧版覆盖升级、跨零点及两处系统菜单连点 |
| R73-03 至 07、X73-02 | 23 份分三页，时长四档为 4、1、1、2，最长两份并列。同号新单 ID 不同，重放旧删除和再次开始均失败。Mac 窗口两张单共 100 秒，差值 50 秒 | WebView2 键盘、读屏和系统级缩放 |
| R73-09、12、X73-03 | 仅暂停应用时任务可运行。完全排除在隐藏和重新读取后仍生效，恢复不自启。监听不可用时保留可信历史只读，遮挡清空详情 | 两端真实输入、系统锁屏和权限变化 |
| R73-10、11、X73-04 | 新结算使旧清空确认失效。回拨保留草稿。临时 Mac 加密库核对重启、偏好损坏及两种清理。Rust 模拟写失败和中断清理，保留待清理状态 | Windows 凭据库、真实断电恢复与安装迁移 |
| R73-13、14 | 单日入口、空日清除、2,300 份全量汇总、10 份分页、31 天趋势、空闲轮询和旧回包丢弃 | 持续输入下长期 CPU、内存和菜单响应 |

各测试套件覆盖有交集。上述结果不能替代 Windows 实机、真实权限或升级验收。

## English summary

Version 1.7.3 adds local Stopwatch review, category totals, daily drill-down, repeat, favorites, menu actions and comparisons of two to four receipts. Both clients use Beijing completion dates. A draft is never part of a total. Filters, comparisons and aggregates are transient. Clearing receipts keeps the draft and separately encrypted favorites. Wiping local history removes all three.

Initial checks passed for 61 macOS tests, 70 Rust tests, 17 frontend tests, 31 local server tests, 67 Chromium and 63 WKWebView UI groups, and 57 weekly checks in each engine. The unsigned macOS Release build contains both arm64 and x86_64. The Windows frontend built and the MSVC target passed cross-checking. Windows native menus, WebView2, protected storage, real input, installation migration and sustained load still need device testing. No installer was produced or deployed.

**Manual hide update.** Only the Hide now command or the enabled Option / Alt + Shift + H shortcut starts presentation protection. Session interruptions stop counting and dismiss sensitive views. Once all interruptions end, the app returns to the anonymous home screen unless the user had enabled presentation protection. Existing pauses remain in effect according to their own rules. Interrupted stopwatch tasks require manual resumption.

The follow-up checks passed 63 macOS, 71 host Rust and 17 frontend tests, plus 68 Chromium and 63 WKWebView groups. The Windows frontend build and x64 MSVC target check passed. Session transitions were simulated. Actual system lock, sleep and remote desktop disconnect still need device verification.

# V1.7.4 · R3 实施与本地回归

[详细需求定稿](roadmap_and_spec.md) · [14 项签验表](acceptance.md) · [English summary](#english-summary)

**2026-12-27，正式版 1.7.4，macOS 主程序与小组件 180。** [双端安装包与校验文件](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.4)来自[发布构建](https://github.com/wangerpan/KeyMouseRank/actions/runs/52045331724)。修复 Xcode 26.6 编译超时后，`v1.7.4` 标签从 `2449748` 更新到 `7db44cc`。旧源码归档保留。下文记录 12 月 26 日的开发构建和本机体验版，实机、系统权限与覆盖升级待验项仍保留。

## 先归档，再修改版本

- V1.7.3 / 179 归档取自开发前的工作树，基于 `ce230fe47a1ad4ba4410eb71dfc1be00d3704f4f`，另含当时的文档编辑、需求草案和本地资源。该快照不等同于这个 Git 提交。另存于项目同级 `KeyMouseRank-Archives/2026-12-26-v1.7.3-build179/`，位于打包脚本清理范围之外。
- `KeyMouseRank-v1.7.3-179.zip` 的 SHA-256 为 `c5ff7cce61268bdb947aefc5083eac85062b0bb4fce545033e9e14bc5eeb7575`。先校验并在空目录解压，逐个对比 1,481 个文件的内容和执行位，核对版本、锁文件、Xcode、Tauri、工作流、分发配置和版本说明。已从恢复副本构建 macOS 应用和 Windows 前端。未将凭据、运行数据库、依赖安装目录及构建缓存纳入归档。
- 恢复时先在归档目录执行 `shasum -a 256 -c SHA256SUMS.txt`，再解压到空目录，进入解出的 KeyMouseRank 目录，使用 `shasum -a 256 -c` 校验同一归档附带的 `FILES.sha256`。不覆盖现有工作区或用户数据。

## 入口及数据路径

| 入口 | macOS | Windows |
|---|---|---|
| 主窗、3 组 7 项、来源与返回 | [SwiftUI 主窗与 AppKit 窗口管理](../../App/KeyMouseRank.swift) | [React 主窗](../../Windows/src/App.tsx)和[对话框](../../Windows/src/components/TaskDialog.tsx) |
| 首页安全条、匿名排行、隐私中心与好友共享 | [安全条及保护帘](../../App/PrivacyView.swift)、[权限和共享操作](../../App/R3Sharing.swift) | [隐私中心](../../Windows/src/components/Privacy.tsx)、[共享](../../Windows/src/components/Sharing.tsx)、[命令与清理回执](../../Windows/src/components/privacyRequest.ts) |
| 秒表、历史、复盘、对比 | [原生页面](../../App/R3Tasks.swift)复用 [TaskReview](../../App/TaskReview.swift) | [React 页面](../../Windows/src/components/Stopwatch.tsx)复用 [Rust 查询](../../Windows/src-tauri/src/task_query.rs) |
| 键帽风云榜、应用变化、周报 | [页面](../../App/NativeInsights.swift)和[统计](../../App/InsightMetrics.swift) | [页面](../../Windows/src/components/NativeInsights.tsx)和[统计](../../Windows/src/components/insightMetrics.ts) |
| 伙伴、周报及分享中心 | [来源与校验](../../App/ShareView.swift)、[SwiftUI 编辑器](../../App/StudioEditor.swift) | [React 编辑器及主窗校验](../../Windows/src/components/ShareCard.tsx)、[伙伴图标](../../Windows/src/components/CompanionIcon.tsx) |

- 检查干净构建资源和加载路径。旧业务页面及样式移至[历史测试夹具](../../Tests/fixtures/v173/)，客户端不再加载。Windows 仍由 Tauri 2 承载 React。macOS 的非持久离屏画布只生成图片，不挂载业务控件。保留[伙伴动画](../../Windows/src/studio/motion.js)、[素材](../../Windows/src/studio/art.js)、[画布](../../Windows/src/studio/cardCanvas.js)和[独立游戏](../../Games/worry-crusher/desktop/README.md)。搜索、选择、确认、复制、保存、隐藏及错误处理由平台组件负责。
- 首页离开或失焦即收回显名。清理、撤回和重新授权保留范围与修订检查。个人周报只向编辑器提供周期、覆盖说明与四类可选总量。改选、关窗、切周、保护或来源修订变化使先前请求失效。小组回顾从当前组匹配周次。衣橱跳过整份报告和个人纪录的生成，常用推荐只读取前 7 个完整北京日中符合条件的键频。
- 不新增监听、原始输入存储、上传字段或服务端协议。不改变任务与应用数据的导出边界。仅用户主动操作进入紧急隐藏，系统中断仍有单独的遮挡和统计暂停。

## 本地执行记录

环境为 macOS 27.3.1、Apple Silicon。使用临时库、合成输入、虚构小组、回环服务和隔离浏览器。Windows 部分的 React 测试使用模拟 Tauri 系统接口。未启动用户日常监听、读取个人历史或连接正式好友榜。

| 运行方式 | 实得 |
|---|---|
| Xcode 干净构建与 XCTest | 63 项通过，含 SwiftUI 测试窗口、匿名与读屏标签、任务结算、授权保护、历史读取、清理恢复和图片生成 |
| Windows 锁文件安装、前端测试、类型检查和生产构建 | `npm ci`、`npm test`、`npm run build` 通过，17 项前端测试通过 |
| Rust 与 Windows 目标 | `cargo test --locked` 在 macOS 上 71 项通过，`cargo xwin check --locked --target x86_64-pc-windows-msvc` 通过 |
| 好友榜 | 31 项服务端测试通过。[双端回环](../../Tests/friend_r42.py)分别用 Swift、Rust 执行 8 种异常与兼容场景，覆盖停发次序、离线、身份待核对、旧服务、冲突、错误与部分回执等 |
| 新界面 | [工作区](../../Tests/react_workspace.cjs) 11 组、[主窗布局](../../Tests/desktop_layout.cjs) 40 组、[统计洞察](../../Tests/insight_ui.cjs)、[编辑器](../../Tests/react_share.cjs)及[生产前端资源](../../Tests/desktop_bundle.cjs)检查通过。SwiftUI 首页安全条和排行另跑 40 组 |
| 统计一致性 | [同一组合成样本](../../Tests/insight_parity.cjs)在上海、洛杉矶、奥克兰三个时区执行 Swift 与 TypeScript 实现，核对并列名次、缺周、上期零、周一无可比日、增幅、日期及过期读取 |
| 资源 | 102 角色、4,488 动作、5,100 条对白、角色隔离构建与回退、榜单映射、游戏和桌面资源检查通过 |

### 旧场景如何承接

[前序主用例及组合记录](../v1.7.0/regression_local.md)继续保留 52 个主编号和 40 个组合编号。历史脚本 `privacy_ui.cjs` 与 `privacy_ui_wk.cjs` 各输出 68 和 63 组结果，`weekly_ui.cjs` 及其 WebKit 模式各 57 组，均通过。结果包含历史页面和部分原生桥接断言，只作行为对照，不能累计为本版验收通过数。两组 40 个外观组合也与 40 个隐私组合无关。

| 旧场景 | SwiftUI / Swift 复验 | React / Rust 复验 |
|---|---|---|
| 应用权限、显名、暂停、清理、遮挡 | [XCTest](../../Tests/KeyMouseRankTests.swift) 中 `testPrivacyNativeHomeAndCenter`、`testR42_*` 和系统中断测试 | 工作区、主窗布局、[Rust 保护状态](../../Windows/src-tauri/src/privacy_tests.rs) |
| 好友榜授权与退组、离线重试 | 原生权限命令、Swift 回环 | 工作区、Rust 回环、服务端用例 |
| 排行、反查、变化与周报 | 双端统计样本、周报读取与导出范围、`testV15BundledCardEditor` | 双端统计样本、统计洞察、编辑器及输出拦截 |
| 秒表、历史、分类、复盘、结算单 | `testTaskClock*`、`testTaskReview*` 和原生读取与结算 | 工作区及 Rust 任务测试 |

### 性能读数与限制

- 首页刷新时，macOS 按应用直接查找本次匿名标识，Windows 只遍历所需日期区间。两端都检查同一界面内匿名标识稳定，以及历史行不会混入今天。macOS 的 365,200 条密集日记录、10 万次合成计数及 10 次重开通过，最后一次首页数据查询约 1 ms，仅含查询。
- Xcode Debug 合成输入分别以 100 和 1,000 次/秒运行约 3 秒，位移合计为 300 和 3,000 点。未将高频负载的 CPU 读数当作后台空闲数据。
- SwiftUI 测试窗口中，安全条及排行挂载后等到可访问性树出现真实「仅历史」标签的四次读数为 100.72、96.98、100.24、98.57 ms。包含测试轮询和可访问性树遍历，不含完整主窗启动。两次略超 100 ms。此项没有证明正式首开达标。
- Windows 生产主脚本由 1,277.90 kB 减至 659.21 kB。主窗及分享窗不加载 610.36 kB 的动画脚本。浮窗单独加载，模拟资源不可用时计数仍可显示并随隐藏清除。Vite 对大于 500 kB 的分块仍有提示。体积变化不能代替耗时和 CPU 采样。

## 构建产物核对

macOS Release 主程序为 arm64 与 x86_64 通用二进制，主程序和小组件均为 1.7.4 / 180。Windows 使用 `cargo xwin build --locked --release --target x86_64-pc-windows-msvc --features tauri/custom-protocol` 交叉链接 x64 GUI 可执行文件。链接器提示缺少微软运行库的调试符号（LNK4099）。两端均已制作本地体验包，未对外发布。Windows 原生启动及系统交互尚未验证。

## 逐项证据及剩余条件

下表按[签验表](acceptance.md)编号记录局部证据。两端均须按原条件做完整签验。表中待验项不能用模拟结果替代。

| 编号 | 本地检查 | 仍需补齐的证据 |
|---|---|---|
| U74-01 | 主窗及路由、3 组 7 项、生产入口和旧页面依赖核查 | 两端菜单栏或托盘、实际窗口、失败重试全路径 |
| U74-02 | 侧栏单条状态、主统计取数和合成输入 | 前后台切换与连续真实输入期间的计数、估距、监听数 |
| U74-03 | 固定条、匿名排行、失焦收回、保护和迟到响应 | 实机紧凑菜单、跨窗显名确认、滚动与还焦 |
| U74-04 | 同样本双端计算、应用比较、榜单与周报图像 | 实机完整报表、设备范围、独立窗与系统写出 |
| U74-05 | 任务状态、分页、筛选、12 项指标与重复结算防护 | 首页与菜单并发操作、真实监听中断和恢复 |
| U74-06 | 伙伴绘图、衣橱、徽章、浮窗动画缺失回退 | 跨窗穿搭、游戏焦点排除、穿透与暂停叠加 |
| U74-07 | 双端回环、暂停、撤回、重新授权与回执校验 | 实机跨组往返、在途请求和多端并发 |
| U74-08 | 收紧与扩大边界、清理范围和回执处理 | 原生选择器、凭据库、系统故障及重启后跨入口续清 |
| U74-09 | 单据对比换基准、复盘下钻、返回与首页焦点 | 两端原生返回手势、对象失效与跨模块位置恢复 |
| U74-10 | SwiftUI 窗口和 React 对话框、编辑器与分享预览 | 系统 Sheet、窗口大小变化、菜单与旧模块视觉对照 |
| U74-11 | 首页 5 种主题 × 2 明暗 × 2 语言 × 2 宽度 | 其他迁移区域、独立窗口和真实缩放矩阵 |
| U74-12 | 合成高频输入、稠密历史、布局与构建资源 | 同机对照 1.7.3，监听生效后首开、60 秒平均空闲 CPU、内存和落盘 |
| U74-13 | 取消优先、Esc、防叠加、隐藏和过期写出拦截 | VoiceOver、Narrator、浮窗及多窗口顺序 |
| U74-14 | 主动隐藏与中断分离、恢复、旧修订失效 | 锁屏、睡眠、切换会话与 1.7.2、1.7.3 两条独立覆盖升级及回退 |

## 复跑

按[项目测试规范](../../AGENTS.md)执行 Xcode、npm、Cargo 与 Python 测试。使用已安装的 Playwright 和 Chrome，在根目录逐项运行以下命令，前端产物检查须在 `npm run build` 后执行。

```sh
python3 Tests/friend_r42.py
node Tests/insight_parity.cjs
node Tests/insight_ui.cjs
node Tests/react_workspace.cjs
node Tests/react_share.cjs
node Tests/desktop_layout.cjs
node Tests/desktop_bundle.cjs
node Tests/privacy_ui.cjs
node Tests/weekly_ui.cjs
node Tests/privacy_ui_wk.cjs
WEEKLY_UI=1 node Tests/privacy_ui_wk.cjs
node scripts/insight_buddies.mjs --check
```

## English summary

The verified pre-development archive contains 1,481 files from the V1.7.3 working tree, macOS build 179. Both the macOS application and the Windows frontend built from the restored copy. V1.7.4 build 180 uses SwiftUI and React for feature controls. The platform editors retain offscreen artwork, companion animation and standalone game assets. Weekly exports recheck their source and discard superseded approvals. Both preview packages were built locally. The macOS preview was installed locally. On 2026-12-27 the [v1.7.4 release](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.4) shipped both installers from [build 52045331724](https://github.com/wangerpan/KeyMouseRank/actions/runs/52045331724). The tag moved from `2449748` to `7db44cc` for Xcode 26.6 compatibility. The original archive is preserved.

Local runs passed 63 XCTest, 17 frontend, 71 Rust and 31 server tests. Both clients passed eight loopback scenarios each. The universal macOS Release build and the Windows x64 cross-build linked successfully. The Windows UI ran in Chromium with synthetic system responses. The 14 cases still require desktop verification, including system accessibility, authorized live input, first usable frame, idle CPU and independent upgrades from 1.7.2 and 1.7.3. Two of four synthetic macOS accessibility samples slightly exceeded 100 ms. The production Windows entry script shrank from 1,277.90 to 659.21 kB. Neither measurement establishes real-device performance.

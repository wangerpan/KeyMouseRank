# V1.7.1 第四阶段 · 双端界面实施与验证

2026-12-22　[原型 R1](README.md) · [26 项排查依据](../UI_AUDIT.md) · [隐私规则](../../v1.7.0/privacy_rules.md) · [共享约定](../phase3/README.md)

本次更新客户端工作区，未改版本号、安装包、已安装客户端或正式服务。采用现有统计与存储协议。测试仅用临时库、虚构快照和本地测试服务。

## 体验时优先检查

1. 在今日概览的更多菜单中仅暂停应用统计。分别从首页提示、更多菜单和隐私概览恢复。应用统计恢复后才累计新活动，其他单独暂停不变。
2. 在首页确认临时显名，切换指标、进入详情再返回、打开分享窗或切出窗口。首页应恢复匿名。按键次数卡进入最常用键分布，黑马键卡进入对应键分布。
3. 开始计时，切换到首页，先暂停应用，再暂停全部。全局恢复后手动继续计时。结算后从记录列表打开、返回，检查原页与原项。
4. 从设置或好友榜进入对应小组。暂停保留旧成绩，继续前核对授权。本人撤回无需其他成员确认。核实身份、服务端确认删除、重新授权是三步独立操作。

## 逐项记录

表中的双引擎指 Chromium 和非持久化 WKWebView 运行共享界面。宿主指实际 Swift 或 React 组件。Windows 宿主测试模拟 Tauri 调用。源码核对、构建和运行验收分开记录。

| 编号 | 客户端行为 | macOS 证据 | Windows 证据 |
| --- | --- | --- | --- |
| H01 | 侧栏沿用宿主控件。详情、分布、趋势和结算单选中所属工具，再点同一侧栏入口回到该工具起点 | Swift 宿主列表重入 | React 导航源码与构建 |
| H02 | 工具保留标题栏、统计状态、暂停、紧急隐藏、主题与分享。旧页面的专属按钮随页面收起 | SwiftUI 构建 | React 构建 |
| H03 | 统计、本机汇总、共享三段分别跳转，紧凑模式保留警告 | 主题桥接及 WK 布局 | 5 套宿主主题及布局 |
| H04 | 暂停发送 true，恢复发送 false。保护异常或清理未完成时阻止恢复 | Swift 临时库、双引擎三入口 | React 三入口、Rust 测试 |
| H05 | 区分未开、历史、空白、无正值和受限。无正值不显示显名操作 | 双引擎 | 双引擎 |
| H06 | 确认后仅本次排行读取名称。切指标、失焦、离页及隐藏清除名称并阻止迟到结果 | WK 及 Swift 匿名快照 | React 对话框及跨窗事件 |
| H07 | 四项指标以按钮进入对应分布，样例或没有目标键时不跳个人详情 | SwiftUI 路由与构建 | React 路由与构建 |
| H08 | 热力图及常用键采用可读名称和规范键值。区分键帽、榜单与指标卡的返回位置 | SwiftUI 按钮与焦点源码 | React 鼠标及键盘处理源码 |
| H09 | 首页仅显示秒表运行或暂停状态。共享风险与全局暂停分开，去掉重复的恢复提示 | WK 合成状态 | Chromium 合成状态 |
| T01 | 列表筛选、收藏、排序、占比与返回位置。收藏不扩大权限 | 双引擎 | 双引擎 |
| T02 | 详情和反查按逐款授权显示按键，快捷键另行判断。区分未记录和真实零 | Swift 详情、双引擎 | 双引擎、Rust 数据测试 |
| T03 | 直达对比采用近 30 天，按月分段读取，切换粒度保留观察日期。无效日期或过期结果不复用 | Swift 只读校验、双引擎 | 双引擎、Rust 范围检查 |
| T04 | 计时采用等宽读数与指针刻度。前端仅在可见时更新读数，中断后手动继续 | Swift 秒表、WK | Rust 秒表、Chromium |
| T05 | 任务记录与计时分开。保留列表页，区分放弃草稿、删一单和清空记录 | Swift 结算、WK | Rust 结算、Chromium |
| T06 | 隐私概览按对象区分开关，回显以原生回复为准 | Swift 开关往返 | React 开关往返 |
| T07 | 系统选取器绑定主窗口。路径不交给共享页面，原生校验身份与操作版本 | NSOpenPanel 构建、WK 取消 | HWND 交叉检查、Chromium 取消 |
| T08 | 折叠、预览、暂停、继续、核实、重试和重授权。授权不一致时先核对 | 双引擎、Swift | 双引擎、Rust |
| T09 | 本人撤回与群主解散分开。角色或范围变化使确认失效，离线不报删除成功 | 双引擎、本地服务 | 双引擎、本地服务 |
| T10 | 单应用、区间、全部及附加清理保留预览、范围复核和中断恢复 | Swift 临时库、WK | Rust 临时库、Chromium |
| T11 | 就近菜单按键导航。确认默认聚焦安全选项，Esc 取消还焦。普通计数刷新不关闭菜单 | NSMenu 桥接模拟、取消在前 | React 菜单、取消在后 |
| X01 | 设置入口分别定位权限、时长与快捷键、共享和清理，移除即时删除承诺 | SwiftUI 源码 | React 源码 |
| X02 | 以原小组标识定位。小组消失时提示，避免误操作另一组 | WK 模拟多组 | Chromium 模拟多组 |
| X03 | 敏感输入保护、失焦清理、迟到口令作废。自定义地址明确保存，取消编辑保留原设置 | SwiftUI 源码和输入保护测试 | React 输入保护、Rust 地址校验 |
| X04 | 菜单栏或托盘可选 5、15、60 分钟、至北京零点和手动恢复。单独暂停独立保留 | AppKit 构建、时间测试 | 托盘交叉检查、时间测试 |
| X05 | 冻结显示与停止统计分开，隐藏销毁草稿、详情和敏感焦点，恢复回匿名首页 | WK 隐藏、Swift 保护 | React 幕布、双引擎 |
| X06 | 保留独立分享窗口和浮窗边界，失焦收起发送预览。应用和任务不进分享载荷 | WK 预览、Swift 允许字段 | React 跨窗收回、Rust 允许字段 |

## 验证结果

- [macOS 测试](../../../Tests/KeyMouseRankTests.swift)通过 55 项。包含真实 WKWebView 与临时 Swift 存储的开关往返、首页临时标识过期、列表重入、详情、趋势及结算。
- Windows 前端构建通过，17 项前端测试和 64 项 Rust 宿主测试通过。Windows x64 MSVC 目标通过 cargo xwin check。Rust 测试执行于 Mac。
- [Chromium 脚本](../../../Tests/privacy_ui.cjs)通过 57 组共享功能与 3 组 React 宿主检查。[WK 脚本](../../../Tests/privacy_ui_wk.cjs)通过相同的 57 组共享功能。另各有两组耗时采样。共享用例不得跨引擎相加当作不同需求。
- 30 次合成切页的 P95 分别为 0.8 和 1 毫秒。4 款应用各 365 天的 30 次增量读取及渲染 P95 均为 3 毫秒。数据来自离线页面，不包含真实输入监听、签名检查与磁盘等待。
- Chromium 在 10 个页面、两种平台样式、中英文、明暗外观及 332、470、720、855、856、1080 像素内容宽度下抽查 480 个组合，未检出被检查容器横向溢出或紧凑栏增高。另核对五种主题的实际强调色。字号、系统缩放和读屏需另验。
- 本地服务 31 项测试通过，覆盖成员隔离、撤回与迟到请求等。未访问真实好友榜。

## 与原型的差异及实机待验

首页沿用一个隐私视图，隐私栏和应用排行相邻，避免重复读取排行及创建第二个 WKWebView。保留主程序原有目标和指标卡。复杂授权、删除等表单继续使用共享页面的单层对话框。Mac 显名确认、菜单和软件选择使用 AppKit，Windows 显名确认使用已有 TaskDialog 样式与确认组件。

仍需实机验证两端系统授权下的连续计数及长期资源占用、窗口失焦与读屏还焦、系统选择器、菜单栏和托盘、锁屏及唤醒、分享窗和浮窗遮挡。Windows 另需 WebView2 和高 DPI 验收。尚未进行安装升级、真实服务删除或正式发布。

## English summary

Phase 4 updates the two desktop clients in the workspace. The shared toolbar and navigation cover Today, Stopwatch, App statistics and Privacy. App counting, global counting, timers and group sharing have independent pause controls. Revealing names requires confirmation and ends on focus loss or navigation. Withdrawal needs a matching server receipt. Saving a custom address requires an explicit action.

The 26 rows above distinguish code review, host tests and synthetic checks. The macOS suite passed 55 tests. The Windows frontend passed 17 tests, the Rust suite passed 64 on macOS, and the Windows x64 cross-check succeeded. Both browser engines passed 57 shared scenarios. Chromium also passed three React host checks. All 31 local service tests passed.

The privacy strip and app ranking stay together in a single embedded surface. Multi-step forms retain the shared dialog with platform-specific action order. Desktop permissions, real input, system menus, accessibility, window behavior and Windows WebView2 still need device testing. No packages, installed apps or production services were updated.

# 键鼠趣味榜 V1.7.4 · R2 体验导览

**[打开 macOS R2](macOS-R2.html)　·　[打开 Windows R2](Windows-R2.html)**

[R3 详细需求](roadmap_and_spec.md) · [14 条双端验收](acceptance.md) · [复审与历史回归](review.md) · [English](spec.en.md)

R3 沿用以下 R2 原型核对导航与交互。SwiftUI / React 的实际渲染、系统窗口和性能需在客户端另验。

在浏览器打开任一 HTML，确认顶部显示「V1.7.4 R2 · 原型评审」。所有数据均为虚构样例，操作只在本页内生效。页面不连接网络、不获取系统权限，也不采集真实输入。可随时点「重置」或重新载入。

## 推荐先走这五条路径

### 1　暂停后收紧权限

选择「秒表计时运行中」，点右上角「暂停全部」。在「键鼠秒表」查看原任务，确认不能继续或结算。切到「任务记录」查看一张原单，不能删除或用新任务覆盖旧草稿。

进入「隐私中心 → 应用权限」，尝试撤销逐键授权、添加完全排除或关闭应用统计。在「数据共享」暂停共享。恢复统计后，这些限制仍保留，秒表需要手动继续。

点「重置」，切到「权限不可用只读态」再试。可在「隐私概览」点「模拟恢复监听」。这个操作会保留已收紧的权限。

### 2　亲自触发紧急隐藏

在「今日概览」确认临时显名，切换排行指标或离开窗口，名称应立即收回。再显名一次，进入某款应用详情后返回，首页仍应匿名。

进入「隐私中心 → 本机数据」，打开清理确认框。点弹框内的隐藏图标，或在页面有焦点时按 Mac 的 Option + Shift + H、Windows 的 Alt + Shift + H。试着按 Tab、Shift + Tab 和同一快捷键。焦点只能在保护页内移动，重复快捷键不能退出。

- 点击「退出保护…」后先取消，再次操作并确认，回到匿名首页。
- 在「隐私概览」关闭快捷键，确认仍可使用工具栏的紧急隐藏按钮。
- 单独点「模拟锁屏」再解锁，直接回匿名首页。先主动隐藏再模拟锁屏，解锁后仍须确认退出保护。保护页的「同时暂停全部」只控制本次隐藏附加的暂停。

### 3　依次解决两个共享风险

选择「待回执与未保存并存」，滚动首页，确认顶部安全条始终可见。点「前往处理」，先试错组回执，再试匹配回执。此时另一组暂停设置仍未保存，提示点应保留。点「重试保存」，最后一个风险解除，第二组仍暂停共享。

也可先选该场景，再叠加「权限不可用只读态」。此时即使两个共享问题都处理完，仍要模拟恢复监听，提示点才会消失。

### 4　验证返回路径

- 从好友榜选第二组，点「管理本组共享与撤回」。初始只显示该组。点返回，应回到原组和发起按钮。
- 从设置进入「管理应用权限」，按 Esc 回到原位置。直接点侧栏「隐私中心」时没有返回按钮。
- 在「键鼠秒表 → 任务记录」勾选 2 至 4 张原单，对比并更换基准。查看任一原单后连续返回两次，依次核对基准与所选记录。

### 5　查找原侧栏的三项内容

| 内容 | R2 位置 |
|---|---|
| 今日专注环 | 今日概览 → 顶部指标区 |
| 工作日连胜 | 伙伴与收藏 → 成长与徽章 |
| 本周推荐快捷键 | 伙伴与收藏 → 快捷键图鉴，点击推荐可定位条目 |

## 原型边界

顶部场景菜单用于装载评审样例，切换独立样例会重新初始化演示数据。监听不可用和模拟锁屏可叠加在当前状态上。「重置」恢复初始样例。模拟回执、保存和清理不会改变真实数据，原型的清理确认也不会删掉练习样例。

保留 R1 的简化展示。R2 的结算单对比以净时长、按键、点击和光标估距演示基准与逐层返回。正式客户端仍需保留原有 12 项指标，以及完整筛选、热图、角色、备份和其他已有能力。原型不包含安装或发布操作。

[对照 macOS R1](macOS-R1.html) · [对照 Windows R1](Windows-R1.html)

## English quick start

Open [macOS R2](macOS-R2.html) or [Windows R2](Windows-R2.html) and choose EN. Try the two pending issues together. A wrong-group receipt must leave both warnings intact. Match the receipt, then retry the unsaved pause. Check that the last warning clears without restarting sharing.

Pause counting or simulate an input outage and restrict permissions. Test the hide shortcut inside a confirmation dialog, verify that a second press keeps protection on, and confirm exit to return to anonymous Today. A simulated lock alone does not turn on presentation protection. Review a receipt from a comparison and go back twice to verify the baseline and selection. All actions use offline examples.

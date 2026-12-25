# 键鼠趣味榜 V1.7.3 · 我的工作记录

**R1 原型存档**　[客户端实现与验证](implementation.md) ·　[打开 macOS 版](macOS-R1.html) · [打开 Windows 版](Windows-R1.html) · [场景与核对记录](review.md) · [需求](roadmap_and_spec.md) · [English spec](spec.en.md)

用浏览器打开任一 HTML 即可离线体验。两端使用相同的虚构结算单。评审入口直达「复盘」，侧栏「键鼠秒表」仍先到「计时」。顶栏选场景、切语言和深浅色，应用工具栏的调色盘可切换五种主题。切换样例或刷新会重置数据，顶栏重置按钮回到「本周复盘」。

## 推荐先走这三条路径

1. **查一笔合计。** 本周共 12 份，净计时 11 小时 40 分。点「每日趋势」的 12 月 22 日，核对这一天的 3 张单，返回后切到「完成数」。再点「查看这 12 张结算单」，翻到第 2 页。两页都计入本周。
2. **找出时间花在哪里。** 编程共 4 份，累计 5 小时 21 分，占 45.9%。点环图图例或「分类汇总」中的编程行查看四张原单。返回后试着把日期、多个类别和时长段叠加筛选，核对分母是否随之改变。表尾的「最长任务」可以查到并列的原单。
3. **对比同类任务。** 选「评审场景」中的「三张结算单对比」，先看 #119 相比 #123 多出的 37 分钟，再将 #119 设为基准。点类别名称查看原单，用「上一条」「下一条」沿选择顺序翻单。返回对比，点「调整选择」回到原勾选状态。缩窄窗口后核对每项指标下的基准和差值。

## 接着试一次完整计时

在「首次使用」中收藏一个类别，开始计时，点「模拟一组输入」。每组增加 60 键、12 次点击、8 米光标移动、5 格及 16 点滚动。试试「模拟完全排除」、退出排除、暂停和继续。通过菜单栏或系统托盘结束，查看结算单，再点「再来一次」。只带入类别，计数从零开始。

在运行中或删除确认框内按 **Option / Alt + Shift + H**。恢复只到匿名的今日概览，原单和对比不自动重开，受中断的任务须手动继续。顶栏更多菜单的「模拟重开」在本次页面内保留收藏和草稿，真实刷新会重置。

## 设计与边界

- 延续[上一版界面](../v1.7.2/PRODUCT.md)与[双端规范](../../AGENTS.md)。Mac 采用分段控件和附窗表单，取消在前。Windows 采用选项卡和居中对话框，取消在后。破坏性确认默认聚焦取消。原型用网页模拟两端外观，评审工具条与产品区域分开。
- 计时、任务记录、复盘、分类、详情、对比、菜单栏和托盘均可操作。今日概览与隐私中心只呈现本轮关联入口。系统窗口按钮为外观示意。
- 仅在页面内处理虚构样例。无需安装、联网、系统输入监控或账号。没有全局键鼠采集、真实应用识别、持久存储、同步、分享或导出。模拟删除不影响本机数据。本页为 R1 交互评审原型存档，客户端实现与验证见[客户端实现与验证](implementation.md)。

## English quick start

The links below open the archived demo. See the [client build and verification notes](implementation.md#english-summary) for the implementation.

Open either [macOS](macOS-R1.html) or [Windows](Windows-R1.html) in a browser and select **EN**. Start in Review, open a day or category, and go back to the same filter. The sample week has 12 receipts totaling 11 h 40 min. Coding accounts for 5 h 21 min across four receipts. Choose **Compare three receipts** to change the baseline, inspect originals and edit the selection. Narrow windows group values by metric.

Use **First use** to favorite a category, simulate activity and finish a task from the menu bar or tray. Option / Alt + Shift + H hides the page. Restore returns to Today, with interrupted tasks waiting for manual resumption. Demo controls simulate a restart within the tab. Reloading resets fictional data. The preview runs offline without input monitoring, accounts, persistence or sharing. [Review scope](review.md)

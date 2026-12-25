# V1.7.3 R1 · 原型体验与核对记录

[体验导览](PRODUCT.md) · [macOS](macOS-R1.html) · [Windows](Windows-R1.html) · [主验收 R73](roadmap_and_spec.md) · [组合验收 X73](../v1.7/review.md)

**本轮结论**　两份离线原型可进入体验评审。下表的编号标注需求关联，原型检查限于虚构输入和页面交互。客户端 14 条主验收与 4 个组合场景仍须在实施后执行。

## 21 个可切换场景

| 评审场景 | 建议操作与预期 | 关联 |
|---|---|---|
| 本周复盘 | 以北京 2026-12-24 为今天。四天分别为 162、187、222、129 分钟，合计 700 分钟，12 份，平均 58 分 20 秒，20,967 键，3,488 次点击。切换「完成数」每天各 3 份 | R73-03、04 |
| 三张结算单对比 | #123 作基准，#119 净时长多 37 分钟，#112 时长相同。更换基准后差值反向，勾选顺序不变。点名称查看曾中断或跨日的原单 | R73-05、06 |
| 全部 23 张结算单 | 10、10、3 分页。跨页选满 4 份，第 5 份不可选。更改筛选先取消再确认。对比中进原单删除，旧对比和选择清除。删除最新单后可新建同号单 | R73-03、05、07 |
| 跨周算例 · 两张单 | 周日开始的编程单在周一结算，和学习单共 20 分钟、150 键、15 次点击，编程占 75%。草稿不计。按编程、学习的顺序勾选，差值为 −10 分钟、−90 键、−9 次点击 | R73-02 |
| 跨月结算 | 11 月末开始，12 月 1 日结算。查开始日没有该单，查结束日整单只出现一次 | R73-02 |
| 跨年结算 | 从 2026 年跨至 2027 年。核对起止日期及与跨周相同的两单算例 | R73-02 |
| 不足一秒与并列 | 净秒数为 0、0.9、1、899、900、1,800、3,600、3,600。四档筛选应有 4、1、1、2 份。最长两份可查。前两份无频率和对应差值 | R73-04、06 |
| 零时长 | 2 份，平均和最长为零。占比不可计算，保留真实完成数 | R73-06 |
| 首次使用 | 去计时、收藏、开始、模拟输入、暂停、跨日结算、再来一次。让已有草稿与另一张单共存，检查不会覆盖草稿 | R73-01、08、12 |
| 升级后有未结任务 | 草稿保持暂停。手动继续后分别试菜单和主窗，检查中断标记和结束日 | R73-01、09 |
| 监听不可用 | 可读历史与对比。不能开始、继续或清空。模拟恢复后手动操作 | R73-09 |
| 全局暂停 | 与仅暂停应用统计对照，恢复全局不自动继续秒表 | R73-09 |
| 历史读取失败 | 不展示虚假零值，重新核对后载入完整样例 | R73-11 |
| 重复记录 ID | 记录标识冲突，收起汇总与任务操作，不把两份静默合并 | R73-07、11 |
| 下一次保存失败 | 开始失败不报成功，无自动重试。关闭提示再手动开始 | R73-11 |
| 清空前记录变化 | 预览后模拟新增第 24 张单，旧确认失效，重新查看范围 | R73-10 |
| 系统日期回拨 | 结束日早于开始日，保留草稿。校正日期后手动重试 | R73-11 |
| 重复提交 | 开始、暂停、结束分别模拟旧请求再次到达，只增加一张单 | R73-08 |
| 长历史 · 2,300 张 | 230 页，每页最多 10 张。复盘选「全部」查看全量，趋势每段最多 31 个日期 | R73-14 |
| 指定结算日入口 | 从指定的 12 月 23 日打开 3 张单，返回复盘。改选无单日期后可清除筛选 | R73-13 |
| 延迟读取与隐藏 | 读取期间立即隐藏并恢复，约 3.5 秒后旧复盘仍不重开 | R73-11、12 |

## 统计、保护与版本衔接

- 复盘按北京结算日取日期、类别和时长的交集，多个类别取并集。点击为左中右合计。净时长扣除暂停并保留空闲时间。占比用筛选结果的总净时长作分母，逐类保留一位小数，合计可能不等于 100%。对比为各项减基准，频率先用原始秒数计算，差值不代表效率。
- X73-01、02 可分步体验草稿中断、重复提交、跨页选择、删除和展示编号复用。X73-03 可从计时、隐私中心与隐藏快捷键体验保护切换。X73-04 可对照清空全部结算单和清空本机样例历史，前者保留草稿和收藏，后者同时清除。顶栏模拟重开只保留当前页面内的数据。
- [V1.7.4](../v1.7.4/roadmap_and_spec.md) 预演按结算日打开记录和返回，未引入手账数据。[V1.7.5](../v1.7.5/roadmap_and_spec.md) 的伙伴不读取任务。[V1.7.6](../v1.7.6/roadmap_and_spec.md) 的首页入口只显示匿名秒表状态。任务未加入个人周报、应用分析、好友、备份或分享。

## 本轮检查结果

| 检查 | 范围与结果 |
|---|---|
| 离线交互 | 两份文件在 Chromium 和非持久 WKWebView 各跑宽、窄两档，共 8 次运行，每次通过同一组 81 条断言。覆盖汇总、跨页、日期校验、对比、计时、失败、删除、保护、语言主题与返回 |
| 走真实页面控件 | Chromium 宽窄各试两端。点击分类后焦点回原行，Tab 留在表单，Esc 取消，删除确认回车默认取消，隐藏清除旧弹框，模拟重开保留收藏并中断计时，迟到结果未重开旧页 |
| 布局 | 350 至 1,512 像素间 9 个宽度，两端、中英文、9 个页面状态共 324 次主要容器溢出检查，未发现横向溢出。五主题与深浅色交替抽样。另在 2 倍像素密度下检查两端宽窄窗口的 21 个场景，均有正文且未发起外部请求 |
| 可用性修订 | 复盘对比入口直达多选，分类返回聚焦发起项。独立截图复核提出的窄窗原单提示和宽窗表头对齐两项均已修正并通过定向复核 |

**待客户端实施后验证**　原生控件和系统读屏、Windows WebView2 实机、真实监听与权限切换、锁屏及多窗口、并发和伪造请求拒绝、加密迁移与断电恢复、权限重置与普通或扩展清理、长期负载与资源占用、真实数据出口隔离。页面内按样例计算，无法证明原生分页、存储或系统级保护。

## English verification summary

Use the scenario picker to switch among 21 fictional situations. Check the week total of 700 minutes, filters spanning three pages and two to four receipts per comparison. The overnight example counts both completed receipts on the Beijing end date and excludes the draft. With Coding as baseline, Learning differs by −10 minutes, −90 keys and −9 clicks. Hiding clears private views and returns to Today. Clearing receipts keeps favorites and drafts. Clearing the entire demo history removes them.

All eight wide and narrow runs passed the same 81 browser assertions across Chromium and WKWebView. The layout sample covered 324 combinations. Both comparison presentation issues were corrected and rechecked. Native accessibility, monitoring, protection, storage, concurrency, migration, performance and Windows device testing remain pending. The R73 and X73 references indicate coverage targets for future client verification.

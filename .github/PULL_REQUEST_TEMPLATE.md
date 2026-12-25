## 改动说明 / Summary

<!-- 请简述本 PR 的修改动机、变更内容与关联 Issue / Briefly describe the motivation, changes, and related issues. -->

## 影响范围 / Impacted Areas

- [ ] macOS 客户端 (`App/`, `Widget/`, `Tests/`)
- [ ] Windows 客户端 (`Windows/`)
- [ ] 好友榜服务端 (`Server/`)
- [ ] 文档与工程配置 (`README*`, `docs/`, `.github/`)

## 隐私与对齐核对清单 / Checklist

- [ ] **输入与本机数据**：未保存或上传原始按键序列、逐次时间及坐标轨迹。应用统计默认关闭，授权汇总及独立排除规则按最小范围本机加密。应用数据与任务记录不进入同步、好友榜、分享卡、个人导出或日志。
- [ ] **双端与服务端一致性**：若改动口径、键名映射、备份 v2 或 `/v1/*` 协议，已同步评估 macOS / Windows / Server。
- [ ] **边界检查**：已核对权限缺失、暂停、北京时间零点、离线去重和跨组隔离。暂停保留历史，撤回立即停发，服务端删除须有匹配回执。
- [ ] **双端 UI**：涉及界面时，已按 [AGENTS.md](../AGENTS.md) 对照同端旧模块，检查首页和关联入口、主题与语言、菜单弹框、焦点及紧急隐藏，并区分模拟和实机结果。
- [ ] **文档双语同步**：如更新对外文档，已同步更新中英文版本且未包含本机绝对路径。

## 本地验证结果 / Verification

<!-- 请附上实际运行的测试命令及通过情况，如 xcodebuild test、npm run build、cargo test、unittest / List test commands run and results. -->

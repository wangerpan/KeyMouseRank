## 改动说明 / Summary

<!-- 请简述本 PR 的修改动机、变更内容与关联 Issue / Briefly describe the motivation, changes, and related issues. -->

## 影响范围 / Impacted Areas

- [ ] macOS 客户端 (`App/`, `Widget/`, `Tests/`)
- [ ] Windows 客户端 (`Windows/`)
- [ ] 好友榜服务端 (`Server/`)
- [ ] 文档与工程配置 (`README*`, `docs/`, `.github/`)

## 隐私与对齐核对清单 / Checklist

- [ ] **隐私检查** 不保存或上传原始按键序列、逐次事件时间或光标轨迹。应用数据和任务记录不上传，不进入好友榜、同步、导出或分享卡。已核对应用统计默认关闭及逐款授权。
- [ ] **双端与服务端一致性**：若改动口径、键名映射、备份 v2 或 `/v1/*` 协议，已同步评估 macOS / Windows / Server。
- [ ] **边界检查**：已核对权限缺失/暂停、北京时间零点（UTC+8）、离线重试去重、非组员隔离与共享开关撤回。
- [ ] **文档双语同步**：如更新对外文档，已同步更新中英文版本且未包含本机绝对路径。

## 本地验证结果 / Verification

<!-- 请附上实际运行的测试命令及通过情况，如 xcodebuild test、npm run build、cargo test、unittest / List test commands run and results. -->

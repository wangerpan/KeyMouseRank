[简体中文](SECURITY.md) · [English](SECURITY.en.md)

# 安全与隐私政策 (Security Policy)

KeyMouseRank 是一个以「只读本地统计」和「最小化共享」为核心设计原则的桌面工具。本文档说明项目的隐私安全边界、支持版本与漏洞报告途径。

---

## 隐私架构与可审计位置

你可以直接检查源代码以验证以下承诺：

| 保护维度 | 客户端 / 服务端实现方式 | 核心源码位置 |
| --- | --- | --- |
| **只读输入监听与安全输入静默** | macOS 采用 `CGEvent.tapCreate(..., options: .listenOnly)`，并在 `IsSecureEventInputEnabled()` 返回 `true`（密码框、安全输入场景）时立即丢弃事件；Windows 采用 Raw Input 并响应锁屏/休眠事件暂停统计 | [`App/Activity.swift`](App/Activity.swift)、[`Windows/src-tauri/src/win_input.rs`](Windows/src-tauri/src/win_input.rs) |
| **聚合数据不出界** | 应用统计默认关闭。主动开启后，仅在本机加密保存最少的软件身份、授权配置与每日汇总。逐键、快捷键和时长须另行授权。单独设置完全排除也会保存最少匹配规则。历史保留至手动清理，应用数据不上传、不进入个人导出。禁止保存或上传原始按键序列、逐次时间和坐标轨迹。 | [本机保护](App/AppPrivacy.swift)、[隐私规则](docs/v1.7.0/privacy_rules.md) |
| **秒表与复盘** | 本机加密保存草稿、结算单，常用类别单独加密。筛选、对比和汇总只在内存。任务及偏好不进入同步、备份、分享、好友榜、组件或日志。清空单据保留草稿和常用类别，清空本机历史同时清除三者。 | [macOS](App/TaskReview.swift) · [Windows](Windows/src-tauri/src/task_query.rs) · [存储与验收](docs/v1.7.3/implementation.md) |
| **本机周报与分享** | 按北京日期只读取本机日汇总。应用变化与任务不进入周报分享。专用预览仅使用日期、覆盖情况和四类全局合计，默认仅勾选按键总量，不包含具体键名、伙伴或应用。切周、隐藏或历史替换使预览失效。复制或保存前复核来源和授权修订，改选或关窗后丢弃旧请求。 | [本机汇总](Windows/src/components/insightMetrics.ts)、[Mac 投影](App/ShareView.swift)、[Windows 投影](Windows/src/components/ShareCard.tsx) |
| **Windows 应用身份** | 本机核验 Authenticode 发布者签名，使用缓存的证书链与撤销信息。无法核实时不按软件累计。更新、重装或签名变更不直接沿用逐键授权。仅保留绑定安装和文件证据的摘要，不保存证书或完整路径。 | [核验](Windows/src-tauri/src/publisher.rs)、[匹配](Windows/src-tauri/src/win_identity.rs) |
| **好友榜传输安全** | 远程服务端强制使用 HTTPS（仅 `127.0.0.1` / `localhost` 本地联调允许 HTTP），显式禁用 HTTP 重定向并校验禁止内嵌账号口令的 URL | [`App/Friends.swift`](App/Friends.swift)、[`Windows/src-tauri/src/friends.rs`](Windows/src-tauri/src/friends.rs)、[`Windows/src/api.ts`](Windows/src/api.ts) |
| **本地凭据隔离** | 组成员 Token 保存于 macOS Keychain（按 `memberID` 隔离）或 Windows 凭据管理器（`CredWriteW`） | [`App/Friends.swift`](App/Friends.swift)、[`Windows/src-tauri/src/win_system.rs`](Windows/src-tauri/src/win_system.rs) |
| **默认回环与代理防护** | 自建服务端默认监听 `127.0.0.1:8765`，请求体上限 32 KiB，反向代理示例禁用缓存与敏感 Referrer | [`Server/server.py`](Server/server.py)、[`Server/Caddyfile.example`](Server/Caddyfile.example) |

---

## 支持的版本

| 版本 | 安全修复支持状态 |
| --- | --- |
| `v1.7.x`（当前主线） | 支持 |
| `v1.5.x` | 支持 |
| `v1.4.x` | 支持 |
| `v1.3.x` | 建议升级至 `v1.7.5` |
| `v1.2.x` | 支持 |
| `v1.1.0` | 建议升级至 `v1.7.5` |
| `v1.0.0` 及更早版本 | 不再维护 |

---

## 如何报告安全漏洞

如果你发现了潜在的安全隐患（例如隐私越界写入、越权访问小组数据、凭据泄露或恢复口令绕过等），**请勿直接提交公开 Issue**。

请通过以下私密方式反馈：

1. **GitHub Security Advisories（推荐）**：前往 [提交私密安全报告](https://github.com/wangerpan/KeyMouseRank/security/advisories/new) 填写漏洞描述、影响版本与最小复现步骤。
2. 收到报告后，维护者将在 **3 个工作日内** 确认收到，并评估影响范围与修复计划；在修复版本发布之前，请协助保密。

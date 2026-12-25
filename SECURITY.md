[简体中文](SECURITY.md) · [English](SECURITY.en.md)

# 安全与隐私政策 (Security Policy)

KeyMouseRank 是一个以「只读本地统计」和「最小化共享」为核心设计原则的桌面工具。本文档说明项目的隐私安全边界、支持版本与漏洞报告途径。

---

## 隐私架构与可审计位置

你可以直接检查源代码以验证以下承诺：

| 保护维度 | 客户端 / 服务端实现方式 | 核心源码位置 |
| --- | --- | --- |
| **只读输入监听与安全输入静默** | macOS 采用 `CGEvent.tapCreate(..., options: .listenOnly)`，并在 `IsSecureEventInputEnabled()` 返回 `true`（密码框、安全输入场景）时立即丢弃事件；Windows 采用 Raw Input 并响应锁屏/休眠事件暂停统计 | [`App/Activity.swift`](App/Activity.swift)、[`Windows/src-tauri/src/win_input.rs`](Windows/src-tauri/src/win_input.rs) |
| **本机汇总与授权** | 不保存或上传原始按键序列、逐次事件时间或光标轨迹。应用统计默认关闭。应用标识、排除规则、授权和按日汇总仅在本机加密保存，逐键统计需逐款同意，快捷键和时长另行授权。历史保留至手动清理。应用数据和任务记录不上传，不进入好友榜、同步、导出或分享卡。 | [AppPrivacy.swift](App/AppPrivacy.swift) · [privacy.rs](Windows/src-tauri/src/privacy.rs) |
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
| `v1.3.x` | 建议升级至 `v1.7.1` |
| `v1.2.x` | 支持 |
| `v1.1.0` | 建议升级至 `v1.7.1` |
| `v1.0.0` 及更早版本 | 不再维护 |

---

## 如何报告安全漏洞

如果你发现了潜在的安全隐患（例如隐私越界写入、越权访问小组数据、凭据泄露或恢复口令绕过等），**请勿直接提交公开 Issue**。

请通过以下私密方式反馈：

1. **GitHub Security Advisories（推荐）**：前往 [提交私密安全报告](https://github.com/wangerpan/KeyMouseRank/security/advisories/new) 填写漏洞描述、影响版本与最小复现步骤。
2. 收到报告后，维护者将在 **3 个工作日内** 确认收到，并评估影响范围与修复计划；在修复版本发布之前，请协助保密。

# 好友榜（Friends）跨公网架构与功能完善设计方案

> 本文档为 [v1.1.0 需求规划与优化清单](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/docs/v1.1.0/requirements_backlog.md) 的 P1 专项设计文档，针对现有好友榜“仅限本机/局域网联调且组管理薄弱”的痛点，给出基于 **方案 A（官方公网默认 + 私有自建）** 的端云协议升级与产品完善方案。
>
> **实施策略**：优先完成客户端体验升级、端云完整协议与服务端公网化加固；官方公网国内云轻量主机（Docker + Python + SQLite WAL + Caddy 自动 HTTPS）部署作为最后上线步骤，不阻塞当前研发与本地联调。

---

## 1. 现状问题诊断

基于 [Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift)、[FriendsView.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/FriendsView.swift) 与 [server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) 的现状代码审计，当前好友榜存在四类核心障碍：

1. **无默认公网服务，普通用户零可用性**：
   - `FriendsStore.endpoint` 默认为空字符串，新用户点进好友榜首页即面对「好友榜服务地址」输入框，缺乏开箱即用的官方公网服务。
2. **局域网与自建反代联调门槛高**：
   - [server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py#L589) 默认仅监听 `127.0.0.1`，客户端 `groupServerURL`（[Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift#L155-L162)）强制除 `127.0.0.1`、`localhost` 外必须使用 `https://`，同一局域网设备直接填写 `http://192.168.x.x:8765` 会被直接拦截；
   - `GroupInvitation.parse`（[Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift#L142-L152)）限制 `components.port == nil`，导致使用非标准端口的自建 HTTPS 邀请链接无法解析。
3. **成员生命周期与组管理能力缺失**：
   - **无法改名**：加入小组时填写的 `nickname` 在服务端无修改接口，填错或想改昵称只能退组重建；
   - **群主退出即解散**：[server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py#L278-L283) 中 `DELETE /v1/membership` 在 `member["owner"]` 为真时直接 `DELETE FROM groups`，没有群主转让机制，极易误毁全组历史奖章；
   - **换机/重装即失联**：凭证仅存于当前 Mac 钥匙串（[README.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/README.md#L30)），换机或清理系统后既无法找回原组员身份，群主也无法恢复管理权限；
   - **单组限制**：`FriendsStore` 仅维护单个 `State?`，无法同时加入「同事组」与「朋友组」。
4. **公网并发与运维短板**：
   - [server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py#L214-L216) 尚未开启 SQLite WAL，且 `GET /v1/challenges` 每次拉取都会请求 `BEGIN IMMEDIATE` 写锁；同时缺少僵尸空组定期清理、HTTPS 邀请落地页与健康诊断体验。

---

## 2. 方案 A 整体架构与双模式设计

保持与扩展统一的 `/v1/` REST 协议，客户端通过**双服务模式**无缝适配开箱即用的官方公网服务与企业/个人自建服务：

```mermaid
flowchart LR
    Client["macOS 客户端 (FriendsStore)"] --> Mode{"服务模式选择"}
    Mode -- "默认: 官方托管模式" --> OfficialURL["内置官方公网地址 (HTTPS)"]
    Mode -- "高级: 私有/联调模式" --> CustomURL["自定义 HTTPS 或 127.0.0.1 联调"]
    OfficialURL --> Caddy["反向代理 / Caddy (自动 TLS + 限流)"]
    Caddy --> Server["KeyMouseRank Server (Python + SQLite WAL)"]
    CustomURL --> Server
    Browser["好友浏览器打开邀请链接"] --> Landing["GET /join/INVITE 轻量落地页"]
    Landing -- "唤起客户端" --> Scheme["keymouserank://join?invite=..."]
    Scheme --> Client
```

### 双模式体验原则
1. **默认隐藏复杂度，官方开箱即用**：
   - 用户首次打开「好友榜」时默认选中**官方公网服务**，直接填写「组名 / 邀请码 + 昵称」即可创建或加入小组。
   - **服务归属透明提示**：在「确认榜单共享」页与好友榜顶部明确标识当前连接为 `官方云端服务` 或 `自定义服务（host）`，让用户清楚汇总数据发往何处。
2. **完整保留私有自建与本地联调**：
   - 在入组页底部以折叠高级选项暴露「使用自定义 / 私有服务」，并在「设置 → 好友榜」中支持查看当前服务模式、切换地址与运行连接诊断；
   - 本地开发联调继续严格遵守 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)，`server.py` 默认仅监听 `127.0.0.1:8765`。
3. **官方地址可配置占位**：
   - 在官方域名正式部署上线前，客户端预设 `OfficialConfig.defaultEndpoint`（可为空占位或读取编译配置/构建变量）；当默认地址未配置时自动降级展示「配置服务地址」提示并保留无缝一键启用能力，确保当前开发与联调不受域名是否就绪的阻塞。

---

## 3. 好友榜功能完善详细规格

### 3.1 接入体验、端口兼容与连接诊断
- **客户端（[Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift) & [FriendsView.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/FriendsView.swift)）**：
  1. `FriendsStore` 增加服务模式枚举（`ServiceMode: .official | .custom`）；未设置自定义地址且存在内置官方地址时默认使用 `.official`。
  2. **放宽私有自建端口兼容**：修改 `GroupInvitation.parse` 与 `groupServerURL`，允许 `https://` 携带显式端口（如 `https://rank.team.internal:8443`），继续严禁非回环明文 `http://`（除非明确引入只读联调标记，生产默认仍仅允许 `https://` 与 `127.0.0.1`/`localhost`），并保持禁用重定向（`FriendsSessionDelegate` 返回 `nil`）与无 userinfo/fragment 校验。
  3. **连接与延迟诊断**：新增 `testConnection(to: URL) async -> ConnectionDiagnostic` 方法，向目标调用 `GET /health`，展示「服务就绪 / HTTP 状态 / 往返耗时（ms）/ 是否支持 v1.1 能力」。

### 3.2 邀请链路升级（HTTPS 落地页 + Deep Link）
- **痛点**：当前分享的 `keymouserank://join?server=...&invite=...` 属于自定义 Scheme，在微信/飞书/钉钉里往往被当作纯文本无法点击，且包含冗长的 `server` 参数。
- **规格**：
  1. **服务端新增 `GET /join/<invite_code>`**（支持正则校验 `^[A-Z2-9]{8}$`）：
     - 返回轻量自包含 HTML 页面（零外部 CDN 依赖、带 `Cache-Control: no-store`），页面标题展示「邀请你加入键鼠趣味榜小组」，提供「立即在桌面端打开」按钮触发 `keymouserank://join?invite=<invite_code>`（官方模式）或携带当前 `server` 参数的 Deep Link，同时展示 8 位邀请码一键复制按钮与 macOS 客户端下载引导。
     - **隐私保护**：落地页不查询或仅在有效期内返回组名（不返回任何成员列表、统计数据或邀请人信息），避免暴露小组内部状态。
  2. **客户端 `GroupInvitation` 升级**：
     - 解析时同时兼容 `keymouserank://join?invite=ABCD2345`（缺省 `server` 时自动关联当前官方默认地址）与 `keymouserank://join?server=...&invite=ABCD2345`（私有自建）。
     - 群主点击「邀请好友」或保存邀请图片时，官方模式下优先生成简洁的 `https://<官方域名>/join/<invite>` 链接。

### 3.3 修改组内昵称
- **服务端接口**：`PUT /v1/membership/nickname`
  - **认证**：Bearer Token（已入组成员）。
  - **请求体**：`{"nickname": "新昵称"}`
  - **校验**：复用 `name(value, "昵称")` 校验（1 到 24 个可见字符，首尾去空白）。
  - **处理**：在事务中更新 `members.nickname`；返回 `{"nickname": "..."}`。
  - **影响范围**：`GET /v1/board`、`GET /v1/members` 以及 `GET /v1/challenges` 返回的 `funAwards` 实时使用最新昵称（不涉及历史原始数据，因为昵称仅存 `members` 表）。
- **客户端交互**：
  - 在好友榜页面头部或个人行菜单增加「修改昵称…」入口，更新成功后立即更新本地 `state.membership.nickname` 并刷新榜单。

### 3.4 群主身份转让与防误解散
- **服务端接口**：`POST /v1/group/transfer-owner`
  - **认证**：Bearer Token + `require_owner(member)`。
  - **请求体**：`{"targetMemberId": "<32位hex成员ID>"}`
  - **校验与事务**：
    - 校验目标成员存在于同一 `group_id` 且 `id != member["id"]`（不存在或跨组返回 `404` / `400`）。
    - 在单一 SQLite 写事务内原子执行：`UPDATE members SET owner = 0 WHERE id = ?` 与 `UPDATE members SET owner = 1 WHERE id = ?`，确保小组始终有且仅有一位群主。
  - **响应**：`{"membership": {"id": ..., "title": ..., "nickname": ..., "owner": false, "invite": null}}`（注意：转让后原群主不再拥有邀请码管理权限）。
- **客户端交互与防误解散**：
  - 在 `FriendsView` 的「小组管理」弹窗中，成员列表每行除「移除…」外增加「设为群主…」二次确认按钮。
  - **防误解散保护**：当群主在设置页点击「解散小组 / 退出小组」时，先检查小组是否还有其他成员；若存在其他成员，弹窗提示「当前小组还有其他成员，你可以先转让群主后再自己退出，或确认直接解散整组」，降低误操作成本。

### 3.5 轻量化身份恢复（免注册换机迁移）
- **设计目标**：坚持**不引入手机号、邮箱、密码账号体系**（避免收集 PII 个人信息），同时解决用户重装系统或更换 Mac 后丢失组成员/群主身份的问题。
- **方案设计（一次性恢复凭证 + Token 轮换）**：
  1. **数据存储**：服务端 `members` 表或独立 `recovery_tokens` 表增加 `recovery_hash TEXT` 与 `recovery_expires_at TEXT`（可选，单次有效，建议有效期 7 天或手动作废）。
  2. **生成恢复凭证**：`POST /v1/membership/recovery`（需当前有效 Bearer Token 认证）
     - 服务端生成高熵一次性恢复口令（例如 `KMR-REC-<16位随机分组字符>`，仅保存 SHA-256 哈希于服务端，明文仅本次返回给客户端）；每次重新生成会覆盖旧恢复凭证。
     - 客户端弹出安全提示卡引导用户复制或保存（提醒其相当于当前小组身份钥匙，切勿公开分享）。
  3. **在新设备恢复身份**：`POST /v1/membership/recover`（受 IP 严格限流保护）
     - **请求体**：`{"recoveryCode": "KMR-REC-..."}`
     - **校验与处理**：
       - 按哈希匹配未过期凭证，未命中统一返回模糊错误（如 `401 恢复口令无效或已过期`）并计入严格限流；
       - 命中后在事务内：**生成全新 Bearer Token 替换旧 `token_hash`**（立即吊销旧设备 Token，防止一码多端共存导致统计冲突），**清空 `recovery_hash`**（保证一次性使用），返回 `MembershipReply`（包含 `membership` 信息与新 `token`）。
  4. **客户端恢复入口**：在入组界面增加「从恢复口令找回身份」入口，输入恢复口令后调用 `/v1/membership/recover`，写入新 Mac Keychain 并恢复本地共享状态与历史缓存。
  5. **隐私与数据一致性**：换机后原 Mac 若残留旧 `State`，下次同步收到 `401` 时会自动执行 `resetLocalMembership()` 清理本地旧组态；服务端已同步的近 30 天汇总自动保留在新设备名下。

### 3.6 多小组支持（正式纳入 v1.1.0）
- **背景与目标**：接入跨公网服务后，用户常需同时加入多个圈子（如「团队同事组」「大学好友组」或「官方群 + 公司私有群」），并在各组间互不干扰地独立使用昵称、榜单共享与挑战统计。
- **客户端状态结构（[Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift)）**：
  - 将 `FriendsStore.State`（单对象）升级为 `FriendsStore.WorkspaceState`：
    - `groups: [GroupSession]`：支持同时接入多个小组（跨官方服务或不同自建服务端亦可共存）；
    - `activeGroupID: String?`：记录当前在「好友榜」与「分享卡」中展示的活跃小组（`membership.id`）。
  - 每条 `GroupSession` 独立维护：`membership`、`url`、`sharing`、`challengeSharing`、`pending`（如某组待撤回/待退出不影响其他组同步）、`challengeReceipt`、`cache` 以及该组的运行时 `challenge` / `offline` / `managedMembers` 状态。
  - Keychain 的 `kSecAttrAccount` 本身已使用 `membership.id`（[Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift#L577-L580)），天然支持多组独立 Token 存储；退出或解散某一组时仅删除该组对应的 Keychain 项。
- **`ActivityStore` 数据隔离设计（[Activity.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Activity.swift)）**：
  - 为严格遵守 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)「各小组独立从确认参加/开启共享后累计，关闭共享立即撤回」红线，将当前单一开关与全局缓存升级为按 `memberID` 隔离：
    - 活动状态集合：`activeSharedMemberIDs: Set<String>` 与 `activeChallengeMemberIDs: Set<String>`；
    - 落盘结构：`ActivityFile` 中新增可选字典 `groupShared: [String: [String: SharedScore]]?` 与 `groupChallenge: [String: [String: ChallengeActivity]]?`（外层 Key 为 `memberID`）。
    - **输入记录行为**：单次按键/光标/点击事件触发时，仅向已开启对应权限的 `memberID` 累加计数（不同小组的起点互不污染；光标距离变动跨组仍只保留单份 `lastPoint` 计算段长，避免额外开销）。
    - **独立撤回**：关闭或退出小组 A 时，仅清理 `groupShared[A]` / `groupChallenge[A]` 并通知服务端 A 撤回，小组 B 的累计与排行榜排名完全不受影响。
- **客户端交互升级（[FriendsView.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/FriendsView.swift) & [KeyMouseRank.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/KeyMouseRank.swift)）**：
  - **顶部小组切换器**：已加入 ≥ 1 个小组时，在 `FriendsView` 顶部提供小组下拉切换器（展示组名、所属服务类型与人数/状态）及「+ 加入 / 创建新小组」按钮；允许用户在不同小组使用不同的组内昵称。
  - **邀请链接处理放开**：取消原有「仅未加入任何小组时才能打开邀请链接」的限制（[Friends.swift](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift#L300-L308)）；打开邀请链接时先校验是否已加入同一服务下的目标小组，若已加入则直接切换过去，否则打开入组确认流完成新增入组。
  - **设置页与分享卡联动**：`SettingsView` 中的「好友榜」卡片按小组列出各自的「共享每日总量」开关、服务端地址、待同步状态与「退出/解散小组…」操作；`ShareView` 与 `MainWorkspaceView` 中的群内昵称和排名默认跟随当前活跃小组（`activeGroupID`）。
- **无损迁移与向后兼容**：
  - 首次加载时若发现旧版单组 `friendsState`（无 `groups` 数组），自动将其包装为单元素 `[GroupSession]` 并设为 `activeGroupID`；
  - 同步将 `activity.json` 中既有的顶层 `shared` 与 `challenge` 自动挂接到原单组 `memberID` 名下的 `groupShared` / `groupChallenge`（并清空旧顶层冗余或保留只读兼容），确保 v1.0.0 老用户升级后无需重新加入、历史累计与本周接力进度零丢失。

---

## 4. 服务端公网化加固与部署预留

### 4.1 协议与数据库加固（在 [Server/server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) 落地）
1. **SQLite WAL 与事务分级**：
   - 初始化时执行 `PRAGMA journal_mode=WAL;`、`PRAGMA synchronous=NORMAL;` 与 `PRAGMA busy_timeout=5000;`。
   - **读写分离**：仅在 `POST`/`PUT`/`DELETE` 以及 `GET /v1/challenges` 确实检测到需补发 `awards` / `personal_tier_milestones` 时才开启写事务，常规 `GET /v1/board`、`GET /v1/members`、`GET /v1/challenges`（无新奖章写入时）直接走只读并发快照。
2. **公网滥用防护**：
   - **IP + 路由分级限流**：建组（`POST /v1/groups`）每 IP 每小时配额限制（防止批量刷库）；入组查重与身份恢复（`/v1/invitations/lookup`、`/v1/memberships`、`/v1/membership/recover`）启用严格滑动窗口限流；当服务部署在反代后时，仅在受信任环回来源下按约定解析 `X-Real-IP` / `X-Forwarded-For`（默认仅信直连地址，避免伪造绕过限流）。
   - **响应能力探测**：扩展 `GET /health` 返回 `{"ready": true, "version": "1.1", "capabilities": ["nickname", "transfer_owner", "recovery", "landing_join"]}`，便于客户端判断服务端版本并优雅降级对旧版私有服务的兼容。
3. **僵尸数据与 30 天过期自动清理**：
   - 在后台定时任务或周期请求触发（带节流间隔，如每小时最多一次）清理超过 30 天的 `scores` 与 `challenge_scores`；
   - 清理长期无任何成员或超过 90 天没有任何分数写入且无历史奖章的僵尸空组（或按约定周期归档），防止 SQLite 文件无限膨胀。
4. **严格隐私日志红线**：
   - 维持 `Handler.log_message` 静默策略，严禁在控制台或访问日志中记录 Bearer Token、邀请码、恢复口令、昵称与用户输入汇总。

### 4.2 国内云轻量主机部署预留架构（最后一步上线）
在服务端与客户端功能均已在本地回环测试通过后，按以下结构打包 `Server/` 以支持**官方上线**与**团队私有自建复用**：

- **目标文件结构（待开发阶段新增）**：
  - `Server/Dockerfile`：基于精简 Python 镜像运行 `server.py`（非 root 用户运行，数据目录挂载独立卷）。
  - `Server/Caddyfile.example`：官方域名/私有域名自动 HTTPS 申请与续期、限制请求体 `max_size 32KB`、禁止榜单响应缓存（`Cache-Control: no-store`）、请求速率限制并反代至容器内部回环或内网端口。
  - `Server/docker-compose.yml`：一键编排 `keymouserank-server` + `caddy` + 定时 `sqlite3 .backup` 冷备任务。
- **注意**：[server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) 默认启动参数仍保留 `--host 127.0.0.1`（仅在 Docker/生产显式配置下监听容器内网端口），确保本地直接运行 `python3 Server/server.py` 依然严格遵守回环安全约定。

---

## 5. 接口变更与数据库增量迁移清单

### 新增/调整接口汇总

| 方法与路径 | 鉴权 | 核心用途 | 兼容说明 |
| :--- | :--- | :--- | :--- |
| `GET /health` | 无 | 连通性、延迟诊断与服务端能力探测 | 保留 `ready: true`，新增可选 `version` / `capabilities` |
| `GET /join/<invite>` | 无 | 浏览器打开的邀请落地页（HTML） | 仅返回页面与客户端 Scheme 唤起，不泄露组内成员数据 |
| `PUT /v1/membership/nickname` | Bearer | 修改本人组内昵称 | 新增接口 |
| `POST /v1/group/transfer-owner` | Bearer + 群主 | 转让群主身份给同组另一成员 | 新增接口 |
| `POST /v1/membership/recovery` | Bearer | 生成一次性身份恢复口令（刷新即作废旧口令） | 新增接口 |
| `POST /v1/membership/recover` | 无（强限流） | 凭恢复口令换取新 Token 并吊销旧 Token | 新增接口 |

### SQLite 增量迁移（[Server/server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) 启动时自动执行）

| 表名 | 变更 | 说明 |
| :--- | :--- | :--- |
| `members` | 新增 `recovery_hash TEXT`、`recovery_expires_at TEXT` | 存储恢复口令 SHA-256 哈希与过期时间；使用 `ALTER TABLE` 安全补列 |
| `groups` | 可选新增 `last_active_at TEXT` | 记录最近一次分数上报或成员变动时间，用于清理僵尸空组 |

---

## 6. 分期实施路线与验收清单

### 实施路线
1. **Phase 1：端云协议与核心管理完善**
   - `Server/server.py` 开启 SQLite WAL、读写锁分离、健康探测扩展、改昵称接口、群主转让接口与 `recovery` 恢复机制。
   - `App/Friends.swift` & `App/FriendsView.swift` 升级双模式配置（默认官方占位 + 高级自建折叠）、连接诊断、端口兼容、改昵称、群主转让与防误解散引导。
2. **Phase 2：邀请落地页、身份恢复闭环与多小组客户端重构**
   - 完善 `/join/<invite>` 落地页与 `GroupInvitation` 无 `server=` 链接解析；
   - 客户端完成「生成恢复凭证」与「新设备找回身份」UI；
   - 完成 `FriendsStore` 多小组 `WorkspaceState` 与 `ActivityStore` 按 `memberID` 隔离重构、v1.0.0 单组无损迁移、以及 `FriendsView` / `SettingsView` 多组切换与管理 UI。
3. **Phase 3：自动化回归测试与公网生产部署上线**
   - 补齐 `Server/test_server.py` 与 `KeyMouseRankTests`，全面覆盖并发、隔离、转让、恢复、撤回与多小组数据隔离逻辑；
   - 编写 `Dockerfile` / `Caddyfile` / `docker-compose.yml`，配置国内云轻量主机与域名，填入官方默认地址并完成实网全链路联调上线。

### 专项验收清单（对照 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)）
1. **默认联调安全**：直接运行 `python3 Server/server.py` 仅监听 `127.0.0.1`；客户端远程地址强制 HTTPS 且禁用重定向。
2. **非组员隔离与权限边界**：非群主调用 `/v1/group/transfer-owner` 返回 403；跨组目标 ID 无法被转让或踢出；普通成员或外部 Token 无法读取榜单与生成他人恢复口令。
3. **身份恢复与旧凭证吊销**：恢复成功后旧 Token 立即返回 `401` 并触发旧设备自动清理对应小组会话；同一恢复口令不可二次复用。
4. **多小组独立共享与撤回隔离**：同时加入多组时，各组共享开关、挑战确认起点、暂停/恢复与退出撤回互不影响；关闭小组 A 共享或退出小组 A 时，仅撤回小组 A 在服务端的个人记录与本地累计，小组 B 继续正常同步与计入挑战。
5. **离线重试与向后兼容**：离线后恢复网络可按小组幂等补传或完成待处理退组/停用队列；v1.0.0 客户端连接 v1.1.0 服务端可正常使用；老旧本地 `friendsState` 与单组 `activity.json` 升级后无需重新入组、进度零丢失。

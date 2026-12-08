> **历史归档文档（v1.1.0）** · 返回项目主页：[简体中文 README](../../README.md) · [English README](../../README.en.md)

# 键鼠趣味榜（KeyMouseRank）V1.1.0 Sites 部署与运维手册

本方案用一个 ChatGPT Site 承载官方好友榜 API、邀请落地页、安装包下载和版本更新。Worker 提供 HTTPS 接口，D1 保存好友榜数据，R2 保存安装包与备份。macOS 客户端在本地用 Xcode 构建和签名，由 Apple 完成公证，再将成品上传到 Sites。 [原云主机部署手册](deployment_guide.md) · [ChatGPT Sites 官方说明](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)

原 Python 服务用于本机联调和协议对照。Sites 版本在同级目录 `KeyMouseRank-Sites` 维护，Worker、D1 迁移、R2 发布和备份入口均已实现。Mac 客户端的官方好友榜和检查更新源已指向正式 Site。 [本机联调服务](../../Server/server.py) · [客户端更新入口](../../App/KeyMouseRank.swift#L2131)

## 当前部署状态

- 正式站已私有部署并完成 HTTPS 检查，D1 小组、成员和发布记录为空。正式安装包签名、公证和分发就绪后一起公开。 [正式站](https://keymouserank.objwep.chatgpt.site)
- 测试站已验证托管 D1 的建组、入组、重复上报与撤回。合成小组已清理。空库快照已在托管 R2 写入并读回校验，安装包下载和空库恢复已在本机隔离环境验证。 [测试站](https://keymouserank-staging.objwep.chatgpt.site)
- V1.1.0 的 Universal DMG 与 ZIP 已通过临时签名打包和 SHA-256 校验。正式分发包需要 Developer ID Application 签名及 Apple 公证。

## 部署架构

```mermaid
flowchart LR
    Mac["macOS 客户端"] -->|"HTTPS · 榜单、挑战、检查更新"| Worker["ChatGPT Sites · Worker"]
    Browser["浏览器"] -->|"邀请页、发布页、下载安装包"| Worker
    Worker -->|"成员、榜单、挑战、奖章、发布记录"| D1["Sites · D1"]
    Worker -->|"读写安装包与运维备份"| R2["Sites · R2"]
    Build["本地 Mac · 构建、签名与公证"] -->|"管理员上传发布产物"| Worker
```

| 入口 | Sites 上的实现 |
| --- | --- |
| `/health`、`/v1/*` | Worker 兼容现有好友榜 REST 协议 |
| `/`、`/join/<code>`、`/releases/<version>` | Worker 提供下载首页、邀请页和版本发布页 |
| `/releases/latest.json` | Worker 返回客户端可读的版本元数据 |
| `/downloads/<version>/<file>` | Worker 读取 R2 中已发布的安装包和校验文件 |
| 运维入口 | 登录后校验指定管理员身份，在 Worker 中执行上传、备份和恢复 |

### 上线条件

- 确认账号或工作区允许创建 Sites 和公开发布。新 Site 默认为私有。当前 Mac 客户端直接发 HTTPS 请求，并拒绝好友榜请求的重定向。面向好友正式上线时，站点入口需允许未登录 ChatGPT 的请求到达 Worker，再由应用的成员凭证控制榜单访问。 [Sites 分享与权限](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) · [客户端网络请求](../../App/Friends.swift#L294)
- 首次上线可用 Sites 分配的 HTTPS 地址。已有公网地址时，可在工作区支持自定义域名的情况下绑定原主机名，按 Sites 返回的 DNS 记录配置，并确认域名和证书生效。正式地址需在目标用户实际使用的网络中验证。 [Sites 自定义域名](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)

## 一、迁移好友榜服务

用 Worker 请求处理器复现现有服务的方法、路径、字段和状态码。所有客户端请求使用最终 HTTPS 地址。 [现有服务协议](../../Server/server.py) · [服务端测试](../../Server/test_server.py)

### 保持接口兼容

| 方法与路径 | 要求 |
| --- | --- |
| `GET /health` | D1 和所需表就绪时返回 `ready: true`、`version: "1.1"` 及 `capabilities` 数组，条目为 `nickname`、`transfer_owner`、`recovery`、`landing_join` |
| `POST /v1/groups`、`POST /v1/memberships`、`POST /v1/invitations/lookup` | 保留建组、入组和邀请码查询。建组、入组返回 `membership` 与 `token` |
| `GET /v1/board?day=YYYY-MM-DD`、`PUT /v1/scores` | 日期与统计字段沿用旧协议，榜单只查询当前成员所属小组 |
| `GET /v1/challenges`、`PUT /v1/challenge-scores` | 保留挑战进度、成员身份、个人里程、阶段章及周回顾的响应 |
| `PUT /v1/sharing`、`PUT /v1/challenge-sharing` | 分别管理榜单共享与挑战共享，保留撤回语义 |
| `PUT /v1/membership/nickname`、`POST /v1/group/transfer-owner`、`DELETE /v1/membership` | 保留改昵称、转让、退出及群主解散语义 |
| `POST /v1/membership/recovery`、`POST /v1/membership/recover` | 恢复口令 7 天有效、只能使用一次。恢复原成员身份并轮换旧凭证 |
| `POST /v1/invite`、`GET /v1/members`、`DELETE /v1/members/<id>` | 保持群主管理权限、同组约束和邀请码更换 |
| `GET /join/<code>` | 页面仅显示邀请码及唤起、下载入口。格式无效返回 404，入组时再通过查询接口核实邀请码 |

客户端仍通过 `Authorization: Bearer <成员凭证>` 访问受保护的接口。错误响应沿用 `{"message":"…"}`。成员凭证不存在或失效返回 401，权限不足返回 403，数据库或服务暂不可用返回 503。客户端收到带成员凭证的 401 会清除本地入组状态，临时故障和迁移窗口应返回可重试的服务错误。 [客户端错误处理](../../App/Friends.swift#L903)

邀请页使用实际站点的规范 HTTPS 地址生成 `keymouserank://join?server=<编码后的 HTTPS 地址>&invite=<邀请码>`，下载入口指向同一 Site。访客在客户端确认入组后，才开始同步已同意共享的数据。

恢复接口轮换凭证后仍保留服务端的共享状态。现有客户端恢复时会把本地 `sharing` 设为 `true`。联调需覆盖关闭共享后恢复身份的情况，如需同步状态，在响应中增加兼容字段，并由新版客户端读取服务端的实际状态。 [客户端恢复实现](../../App/Friends.swift#L570) · [服务端恢复实现](../../Server/server.py#L454)

### D1 模型与行为

- 用 D1 维护 `groups`、`members`、`scores`、`challenge_members`、`challenge_scores`、`awards`、`personal_milestones` 和 `personal_tier_milestones`。保留成员与小组的外键、级联删除、每日分数和奖章的唯一键。凭证和恢复口令只保存哈希，与现有客户端协议兼容。
- 按北京时间切日，以周一为周起点。只接收和查询当日起回溯 29 天的分数，定期清理到期分数。普通榜单的按键总量和光标逻辑距离分别取累计最大值。挑战的常用键字段跟随更大的有效按键总数，米数和左右键次数分别取累计最大值。
- 开启榜单共享后才同步日期和两项累计值。开启挑战共享后才累计和同步挑战字段。键帽收集和光标马拉松沿用现有结算规则。关闭挑战共享时撤回挑战成绩和个人阶段章。关闭榜单共享时一并撤回该成员的榜单成绩及挑战数据。已经颁发的小组奖章按原规则保留。 [计分和撤回逻辑](../../Server/server.py#L518)
- 使用参数化 SQL。转让、恢复口令核销与凭证轮换、撤回和删除各自需要原子提交。用 D1 `batch()` 执行相互依赖的语句，在写入条件中校验当前身份与共享状态，并检查受影响行数。离线快照重试与奖章结算采用幂等写入。 [D1 批量事务](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch)
- 保留好友榜 API 的 32 KiB 请求体限制和字段白名单。限流通过 Sites 环境可用的可信来源标识和持久化计数实现。榜单、身份与邀请响应使用 `Cache-Control: no-store`。应用日志只记录路由模板、状态码和错误类别。原始按键、逐次时间、应用信息与坐标轨迹禁止落盘和上传。 [项目隐私约束](../../AGENTS.md)

### 已有小组的切换

- 首次正式上线时，在完成 D1 结构迁移后用空库启动。已有需要保留的数据时，先用原手册的 SQLite `.backup` 生成一致性快照，再通过经鉴权的导入程序写入 D1。保持小组和成员 ID、共享状态、凭证哈希、奖章和有效恢复口令的关联，使用旧客户端验证同一凭证仍可读取所属小组。 [SQLite 热备步骤](deployment_guide.md#21-在线安全热备wal-模式必用-backup)
- 先用合成数据在独立测试 Site 演练复制、校验和切换。含真实用户数据的恢复演练使用隔离的私有 Site。正式切换时暂停旧服务写入，做最终快照和导入，核对表行数、关键关联、共享状态及客户端验收结果，再启用新站点写入。切换期间让客户端可以重试，并确保同一小组只有一个接收写入的服务。
- 每个已有小组都持久化自己的服务 URL。仅修改 `FriendsOfficialEndpoint` 会影响新加入或新恢复的会话。优先让已有 URL 直接解析到 Sites；域名必须更换时，需要在客户端实现针对旧官方地址的会话迁移，保留成员凭证、待撤回状态和各组累计值，并重新生成使用新域名的邀请链接。HTTP 重定向无法完成这次切换。 [会话结构](../../App/Friends.swift#L304)

## 二、构建和部署 Sites

使用当前 Sites 技能的 Vinext 模板，分别维护测试 Site 与正式 Site。两者使用独立的 `project_id` 和数据绑定。测试 Site 用合成小组和成绩验证。模板需要 Node.js 22.13 或更高版本，以及 Git 和 tar。初始化、构建、打包在独立的 Site 源代码目录执行。

```bash
kmr_sites_plugin='/absolute/path/to/installed/sites-plugin'
node "$kmr_sites_plugin/scripts/project-setup.mjs"
```

1. 用 Sites 的 `create_site` 注册站点。将返回的 `project_id` 写入当前项目，再安装模板依赖。

   ```bash
   kmr_site_id='<Sites 返回的项目 ID>'
   node "$kmr_sites_plugin/scripts/set-project-id.mjs" --project-id "$kmr_site_id"
   node "$kmr_sites_plugin/scripts/install-dependencies.mjs"
   ```

   在 `.openai/hosting.json` 保留实际站点 ID 和其他已有配置，增加以下 D1/R2 绑定。Worker 项目省略 `static` 字段。

   ```json
   {
     "project_id": "<Sites 返回的项目 ID>",
     "d1": "DB",
     "r2": "BUCKET"
   }
   ```

2. 在模板的 `app/` 下实现页面和接口，在 `db/schema.ts` 编写数据结构并生成 `drizzle/` 迁移。保留模板的 `sites()` 构建集成。确认构建生成 `dist/server/index.js`，其默认导出提供 `fetch` 入口。D1 和 R2 分别由运行环境的 `DB` 和 `BUCKET` 绑定访问。

   ```bash
   npm run db:generate
   node "$kmr_sites_plugin/scripts/build-site.mjs"
   test -f dist/server/index.js

   # 将示例文件名替换为实际生成的迁移文件，按顺序应用尚未执行的迁移。
   node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js \
     d1 execute DB --local --config dist/server/wrangler.json \
     --persist-to .wrangler/state --file 'drizzle/0000_initial.sql'
   npm start
   ```

3. 用 `node "$kmr_sites_plugin/scripts/site-workflow.mjs" --project-id "$kmr_site_id"` 准备源码和部署归档。按 Sites 技能通过隐藏 stdin 传入该 Site 的 `credential` 和项目外的绝对 `archivePath`。若已打开 Site 源码则传入完整的 `source`，剩余构建或检查命令按参数数组传给 `commands`。使用返回的 `commit_sha` 和原样归档保存版本。私有测试部署可用 `save_version_and_deploy_private`。发布到已配置受众的 Site 时，使用 `save_site_version` 和 `deploy_site_version`。部署成功后记录版本 ID、部署 ID 和 HTTPS 地址。托管 D1 迁移由 Sites 在发布过程中执行。
4. 在测试站点先跑协议与权限回归，再用工作区允许的公开访问方式验证匿名 HTTPS 请求。正式切换到公开访问前，确认业务鉴权与运维鉴权已启用。用无 ChatGPT Cookie 的终端和 Mac 客户端复测，避免仅凭所有者登录态判定上线成功。 [Sites 创建和发布流程](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites)

将示例域名换成实际 Sites 域名，直接检查每个请求的响应。`/health` 应返回 200 JSON，无凭证的 `/v1/board` 应返回 401 JSON。创建首个测试发布后，`/releases/latest.json` 应返回 200 JSON。

```bash
kmr_site_url='https://your-site.chatgpt.site'
kmr_rank_day=$(TZ=Asia/Shanghai date +%F)
curl -sS -i --max-time 8 "$kmr_site_url/health"
curl -sS -i --max-time 8 "$kmr_site_url/v1/board?day=$kmr_rank_day"
curl -sS -i --max-time 8 "$kmr_site_url/releases/latest.json"
```

## 三、macOS 配置与 Sites 分发

### 版本与更新源

当前客户端版本为 `1.1.0`、Build `17`。好友榜和检查更新分别从 `App/Info.plist` 的以下配置读取官方地址。 [当前版本配置](../../App/Info.plist#L12)

```xml
<key>FriendsOfficialEndpoint</key>
<string>https://keymouserank.objwep.chatgpt.site</string>
<key>ReleaseMetadataURL</key>
<string>https://keymouserank.objwep.chatgpt.site/releases/latest.json</string>
```

`SettingsView.checkForUpdates` 从 `ReleaseMetadataURL` 请求 `application/json`，解码 `tag_name` 和 `html_url`，并验证发布页与更新源的 HTTPS 来源一致。自建好友榜地址只用于好友榜请求。已安装且仍请求 GitHub 的版本需要先完成一次安装升级，之后才会从 Sites 检查更新。 [官方服务配置](../../App/Friends.swift#L11) · [检查更新实现](../../App/KeyMouseRank.swift#L2131)

### 构建、签名及上传

站主用 ChatGPT 登录正式站 `/ops` 后，可在页面读到该站的账号 ID。将此 ID 配置进 Sites 环境变量 `KMR_ADMIN_USER_IDS`，再部署站点版本使配置生效。运维页可用于上传版本产物和创建备份。

在项目根目录验证客户端。在本地 Mac 准备 Developer ID Application 证书。首次可运行 `xcrun notarytool store-credentials kmr-notary`，按提示把 Apple 公证凭证保存到本机钥匙串。打包脚本会重建 `dist/`，先留存需要保留的现有产物。

```bash
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' test
bash -n scripts/package_release.sh

DEVELOPER_ID_APP='Developer ID Application: <姓名> (<Team ID>)' \
NOTARY_PROFILE='kmr-notary' \
./scripts/package_release.sh

(
  cd dist
  shasum -a 256 -c SHA256SUMS.txt
  xcrun stapler validate KeyMouseRank-1.1.0-universal.dmg
)
```

1. 用项目的管理员上传页把 `KeyMouseRank-1.1.0-universal.dmg`、`KeyMouseRank-1.1.0-universal.zip` 和 `SHA256SUMS.txt` 上传到 R2 的对应版本目录。由 Worker 核验 ChatGPT 登录身份和站内管理员名单，再处理上传。上传和备份均为受保护的运维操作。用实际安装包验证上传大小、下载完整性和校验值。
2. 发布 `/releases/1.1.0`，提供发布说明及三个产物的链接。下载路由只允许读取已发布版本列出的对象，按流从 R2 返回文件。发布页和安装包由正式 Site 提供。
3. 检查公开下载的文件和校验值后，将 `GET /releases/latest.json` 切到该版本。保留旧版本的产物与发布记录，方便回滚更新指向。版本元数据使用 `Cache-Control: no-store`，发布页通过 HTTPS 返回。

```json
{
  "tag_name": "v1.1.0",
  "html_url": "https://your-site.chatgpt.site/releases/1.1.0"
}
```

## 四、备份、升级与回滚

- **数据库备份**。通过仅管理员可用的 D1 逻辑导出生成带 UTC 时间、结构版本、表行数及 SHA-256 的快照，写入 R2 的 `backups/` 前缀。跨多次读取的导出使用暂停写入的维护窗口，包含挑战查询中可能发生的奖章写入。备份与恢复走受保护的运维入口。恢复先在独立私有 Site 验证数据完整和访问权限。
- **日常运维**。保持原手册的每日北京时间 04:15、保留 14 天作为备份计划。若采用 Sites 自动化，先验证后台执行获得授权、能触发同一备份操作且可以回读结果，再启用计划。结合 `/health`、Sites Worker 日志、D1 表概览及备份结果检查服务。
- **升级**。记录当前可用的站点版本和已建备份。D1 结构变更随部署发布，使用向后兼容的增量迁移。保存新版本、部署并验证，最后切换最新安装包指向。
- **回滚**。优先部署已有可用的 Sites 版本，按需恢复 `/releases/latest.json` 指向。代码回滚和数据恢复分别执行，已应用的 D1 迁移可能仍在。必须恢复数据时先暂停写入，校验快照与结构兼容，并对齐快照之后的成员撤回、退出和凭证轮换再开放服务，避免恢复已撤回的数据或已失效的凭证。

## 五、上线验收

- [ ] 无 ChatGPT 登录态时，`/health` 和发布页可直达。无效成员凭证返回 401，其他组成员无法访问或管理目标组。公开访问范围与运维入口权限符合预期。
- [ ] 用现有 Python 服务的测试用例建立 Worker 回归，覆盖 D1 迁移、离线重复上传、北京时间 00:00 切日、近 30 天窗口、键帽和马拉松结算及撤回。测试同一个恢复口令并发兑换最多成功一次。
- [ ] 两台 Mac 分别验证官方托管无需手输地址，邀请链接能打开原生应用。创建及加入多组后，昵称、挑战、转让、换机恢复和旧凭证失效符合原行为。覆盖关闭共享后再恢复身份的场景，确认原共享设置得以保留。旧组切换后原会话及待同步撤回操作继续可用。
- [ ] 真机验证首次输入监控授权、暂停、锁屏、休眠、安全输入期间的键盘静默、分享卡可选字段及个人数据导出。
- [ ] 从 Sites 下载 DMG 与 ZIP，核对 SHA-256、通用架构、签名和公证。用较旧的测试版验证「检查更新」打开 Sites 发布页，用同版本验证显示已是最新。
- [ ] 演练备份、测试环境恢复和一次站点版本回滚，核对共享撤回和凭证轮换记录。

## 六、故障定位

| 现象 | 检查 |
| --- | --- |
| Mac 收到登录页、30x 或 HTML | 核对直接访问的最终 HTTPS 地址、Sites 公开访问策略以及 API 路由匹配 |
| `/health` 返回 503 或 D1 表不存在 | 核对实际部署版本、`DB` 绑定、托管迁移结果和 Worker 错误日志 |
| 新成员可用而旧成员仍连旧服务 | 检查该组保存的 URL、旧域名切换或客户端会话迁移 |
| 邀请页能打开，客户端却选错服务 | 检查链接里 `server` 的 HTTPS 来源、编码及真机唤起配置 |
| 检查更新仍访问 GitHub | 核对安装的是带 `ReleaseMetadataURL` 读取逻辑的新包，再检查版本 JSON 的 `tag_name` 和 `html_url` |
| 安装包下载失败或校验不一致 | 核对已发布版本记录、实际 R2 对象键、文件大小及 SHA-256，再恢复最新版本指向 |

# 键鼠趣味榜（KeyMouseRank）v1.1.0 端云部署与发布运维手册

> 本文档面向 **v1.1.0 正式上线部署**，涵盖「国内云轻量主机服务端部署（Docker + Python + SQLite WAL + Caddy 自动 HTTPS）」「SQLite 安全热备与日常运维」「macOS 客户端配置、签名公证与 GitHub Release 发布」及上线前验收与故障排查指南。

---

## 部署架构总览与前置条件

```mermaid
flowchart LR
    Client["macOS 客户端 (KeyMouseRank.app)"] -- "HTTPS 443 (禁用重定向)" --> Caddy["Caddy 反向代理 (自动 TLS + 禁缓存 + 请求体限制)"]
    Caddy -- "HTTP 8765 (容器内网透传 Host 与协议)" --> Server["KeyMouseRank Server (Server/server.py)"]
    Server -- "WAL 模式读写" --> DB["SQLite 数据卷 (Server/data/leaderboard.sqlite3)"]
    Browser["好友浏览器打开分享链接"] -- "GET /join/INVITE" --> Caddy
```

### 前置资源清单
1. **国内云轻量主机**：推荐 1C1G 或 2C2G（Ubuntu 22.04/24.04 或 Debian 12），公网固定 IP，系统防火墙与云安全组仅放行 **TCP 22（SSH）、80（HTTP，仅用于 ACME 证书签发与跳转 HTTPS）、443（HTTPS）**，**不要对外暴露 8765 端口**。
2. **域名与备案**：准备独立子域名（如 `rank.example.com`），在国内云服务商完成 **ICP 备案** 后，添加 `A` 记录解析至主机公网 IP 并确认生效。
3. **主机运行环境**：已安装 Docker Engine 与 Docker Compose v2 插件（`docker compose version` 可用）。
4. **本地打包机器（macOS）**：安装 Xcode（含 `xcodebuild`、`xcrun notarytool`、`xcrun stapler`）；如需分发免弹窗升级且不断掉 TCC 权限的版本，需准备 **Developer ID Application** 证书及 App Store Connect API 密钥或 App 专用密码。

> [!IMPORTANT]
> **隐私与安全约束（对齐 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)）**
> - 客户端对所有远程好友榜地址**强制 HTTPS 且禁用 HTTP 重定向**；
> - `Server/server.py` 仅在显式传入 `--host 0.0.0.0`（容器内网）时对代理开放，本地开发联调不带 `--host` 时仍默认监听回环地址 `127.0.0.1`；
> - 服务端严禁记录 Bearer Token、邀请码、恢复口令与用户输入汇总到访问日志或反向代理缓存中。

---

## 第一部分：服务端部署（国内云轻量主机 · Docker + Caddy）

相关部署模板位于项目 `Server/` 目录：[Dockerfile](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/Dockerfile)、[docker-compose.yml](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/docker-compose.yml)、[Caddyfile.example](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/Caddyfile.example)。

### 1.1 服务器环境初始化（以 Ubuntu/Debian 为例）

```bash
# 1. 安装 Docker 与 Compose 插件（如已安装可跳过）
curl -fsSL https://get.docker.com | sh
sudo systemctl enable --now docker

# 2. 验证 Compose v2 与 sqlite3 命令行（用于后续热备）
docker compose version
sudo apt-get update && sudo apt-get install -y sqlite3

# 3. 配置系统防火墙（仅放行 SSH 与 Web 端口）
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

> 请同时在云厂商控制台的「安全组 / 防火墙」中核对仅开放 `22`、`80`、`443`，切勿放开 `8765`。

### 1.2 获取代码并配置 `Caddyfile`

```bash
# 拉取仓库（或通过 scp/rsync 上传 KeyMouseRank 项目目录）
git clone <你的仓库地址> /opt/keymouserank
cd /opt/keymouserank/Server

# 复制示例配置并替换为真实域名
cp Caddyfile.example Caddyfile
```

编辑 `Server/Caddyfile`，将首行示例域名替换为你的真实域名（例如 `rank.example.com`）：

```caddyfile
rank.example.com {
    encode gzip

    request_body {
        max_size 32KB
    }

    header {
        Cache-Control "no-store"
        X-Content-Type-Options "nosniff"
        Referrer-Policy "no-referrer"
    }

    reverse_proxy keymouserank-server:8765 {
        header_up X-Forwarded-Proto {scheme}
        header_up Host {host}
    }
}
```

**关键配置说明**：
- `max_size 32KB`：与 [server.py](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/server.py) 的 32KB 请求体上限对齐，防止超大请求耗尽内存；
- `Cache-Control "no-store"`：禁止代理或中间缓存保留榜单、邀请码或 `/join/<code>` 落地页；
- `header_up X-Forwarded-Proto {scheme}` 与 `Host {host}`：使 `/join/<invite>` 落地页能准确构造带 `https://<域名>` 的 `keymouserank://` 客户端唤起链接；
- 注意 `server.py` 内置限流基于直连地址 `client_address[0]`，若需在公网针对单真实客户端 IP 限流，建议在云安全组/WAF 或 Caddy 插件层追加边缘限流，避免容器内全部流量共享同一个代理 IP 触发误限流（或根据用户量调整限流策略）。

### 1.3 初始化持久化数据目录（关键权限步骤）

[Dockerfile](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/Server/Dockerfile) 使用非 root 用户 `kmr`（**UID/GID 为 `10001`**）运行服务，挂载宿主机 `./data:/data`。若宿主机目录仍为 `root` 所有，容器启动时会因无法创建或写入 SQLite 文件而退出：

```bash
cd /opt/keymouserank/Server
mkdir -p data backups
sudo chown -R 10001:10001 data
sudo chmod 700 data backups
```

### 1.4 启动服务与连通性自检

```bash
cd /opt/keymouserank/Server
docker compose up -d --build

# 1. 查看容器状态（两个容器均应为 Up）
docker compose ps

# 2. 查看 Caddy 是否成功签发 Let's Encrypt / ZeroSSL 证书
docker compose logs --tail=50 caddy
docker compose logs --tail=50 keymouserank-server
```

在本地或服务器上执行以下自检（将 `rank.example.com` 替换为你的域名）：

```bash
# 检查健康接口与 v1.1 能力声明
curl -fsS https://rank.example.com/health
# 预期返回：
# {"ready": true, "version": "1.1", "capabilities": ["nickname", "transfer_owner", "recovery", "landing_join"]}

# 检查 HTTP 自动跳转 HTTPS（Caddy 默认开启，注意客户端会禁用重定向，故客户端必须填 https://）
curl -I http://rank.example.com/health

# 检查响应安全头与禁缓存头
curl -I https://rank.example.com/health

# 检查 /join/<code> 落地页与非法码 404 隔离
curl -fsS https://rank.example.com/join/ABCD2345 | head -n 20
curl -o /dev/null -w "%{http_code}\n" https://rank.example.com/join/INVALID1
# 预期输出：404
```

---

## 第二部分：SQLite 备份、监控与日常运维

### 2.1 在线安全热备（WAL 模式必用 `.backup`）

由于服务端开启了 `PRAGMA journal_mode=WAL`，数据库在运行期包含 `leaderboard.sqlite3`、`-wal` 与 `-shm` 三个文件。**禁止直接用 `cp` 拷贝运行中的库文件**，请使用 `sqlite3` 的 `.backup` 在线热备命令：

创建运维脚本 `/opt/keymouserank/Server/backup_db.sh`：

```bash
#!/usr/bin/env bash
set -euo pipefail

DB_FILE="/opt/keymouserank/Server/data/leaderboard.sqlite3"
BACKUP_DIR="/opt/keymouserank/Server/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
TARGET="$BACKUP_DIR/leaderboard-${STAMP}.sqlite3"

mkdir -p "$BACKUP_DIR"
sqlite3 "$DB_FILE" ".timeout 5000" ".backup '$TARGET'"
chmod 600 "$TARGET"
gzip -f "$TARGET"

# 仅保留最近 14 天的备份
find "$BACKUP_DIR" -name 'leaderboard-*.sqlite3.gz' -mtime +14 -delete
```

赋权并加入系统定时任务（每日北京时间凌晨 04:15 执行）：

```bash
chmod +x /opt/keymouserank/Server/backup_db.sh
(crontab -l 2>/dev/null; echo "15 4 * * * /opt/keymouserank/Server/backup_db.sh") | crontab -
```

> 若服务器启用远程对象存储或异地备份，建议再同步拷贝 `backups/*.gz` 至外部存储。

### 2.2 日常状态巡检

```bash
# 检查服务存活
curl -fsS --max-time 5 https://rank.example.com/health

# 检查数据库文件大小与磁盘余量
ls -lh /opt/keymouserank/Server/data/
df -h /opt/keymouserank/Server/data
```

### 2.3 服务端升级与回滚

**常规升级**：

```bash
cd /opt/keymouserank
# 1. 升级前强制热备一次
/opt/keymouserank/Server/backup_db.sh

# 2. 拉取新版本代码并重建容器
git pull
cd Server
docker compose up -d --build

# 3. 检查 /health 与日志
curl -fsS https://rank.example.com/health
```

> `ensure_schema(db)` 会在服务启动时自动执行 `CREATE TABLE IF NOT EXISTS` 与安全的 `ALTER TABLE` 增量补列，兼容旧数据。

**异常回滚**：

```bash
cd /opt/keymouserank/Server
docker compose down
gunzip -c /opt/keymouserank/Server/backups/leaderboard-<目标时间戳>.sqlite3.gz > data/leaderboard.sqlite3.restore
rm -f data/leaderboard.sqlite3-wal data/leaderboard.sqlite3-shm
mv data/leaderboard.sqlite3.restore data/leaderboard.sqlite3
chown 10001:10001 data/leaderboard.sqlite3
chmod 600 data/leaderboard.sqlite3
docker compose up -d
```

---

## 第三部分：macOS 客户端配置、签名公证与打包发布

### 3.1 发版前配置修改（[Info.plist](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Info.plist)）

在正式构建 v1.1.0 分发包前，确认修改以下三项配置：
1. **版本号更新**：
   - `CFBundleShortVersionString`：`1.0.0` → `1.1.0`
   - `CFBundleVersion`：`16` → `17`（或更高递增 Build 号）
2. **填入官方公网默认服务地址**：在 `App/Info.plist` 的 `<dict>` 根字典内新增：
   ```xml
   <key>FriendsOfficialEndpoint</key>
   <string>https://rank.example.com</string>
   ```
   > 客户端 [FriendsServiceConfig](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/App/Friends.swift#L12-L26) 会读取该键值作为官方默认托管地址，使用户安装后免填 URL 直接建群/入群；未发布正式包前本地联调也可通过环境变量 `KMR_OFFICIAL_ENDPOINT=https://rank.example.com` 临时注入测试。

### 3.2 发版前全量自动化验证

在项目根目录依次运行并确认全绿：

```bash
# 1. 服务端自动化单测（6 项）
python3 -m unittest discover -s Server -v

# 2. 客户端构建与单元测试（8 项）
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build
xcodebuild test -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS'

# 3. 打包脚本语法检查
bash -n scripts/package_release.sh
```

### 3.3 构建 Universal 安装包（[package_release.sh](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/scripts/package_release.sh)）

#### 方式 A：正式签名 + Apple 公证（推荐生产分发）

正式 Developer ID 签名能保证用户从 v1.0.0 升级或后续升级 v1.1.x 时，macOS「输入监控」TCC 权限尽可能保持稳定，且双击即可通过 Gatekeeper 校验：

```bash
# 1. 查看本机已安装的 Developer ID Application 证书名称
security find-identity -v -p codesigning

# 2. 首次配置 notarytool 钥匙串凭据（Profile 名称可自定义，如 kmr-notary）
xcrun notarytool store-credentials "kmr-notary" \
  --apple-id "<你的 Apple ID>" \
  --team-id "<你的 Team ID>" \
  --password "<App 专用密码>"

# 3. 执行正式签名、公证、装订并生成通用架构安装包
DEVELOPER_ID_APP="Developer ID Application: <你的名称> (<TeamID>)" \
NOTARY_PROFILE="kmr-notary" \
./scripts/package_release.sh
```

#### 方式 B：无开发者账号（ad-hoc 临时签名，用于内测或个人自用）

```bash
./scripts/package_release.sh
```

> **ad-hoc 分发提醒**：未签名/临时签名的构建覆盖安装后，macOS 会要求用户在「系统设置 → 隐私与安全性 → 输入监控」重新勾选授权；首次打开若提示未验证开发者，需右键点击应用选「打开」或移除隔离属性。

打包完成后，将在 `dist/` 目录生成以下产物：
- `dist/KeyMouseRank-1.1.0-universal.dmg`
- `dist/KeyMouseRank-1.1.0-universal.zip`
- `dist/SHA256SUMS.txt`

### 3.4 发布 GitHub Release（对接客户端「检查更新」）

客户端「设置 → 版本与更新 → 检查更新」会只读请求 `https://api.github.com/repos/wangerpan/KeyMouseRank/releases/latest` 对比 `tag_name`：

```bash
git tag -a v1.1.0 -m "Release v1.1.0"
git push origin main --tags
```

1. 在 GitHub 仓库 Releases 页面基于 `v1.1.0` 创建 Release；
2. 上传 `dist/KeyMouseRank-1.1.0-universal.dmg`、`dist/KeyMouseRank-1.1.0-universal.zip` 与 `dist/SHA256SUMS.txt`；
3. **注意事项**：当前若仓库为私有可见性，客户端内无鉴权的「检查更新」请求会收到 404 并显示「暂时无法获取最新版本信息」；如需面向公开用户生效，需将 Release 所在仓库设为公开（或改用公开的轻量发布仓库/静态 JSON 端点）。

---

## 第四部分：上线实机验收清单（对照 [AGENTS.md](file:///Users/wangerpan/Desktop/wep/OPC/KeyMouseRank/AGENTS.md)）

部署完毕后，使用两台 Mac（或一台客户端 + 测试机）按以下清单逐项实测通过：

1. **输入监控授权、暂停与安全静默**
   - 首次启动授予「输入监控」权限，确认状态变为「统计中」，菜单栏图标按设置显示仅图标 / 按键 / 米数；
   - 切换「暂停统计」、锁屏、休眠唤醒及点击右键菜单操作正常；
   - 在系统密码框 / `sudo` 终端输入期间，按键计数与快捷键不增长（`IsSecureEventInputEnabled()` 静默生效）。
2. **官方托管免填地址与连接诊断**
   - 打开「好友榜」，默认直连官方服务无需填写 URL；「设置 → 好友榜 → 测试连接」返回绿色正常与毫秒级延迟。
3. **多小组、改昵称、转让、恢复与邀请落地页**
   - 创建「测试小组 A」并加入「测试小组 B」（或自建服务小组），确认两个小组独立切换、各自使用不同昵称、排行榜互不串台；
   - 群主复制邀请链接并在浏览器打开 `https://<域名>/join/<CODE>`，验证落地页正常渲染并能唤起客户端；
   - 测试「改昵称」、群主「设为群主…」转让、「生成恢复口令」并在另一台 Mac 找回身份（确认原设备刷新返回 401 并自动退出清理该组会话）。
4. **挑战与关闭共享撤回隔离**
   - 仅在小组 A 开启「参加挑战」，确认小组 B 未累计挑战分；关闭小组 A「共享每日总量」后，确认服务端仅撤回小组 A 数据，小组 B 继续正常同步。
5. **本地功能与分享卡隐私**
   - 切换键盘热力图「紧凑布局 / 全尺寸（含小键盘）」与历史 7/30 天环比展示；
   - 导出 JSON 备份、CSV 表格并测试合并/覆盖导入；
   - 打开「分享预览」，确认三套模板扩展隐私字段默认关闭、可单独勾选并正常导出 3x PNG。

---

## 第五部分：常见问题排查（Troubleshooting）

| 现象 | 可能原因 | 排查与解决方法 |
| :--- | :--- | :--- |
| Caddy 启动后无法访问 HTTPS，日志报 ACME 挑战失败 | 域名未完成国内 ICP 备案、DNS 未生效或安全组未放行 80/443 | `dig +short <域名>` 确认解析 IP 正确；检查云控制台安全组放行 `80/443`；检查是否已完成备案 |
| `keymouserank-server` 容器反复重启，日志报 SQLite `unable to open` / `readonly` | 宿主机 `Server/data` 目录属主不是容器内 `kmr` 用户（UID `10001`） | 在服务器执行 `sudo chown -R 10001:10001 /opt/keymouserank/Server/data` 后重启容器 |
| 浏览器打开 `/join/<CODE>` 点击按钮无反应，或客户端提示「官方服务未配置」 | 打包时未在 `App/Info.plist` 填入 `FriendsOfficialEndpoint` 或本地旧版不支持无 `server=` 链接 | 核对 `App/Info.plist` 存在 `FriendsOfficialEndpoint`；确认 `Caddyfile` 透传了 `X-Forwarded-Proto` 与 `Host` |
| 客户端提示「暂时无法连接好友榜服务」 | 本地填错非 HTTPS 地址、服务端 301 重定向未对准目标地址、或 TLS 证书不受信任 | 远程服务必须填写最终无跳转的 `https://<域名>`；用 `curl -I https://<域名>/health` 检查返回状态码为 `200` 而非 `30x` |
| 覆盖升级新版本后不再统计按键 | 使用 ad-hoc 签名打包导致代码签名 CDHash 变更，macOS TCC 权限失效 | 让用户在「系统设置 → 输入监控」先删除或取消勾选旧条目再重新勾选并重启应用；正式发布使用 `DEVELOPER_ID_APP` + 公证 |

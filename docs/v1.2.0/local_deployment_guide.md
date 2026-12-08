[简体中文](local_deployment_guide.md) · [English](local_deployment_guide.en.md)

# 好友榜服务本地部署指南（V1.2）

使用 KeyMouseRank 源码中的 [`Server/server.py`](../../Server/server.py)，可以在自己的 Mac、Windows 或 Linux 电脑上运行好友榜服务。服务使用 Python 标准库和内置 SQLite，安装好 Python 即可启动。

本文适用于好友榜服务 **V1.2** 和支持该协议的 macOS、Windows 客户端。项目客户端版本可能显示为 **V1.2.1**，服务的 `/health` 仍会返回 `"version": "1.2"`。只部署好友榜服务时，使用已有的桌面客户端即可。

## 1. 选择运行方式

| 使用场景 | 在哪台机器运行服务 | 客户端填写的地址 |
| --- | --- | --- |
| 单台电脑体验或调试 | 运行桌面客户端的同一台电脑 | `http://127.0.0.1:8765` |
| 同一局域网内多台 Mac、Windows 共用一个榜单 | 一台平时开机的电脑，前面加 HTTPS 反向代理 | 所有成员填写同一个地址，例如 `https://rank.home.arpa:8443` |
| 已安装 Docker，希望通过容器管理 | 任意一台支持 Linux 容器的电脑 | 本机使用回环地址，多台电脑使用 HTTPS 代理地址 |

`127.0.0.1` 始终指向当前电脑。要让两台电脑在同一个小组排行榜里出现，只启动一套服务，双方使用它的同一个地址。

每套服务有自己的小组、成员和 SQLite 数据库。切到自建地址后，在这套服务上创建或加入小组。若要延续已有自建小组，升级时沿用原服务地址和数据库文件。

## 2. 准备源码和 Python

获取配套的 V1.2.1 项目源码。解压源码包后，从终端进入同时包含 `Server/` 和 `README.md` 的目录。若已有仓库访问权限，也可在新目录通过 Git 获取对应版本。

```bash
git clone --depth 1 --branch v1.2.1 https://github.com/wangerpan/KeyMouseRank.git
cd KeyMouseRank
```

安装 Python 3。仓库的 Docker 镜像使用 Python 3.12，直接部署也可使用仍受维护的 Python 3 版本。[Python 下载](https://www.python.org/downloads/)

在源码目录运行下面的命令。能看到 `--host`、`--port`、`--db` 即可继续。

macOS / Linux

```bash
python3 --version
python3 Server/server.py --help
```

Windows PowerShell

```powershell
py -3 --version
py -3 .\Server\server.py --help
```

如果 Windows 上可用的命令是 `python`，先用 `python --version` 确认它指向 Python 3，再把下文命令中的 `py -3` 换成 `python`。服务端依赖随 Python 一起提供。

## 3. 同一台电脑快速启动

先选一个固定的数据目录。下列命令将数据库放在用户目录，以后更新或更换源码目录时仍可使用同一份数据库。

### macOS / Linux

在源码目录执行下列命令，留着终端运行。

```bash
kmr_data="$HOME/.local/share/keymouserank"
mkdir -p "$kmr_data"
python3 Server/server.py --host 127.0.0.1 --port 8765 --db "$kmr_data/leaderboard.sqlite3"
```

另开一个终端验证。

```bash
curl -fsS --max-time 5 http://127.0.0.1:8765/health
```

### Windows PowerShell

在源码目录执行下列命令，留着 PowerShell 窗口运行。

```powershell
$kmrData = Join-Path $env:LOCALAPPDATA 'KeyMouseRankServer\data'
New-Item -ItemType Directory -Force -Path $kmrData | Out-Null
py -3 .\Server\server.py --host 127.0.0.1 --port 8765 --db (Join-Path $kmrData 'leaderboard.sqlite3')
```

另开一个 PowerShell 窗口验证。

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:8765/health' -TimeoutSec 5 | ConvertTo-Json
```

### 如何判断启动成功

- 服务终端显示 `Leaderboard listening on 127.0.0.1:8765`。
- `GET /health` 返回 HTTP 200，且 JSON 包含 `"ready": true`、`"version": "1.2"`。`capabilities` 中有 `platform_badge` 和 `kudos`。
- 回到服务终端按 `Ctrl+C` 可以停止服务。重启时再次执行同一条启动命令，继续使用原数据库。

| 启动参数 | 默认值 | 用途 |
| --- | --- | --- |
| `--host` | `127.0.0.1` | 监听地址。按本文架构，无论本机访问还是通过同机 HTTPS 代理访问，宿主机上的 Python 服务都使用回环地址 |
| `--port` | `8765` | 上游端口。若改成 `18765`，同步修改本机连接地址、健康检查和代理上游 |
| `--db` | 当前工作目录的 `leaderboard.sqlite3` | 数据库文件。建议长期使用固定的绝对路径，首次启动会创建目录与文件 |

`/health` 是浏览器或命令行的检查地址。客户端的服务地址只填写 `http://127.0.0.1:8765`，末尾填写到端口即可。

## 4. 在 macOS 或 Windows 客户端连接

1. 打开客户端的「好友榜」。有现有小组时，点小组区域的「+」打开新建或加入面板。
2. 选择「自定义 / 自建」，输入服务地址。测试本机服务填 `http://127.0.0.1:8765`，跨设备填部署者提供的最终 HTTPS 地址。
3. 点击「测试连接」，确认显示服务可连接、版本为 V1.2。
4. 群主选择「创建小组」，填写小组名称和组内昵称。把 8 位邀请码与服务地址发给同组成员。
5. 其他成员在相同地址选择「加入小组」，填邀请码和自己的组内昵称，并确认加入。一台电脑上的回环地址只用于这一台电脑。跨电脑分享邀请码时，发送共同使用的 HTTPS 地址。

入组后，客户端运行且开启统计与榜单共享时，产生一些新的键鼠活动，再刷新好友榜。macOS 需要在「系统设置 → 隐私与安全性 → 输入监控」授予客户端权限。若要验证 V1.2，可在成员设置里开启设备平台展示，随后用另一位同组成员对该成员点赞、取消点赞。也可在组内关闭再开启榜单共享，确认此前的共享记录已撤回。

榜单默认共享日期、按键总次数和光标总距离。挑战扩展统计和平台标识由成员分别开启。小组成员才可读取组内榜单，关闭榜单共享会撤回该成员的分数、挑战统计、平台标识及相关点赞。本机的个人历史与好友榜服务分别保存。

客户端会为每个小组保存加入时使用的服务地址。进「自定义 / 自建」填写新地址、测试连接后，仍需通过新建、加入或恢复进入该服务上的小组。若服务迁移到了新机器，保持原 HTTPS 地址和 SQLite 数据文件可减少重新入组。

将本机试用的小组改为从 HTTPS 访问时，可以沿用同一个 SQLite 库。先在原小组内选择「恢复口令 → 生成恢复口令」，然后在「+ → 找回身份」中选择新的 HTTPS 地址，填写口令并确认。口令按成员分别生成，7 天内可使用一次，恢复后原成员凭证失效。恢复口令仅交给该成员本人。

## 5. 局域网多设备连接（HTTPS）

macOS 和 Windows 客户端仅允许 `127.0.0.1` 和 `localhost` 使用 HTTP。局域网地址和其他远程地址应使用客户端可以验证证书的 HTTPS，并填写直接返回响应的最终地址。

```mermaid
flowchart LR
    A["Mac / Windows 客户端"] -->|"HTTPS · 8443"| B["Caddy 反向代理"]
    B -->|"HTTP · 127.0.0.1:8765"| C["Python 好友榜服务"]
    C --> D[("SQLite")]
```

### 5.1 确定服务主机与地址

1. 在一台能持续开机的电脑上按第 3 节启动 Python 服务并验证 `/health`。如果使用第 6 节的容器，代理也可以转发到宿主机的 `127.0.0.1:8765`。
2. 为主机保留一个稳定的局域网 IP，例如 `192.168.1.20`。在局域网 DNS 或各设备的 hosts 文件中，将示例名 `rank.home.arpa` 指向真实主机 IP。客户端填写的名称应与 HTTPS 证书上的名称一致。
3. 使用 Caddy 2.10 或更新版本运行以下配置，其中 `request_body` 与 Python 的 32 KiB 请求体上限对应。将代理配置保存为 `Caddyfile`，替换示例主机名。只向需要使用服务的局域网设备放行代理的 TCP 8443，Python 继续监听回环地址。[Caddy 安装](https://caddyserver.com/docs/install) · [请求体限制](https://caddyserver.com/docs/caddyfile/directives/request_body)

```caddyfile
{
    auto_https disable_redirects
    skip_install_trust
}

https://rank.home.arpa:8443 {
    tls internal

    request_body {
        max_size 32768
    }

    header {
        Cache-Control "no-store"
        X-Content-Type-Options "nosniff"
        Referrer-Policy "no-referrer"
    }

    reverse_proxy 127.0.0.1:8765
}
```

在 `Caddyfile` 所在目录运行。验证配置成功后，保留运行窗口。

```bash
caddy validate --config Caddyfile --adapter caddyfile
caddy run --config Caddyfile --adapter caddyfile
```

Caddy 的 HTTP 上游转发会保留客户端的 `Host`（含端口）并设置 `X-Forwarded-Proto`。邀请落地页用这两个值生成客户端唤起链接，自建服务应保留这项转发行为。代理应禁用响应缓存，访问日志应避免记录邀请码所在的 `/join/…` 路径、请求体和认证头。[Caddy 反向代理](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#defaults)

Python 的建组和入组限流按直连来源地址计算，服务在代理身后时客户端可能共用同一限流额度。需要按设备区分时，可在代理层按实际客户端地址限流。

### 5.2 让客户端信任证书

`tls internal` 使用该代理实例的私有 CA。配置中的 `skip_install_trust` 由部署者掌握证书信任范围。需要使用榜单的设备应信任这台服务器的根证书。[Caddy 本地 HTTPS](https://caddyserver.com/docs/automatic-https#local-https) · [信任安装选项](https://caddyserver.com/docs/caddyfile/options#skip_install_trust)

1. 在服务主机找到 Caddy 数据目录。macOS / Linux 可执行 `caddy environ | grep '^caddy.AppDataDir='`，Windows PowerShell 可执行 `caddy environ | Select-String '^caddy\.AppDataDir='`。
2. 从该目录取出 `pki/authorities/local/root.crt`。通过可信渠道发给使用者，仅分发这个公开证书文件，根证书私钥留在服务主机。同一服务使用固定的 Caddy 数据目录，可保持原证书信任链。[Caddy 根证书路径](https://caddyserver.com/docs/running#local-https-with-systemd)
3. macOS 用「钥匙串访问」导入并信任该根证书。Windows 将其导入当前用户的「受信任的根证书颁发机构」。安装前与服务主机核对证书来源。已能使用公信证书的域名可直接沿用受信任的 HTTPS 证书。
4. 从一台其他设备访问 `https://rank.home.arpa:8443/health`。确认域名能解析、证书有效，且返回 V1.2 的 JSON 后，再在客户端点「测试连接」。客户端填写 `https://rank.home.arpa:8443`，包括非默认端口。也可先用 `curl --cacert ./root.crt -fsS --max-time 5 https://rank.home.arpa:8443/health` 单独验证 HTTPS 路径。

先核对服务主机的 `http://127.0.0.1:8765/health`，再核对另一台设备的 HTTPS 地址，可以快速判断问题在服务本身还是 DNS、代理和证书。`/health` 使用 GET 方法，用 curl 检查时无须加 `-I`。

如果已经按历史手册配置了 Docker Compose 与自己的 HTTPS 域名，可沿用 [仓库的双容器配置](../../Server/docker-compose.yml) 和 [Caddy 示例](../../Server/Caddyfile.example)。该模板将数据库写入宿主机的 `Server/data`，容器里的服务进程用 UID `10001` 运行。确认容器能够写入数据目录，再用实际的 HTTPS 地址检查服务。首次联调优先使用本文的回环启动方式。

## 6. 可选方式：用 Docker 启动本机服务

确认 Docker 正在运行并使用 Linux 容器。依赖宿主机回环隔离时，使用 Docker Engine 28.0.0 及以上版本，并在端口映射中显式写出 `127.0.0.1`。[Docker 端口发布](https://docs.docker.com/engine/network/port-publishing/)

在源码根目录执行。每条命令在 Bash、Zsh 或 PowerShell 中均可单独执行。

```bash
docker version --format '{{.Server.Version}}'
docker build --tag keymouserank-server:local Server
docker volume create keymouserank-data
docker run -d --name keymouserank-server --restart unless-stopped --publish 127.0.0.1:8765:8765 --mount type=volume,source=keymouserank-data,target=/data keymouserank-server:local
docker logs --tail 30 keymouserank-server
```

然后按第 3 节检查 `http://127.0.0.1:8765/health`。容器内监听 `0.0.0.0:8765`，宿主机的映射仅绑定 `127.0.0.1`。用于局域网时再按第 5 节接 HTTPS 代理。

```bash
docker stop keymouserank-server
docker start keymouserank-server
```

以上两条命令分别停止和启动容器。数据保存在命名卷 `keymouserank-data` 的 `/data/leaderboard.sqlite3`。重建容器时继续挂载原卷，清理容器时保留该卷。带 `--restart unless-stopped` 的容器可随 Docker 启动恢复运行，显式停止后需要手动启动。

## 7. 备份、迁移与升级

### 7.1 创建一致的 SQLite 快照

服务使用 SQLite 的 WAL 模式，运行时最新提交可能仍在 `-wal` 文件中。使用 Python 的 SQLite 备份接口可在服务运行时创建一致的快照。快照包含组信息、成员验证数据和共享统计，应保存在受限目录。[Python sqlite3 备份接口](https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.backup)

将下面的代码保存为 `backup_rank.py`，文件保存在你能找到的位置。传入当前服务实际使用的数据库路径和一个尚未存在的快照路径。

```python
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

if len(sys.argv) != 3:
    raise SystemExit("Usage: backup_rank.py SOURCE.sqlite3 SNAPSHOT.sqlite3")

source = Path(sys.argv[1]).resolve(strict=True)
snapshot = Path(sys.argv[2]).resolve()
snapshot.parent.mkdir(parents=True, exist_ok=True)

with closing(sqlite3.connect(f"{source.as_uri()}?mode=ro", uri=True, timeout=5)) as live:
    snapshot.touch(mode=0o600, exist_ok=False)
    with closing(sqlite3.connect(snapshot)) as backup:
        live.backup(backup)
        backup.execute("PRAGMA journal_mode=DELETE")
        if backup.execute("PRAGMA quick_check").fetchone() != ("ok",):
            raise SystemExit("Backup integrity check failed.")

print(f"Backup verified: {snapshot}")
```

macOS / Linux 示例。命令在 `backup_rank.py` 所在的目录执行。

```bash
kmr_data="$HOME/.local/share/keymouserank"
kmr_stamp="$(date +%Y%m%d-%H%M%S)"
python3 backup_rank.py "$kmr_data/leaderboard.sqlite3" "$kmr_data/backups/leaderboard-$kmr_stamp.sqlite3"
```

Windows PowerShell 示例。

```powershell
$kmrData = Join-Path $env:LOCALAPPDATA 'KeyMouseRankServer\data'
$kmrStamp = Get-Date -Format 'yyyyMMdd-HHmmss'
py -3 .\backup_rank.py (Join-Path $kmrData 'leaderboard.sqlite3') (Join-Path $kmrData "backups\leaderboard-$kmrStamp.sqlite3")
```

Docker 示例。在脚本所在目录执行，按次更换快照文件名。最后一条命令把已校验的快照复制到宿主机。

```bash
docker cp ./backup_rank.py keymouserank-server:/tmp/backup_rank.py
docker exec keymouserank-server python3 /tmp/backup_rank.py /data/leaderboard.sqlite3 /tmp/leaderboard-snapshot.sqlite3
docker cp keymouserank-server:/tmp/leaderboard-snapshot.sqlite3 ./leaderboard-snapshot.sqlite3
```

看到 `Backup verified: …` 后，记录备份时间、服务地址和服务版本，并在另一块磁盘或受控的备份位置留一份副本。应用内导出的个人历史备份用于客户端个人统计，好友榜服务使用这里的 SQLite 快照。

### 7.2 从备份恢复或迁移到另一台电脑

1. 选择已校验的快照，保留原库和快照文件。用快照生成一个新的数据库路径，例如 `restore/leaderboard.sqlite3`。
2. 在源码目录运行与系统对应的命令，将示例备份文件名改成实际文件名。命令会把快照复制到新目录，并在本机 `18765` 端口启动恢复实例。

   ```bash
   kmr_data="$HOME/.local/share/keymouserank"
   kmr_snapshot="$kmr_data/backups/leaderboard-实际备份时间.sqlite3"
   kmr_restore="$(mktemp -d "$kmr_data/restore.XXXXXX")" &&
     cp "$kmr_snapshot" "$kmr_restore/leaderboard.sqlite3" &&
     python3 Server/server.py --host 127.0.0.1 --port 18765 --db "$kmr_restore/leaderboard.sqlite3"
   ```

   ```powershell
   $kmrData = Join-Path $env:LOCALAPPDATA 'KeyMouseRankServer\data'
   $kmrSnapshot = Join-Path $kmrData 'backups\leaderboard-实际备份时间.sqlite3'
   $kmrRestore = Join-Path $kmrData ('restore-' + [guid]::NewGuid().ToString())
   New-Item -ItemType Directory -Path $kmrRestore -ErrorAction Stop | Out-Null
   $kmrRestoredDb = Join-Path $kmrRestore 'leaderboard.sqlite3'
   Copy-Item -LiteralPath $kmrSnapshot -Destination $kmrRestoredDb -ErrorAction Stop
   py -3 .\Server\server.py --host 127.0.0.1 --port 18765 --db $kmrRestoredDb
   ```

3. 核对 `http://127.0.0.1:18765/health` 后，停止恢复实例和旧服务，用正式端口启动恢复库。共用榜单时，维持原代理、主机名和端口配置，或在迁移时将该域名切到新主机。如果同时更换了私有 CA，提前让客户端设备信任新的根证书。
4. 用已有成员在原地址验证小组、历史分数和同步。快照只包含创建时已存在的数据，之后创建的小组、变更的凭证及新增的分数需按备份时间判断是否要重建或找回。

Docker 可将快照恢复到一个新命名卷。将示例中的 `/absolute/path/leaderboard-snapshot.sqlite3` 替换为快照的绝对路径，Windows 同样可填写 `C:\...` 路径。这里仅临时使用容器 root 给新文件设置 UID，源快照以只读方式挂载。

```bash
docker volume create keymouserank-data-restored
docker run --rm --user 0 --mount type=volume,source=keymouserank-data-restored,target=/data --mount "type=bind,source=/absolute/path/leaderboard-snapshot.sqlite3,target=/restore.sqlite3,readonly" keymouserank-server:local sh -ec 'test ! -e /data/leaderboard.sqlite3; umask 077; cp /restore.sqlite3 /data/leaderboard.sqlite3; chown 10001:10001 /data/leaderboard.sqlite3'
docker run -d --name keymouserank-restore-check --publish 127.0.0.1:18765:8765 --mount type=volume,source=keymouserank-data-restored,target=/data keymouserank-server:local
```

在 `18765` 验证后，先停止恢复测试容器。要切换到恢复库，停止旧实例，并参考第 6 节用新容器名、原端口和 `keymouserank-data-restored` 卷启动服务。同一个数据卷一次只交给一个服务实例使用。

### 7.3 从 V1.1 升级到 V1.2

1. 确认真正运行的数据库路径和当前服务地址，用 7.1 节生成升级前快照。
2. 停止旧实例，切换到包含 V1.2 `Server/server.py` 的源码。直接运行时沿用已有启动参数。使用 Docker 时重新执行 `docker build`，再按第 6 节用新镜像和原命名卷创建容器。若保留停止的旧容器，为新容器取另一个名字，并在查看日志或备份时使用新名字。
3. 新版启动会检查 SQLite 结构，自动为旧库增加平台字段和点赞表。用 `GET /health` 确认为 `1.2`，再用旧成员检查原小组和近 30 天分数。
4. 若升级失败，用旧版程序和升级前快照按 7.2 节启动。回退到旧快照会回到备份时点，切换前保留升级后的数据库以便另行核对。

服务按北京时间划分日期。榜单分数、挑战日统计和点赞的读取窗口为最近 30 天。服务启动时会清理相应的过期数据，运行期间接到写请求时也会定期清理。长期留存使用定期快照，客户端个人历史有自己的保存设置。

## 8. 长期运行与排错

### 8.1 关掉终端后也要运行

前台命令适合第一次验证。需要开机后长期使用时，可采用第 6 节的 Docker 重启策略，或按系统配置用户登录时启动。切换前先停止终端中占用同一端口的服务。

**macOS（LaunchAgent）**

在源码根目录执行。示例沿用第 3 节的数据目录，并在里面记录启动日志。若已使用其他路径，先调整 `kmr_data`。

```bash
kmr_data="$HOME/.local/share/keymouserank"
mkdir -p "$kmr_data" "$HOME/Library/LaunchAgents"
python3 - "$PWD/Server/server.py" "$kmr_data" <<'PY'
import plistlib
import sys
from pathlib import Path

server = Path(sys.argv[1]).resolve(strict=True)
data = Path(sys.argv[2]).resolve(strict=True)
config = Path.home() / "Library/LaunchAgents/local.keymouserank.server.plist"
with config.open("xb") as file:
    plistlib.dump({
        "Label": "local.keymouserank.server",
        "ProgramArguments": [
            sys.executable, str(server), "--host", "127.0.0.1",
            "--port", "8765", "--db", str(data / "leaderboard.sqlite3"),
        ],
        "RunAtLoad": True,
        "StandardOutPath": str(data / "server.log"),
        "StandardErrorPath": str(data / "server-error.log"),
    }, file)
PY
plutil -lint "$HOME/Library/LaunchAgents/local.keymouserank.server.plist"
launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/local.keymouserank.server.plist"
```

该配置会在当前用户登录后启动。可用 `launchctl print "gui/$(id -u)/local.keymouserank.server"` 检查状态。需要停止或修改配置时，先执行 `launchctl bootout "gui/$(id -u)/local.keymouserank.server"`。已有 plist 时可直接编辑并验证，再重新加载。

**Windows（任务计划程序）**

1. 用 `py -3 -c "import sys; print(sys.executable)"` 获取 Python 的绝对路径。
2. 新建任务，选择平时用来管理数据库的账号，将触发器设为「登录时」。在操作里选「启动程序」，「程序或脚本」填上一步的 Python 路径。
3. 「添加参数」填 `"C:\源码目录\Server\server.py" --host 127.0.0.1 --port 8765 --db "C:\数据目录\leaderboard.sqlite3"`。「起始于」填写源码目录。将实例重叠策略设为「不启动新实例」。
4. 在任务计划程序中手动运行任务，用 `Invoke-RestMethod` 检查 `/health`。若失败，先用相同账号在 PowerShell 中执行相同启动参数。

**Linux（systemd 用户服务）**

在支持 `systemd` 用户服务的 Linux 主机上，将以下配置保存为 `~/.config/systemd/user/keymouserank.service`。按 `command -v python3` 的输出和实际源码路径修改 `ExecStart`。

```ini
[Unit]
Description=KeyMouseRank local leaderboard

[Service]
ExecStart=/usr/bin/python3 "/home/alice/KeyMouseRank/Server/server.py" --host 127.0.0.1 --port 8765 --db "%h/.local/share/keymouserank/leaderboard.sqlite3"
Restart=on-failure

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now keymouserank.service
journalctl --user -u keymouserank.service -n 30
```

用 `systemctl --user disable --now keymouserank.service` 停止并关闭自动启动。

配置自动启动后，实际重启一次服务主机，在客户端重新完成「测试连接」。多人使用时，主机休眠、关机或离开局域网也会使服务离线。

### 8.2 常见故障

| 现象 | 检查和处理 |
| --- | --- |
| 找不到 Python，或者系统弹出安装提示 | 确认当前终端运行的 `python3 --version` 或 `py -3 --version`。安装后重新打开终端再试 |
| `Address already in use` 或 Windows 端口冲突 | 检查是否已有一套服务。macOS 可用 `lsof -nP -iTCP:8765 -sTCP:LISTEN`，Linux 可用 `ss -ltn 'sport = :8765'`，Windows PowerShell 可用 `Get-NetTCPConnection -LocalPort 8765 -State Listen`。保留现有服务或换端口，并同步修改客户端和代理 |
| `unable to open database file`、`readonly` 或服务返回 503 | 检查实际 `--db` 路径、目录写权限和剩余空间。容器模式检查挂载，Compose 模式检查进程 UID `10001` 是否有读写权限。确认只运行预期的服务实例 |
| 本机 `/health` 正常，另一台电脑打不开 | 在另一台电脑检查 HTTPS 域名是否解析到服务主机、是否能访问代理的 TCP 端口、是否信任证书。使用与证书相同的域名和端口 |
| 浏览器地址跳转后才能打开，客户端测试连接失败 | 把客户端地址改为实际响应 `GET /health` 的最终 HTTPS 服务根地址。客户端请求禁用重定向 |
| 浏览器返回 401、打开根地址没有榜单页面 | 用 `GET /health` 测试服务，用桌面端加入小组后查看榜单。榜单接口需要成员凭证 |
| `/health` 返回 `1.1`，平台标识或点赞没有生效 | 核对启动的源码、容器镜像和端口。更新到 V1.2 后确认 `capabilities` 包含 `platform_badge` 与 `kudos` |
| 邀请码有效但无法加入，或总进入另一套榜单 | 检查邀请者和加入者用的是不是同一个服务地址。先用客户端手工填写地址和邀请码，使用网页版邀请时再核对代理传递的主机、端口和协议 |
| 报 429 或提示申请过于频繁 | 暂停反复提交。Python 服务对建组、入组及相关入口按来源地址限流，多个设备经过同一个代理时可能共用额度 |
| 升级后看起来像空库 | 核对数据库文件的绝对路径，以及客户端显示的小组服务来源。更换工作目录时，默认相对路径可能指向一个新库 |
| 已入组但分数没有变化 | 检查客户端统计是否运行、macOS 输入监控是否已授权、当前小组是否开启榜单共享，确认正在查看北京时间的正确日期 |
| 日志很少 | 服务默认不记录逐条 HTTP 请求。检查终端或 `docker logs` 的启动状态，再用 `/health` 和客户端「测试连接」定位 |

### 8.3 一次完整验收

1. 本机 `GET /health` 返回 V1.2 和新增能力。
2. 准备多人使用时，从另一台设备检查 HTTPS，然后让两台客户端连接同一个地址。
3. 创建一个测试小组，另一位成员用 8 位邀请码加入。分别打开榜单共享，产生新的统计后核对双方都能看到自己的汇总。
4. 开启平台标识、点赞及取消点赞。关闭对应共享后检查记录撤回。另一个小组的成员应只能看到自己小组的数据。
5. 创建 SQLite 快照。正常停止再启动服务，用已有成员确认分数可续用。需要验证灾难恢复时，按 7.2 节把快照恢复到独立路径并演练切换。

可在源码根目录运行服务端回归测试。测试使用临时 SQLite 数据库。

```bash
python3 -m unittest discover -s Server -v
```

```powershell
py -3 -m unittest discover -s Server -v
```

托管站点的部署流程可参阅 [V1.1 版 Sites 部署与运维手册](../v1.1.0/sites_deployment_guide.md)。接口细节见 [V1.2 演进规范](roadmap_and_spec.md)。

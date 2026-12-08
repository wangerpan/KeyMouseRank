[简体中文](local_deployment_guide.md) · [English](local_deployment_guide.en.md)

# Local Friends Leaderboard Deployment Guide (V1.2)

You can run your own friends leaderboard server on macOS, Windows, or Linux using [`Server/server.py`](../../Server/server.py) from the KeyMouseRank repository. The service relies solely on the Python Standard Library and built-in SQLite—just install Python 3 and run it.

This guide targets the **V1.2** leaderboard protocol and compatible macOS and Windows desktop clients. Client packages may report version **V1.2.1**, while the server `/health` endpoint continues returning `"version": "1.2"`. If you only want to self-host the leaderboard backend, you can use the pre-built desktop clients directly.

## 1. Choose a Deployment Mode

| Scenario | Where the Server Runs | Server URL Entered in Clients |
| --- | --- | --- |
| Single computer testing or solo trial | Same computer running the desktop client | `http://127.0.0.1:8765` |
| Shared LAN leaderboard across Mac & Windows machines | One always-on host machine behind an HTTPS reverse proxy | All members enter the same URL, e.g. `https://rank.home.arpa:8443` |
| Docker container management | Any machine supporting Linux containers | Loopback URL for local use, HTTPS proxy URL for multiple machines |

`127.0.0.1` always resolves to the local computer itself. For two computers to appear in the same group leaderboard, run a single server instance and point both clients to that shared URL.

Each server instance maintains its own groups, memberships, and SQLite database. After switching to a self-hosted endpoint, create or join groups on that instance. When upgrading an existing self-hosted group, keep using the original endpoint URL and SQLite database file.

## 2. Prepare Source Code & Python

Download or clone the V1.2.1 source code and open a terminal in the repository root directory containing `Server/` and `README.md`:

```bash
git clone --depth 1 --branch v1.2.1 https://github.com/wangerpan/KeyMouseRank.git
cd KeyMouseRank
```

Install Python 3. The repository's Docker image uses Python 3.12, and any actively maintained Python 3 version works for direct execution ([Python Downloads](https://www.python.org/downloads/)).

Verify Python and confirm `--host`, `--port`, and `--db` options appear:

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

If your Windows environment exposes `python` instead of `py -3`, verify `python --version` points to Python 3 and substitute `python` in the PowerShell commands below. No `pip install` step is needed.

## 3. Quick Start on a Single Machine

Pick a stable data directory outside temporary folders so your database persists across source updates.

### macOS / Linux

Run in the repository root and keep the terminal open:

```bash
kmr_data="$HOME/.local/share/keymouserank"
mkdir -p "$kmr_data"
python3 Server/server.py --host 127.0.0.1 --port 8765 --db "$kmr_data/leaderboard.sqlite3"
```

Verify in a second terminal:

```bash
curl -fsS --max-time 5 http://127.0.0.1:8765/health
```

### Windows PowerShell

Run in the repository root and keep the PowerShell window open:

```powershell
$kmrData = Join-Path $env:LOCALAPPDATA 'KeyMouseRankServer\data'
New-Item -ItemType Directory -Force -Path $kmrData | Out-Null
py -3 .\Server\server.py --host 127.0.0.1 --port 8765 --db (Join-Path $kmrData 'leaderboard.sqlite3')
```

Verify in a second PowerShell window:

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:8765/health' -TimeoutSec 5 | ConvertTo-Json
```

### Verify Startup

- The server terminal prints `Leaderboard listening on 127.0.0.1:8765`.
- `GET /health` returns HTTP 200 with `"ready": true`, `"version": "1.2"`, and `capabilities` including `platform_badge` and `kudos`.
- Press `Ctrl+C` in the server terminal to stop cleanly; re-run the same startup command to resume with the same database.

| Flag | Default | Purpose |
| --- | --- | --- |
| `--host` | `127.0.0.1` | Bind address. Under this architecture, Python binds strictly to loopback both for solo use and behind a local HTTPS reverse proxy |
| `--port` | `8765` | Upstream port. If changed (e.g. `18765`), update client URLs, health checks, and reverse proxy config accordingly |
| `--db` | `leaderboard.sqlite3` in CWD | SQLite path. Prefer an explicit absolute path; parent directory and schema initialize on first run |

Use `/health` only for terminal/browser verification. In the desktop client settings, enter only the root origin (`http://127.0.0.1:8765`).

## 4. Connect from macOS or Windows Clients

1. Open **Friends** in the desktop client. If you already belong to a group, click **`+`** in the group selector to create or join another group.
2. Select **Custom / Self-Hosted** and enter the server URL (`http://127.0.0.1:8765` for local testing, or your final HTTPS URL for LAN/remote sharing).
3. Click **Test Connection** and confirm the server reports reachable with version V1.2.
4. The group owner chooses **Create Group**, enters a group name and nickname, and shares the 8-character invite code plus server URL with friends.
5. Other members choose **Join Group** on that same server URL and enter the invite code and their nickname. (Loopback `127.0.0.1` works only on the same computer; share the HTTPS proxy URL across multiple machines.)

Once joined, ensure tracking and leaderboard sharing are enabled, generate some keyboard/mouse activity, and refresh Friends. On macOS, grant permission under **System Settings → Privacy & Security → Input Monitoring**. To verify V1.2 features, enable the device platform badge in member settings, then test giving/removing kudos from another member, or toggle leaderboard sharing off and verify prior server records are withdrawn.

By default, only calendar day, keystroke count, and cursor distance are shared. Challenge stats and platform badges are opt-in per member. Only group members can read group boards, and disabling leaderboard sharing immediately withdraws that member's scores, challenge metrics, platform badge, and kudos records. Local personal history remains separate from the server.

Clients store the server URL alongside each group membership. After entering a new server URL and testing the connection, create, join, or recover a group on that endpoint. Keep the same HTTPS domain and SQLite database when migrating the server to reduce re-joining steps.

To promote a local test group to LAN HTTPS while preserving the same SQLite database, generate a **Recovery Code** in the original group (`KMR-REC-...`), then use **`+ → Recover Membership`** against the new HTTPS URL. Each recovery code is single-use, valid for 7 days, revokes the previous token once used, and must be kept private to that member.

## 5. Multi-Device LAN Access (HTTPS)

macOS and Windows clients permit plain HTTP **only** for `127.0.0.1` and `localhost`. LAN and remote addresses must use HTTPS with a certificate trusted by client devices and must return API responses directly without HTTP redirects.

```mermaid
flowchart LR
    A["Mac / Windows Client"] -->|"HTTPS · 8443"| B["Caddy Reverse Proxy"]
    B -->|"HTTP · 127.0.0.1:8765"| C["Python Leaderboard Server"]
    C --> D[("SQLite")]
```

### 5.1 Host & Reverse Proxy Setup

1. Run the Python server per Section 3 on an always-on host (or use Docker per Section 6 behind the proxy targeting `127.0.0.1:8765`).
2. Assign a stable LAN IP (e.g. `192.168.1.20`) and map a hostname such as `rank.home.arpa` in local DNS or client `hosts` files. The client hostname must match the TLS certificate SAN.
3. Run Caddy 2.10+ with the following `Caddyfile` (`request_body` matches the 32 KiB limit in `server.py`). Expose only TCP 8443 on the firewall while Python continues binding to loopback ([Caddy Install](https://caddyserver.com/docs/install) · [request_body directive](https://caddyserver.com/docs/caddyfile/directives/request_body)):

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

Validate and start Caddy in the directory containing `Caddyfile`:

```bash
caddy validate --config Caddyfile --adapter caddyfile
caddy run --config Caddyfile --adapter caddyfile
```

Caddy forwards the incoming `Host` (including port) and `X-Forwarded-Proto` automatically so `/join/<code>` web invitation pages construct valid client deep links. Keep response caching disabled and avoid logging `/join/...` paths, request bodies, or `Authorization` headers ([Caddy reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#defaults)).

Because Python rate-limits group creation and joins by direct peer IP, clients sharing one reverse proxy share that quota unless per-client rate limiting is configured in the proxy layer.

### 5.2 Trust the Private CA Certificate on Clients

`tls internal` uses Caddy's local private CA, and `skip_install_trust` leaves trust scope under your control ([Caddy Local HTTPS](https://caddyserver.com/docs/automatic-https#local-https) · [skip_install_trust](https://caddyserver.com/docs/caddyfile/options#skip_install_trust)).

1. Locate Caddy's data directory on the server host: `caddy environ | grep '^caddy.AppDataDir='` (macOS/Linux) or `caddy environ | Select-String '^caddy\.AppDataDir='` (PowerShell).
2. Distribute **only** `pki/authorities/local/root.crt` (public root cert; keep private keys on the server host). Reusing the same Caddy data directory preserves client trust ([Caddy Root Cert Path](https://caddyserver.com/docs/running#local-https-with-systemd)).
3. Import and trust `root.crt` in **Keychain Access** on macOS, or **Trusted Root Certification Authorities** (Current User) on Windows. (If you own a public domain with publicly trusted TLS certificates, you can use those directly.)
4. From another LAN machine, verify `https://rank.home.arpa:8443/health` (or run `curl --cacert ./root.crt -fsS --max-time 5 https://rank.home.arpa:8443/health`), then click **Test Connection** in the client entering `https://rank.home.arpa:8443` including the non-default port.

Checking `http://127.0.0.1:8765/health` on the host first and then `https://.../health` from another machine isolates server issues from DNS, proxy, or certificate trust issues. `/health` is a `GET` endpoint (avoid `curl -I`).

If you already operate Docker Compose with a public domain from v1.1, you can reuse [`Server/docker-compose.yml`](../../Server/docker-compose.yml) and [`Server/Caddyfile.example`](../../Server/Caddyfile.example) (writing SQLite to host `Server/data` under container UID `10001`).

## 6. Optional: Run Locally with Docker

Ensure Docker Engine is running Linux containers. When relying on loopback port binding, use Docker Engine 28.0.0+ and explicitly specify `127.0.0.1` in port publishing ([Docker Port Publishing](https://docs.docker.com/engine/network/port-publishing/)).

Run from the repository root:

```bash
docker version --format '{{.Server.Version}}'
docker build --tag keymouserank-server:local Server
docker volume create keymouserank-data
docker run -d --name keymouserank-server --restart unless-stopped --publish 127.0.0.1:8765:8765 --mount type=volume,source=keymouserank-data,target=/data keymouserank-server:local
docker logs --tail 30 keymouserank-server
```

Verify `http://127.0.0.1:8765/health` per Section 3. Inside the container, the process binds `0.0.0.0:8765`, while host mapping remains restricted to `127.0.0.1:8765`. Add Caddy HTTPS proxy from Section 5 for multi-machine LAN access.

```bash
docker stop keymouserank-server
docker start keymouserank-server
```

Data persists in `/data/leaderboard.sqlite3` on named volume `keymouserank-data`. Keep the volume when recreating containers.

## 7. Backup, Migration & Upgrade

### 7.1 Create a Consistent SQLite Snapshot

Because the server uses SQLite WAL mode, committed transactions may still reside in `-wal`. Use Python's online SQLite backup API to take a consistent snapshot while running ([Python sqlite3 backup](https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.backup)). Store snapshots in a restricted directory.

Save the following script as `backup_rank.py`:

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

macOS / Linux example:

```bash
kmr_data="$HOME/.local/share/keymouserank"
kmr_stamp="$(date +%Y%m%d-%H%M%S)"
python3 backup_rank.py "$kmr_data/leaderboard.sqlite3" "$kmr_data/backups/leaderboard-$kmr_stamp.sqlite3"
```

Windows PowerShell example:

```powershell
$kmrData = Join-Path $env:LOCALAPPDATA 'KeyMouseRankServer\data'
$kmrStamp = Get-Date -Format 'yyyyMMdd-HHmmss'
py -3 .\backup_rank.py (Join-Path $kmrData 'leaderboard.sqlite3') (Join-Path $kmrData "backups\leaderboard-$kmrStamp.sqlite3")
```

Docker example:

```bash
docker cp ./backup_rank.py keymouserank-server:/tmp/backup_rank.py
docker exec keymouserank-server python3 /tmp/backup_rank.py /data/leaderboard.sqlite3 /tmp/leaderboard-snapshot.sqlite3
docker cp keymouserank-server:/tmp/leaderboard-snapshot.sqlite3 ./leaderboard-snapshot.sqlite3
```

Record the timestamp, endpoint URL, and version alongside an off-host copy. In-app JSON exports cover personal history on the client; server backups use these SQLite snapshots.

### 7.2 Restore or Migrate to Another Host

1. Pick a verified snapshot while preserving the original database and snapshot files. Copy the snapshot to a fresh target path such as `restore/leaderboard.sqlite3`.
2. Test-launch on port `18765` from the repository root:

   ```bash
   kmr_data="$HOME/.local/share/keymouserank"
   kmr_snapshot="$kmr_data/backups/leaderboard-TIMESTAMP.sqlite3"
   kmr_restore="$(mktemp -d "$kmr_data/restore.XXXXXX")" &&
     cp "$kmr_snapshot" "$kmr_restore/leaderboard.sqlite3" &&
     python3 Server/server.py --host 127.0.0.1 --port 18765 --db "$kmr_restore/leaderboard.sqlite3"
   ```

   ```powershell
   $kmrData = Join-Path $env:LOCALAPPDATA 'KeyMouseRankServer\data'
   $kmrSnapshot = Join-Path $kmrData 'backups\leaderboard-TIMESTAMP.sqlite3'
   $kmrRestore = Join-Path $kmrData ('restore-' + [guid]::NewGuid().ToString())
   New-Item -ItemType Directory -Path $kmrRestore -ErrorAction Stop | Out-Null
   $kmrRestoredDb = Join-Path $kmrRestore 'leaderboard.sqlite3'
   Copy-Item -LiteralPath $kmrSnapshot -Destination $kmrRestoredDb -ErrorAction Stop
   py -3 .\Server\server.py --host 127.0.0.1 --port 18765 --db $kmrRestoredDb
   ```

3. Verify `http://127.0.0.1:18765/health`, stop both the test instance and old instance, and promote the restored DB on the production port while preserving hostname, port, and CA trust (or distributing the new root CA cert).
4. Verify groups, recent scores, and syncing with existing members.

For Docker, seed a new named volume and validate on `18765` first (one container per volume at a time):

```bash
docker volume create keymouserank-data-restored
docker run --rm --user 0 --mount type=volume,source=keymouserank-data-restored,target=/data --mount "type=bind,source=/absolute/path/leaderboard-snapshot.sqlite3,target=/restore.sqlite3,readonly" keymouserank-server:local sh -ec 'test ! -e /data/leaderboard.sqlite3; umask 077; cp /restore.sqlite3 /data/leaderboard.sqlite3; chown 10001:10001 /data/leaderboard.sqlite3'
docker run -d --name keymouserank-restore-check --publish 127.0.0.1:18765:8765 --mount type=volume,source=keymouserank-data-restored,target=/data keymouserank-server:local
```

### 7.3 Upgrade from V1.1 to V1.2

1. Confirm your active database path and create a pre-upgrade snapshot per Section 7.1.
2. Stop the old instance and switch to V1.2 `Server/server.py` (or rebuild your Docker image and launch against the same named volume).
3. On startup, V1.2 automatically adds platform columns and the kudos table to legacy SQLite databases. Verify `GET /health` returns `"version": "1.2"` and confirm existing groups and recent 30-day scores load cleanly.
4. To roll back on failure, revert to the V1.1 binary/image with the pre-upgrade snapshot per Section 7.2.

Server dates partition on Beijing Time (`Asia/Shanghai`), retaining scores, daily challenge stats, and kudos within a 30-day window. Periodic cleanup runs at startup and during write requests.

## 8. Long-Running Background Service & Troubleshooting

### 8.1 Auto-Start After Login

Stop any foreground instance using the same port before enabling auto-start.

**macOS (LaunchAgent)**

Run from the repository root:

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

Check with `launchctl print "gui/$(id -u)/local.keymouserank.server"`; unload with `launchctl bootout "gui/$(id -u)/local.keymouserank.server"`.

**Windows (Task Scheduler)**

1. Get Python's path via `py -3 -c "import sys; print(sys.executable)"`.
2. Create a task triggered **At log on** running Python with arguments `"C:\path\to\KeyMouseRank\Server\server.py" --host 127.0.0.1 --port 8765 --db "C:\path\to\data\leaderboard.sqlite3"` and working directory set to the repo root, preventing duplicate instances.
3. Run manually once and verify `Invoke-RestMethod` on `/health`.

**Linux (systemd user service)**

Save as `~/.config/systemd/user/keymouserank.service` (adjusting Python path and repo path):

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

Stop and disable with `systemctl --user disable --now keymouserank.service`.

### 8.2 Troubleshooting

| Symptom | Check & Resolution |
| --- | --- |
| Python not found | Verify `python3 --version` or `py -3 --version` in a fresh terminal after installing Python 3 |
| `Address already in use` | Check existing listeners (`lsof -nP -iTCP:8765 -sTCP:LISTEN` on macOS, `ss -ltn 'sport = :8765'` on Linux, `Get-NetTCPConnection -LocalPort 8765 -State Listen` on Windows) and stop duplicates or switch `--port` |
| `unable to open database file` / `readonly` / `503` | Verify write permissions and free disk space on `--db`; in Docker Compose ensure host directory is writable by UID `10001` |
| Works on loopback, fails from another LAN host | Verify DNS/hosts resolution, firewall TCP port on the proxy, matching SAN on TLS cert, and root CA trust on client machines |
| Browser works after redirect, client test fails | Point the client to the final HTTPS origin directly without redirects; clients reject HTTP redirects |
| Browser returns `401` on root path | Use `GET /health` to test health; leaderboard APIs require group member tokens |
| `/health` returns `1.1`, badge or kudos missing | Ensure the running server/container uses V1.2 `Server/server.py` and `capabilities` lists `platform_badge` and `kudos` |
| Valid invite code fails or joins wrong group | Verify inviter and joiner use the exact same server origin and that the reverse proxy preserves `Host` and `X-Forwarded-Proto` |
| HTTP `429` rate limit | Pause retries; reverse-proxied clients may share one source IP rate-limit bucket |
| DB looks empty after upgrade | Check the exact `--db` path; running from a new working directory with a relative `--db` creates a new file |
| Scores unchanged after joining | Verify client tracking is enabled (macOS Input Monitoring granted), group sharing is toggled on, and check Beijing Time date |
| Sparse server logs | Request logging is intentionally minimal; inspect startup output or `docker logs` alongside `/health` |

### 8.3 End-to-End Acceptance Check

1. Confirm `GET /health` returns V1.2 with `platform_badge` and `kudos`.
2. When serving multiple machines, verify HTTPS from a second device and connect both clients to the same endpoint.
3. Create a group on Client A, join via the 8-character code on Client B, enable sharing on both, generate input, and verify updates.
4. Toggle platform badges and send/remove kudos; disable sharing and confirm records withdraw; confirm non-members cannot read group data.
5. Take a SQLite snapshot, restart cleanly, and test disaster-recovery restore to an isolated path per Section 7.2.

Run the server regression suite from the repository root:

```bash
python3 -m unittest discover -s Server -v
```

```powershell
py -3 -m unittest discover -s Server -v
```

For legacy cloud-hosting notes see [V1.1 Sites Deployment Guide](../v1.1.0/sites_deployment_guide.md); for protocol details see [V1.2 Evolution Spec](roadmap_and_spec.en.md).

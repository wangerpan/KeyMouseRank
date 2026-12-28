<div align="center">

# KeyMouseRank

**Privacy-first, cross-platform keyboard & mouse insights and friends leaderboard (macOS + Windows + Self-hosted Server)**

[简体中文](README.md) · [English](README.en.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-macOS%2013%2B%20%7C%20Windows-informational)](docs/v1.5.2/roadmap_and_spec.md)
[![Version](https://img.shields.io/badge/Release-v1.7.5-success)](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.5)
[![Server](https://img.shields.io/badge/Server-Python%20Stdlib%20%2B%20SQLite-yellow)](Server/server.py)

</div>

---

**KeyMouseRank** is a privacy-focused desktop companion for **macOS 13+** (AppKit + SwiftUI + WidgetKit) and **Windows** (Tauri + Rust + React). It aggregates daily keystrokes, mouse cursor distance, clicks, scroll activity, and keycap usage distributions locally in memory—with optional friends leaderboards and weekly group challenges.

**[Download v1.7.5](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.5)** · [macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/KeyMouseRank-1.7.5-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/KeyMouseRank-1.7.5-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/KeyMouseRank_1.7.5_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.7.5/SHA256SUMS.txt)

**v1.7.5** Adds the local Beijing-date Journal and desktop companion scheduling (fixed, daily favorites, weekly plan, ordered queue and opt-in yesterday’s winner), plus major CPU efficiency improvements for the floating companion and idle state. [Changelog](CHANGELOG.en.md#v175) · [Verification and outstanding checks](docs/v1.7.5/implementation.en.md)

**v1.7.4** Seven destinations in three groups bring Today, Insights, Stopwatch and Privacy Center into one navigation system. Controls use SwiftUI on macOS and React with TypeScript on Windows. [Changelog](CHANGELOG.en.md#v174) · [Verification and outstanding checks](docs/v1.7.4/implementation.md#english-summary)

**v1.7.3 (archived source, no separate installer release)** Adds Stopwatch review by Beijing completion date, category totals, cross-page comparison of 2–4 receipts, separately encrypted favorite categories, and menu bar/tray controls. [Implementation & verification](docs/v1.7.3/implementation.md#english-summary) · [Changelog](CHANGELOG.en.md#v173)

**v1.7.2** Explore Key charts, compare app activity across weeks and review your last complete week in a personal report. [Changelog](CHANGELOG.en.md#v172)

App statistics are off by default. Minimal app identifiers, exclusions, permissions and daily summaries stay encrypted on this device. Per-key counts require consent for each app. Shortcuts and duration require separate consent. History is kept until you clear it.

The Python leaderboard server bundled with v1.7.5 supports protocol 1.7 and privacy receipts. If you still run a self-hosted 1.5 server, back up your data before upgrading. Server-side deletion is confirmed only when the receipt matches the withdrawal request and authorization version.

## Key Features

- **Local-First & Strict Privacy Guarantees**
  - Raw key sequences, per-event timestamps and cursor paths are never saved or uploaded. App data and task records stay out of uploads, leaderboards, sync, exports and shared images.
  - macOS uses `CGEvent.tapCreate(..., options: .listenOnly)` and automatically drops keyboard events while `IsSecureEventInputEnabled()` is active (e.g. password fields). Windows uses Raw Input (`RIDEV_INPUTSINK`) and automatically pauses collection on lock/sleep session events.
- **Playful Daily Insights & Annual Report**
  - [1.7.3 archived source](docs/v1.7.3/implementation.md#english-summary) adds Stopwatch review by Beijing completion date, category totals, daily trends, and comparisons of 2–4 receipts across pages. Tasks and favorite categories stay on this device.
  - Today live dashboard, history heatmaps & streaks, real-world physical conversions (running-track laps & key press force), 15-minute rhythm peaks, shortcut atlas, keycap collection, annual reports, and themed share cards.
  - **Personal Growth & Exploration (v1.4)**: Locally derived personal profile with 5-axis radar, freeform dual-range historical comparison, personal records & milestone timelines, per-platform shortcut practice plans, multi-device contribution analytics, and 5 privacy-first 3× PNG share templates.
  - **Growth & Badge Collection (v1.5)**. Awards 10 XP per completed Beijing Time day from local history, tracks 48 personal badges across 7 series with up to 3 pinned badges (badge #33 confirmed by server-side weekly participation), and exports 17 PNG share card templates with static badge artwork and privacy-first defaults.
  - **Desktop Companion & Floating Window (v1.5.1)**. Includes 102 original character-specific vector animations and 30 accessories. The floating window defaults to off with compact counters, buddy only, or both, and hides stat numbers on hover in buddy-only mode. Dragging remembers positions, saving an outfit shows the buddy automatically, edge snapping follows the visible silhouette and accessories, and transparent areas pass clicks through. During active tracking, characters respond to head pats and body taps by role, open the wardrobe on double-click, trigger Easter eggs on triple-click, bounce 1.5 to 3 times their height depending on hold duration on release within available space and Reduce Motion limits, tuck into screen edges when pushed and reunite when pulled back, and offer adjustable dialogue frequency and right-click options with auto-hide on edge snap off by default.
  - **Cursor Path Distance & Scroll Breakdown (v1.5.2)**. Segments cursor travel by each display's physical size or native DPI while isolating permission and pause boundaries, falling back to estimation when dimensions are missing without logging coordinate trails. Scroll tracking separates wheel notches from continuous input, with macOS counting points while filtering inertia and Windows relying on driver-reported raw wheel deltas to detect non-notch movement.
  - **macOS Desktop Widgets** (WidgetKit Small & Medium) showing daily totals, streak, and friends rank summaries.
- **Cross-Platform Friends Leaderboard & Group Challenges**
  - Supports multiple groups, 8-character invite codes (with `/join/<CODE>` web landing page), nickname updates, owner transfer, and **single-use 7-day recovery codes (`KMR-REC-...`)** for cross-device migration.
  - Supports opt-in cross-platform device badges (`macOS` / `Windows`), daily friend kudos, automatic 10-second foreground polling, protocol v1.4 custom group challenges (`key_set`, `cursor_relay`, `scroll_climb`, `everyone`, `matching`), and protocol v1.5 opt-in Pair Guess (`pair_guess_v1`, hidden from third parties with graceful degradation on older servers), four weekly themes, historical medals, and first-run onboarding.
  - By default, only the calendar day, daily keystroke count, and logical cursor distance are synced. Challenge stats and platform badges require explicit opt-in, and disabling sharing immediately withdraws the member's server records.
- **Personal Backup v2, Sync Folder & Data Reliability**
  - Export and import personal JSON backups with additive merge or full replacement modes, plus decentralized Sync Folder multi-device merging; v1.4 adds 5-step atomic annual archive commits, read-only history health checks, and rollback preview before destructive restores.
- **Zero-Dependency Backend (Self-Hostable)**
  - Ships with a ready-to-use default endpoint and a pure Python Standard Library + SQLite WAL server ([`Server/server.py`](Server/server.py)) that runs with one command or behind Caddy / Docker.

## Data & Privacy Methodology

- **Days align to Beijing Time (`Asia/Shanghai`, UTC+8)** so rankings and streaks remain consistent across time zones.
- **Cursor Distance & Scroll**. Cursor path distance is segmented per display by physical size or native DPI for daily travel estimation without logging coordinate trails or correlating with keystrokes or screen positions. Scroll wheels and middle clicks are tracked separately without polluting cursor distance, and scroll meters are estimates distinct from actual page scroll pixels.
- **Credential & Transport Security**:
  - Group tokens are stored in the OS credential store (macOS Keychain / Windows Credential Manager).
  - Remote friends endpoints enforce HTTPS (plain HTTP is allowed only for loopback `127.0.0.1` / `localhost`), and all clients explicitly disable HTTP redirects.

## Repository Structure

| Path | Description |
| --- | --- |
| [`App/`](App) | macOS client source (AppKit menu bar & window management, SwiftUI views, input listener & sync) |
| [`Widget/`](Widget) | macOS WidgetKit extension |
| [`Tests/`](Tests) | macOS unit tests (`KeyMouseRankTests`) |
| [`Windows/`](Windows) | Windows client source (`src-tauri/` Rust backend & Raw Input monitor, `src/` React + TypeScript UI) |
| [`Server/`](Server) | Pure Python stdlib leaderboard server, `Dockerfile`, `docker-compose.yml`, `Caddyfile.example`, and unit tests |
| [`scripts/`](scripts) | Universal macOS (`arm64 + x86_64`) build, signing, and notarization packaging script |
| [`docs/`](docs) | Version specifications, deployment guides, and historical design archives |

## Build & Run Locally

### 1. macOS Client (Xcode / macOS 13+)

```bash
# Build the app
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build

# Run macOS unit tests
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' test
```

> [!NOTE]
> To monitor real global input on macOS, grant Input Monitoring permission under **System Settings → Privacy & Security → Input Monitoring**. Use [`scripts/package_release.sh`](scripts/package_release.sh) to build a universal `.zip` and `.dmg`.

### 2. Windows Client (Tauri 2 + Rust + Node.js)

```bash
# Type-check and build frontend
cd Windows
npm ci
npm run build

# Run Rust unit tests
cd src-tauri
cargo test

# Build NSIS installer on Windows
cd ..
npm run tauri build
```

### 3. Self-Hosted Leaderboard Server (Python 3)

By default, the server binds strictly to loopback (`127.0.0.1:8765`) with zero third-party dependencies:

```bash
# Start local server (default 127.0.0.1:8765)
python3 Server/server.py --db ./leaderboard.sqlite3

# Run server test suite
python3 -m unittest discover -s Server -v
```

For multi-device LAN HTTPS (Caddy), Docker deployment, consistent SQLite WAL backups, recovery, and V1.1 → V1.2 upgrades, see:

- **[Local Leaderboard Deployment Guide (V1.2)](docs/v1.2.0/local_deployment_guide.en.md)** ([简体中文](docs/v1.2.0/local_deployment_guide.md))

## Documentation Index

- **Changelog**: [CHANGELOG.en.md](CHANGELOG.en.md) ([简体中文](CHANGELOG.md))
- **V1.5.2 Spec & Implementation Notes** — [docs/v1.5.2/roadmap_and_spec.md](docs/v1.5.2/roadmap_and_spec.md), [Implementation Notes](docs/v1.5.2/implementation.en.md)
- **V1.5.1 Spec, Motion Prototype & Implementation Notes** — [docs/v1.5.1/roadmap_and_spec.md](docs/v1.5.1/roadmap_and_spec.md), [Companion Motion](docs/v1.5.1/companion_motion.html), [Implementation Notes](docs/v1.5.1/implementation.en.md)
- **V1.5.0 Spec, Prototypes & Implementation Notes** — [docs/v1.5.0/roadmap_and_spec.md](docs/v1.5.0/roadmap_and_spec.md), [UI Prototype](docs/v1.5.0/ui_design.html), [Companion Motion](docs/v1.5.0/companion_motion.html), [Implementation Notes](docs/v1.5.0/implementation.en.md)
- **V1.4 Spec & UI Prototype**: [docs/v1.4.0/roadmap_and_spec.md](docs/v1.4.0/roadmap_and_spec.md) ([Interactive Prototype](docs/v1.4.0/ui_design.html))
- **V1.3 Spec & UI Prototype**: [docs/v1.3.0/roadmap_and_spec.md](docs/v1.3.0/roadmap_and_spec.md) ([Interactive Prototype](docs/v1.3.0/ui_design.html))
- **V1.2 Spec & Cross-Platform Alignment**: [docs/v1.2.0/roadmap_and_spec.en.md](docs/v1.2.0/roadmap_and_spec.en.md) ([简体中文](docs/v1.2.0/roadmap_and_spec.md))
- **V1.2 Local / Docker / Caddy Deployment Guide**: [docs/v1.2.0/local_deployment_guide.en.md](docs/v1.2.0/local_deployment_guide.en.md) ([简体中文](docs/v1.2.0/local_deployment_guide.md))
- **Contributing Guide**: [CONTRIBUTING.en.md](CONTRIBUTING.en.md) ([简体中文](CONTRIBUTING.md))
- **Security Policy**: [SECURITY.en.md](SECURITY.en.md) ([简体中文](SECURITY.md))
- **Code of Conduct**: [CODE_OF_CONDUCT.en.md](CODE_OF_CONDUCT.en.md) ([简体中文](CODE_OF_CONDUCT.md))
- **Historical Archives**: [`docs/v1.1.0/`](docs/v1.1.0/requirements_backlog.md), [`docs/v1.0.0/`](docs/v1.0.0/requirements_backlog.md)

## License

Released under the **[MIT License](LICENSE)**.

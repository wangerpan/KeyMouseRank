[简体中文](CONTRIBUTING.md) · [English](CONTRIBUTING.en.md)

# Contributing Guide

Thank you for your interest in contributing to **KeyMouseRank**! Bug reports, documentation improvements, UI polish, and cross-platform enhancements are all welcome.

---

## Core Engineering & Privacy Rules

Before modifying code or docs, please review [`AGENTS.md`](AGENTS.md) and our [Security Policy](SECURITY.en.md). The following rules apply to every contribution:

1. **Zero-Compromise Privacy Boundary**
   - **Never store or transmit raw keystroke sequences, per-event timestamps or cursor trails.** Per-app statistics are off by default. After explicit opt-in, encrypt only the minimum app identity, permission rules and daily aggregates on this device. Standalone exclusions retain only necessary matching rules. Key counts per app, shortcuts and duration require additional consent. Keep per-app data and task records out of sync, leaderboards, share cards, personal exports and logs.
   - macOS must keep read-only event monitoring (`.listenOnly`) and drop keyboard events whenever `IsSecureEventInputEnabled()` is true.
   - Windows must suspend collection across lock/sleep session transitions and never log coordinate trails.
2. **Cross-Platform Parity**
   - Changes affecting **metric definitions, key name mappings (`VK_*` ↔ `App/Activity.swift`), backup v2 schema, or `/v1/*` friends endpoints** should stay aligned across **macOS (`App/`)**, **Windows (`Windows/`)**, and **Server (`Server/server.py`)**—or explicitly note platform scope in your PR.
3. **Sharing Permissions, Pausing and Withdrawal**
   - Basic sharing covers only the Beijing date, total presses and cursor distance. Challenge scores and platform badges each require separate consent. Pausing keeps permissions and uploaded scores. Resuming counts only new activity. Withdrawal stops local sending immediately. Keep deletion pending until a matching server receipt arrives, including when offline. Test retries and late requests.
4. **Loopback Default & Timezone**
   - `Server/server.py` must default to `127.0.0.1` loopback listening.
   - Day boundaries align to **Beijing Time (`Asia/Shanghai`, UTC+8)**.

---

## Local Verification Commands

Please run the test suites corresponding to the areas you modify:

### 1. macOS Client (macOS 13+ with Xcode)

```bash
# Build macOS app
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build

# Run macOS unit tests (KeyMouseRankTests)
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' test
```

### 2. Windows Client (Node.js + Rust + Tauri 2)

```bash
# Frontend TypeScript check & bundle
cd Windows
npm ci
npm run build

# Rust core unit tests
cd src-tauri
cargo test
```

> [!NOTE]
> Full Windows NSIS packaging runs via `npm run tauri build` on Windows. Real global Raw Input and system tray flows require manual verification on a Windows desktop session.

### 3. Leaderboard Server (Python 3)

```bash
python3 -m unittest discover -s Server -v
```

### 4. Post-Change Checklist

- Permission missing / user paused / secure input / lock-screen transitions;
- Beijing midnight rollover accuracy;
- Offline retry deduplication and non-member access isolation;
- Optional share-card / leaderboard fields hidden cleanly when toggled off;
- Bilingual docs (`.md` + `.en.md`) kept in sync without local machine paths.

---

## Pull Request Process

1. Branch off `main` (e.g. `feat/short-name` or `fix/short-name`).
2. Verify all relevant unit tests pass locally.
3. Fill out the [Pull Request template](.github/PULL_REQUEST_TEMPLATE.md) clearly listing impacted platforms and checks executed.
4. For protocol changes or large cross-platform features, consider opening a [Feature Request](.github/ISSUE_TEMPLATE/feature_request.yml) first to align on design.

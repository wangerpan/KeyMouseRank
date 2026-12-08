[简体中文](CHANGELOG.md) · [English](CHANGELOG.en.md)

# Changelog

This changelog documents notable releases of KeyMouseRank. Client bundles follow semantic version `1.2.1` targeting leaderboard server protocol `v1.2`.

---

## [v1.2.1] (aliased by tag `v1.2`)

### Added & Cross-Platform
- **New Windows Desktop Client (Tauri + Rust + React)**:
  - Uses Windows Raw Input (`RIDEV_INPUTSINK`) for global read-only aggregated activity tracking, with monitor DPI scaling and multi-monitor clipping aligned with the macOS reference scale.
  - Maps Windows virtual key codes (`VK_*`) to the exact same Chinese key labels as `App/Activity.swift`, keeping Keycap Collection and Kindred Keys consistent across macOS and Windows group members.
  - Includes system tray integration, Windows Credential Manager token storage, lock/sleep auto-pause, and full UI parity (Today, History, Annual Report, Atlas, Friends, Settings).
- **macOS Desktop Widgets (WidgetKit)**: Added Small and Medium widgets displaying today's counts, distance, workday streak, and friends rank summary.
- **Annual Report**: Aggregates yearly activity, monthly curves, top keys, and shortcut mastery with shareable poster export.
- **Personal Backup v2 (Multi-Device Merge)**: Supports additive merge and replace import modes for merging personal histories across multiple machines.
- **Friends Leaderboard v1.2 Social Capabilities**:
  - Opt-in device platform badge (`macOS` / `Windows`) in groups, withdrawn immediately when sharing is turned off.
  - Daily friend kudos & toggle support (`/v1/kudos`).
- **Friends Sync & Deployment Improvements**:
  - Unified default hosted endpoint, immediate refresh on Friends tab activation, and 10-second foreground auto-refresh.
  - Updated macOS/Windows icons, standardized English Windows NSIS installer name/directory (`KeyMouseRank`), added GitHub Actions Windows build workflow, and authored the [V1.2 Local Deployment Guide](docs/v1.2.0/local_deployment_guide.en.md).

### Fixed
- Fixed pre-check handling and clear error reporting on both macOS and Windows when enabling platform badges or sending kudos against an older `v1.1` backend (`404`).
- Refined `FriendsView` scroll/button layout on macOS and expanded cross-platform test coverage.

---

## [v1.1.0]

### Added & Improved
- **Dual-Mode Friends Architecture**: Added Official Hosted + Custom Self-Hosted server modes, non-standard port invitation URL parsing, and strict HTTPS / no-redirect enforcement.
- **Multi-Group Isolation & Lifecycle Management**: Join multiple groups concurrently with per-`memberID` Keychain and cache isolation; added nickname updates, owner transfer, and **7-day single-use recovery codes (`KMR-REC-...`)**.
- **Performance & Privacy Hardening**:
  - Explicit silent drop when macOS `IsSecureEventInputEnabled()` is `true`; reduced background CPU and synchronous disk-flush overhead.
  - Enabled SQLite WAL mode in `Server/server.py`, reduced read-lock contention, and tightened `/join/<CODE>` landing-page privacy headers.
- **Full-Size Numpad Heatmap & Wellness Reminders**: Added numpad layout toggle and optional break reminders.
- **Testing & Release Tooling**: Added `KeyMouseRankTests`, `Server/test_server.py`, and universal packaging script `scripts/package_release.sh`.

---

## [v1.0.0]

### Initial Milestone
- Single-window macOS 13+ workspace (`MainWorkspaceView`) paired with a compact menu bar popover.
- 5 color themes with system/light/dark appearance support.
- Physical metric conversions, keyboard heatmap, shortcut atlas, keycap collection, 15-minute rhythm analysis, share cards, and v1.0 friends leaderboard + weekly group challenges.

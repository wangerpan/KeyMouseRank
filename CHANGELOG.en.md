[简体中文](CHANGELOG.md) · [English](CHANGELOG.en.md)

# Changelog

The latest release is [v1.7.5](#v175). [Downloads and checksums](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.7.5) · [Source](https://github.com/wangerpan/KeyMouseRank/tree/v1.7.5)

---

## [v1.7.5]

**2026-12-28** · macOS build 184 · Windows x64

- **Journal**: Open **History → Journal** to review local Beijing-date months and days with a keyboard heatmap, tied leaders, busiest 15-minute slot, verified local unlocks and exact anniversaries where available. Trend device filters stay intact, tasks open by completion day, app names start hidden, and opening task or app details requires confirmation.
- **Companion schedule**: Open **Desktop companion → Schedule** for fixed, daily favorites, weekly plan, ordered queue or opt-in yesterday’s winner (never promoting a runner-up). Preview seven days, save per-character outfits, exclude candidates or pin one companion through Beijing midnight. Saving a schedule keeps a closed overlay closed.
- **Floating companion efficiency (build 184)**: Pointer movement updates distance without triggering typing animation. Key bursts share short animations, idle redraw frequency backs off, and docked idle stops unnecessary redraws. Closing the main window pauses background home rendering and extra polling while keeping emergency hide, stats notifications and break reminders active.
- **Privacy and server**: Reuses existing read-only input listeners and encrypted local storage with no new sync routes, duty logs or shared fields. The bundled Python leaderboard server continues to use protocol 1.7 with privacy receipts; back up self-hosted 1.5 servers before upgrading.

On macOS 13 or later, choose the universal DMG or ZIP for Apple silicon and Intel. For Windows, use the x64 installer. The Mac app is ad hoc signed and has no Apple notarization. The Windows installer is unsigned. Verify your download against `SHA256SUMS.txt`. Build 184 passed 214 automated tests (77 macOS XCTest, 87 Rust, 19 TypeScript, 31 Python) and met all five installed Mac mean CPU targets. Native Windows installation, live input, multi-monitor dragging and upgrade checks remain outstanding; see the [verification record](docs/v1.7.5/implementation.en.md).

## [v1.7.4]

**2026-12-27** · macOS build 180 · Windows x64

- **Navigation and controls** The sidebar now has seven destinations in three groups. Today, Privacy Center, app statistics, Stopwatch, key charts and weekly reports use SwiftUI on macOS and React with TypeScript on Windows.
- **Task review** Upgrading from v1.7.2 adds category totals and daily trends by Beijing completion date. Select 2–4 receipts across pages to compare them in Stopwatch. Task records stay on this device.
- **Privacy and sharing** The privacy strip stays visible as you scroll. Temporarily revealed app names disappear when you leave Today or switch away from the window. Changing weekly report selections, closing the preview or revising the source invalidates pending exports. App statistics remain off by default.
- **Compatibility** Fixed an Xcode 26.6 compiler timeout in the leaderboard sharing preview. The source tag moved from 2449748 to 7db44cc. The build fix leaves counting rules unchanged.

On macOS 13 or later, choose the universal DMG or ZIP for Apple silicon and Intel. For Windows, use the x64 installer. The Mac app is ad hoc signed and has no Apple notarization. The Windows installer is unsigned. Verify your download against SHA256SUMS.txt. See the [verification record](docs/v1.7.4/implementation.md#english-summary) for live input and upgrade checks still outstanding.

The Python leaderboard server bundled with v1.7.4 supports protocol 1.7 and privacy receipts. If you still run a self-hosted 1.5 server, back up your data before upgrading. Server-side deletion is confirmed only when the receipt matches the withdrawal request and authorization version.

## [v1.7.3]

**2026-12-25** · macOS build 179 · Windows x64 (archived source, no separate installer release)

The installer release at the time was [v1.7.2](#v172). Source for v1.7.3 is archived locally and synced to `main` without a release tag.

The bundled 1.5 leaderboard server lacks the new privacy receipts. Without a matching receipt, deletion on the server remains unconfirmed.

- **Review dashboard**: Adds Review inside Stopwatch, defaulting to the current Beijing week through today with total count, net time, keys, clicks, category share ring, category breakdown table, and monthly segmented daily trends.
- **Filtering and navigation**: Combines completion-date presets or custom Beijing ranges, multi-select categories, duration buckets, and tied-longest drill-down. Receipts support cross-page Previous/Next and Repeat (category only, zeroed counters).
- **Cross-page comparison**: Compare 2–4 distinct receipt IDs across pages with a changeable baseline and raw-value deltas (rates omitted below 1 second). Reused display numbers never target deleted or old receipts.
- **Favorites and system menus**: Manually pin preset categories in Timer with separately encrypted local storage (`task-favorites-v1`). macOS menu bar and Windows tray reuse native validation for start, pause, resume, and finish with immediate menu refresh.
- **Protection and parity fixes**: Presentation protection (Hide now) is strictly user-initiated and decoupled from lock/sleep/session changes. Windows enforces completion-day validation and parameter sanitization on task navigation, Rust queries treat JSON `null` consistently with Swift, and failed atomic writes clean up `pending.bin`.

---

## [v1.7.2]

**2026-12-25** · macOS build 178 · Windows x64

GitHub Actions rebuilt these clients from verified recovered source. The original development commits were unavailable.

The bundled 1.5 leaderboard server lacks the new privacy receipts. Without a matching receipt, deletion on the server remains unconfirmed.

- **Key charts** open from the sidebar or the most-used keys in Today. Explore the top keys, risers, newcomers and winning streaks. Select a key to see its usage over 7, 30 or 90 days.
- The **App changes** view compares two weeks of keystrokes, clicks, cursor distance, wheel steps, continuous scrolling, active time and foreground time. Open an app to inspect daily values. The view uses only existing, authorized data.
- **Local weekly report** in Reports defaults to the last completed week in Beijing time. It shows a featured key, the busiest day, daily totals and a keyboard heatmap.
- **Weekly sharing** starts with only total keystrokes selected. Optionally include clicks, cursor distance and wheel steps before copying the image or saving a PNG. The image excludes individual keys, apps and task details.

---

## [v1.7.1]

**2026-12-25** · macOS build 177 · Windows x64

GitHub Actions rebuilt these clients from verified recovered source. The original development commits were unavailable.

The bundled 1.5 leaderboard server lacks the new privacy receipts. Without a matching receipt, deletion on the server remains unconfirmed.

- **App comparison** shows trends for up to four apps and distinguishes measured zeros from missing or partial days.
- **Stopwatch** times tasks and creates receipts even with app statistics off. Elapsed time excludes pauses. A task can span midnight. After an interruption, resume the timer manually. Task records stay on this device.
- **Leaderboard sharing** can be paused per group. Consent and previously uploaded scores remain in place. Requests already in flight may still arrive. Resuming requires an online check and counts only new activity from that point forward.
- **Withdrawing consent** stops new sends on this device immediately. A matching server receipt confirms deletion. Verifying your identity leaves sharing off until you explicitly authorize it again.
- **Navigation, menus and dialogs** in Today, Stopwatch, Privacy Center and App statistics now follow each platform’s conventions.

---

## [v1.7.0]

**2026-12-25** · macOS build 173 · Windows x64

GitHub Actions rebuilt these clients from verified recovered source. The original development commits were unavailable.

The bundled 1.5 leaderboard server lacks the new privacy receipts. Without a matching receipt, deletion on the server remains unconfirmed.

- **Privacy and security** in Today shows tracking and sharing status. Open Privacy Center to change permissions, exclude apps or preview a cleanup. Today hides app names in rankings by default.
- **App statistics** are off by default. Once enabled, they summarize keystrokes, clicks, cursor movement and scrolling by app and Beijing calendar day. Per-key counts require consent for each app. Shortcuts and time tracking have separate controls.
- **Local storage** keeps minimal app identifiers, permissions and summaries encrypted on this device. History stays until you clear it. App data is never uploaded or included in leaderboards, personal sync, exports or share cards.
- **Performance and app identification** improvements reduce redundant refreshes and background writes while tracking. Windows verifies publisher signatures locally to help identify apps.

---

## [v1.5.2]

### Metrics & Conversions

- **Per-Display Cursor Path Distance**. Tracks cursor path distance across screens using each display's physical size or native DPI per segment without double-counting overlaps, falling back to estimates when physical dimensions are unavailable.
- **Unified Conversion Across Views**. Applies consistent distance conversion across Overview, History, Share, Friends, and Challenges for matching device, range, and shared-window scopes while isolating permission and pause boundaries.
- **Scroll Notches & Continuous Input**. Standard mouse wheels report notches while continuous input is tracked separately, recording inertia-filtered points on macOS and accumulating equivalent points from non-detent raw wheel deltas on Windows without guaranteeing support for every driver. Estimated scroll meters are labeled as estimates and differ from actual page scroll pixels.

### Compatibility & Downloads

- **Data & Protocol Compatibility**. v1.5.2 (2026-12-18) targets macOS 13+ and Windows x64, preserving legacy data without recalculation or backfilling missing historical breakdowns. Local storage adds optional aggregates without recording coordinate trajectories, and leaderboard protocol 1.5 remains unchanged with no server updates or new upload fields.

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/KeyMouseRank-1.5.2-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/KeyMouseRank-1.5.2-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/KeyMouseRank_1.5.2_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.2/SHA256SUMS.txt)

[Previous release v1.5.1](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.5.1) · [Compare changes](https://github.com/wangerpan/KeyMouseRank/compare/v1.5.1...v1.5.2)

---

## [v1.5.1]

### Desktop Companion Interactions

- **Role-Based Responses for All 102 Keycap Buddies**. During active tracking, characters respond to head pats and body taps by role, open the wardrobe on double-click, trigger Easter eggs on triple-click, and support adjustable dialogue frequency.
- **Charged Jumps & Edge Hiding**. Holding and releasing bounces the buddy 1.5 to 3 times its height based on hold duration within available screen space and Reduce Motion limits. Dragging snaps to screen edges, pushing into an edge hides the buddy, and pulling back triggers a reunion. Auto-hide on edge snap defaults to off.
- **Visible Silhouette & Buddy-Only Hover**. Edge snapping follows the visible silhouette and accessories, transparent areas pass clicks through, and buddy-only mode hides stat numbers on hover.

### Fixes

- **Windows Friends Leaderboard Scrolling**. Fixed duplicate Pair Guess card stacking while scrolling the Friends leaderboard on Windows.

### Compatibility & Downloads

- **Protocol & Data Compatibility**. v1.5.1 (2026-12-18) targets macOS 13+ and Windows x64, keeping leaderboard protocol 1.5 and the existing local data format with no server changes or new shared fields.

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/KeyMouseRank-1.5.1-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/KeyMouseRank-1.5.1-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/KeyMouseRank_1.5.1_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.1/SHA256SUMS.txt)

[Previous release v1.5.0](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.5.0) · [Compare changes](https://github.com/wangerpan/KeyMouseRank/compare/v1.5.0...v1.5.1)

---

## [v1.5.0]

### Added & Improved

- **Growth XP & 48 Personal Badges**. Computes growth XP from local history deduplicated by Beijing Time, awarding 10 XP per completed day with a separate preview for today and no new rewards when history cannot be read. Expands the collection to 48 badges across 7 series, with 31 derived from settled daily summaries and 17 requiring hands-on actions or personal participation, including badge #33 confirmed by server-side weekly participation. Supports pinning up to 3 badges and sharing the collection while preserving the original 8 badges' unlock dates and pin order.
- **Desktop Companion & Floating Window**. Adds 102 original character-specific vector animations and 30 accessories with 7-group filtering, keyboard key-picker, silhouettes, signature outfits, and local recommendations where shared symbols on a keycap map to the same character and previews do not overwrite saved cards. The floating window remains off by default and offers compact counters, buddy only, or both, with dragging for either element, remembered positions, and automatic desktop display when saving an outfit. During active tracking, single-clicking greets, double-clicking opens the wardrobe, right-clicking opens quick options, and Reduce Motion is supported.
- **Pair Guess & Friends Onboarding (Protocol v1.5)**. Adds opt-in two-player Pair Guess matches with invite, accept, withdraw, leave, delete, and replay actions, requiring per-match consent, keeping prior entries isolated, and hiding matches from third parties. Adds four weekly themes, historical medals, and graceful fallback when scroll metrics are unavailable (hideable in settings), plus first-run onboarding examples, local self-checks, host and group name verification, join confirmation, and sync status.
- **17 Share Card Templates**. Unifies local layout and PNG export across 17 templates, including static badge artwork for collection cards. Exact time windows, nicknames, rankings, group names, and invite codes remain excluded by default.
- **Window & Dialog Polish**. Uses an independent window with native color picker and `⌘W` support for the macOS Share Center, aligns independent windowing and task-scoped focus on Windows, and ensures destructive actions require explicit confirmation without binding to Enter by default.

### Upgrade, Privacy & Downloads

- **Privacy Guarantees**. No per-event data, raw keystroke sequences, or foreground app details are collected or uploaded, and personal badges are never awarded from team totals.
- **Server Compatibility & Upgrades**. Both the hosted Worker and self-hosted Python server support protocol 1.5 with `pair_guess_v1` opt-in. Older servers degrade gracefully while preserving existing leaderboard and challenge features, and offline withdrawals remain queued until confirmed. Back up the SQLite database before upgrading `Server/server.py` and `Server/pair_games.py` together.

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/KeyMouseRank-1.5.0-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/KeyMouseRank-1.5.0-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/KeyMouseRank_1.5.0_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.5.0/SHA256SUMS.txt)

[Previous release v1.4.1](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.4.1) · [Compare changes](https://github.com/wangerpan/KeyMouseRank/compare/v1.4.1...v1.5.0)

---

## [v1.4.1]

### Fixes

- **macOS** detects when the running app is replaced or rebuilt on disk. If Input Monitoring may be stale, the menu bar, Today and Settings explain how to restart and reauthorize the installed copy. No permissions change automatically.
- **Windows** now displays the packaged version in the sidebar and Settings. Checking for updates only announces a newer stable release.
- **Manual update checks** on both platforms now read the latest release tag from this GitHub repository if the official metadata endpoint returns HTTP 404. The request carries no group credentials or activity data.
- **Self-hosted leaderboard** keeps older macOS clients working in groups that earned the Scroll Surfer medal. It also handles bursts of simultaneous board and challenge refreshes.

### Compatibility and downloads

The official leaderboard now runs protocol 1.4. Group challenges require explicit opt-in. Owners can cancel a challenge even when the hosting gateway forwards an empty request body. Existing memberships and scores carry over. Back up the SQLite database before upgrading the self-hosted server.

[macOS DMG](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/KeyMouseRank-1.4.1-universal.dmg) · [macOS ZIP](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/KeyMouseRank-1.4.1-universal.zip) · [Windows x64](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/KeyMouseRank_1.4.1_x64-setup.exe) · [SHA-256](https://github.com/wangerpan/KeyMouseRank/releases/download/v1.4.1/SHA256SUMS.txt)

[Previous release v1.4.0](https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.4.0) · [Compare changes](https://github.com/wangerpan/KeyMouseRank/compare/v1.4.0...v1.4.1)

## [v1.4.0]

### Added & Improved
- **Personal Profile, Freeform Compare & Milestones (macOS / Windows)**:
  - Added locally derived 5-axis radar charts, playful persona titles with traceable evidence, and 7 / 30 / 90 day & device scope switching, including a `rhythm`-based fallback for legacy days without `observedSeconds`.
  - Added dual-range historical comparison (trend lines, key-share deltas, 24h rhythm) and personal records / cumulative milestone timelines.
- **Shortcut Practice Plan, Device Analysis & Share Cards**:
  - Added per-platform shortcut favorites and up to 3 weekly practice goals (clearing history resets progress while preserving favorites).
  - Added device contribution analysis and 5 privacy-first 3× PNG share card templates with opt-in detail toggles defaulting to off.
- **Custom Group Challenges (Protocol v1.4) & Live Floating Window**:
  - Added capability-negotiated `custom_challenges` (`key_set`, `cursor_relay`, `scroll_climb`, `everyone`, `matching`) with 24-hour settling, per-event explicit consent, and withdrawal-first offline sync.
  - Added optional read-only floating window (off by default) with size, opacity, pinning, non-persisted click-through, and menu bar / tray recovery actions.
- **Onboarding & Archive Reliability**:
  - Added first-week input self-check, atomic annual archive commits with `.previous` safety copies, read-only history health checks, and rollback preview before destructive restores.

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

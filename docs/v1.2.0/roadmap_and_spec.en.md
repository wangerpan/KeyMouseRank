[简体中文](roadmap_and_spec.md) · [English](roadmap_and_spec.en.md)

# KeyMouseRank v1.2.0 → v1.2.1 Cross-Platform & Feature Specification

> Built on top of the [v1.1.0 Requirements Backlog](../v1.1.0/requirements_backlog.md) and [v1.1.0 Friends Architecture](../v1.1.0/friends_architecture.md), this specification defines unified metric conventions, client-server protocols, Windows client architecture, and privacy boundaries for **v1.2.0** and **v1.2.1**.

> [!IMPORTANT]
> **Privacy & Architecture Boundaries (Aligned with [AGENTS.md](../../AGENTS.md))**
> - **Platforms & UI**: macOS continues targeting `macOS 13.0+` (AppKit for menu bar & window orchestration, SwiftUI for views); Windows uses the standalone `Windows/` workspace (Tauri 2 + Rust backend + React/TypeScript UI).
> - **Zero Privacy Leakage**: Cross-app keyboard/mouse/scroll events are aggregated strictly as scalar counters in memory. **Raw keystroke sequences, per-event timestamps, foreground app metadata, and cursor coordinate trails must never be persisted or uploaded.**
> - **Beijing Midnight Rollover**: Day boundaries, calendar weeks (Monday–Sunday), annual reports, and server challenge periods align strictly to `Asia/Shanghai` (UTC+8).
> - **Tiered Sharing & Immediate Withdrawal**: Friends leaderboards sync only day, key presses, and cursor distance by default. Challenge metrics and device platform badges require per-member opt-in, and disabling sharing immediately withdraws the member's server records (including platform badge and kudos associations).
> - **Local Multi-Device Merge vs. Social Isolation**: v1.2.1 multi-device additive merging writes only to local `externalDevices` for personal history/annual reports and **never mixes into the current device's `days` or friends leaderboard uploads**.

---

## 1. Release Scope

### v1.2.0 (Core Cross-Platform Milestone)
1. **Leaderboard Server Upgrade ([Server/server.py](../../Server/server.py))**
   - Opt-in device platform badge (`PUT /v1/membership/platform`) and daily friend kudos (`POST`/`DELETE /v1/kudos`).
   - `GET /join/<invite>` web landing page detects Windows/macOS via `User-Agent` to highlight matching setup guidance while keeping both platforms accessible.
   - `GET /health` reports version `1.2` with `"platform_badge"` and `"kudos"` listed in `capabilities`.
2. **Mouse Scroll & Middle-Click Tracking (macOS + Windows Parity)**
   - Optional `middle: Int?` on `MouseClicks` (counted once on clean middle-button press/release without drag).
   - Optional `scroll: MouseScroll?` on `DailyActivity` (kept strictly separate from `distance` so marathon cursor totals remain pure).
   - Share cards add optional toggles for Scroll Distance and Middle Clicks (off by default).
3. **Cross-Platform Platform Badges & Kudos UI**
   - Members toggle "Show device platform" per group independently (off by default).
   - Daily group kudos/unkudos showing today and weekly kudos counts, strictly isolated per group and prohibiting self-kudos.
4. **Windows Desktop Client (`Windows/`)**
   - Rust background service collects read-only aggregates via Win32 Raw Input API (`RegisterRawInputDevices` + `RIDEV_INPUTSINK`), listens for `WM_POWERBROADCAST` / `WTSRegisterSessionNotification` on lock/sleep, and stores group bearer tokens in Windows Credential Manager.
   - React + TypeScript UI implements Today, History & Windows ANSI Heatmap (with optional numpad), Friends & weekly challenges, Classic / Receipt / Heatmap share card export, JSON backup export/import, system tray integration, and deep-link handling.

### v1.2.1 (Follow-Up Iteration)
1. **Multi-Device Additive Merge (macOS + Windows)**
   - `LocalHistoryBackup` upgrades to `version: 2` with random `deviceId`, `deviceLabel`, and `platform` (100% backward compatible with `version: 1`).
   - `ActivityFile` adds `externalDevices: [String: ExternalDeviceSnapshot]?`, letting users overlay another machine's exported backup onto personal charts and delete imported devices cleanly without affecting local `days` or friends uploads.
2. **Year in Review (`AnnualReportView`)**
   - Adds yearly summary dimension covering full-year totals, 52-week contribution matrix, yearly keyboard heatmap, 24-hour digital rhythm, unlocked shortcuts, yearly titles, and 3x PNG long-card export.
3. **macOS Desktop Widgets (WidgetKit)**
   - Adds `KeyMouseRankWidget` Extension Target reading shared `widget_snapshot.json` for Small (presses, meters, status) and Medium (presses/meters/scroll, workday streak, 7-day spark bars) widgets.

---

## 2. Cross-Platform Metric Alignment

### 2.1 Cursor Distance Scaling
- **macOS Reference**: CoreGraphics logical points at `72 pt = 1 inch = 0.0254 m` (`referenceMetersPerPoint = 0.0254 / 72`).
- **Windows Baseline**: Win32 logical screen coordinates at `96 DPI` (`1 inch = 96 logical px`).
- **Unified Server Reporting**: Windows estimates physical meters locally using `EnumDisplayMonitors` and monitor DPI/physical sizing, while scaling `distance` reported to the friends leaderboard by **`72 / 96 = 0.75`** so macOS and Windows compete on equal footing.

### 2.2 Mouse Scroll Normalization
- **Inertia Filtering**: macOS checks `scrollWheelEventMomentumPhase == 0` to count user-driven scrolls only and exclude trackpad momentum tails.
- **Hardware Normalization**:
  - Discrete wheel notches (macOS `scrollWheelEventIsContinuous == 0` / Windows `RI_MOUSE_WHEEL` divided by `WHEEL_DELTA = 120`): increments `notches += 1` and adds **`54.0 pt`** (~3 lines / 1.9 cm) per notch to `verticalPoints` or `horizontalPoints`.
  - Continuous trackpads / high-precision wheels: accumulates `abs(pointDelta)` directly (high-precision Windows sub-notch deltas scale via `delta / 120.0 * 54.0`).
- **Data Shape**:
  ```json
  {
    "verticalPoints": 1080.0,
    "horizontalPoints": 108.0,
    "notches": 22
  }
  ```

### 2.3 Win32 `VK_*` → Unified Key Label Mapping
To keep Keycap Collection and Kindred Keys consistent inside mixed macOS + Windows groups, Windows maps `VK_*` codes to the exact Chinese key names defined in [`App/Activity.swift`](../../App/Activity.swift):

| Category | Win32 `VK_*` | Unified Key Name | In `nonPrimaryNames` |
| :--- | :--- | :--- | :--- |
| Letters | `0x41`–`0x5A` (`A`–`Z`) | `"A"`–`"Z"` | No |
| Digits | `0x30`–`0x39` (`0`–`9`) | `"0"`–`"9"` | No |
| Punctuation | `VK_OEM_PLUS/MINUS/4/6/1/7/5/COMMA/PERIOD/2/3` | `"="` / `"-"` / `"["` / `"]"` / `";"` / `"'"` / `"反斜杠"` / `","` / `"."` / `"/"` / `"反引号"` | No |
| Editing & Control | `VK_RETURN` / `VK_SPACE` / `VK_BACK` / `VK_TAB` / `VK_ESCAPE` / `VK_DELETE` | `"回车"` / `"空格"` / `"退格"` / `"Tab"` / `"Esc"` / `"向前删除"` | No |
| Navigation | `VK_LEFT/RIGHT/UP/DOWN/HOME/END/PRIOR/NEXT` | `"← 左"` / `"→ 右"` / `"↑ 上"` / `"↓ 下"` / `"Home"` / `"End"` / `"Page Up"` / `"Page Down"` | No |
| Function Keys | `VK_F1`–`VK_F12` | `"F1"`–`"F12"` | No |
| Numpad | `VK_NUMPAD0`–`9`, `VK_DECIMAL/ADD/SUBTRACT/MULTIPLY/DIVIDE/CLEAR` | `"小键盘 0"`–`"小键盘 9"`, `"小键盘 ."`, `"小键盘 +"`, `"小键盘 -"`, `"小键盘 *"`, `"小键盘 /"`, `"Clear"` | No |
| Modifiers | `VK_CONTROL` / `VK_SHIFT` / `VK_MENU` / `VK_LWIN`/`VK_RWIN` / `VK_CAPITAL` | `"⌃ Control"` / `"⇧ Shift"` / `"Alt"` / `"Win"` / `"Caps Lock"` | **Yes** |
| Unmapped | Other virtual key codes | `"其他键"` | **Yes** |

---

## 3. Backup Schema v2 & Server v1.2 Endpoints

### 3.1 Personal Backup JSON v2 (macOS & Windows Compatible)
```json
{
  "version": 2,
  "exportedAt": "2026-12-05T15:00:00Z",
  "deviceId": "8f2b...",
  "deviceLabel": "Work Windows",
  "platform": "windows",
  "days": { "2026-12-05": { "presses": 1200, "distance": 5400.0, "keys": {}, "scroll": {}, "mouseClicks": {} } },
  "unlockedShortcuts": { "copy": "2026-12-05" }
}
```
- Legacy `version == 1` backups omit `deviceId` / `deviceLabel` / `platform` and remain seamlessly importable.

### 3.2 New / Extended Server v1.2 Endpoints

| Method & Path | Auth | Request / Response | Notes |
| :--- | :--- | :--- | :--- |
| `GET /health` | None | `{"ready": true, "version": "1.2", "capabilities": [..., "platform_badge", "kudos"]}` | Capability discovery |
| `PUT /v1/membership/platform` | Bearer | `{"platform": "macos" \| "windows" \| null}` → `{"platform": ...}` | Set or withdraw member platform badge |
| `POST /v1/kudos` | Bearer | `{"targetMemberId": "<hex32>", "day": "YYYY-MM-DD"}` → `{"day": ..., "targetMemberId": ..., "liked": true, "count": N}` | Give daily kudos to an opted-in group teammate (once/day/pair, no self-kudos) |
| `DELETE /v1/kudos` | Bearer | Query `?targetMemberId=...&day=...` or JSON Body → `{"day": ..., "targetMemberId": ..., "liked": false, "count": N}` | Withdraw daily kudos |
| `GET /v1/board?day=...` | Bearer | Each member row adds optional `platform`, `kudosToday`, `kudosWeek`, `likedByMe` | Backward compatible with v1.0/v1.1 clients |
| `GET /join/<invite>` | None | HTML landing page | Highlights matching platform setup instructions via `User-Agent` |

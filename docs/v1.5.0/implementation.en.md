# KeyMouseRank v1.5.0 Shipped Scope and Validation Guide

Baseline v1.4.1 (`db5fd60`) · Targets macOS 13+ and Windows x64 (v1.4.1 remains in release history)

[Requirements and Spec](roadmap_and_spec.md) · [UI Prototype](ui_design.html) · [Companion Motion](companion_motion.html) · [48 Badges Atlas](medals.png) · [Website](../../Website/index.html)

## Shipped Scope and Verification Focus (M1–M11)

| Area and Module | Implemented Scope | Verification Focus |
| --- | --- | --- |
| Growth and Collection · M1 | Local history deduplicated by Beijing Time, 10 XP per settled completed day, today previewed separately, no per-event data | No double counting on restart, repeated restore, or external device merge, and no new rewards when history is unreadable |
| Growth and Collection · M2 | 48 personal badges across 7 series, earned dates, up to 3 pinned badges, collection sharing, badge #33 server-confirmed | Canceling a 4th pin replacement keeps existing order, legacy 8 badges keep dates and pins, action badges stay locked without evidence |
| Friends Leaderboard · M3 | Existing rules preserved for finished group events, two-player "Guess the Match" invite, accept, cancel, leave, delete, replay | Per-match consent required, new events never carry over old signups or scores, third parties cannot see matches |
| Onboarding and Friends · M4 | Sample mode, local self-check, host and group name verification, join confirmation, sync status | Back navigation works after denied permission or offline state, saved identity retries sync only, challenges and pair games chosen independently |
| Friends and Settings · M5 | Four-week themes, historical medals, fallback when scroll capability is missing, hide toggle in settings | Existing group features remain intact without reliable weekly snapshots, themes grant no extra rewards |
| Data Prototype · M6 | Synthetic mock data prototype only, not connected to live data | Do not treat as a live feature or production metrics |
| Desktop Companion and Floating Window · M7 | 102 characters with original character-specific vector animations, 7 filter groups, keyboard picker, silhouette, signature outfit, 30 accessories, local recommendations | Shared character for symbols on the same keycap, try-on does not alter saved card, compact counters / buddy only / both (default off) |
| Static Download Page · M8 | Bilingual ZH/EN pages with macOS and Windows install instructions and release-relative links | Points to v1.5.0 release tag and artifact list, not notarized, not distributed via public package indexes, not uploaded to production |
| AI Activity Capture · M9 | Not connected to AI activity collection | Remains disconnected |
| Badge Artwork · M10 | Local static images inside M11 only, no public badge URLs or dynamic updates | Verify static badge rendering inside exported cards |
| Share Center and Detail Pages · M11 | 17 templates sharing one local layout and PNG export pipeline, insights and weekly reports require selecting a source | Toggle compact/all and back to default, check footer buttons, options, and sizes, exact time range, nickname, rank, group name, and invite code off by default |

### Floating Animated Controls

- All 102 characters have original character-specific vector animations and honor reduce-motion preferences.
- Floating display supports compact counters, buddy only, or both, with independent dragging for buddy or counters and remembered screen positions.
- Saving an outfit displays the companion on desktop automatically, single click greets during active tracking, double click opens the wardrobe, and right click opens options.

### Release-Relative Links and Artifacts

- Release page URL is `https://github.com/wangerpan/KeyMouseRank/releases/tag/v1.5.0`.
- Release downloads include `v1.5.0/KeyMouseRank-1.5.0-universal.dmg`, `KeyMouseRank-1.5.0-universal.zip`, `KeyMouseRank_1.5.0_x64-setup.exe`, and `SHA256SUMS.txt`.
- No claim is made of app notarization or distribution through public package indexes.

## Solution C · Cross-Platform Validation Record

[48 Badges Atlas](medals.png) · [Collection Prototype](ui_design.html#collection) · [Unlock Rules](roadmap_and_spec.md#pin-plan)

Earlier preview builds wired only the first 8 badge rules and assets, whereas both v1.5.0 clients now expose all 48 slots across 7 series. Of these, 31 are recomputed from settled local daily summaries and 17 require user actions or server confirmation (including badge #33), while preserving legacy IDs and artwork. Personal badges are never backfilled from team scores, and no new input collection or upload fields are added.

| Scope | macOS | Windows |
| --- | --- | --- |
| Share Center | Standalone NSWindow with system title bar, ⌘W, native color picker, and export button | Standalone Tauri window with system title bar and system window commands |
| Share Palette, Templates, Zoom | Dropdown selection or in-page back navigation, preserving selections and card palette | Same as left, preserving draft across appearance switches |
| Insights, Collection, Companion, Manage, Medals | Browsed in main window with detail back navigation | Browsed in main content area with sidebar preserved |
| Nickname, Recovery Phrase, Backup | Single-layer Sheet for short tasks, same-page confirmation before overwrite, file panel attached to parent window | Single task dialog with focus trapped to current task, Enter saves nickname, Esc cancels |
| Delete, Clear, Transfer, Rotate Code, Leave | Clear consequence labels and destructive styling, delete never bound to default Enter | Initial focus prefers Cancel, executes only after explicit choice |

Windows, single-task dialogs, and in-page actions follow [Apple Sheet HIG](https://developer.apple.com/design/human-interface-guidelines/sheets), [Windows Dialogs](https://learn.microsoft.com/en-us/windows/apps/develop/ui/controls/dialogs-and-flyouts/dialogs), and [Title Bar Guidance](https://learn.microsoft.com/en-us/windows/apps/develop/title-bar).

- macOS default build for v1.5.0 passed with local signature verification and 30 passing XCTests. Tested standalone window close button, ⌘W, entering and leaving all 17 templates, no second Sheet attached when opening Share, and 1-to-1 parity of all 48 bundled images with Windows assets.
- Windows frontend passed 17 tests, TypeScript checks, and Vite build, and Rust passed 18 tests on a macOS host. Browser checks used simulated window events to verify focus return on cancel, default focus on destructive actions, window reuse, appearance switching, and closing stale previews after clearing history.
- Local loopback server and temporary database passed 21 tests covering valid self-participation, unsettled same-day state, next-day settlement, isolation from other members, and cancellation.
- Browser matrix re-verified 340 combinations (17 templates × 5 palettes × 2 languages × 2 appearances) with synthetic data for compact, select-all, reset-default, and copy callbacks. Both platform layouts were checked across 5 window sizes (720 × 480 to 1400 × 860) with no page overflow and 12 CSS px below the action bar, while native button areas rely on OS layout and require real-device checks.
- Installed local apps were not replaced and no services were deployed. Windows native window behavior, Alt+F4, high-DPI scaling, real file dialogs, and clipboard remain pending real-machine verification, and macOS checks used temporary data without taking over real input monitoring or testing an existing personal database.

## Historical Validation Record (Pre-Solution C)

| Check | Result | Coverage |
| --- | --- | --- |
| macOS | 29 passed | Main app, Widget, native WebKit loading, 8 legacy artworks, atlas and template counts, journey boundaries, hidden opponent predictions, plus arm64 Debug build with ad-hoc deep signature verification |
| Windows Frontend | 15 passed | Lockfile install, TypeScript check, and Vite build, sharing local journey boundary cases with Swift |
| Rust | 16 passed | Shared logic verified on macOS host including session pause, Beijing Time, challenge cancellation, and legacy service compatibility |
| Python Leaderboard | 20 passed | Loopback address and temporary database covering schema upgrade, cross-group and third-party isolation, prediction thresholds, concurrent cancel, backfill, settlement, expiry, and withdrawal |

Earlier Chrome checks also loaded actual editor code with synthetic data across 340 combinations (17 templates × 5 palettes × 2 languages × 2 appearances), verifying compact, select-all, reset-default, and PNG parity between copy callback output and preview canvas. Individual field toggles were checked under ZH light mode alongside peak-hour parent/child toggles, nickname removal on template switch, out-of-range badge/shortcut filtering in weekly reports, and export blocking when data or badges are empty.

In a 1060 × 735 React component test viewport, classic poster default and select-all exports measured 1260 × 912 and 1260 × 3069, compact receipt measured 1080 × 693, and all three states kept 12 px below the action bar (dimensions vary with test data). Additional checks covered keycap character selection, accessory layering, all three floating display modes, pause and rest breaks, event replay, weekly theme fallback, and narrow website layouts using simulated floating events without real global input or system clipboard calls.

### Re-running Project Tests

Run from the repository root (Windows dependency installation can run in an isolated working copy).

```sh
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' build
xcodebuild -project KeyMouseRank.xcodeproj -scheme KeyMouseRank -destination 'platform=macOS' CODE_SIGNING_ALLOWED=NO test
(cd Windows && npm ci && npm test && npm run build)
(cd Windows/src-tauri && cargo test --locked)
python3 -m unittest discover -s Server -v
```

## Protocol 1.5, Self-Hosted Upgrade, and Backup/Rollback

- Both the hosted Worker service and self-hosted Python service use protocol 1.5. Badge #33 reads `ownKeyParticipation` from challenge responses, returning only whether a settled qualifying weekly summary exists for the current user. Older servers omit this field and keep the badge locked, so enabling it requires updating the server side.
- Self-hosted upgrades must update [server.py](../../Server/server.py) and [pair_games.py](../../Server/pair_games.py) together, and [Dockerfile](../../Server/Dockerfile) already packages both files. Back up the SQLite database first and verify on a copy using `python3 Server/server.py --db copy.sqlite3` for local testing.
- Clients probe `GET /health` for the `pair_guess_v1` opt-in capability. When absent on older servers, clients degrade gracefully to existing features without sending pair-game requests, and offline cancellations are queued until server confirmation.
- Pair-game endpoints include `GET` and `POST /v1/pair-games`, `PUT /v1/pair-games/preference`, `PUT /v1/pair-games/{id}/accept`, and `DELETE /v1/pair-games/{id}`. Lifecycle runs relative to initiate day D, opening on D+2, closing backfill on D+5, settling on D+6, and expiring/cleaning on D+13.
- For rollback drills, stop new invitations first and confirm pending cancellations are processed before switching back to the old service and verifying normal leaderboards and challenges. Inspect leftover pair-game tables and pending cancellations separately, because restoring an older database backup directly drops valid writes after the backup and can resurrect cancelled records.

## Outstanding Desktop Manual Verification and Release Boundary

- macOS 13 and current macOS hardware must still verify real Input Monitoring authorization, recovery after denial, pause, menu bar, lock/wake, multi-display, click-through, and upgrade retention of existing data and pause state.
- Windows hardware must still verify installer upgrade, Raw Input, WebView2 file save and clipboard, system tray, lock screen, multi-display, high-DPI scaling, native window commands, and Alt+F4. Both platforms require checks for keyboard navigation, screen readers, very long nicknames, and real exported images.
- Synthetic accounts exercised 35 HTTP requests against the hosted staging service, covering legacy score deduplication, consent, invitation retries, third-party isolation, withdrawal and cleanup. The 14 isolated tests included settlement across dates and restoration from older backup formats. Live cross-platform play across dates still needs manual verification.
- Before deployment, an isolated restore verified integrity, foreign keys and per-table digests. The upgrade adds five pair-related tables. Older clients continue using existing leaderboard and challenge endpoints.
- Automated results include additional local regression cases. The test counts in the repository differ from the local run.

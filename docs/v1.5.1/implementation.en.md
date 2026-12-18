# KeyMouseRank v1.5.1 Implementation and Verification Record

Release date 2026-12-18 · Target platforms macOS 13+ and Windows x64 · Baseline v1.5.0

[简体中文](implementation.md) · [Spec and Design Baseline](roadmap_and_spec.md) · [102-Companion Interactive Prototype](companion_motion.html)

## How It Works

- All 102 existing keycap companions respond according to their personality, supporting head pats, body taps, double-click access to the wardrobe, and triple-click easter eggs.
- Holding a companion charges a bounce on release of about 1.5 to 3 times its height, bounded by available screen space and the Reduce Motion setting.
- Dragging snaps the companion to screen edges by its visible silhouette and outfit while keeping transparent areas click-through. Pushing past an edge hides the companion, and pulling it back triggers a reunion response.
- Companion-only mode keeps counters hidden even on hover. Dialogue frequency is adjustable, and auto-hide on edges is off by default.

## Implementation Entry Points

| Platform and Scope | Entry File | Implemented Scope |
| --- | --- | --- |
| macOS floating panel | [FloatingPanel.swift](../../App/FloatingPanel.swift) | Gestures for 102 companions, silhouette-and-outfit edge snapping, transparent click-through, companion-only mode, and dialogue frequency control |
| Windows floating UI | [Floating.tsx](../../Windows/src/components/Floating.tsx) | Companion mouse interactions, charged bounce, drag snapping, edge hide and reunion, and display mode switching |
| Windows window and hit-testing | [floating.rs](../../Windows/src-tauri/src/floating.rs) | Window bounds from visible silhouette, transparent click-through, and edge-hide positioning |
| Shared local renderer | [motion.js](../../Windows/src/studio/motion.js) | Animations for 102 companions, outfit follow-through, speech bubbles, and Reduce Motion fallback |
| Windows Friends view | [FriendsView.tsx](../../Windows/src/components/FriendsView.tsx) | Distinct component keys for Pair Games and custom activities, fixing duplicate card stacking on scroll |

## Data Boundaries

- Clients continue using Friends Leaderboard protocol 1.5 and the existing local data format, with no server changes or new shared fields.
- Companion interactions, poses, charge state, and dialogue run locally, adding no XP or activity stats and sending no networked chat.
- Companions and outfits are saved locally. You can choose to include them in a share card. Window position, scale, display mode, dialogue frequency and auto-hide preferences stay on your device.

## Completed Verification

| Check | Result | Scope |
| --- | --- | --- |
| Local simulation renderer | Passed | Covered 102 companions and 5,100 Chinese dialogue lines, verifying 4,896 silhouette combinations across 8 corners/edges, 3 scales, and 2 outfits |
| macOS local check | Passed | Completed macOS local overwrite-install check |
| Windows x64 build | Passed | Completed Windows x64 cross-build |
| Friends view regression | Passed | Ran real FriendsView and PairGames React components against a mock service across 20 scroll and stat-update rounds, where the previous logic showed 22 cards and the fix kept 1 card, with zero extra requests on scroll and 10 group switches passed |

## Pending Verification

- Dragging, click-through and leaderboard scrolling still need testing on a Windows desktop.
- Multi-monitor switching, mixed display scaling, and full sleep/wake end-to-end flows still require verification on physical macOS and Windows devices.

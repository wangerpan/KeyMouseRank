# KeyMouseRank v1.5.2 Implementation Notes

Release Date 2026-12-18 · Targets macOS 13+ and Windows x64 · Baseline v1.5.1

[中文](implementation.md) · [Roadmap and Spec](roadmap_and_spec.md)

## Scope of Changes

- On-screen cursor distance is segmented by each display's physical size or native DPI, avoiding double-counting in overlapping areas and falling back to estimation when physical size is unavailable.
- New on-screen cursor distance uses a unified conversion across overview, history, share, friends leaderboard, and challenges for the same device, stat scope, and shared time period.
- Authorization and pause boundaries are strictly isolated so no movement or scroll data accumulates while unauthorized or paused.
- Standard mouse wheels display discrete notch counts while continuous input is listed separately, with macOS tracking points while filtering inertia and Windows identifying non-whole-notch deltas from raw wheel input to accumulate equivalent points without guaranteeing recognition for all drivers.
- Scroll distance in meters is labeled as an estimate to distinguish it from actual page scroll pixels.

## Implementation Entry Points

| Platform and Scope | Entry File | Implementation Summary |
| --- | --- | --- |
| macOS Input Tracking | [Activity.swift](../../App/Activity.swift) | Segments on-screen cursor distance by display physical size and logical coordinate bounds, filters inertia while accumulating `continuousPoints`, and isolates authorization and pause states |
| Windows Input Capture | [win_input.rs](../../Windows/src-tauri/src/win_input.rs) | Reads native display DPI, system scaling, and wheel settings, and captures cursor position and raw wheel deltas |
| Windows Data Model | [model.rs](../../Windows/src-tauri/src/model.rs) | Handles cross-display cursor segmentation and defines optional local aggregate fields `continuousPoints` and `discreteNotches` |
| Windows Local Storage | [storage.rs](../../Windows/src-tauri/src/storage.rs) | Accumulates cursor and scroll distances, separates discrete notches from continuous input, isolates pause and sharing boundaries, and preserves legacy records without recalculation or backfilling |

## Data Boundaries

- Local storage adds optional aggregate fields `continuousPoints` on both platforms and `discreteNotches` on Windows.
- Existing legacy data is preserved without recalculation, and missing historical breakdown fields are not backfilled.
- The friends leaderboard 1.5 protocol remains unchanged with no server modifications or new upload fields.
- Only aggregate counts and distances are stored, with no cursor coordinate trajectories recorded.

## Pending Verification

- Real-device verification on macOS for multi-display physical size detection, scaling changes, and inertia scroll filtering.
- Real-device verification on Windows for multi-DPI cursor segmentation, non-whole-notch raw wheel deltas, and compatibility across mouse drivers.
- Cross-platform real-device checks for permission boundaries, pause and resume isolation, Beijing time midnight rollover, and friends group switching consistency.

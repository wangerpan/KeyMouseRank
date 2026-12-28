# V1.7.5 journal and companion rotation

2026-12-28 · macOS 1.7.5 (184) · Windows 1.7.5 · [中文及逐项验收记录](implementation.md)

The [combined requirements](spec.en.md) use the archived V1.7.4 fix at `7db44cc` as the baseline. The two features work independently within the existing navigation, and build 184 adds floating companion and idle CPU efficiency fixes.

## Using the features

- Open **History → Journal** to review local months and days. The calendar distinguishes missing, partial, zero and failed reads. Select a date to see verified leaders, a keyboard heatmap, the busiest 15 minutes, dated unlocks and the exact anniversary where available. The journal preserves the original trend filters and excludes imported devices.
- The task and app buttons stay available even on an empty day. Details require confirmation. The journal never queries those lists to determine whether data exists. Tasks use the completion day. Weekly views start on the Monday of the selected Beijing week. App names start hidden. Leaving the window or changing permissions clears temporary names, searches and stale navigation.
- Open **Desktop companion → Schedule** for fixed, daily favorites, weekly assignments, an ordered queue or yesterday’s winner. Preview seven days, set an outfit for each character, exclude candidates or pin a companion through Beijing midnight. Saving a plan leaves a closed overlay closed. A temporary pin preserves the normal calendar order.
- Yesterday’s winner requires separate consent and only uses the previous local day when display requires it. The host checks the full total before filtering unidentified keys. It keeps all tied leaders, uses a stable order and falls back if none are eligible. It never promotes a runner-up. Automatic picks leave the manual sharing template and achievement state untouched.
- Both clients reuse existing input collection. No new network route, duty log or shared data field was added. The hosts reject stale reads and writes after date, permission, history or configuration changes. Full cleanup verifies stored state and pending receipts before completion.

## Verification

The four counted suites passed 210 checks in total. macOS XCTest ran 75, TypeScript ran 19, Rust ran 85 on the Mac host and the loopback server ran 31. The Windows x64 application and test executables cross-compiled and linked. React component tests ran with simulated Tauri calls. macOS tests included SwiftUI windows backed by synthetic records.

The [verification matrix](implementation.md) maps all 28 original requirements and eight combined scenarios. R74-01 through R74-08 cover calendar navigation, source isolation, ranking, timeslots and dated evidence. R74-09 through R74-14 cover destination dates, anonymity, weekly navigation, delayed results, midnight and concealment. R75-01 through R75-08 cover existing settings, conflicts, scheduling modes, consent and candidate selection. R75-09 through R75-14 cover history replacement, outfits, gestures, hidden frames, resources and cleanup.

Additional checks covered three host time zones, 40 shell layouts, 17 sharing templates, all 102 offline character previews, 816 appearance variants, 4,488 action variants and 61,200 sampled frames. Generated assets and existing game bundles passed consistency checks. Browser and rendering checks are counted separately from unit tests.

A debug benchmark projected 31 days from 3,650 synthetic days with 104 tied keys per day. Across 60 samples, Swift took 4.72 ms at the median and 4.92 ms at P95. Rust including serialization took 2.51 ms and 2.81 ms, returning 2,567 bytes. Both ran on the same Mac. Synthetic pointer movement at 100 and 1,000 events per second over approximately three seconds yielded the expected distances of 300 and 3,000 points. Real rendering time and system load with native input monitoring remain unmeasured.

## Build 184 floating companion efficiency (2026-12-28)

Pointer movement updates distance without triggering typing animation. Key bursts share short animations, idle redraw frequency backs off, and docked idle stops unnecessary redraws. Closing the main window stops home rendering on macOS (keeping emergency hide priority) and stops extra polling on Windows (keeping stats notifications and break reminders).

Build 184 passed **214 automated tests** (77 macOS XCTest, 87 Rust, 19 TypeScript, 31 Python). On an installed Mac build sampled over 303.86 seconds with the read-only listener active on all 289 checks, all five scenarios met their mean CPU targets (one full core = 100%, including helper processes):

- Floating companion during normal use: **2.78%** over 60.94 s (target < 5%, P95 6.53% / peak 7.12%).
- Sustained pointer movement: **3.33%** over 60.82 s (target < 8%, P95 7.71% / peak 10.07%).
- Wardrobe plus floating companion: **4.55%** over 61.02 s (target < 10%, P95 8.17% / peak 18.98%).
- Idle floating companion: **0.76%** over 61.05 s (target < 2%, P95 1.54% / peak 1.67%).
- Both windows closed and idle: **0.39%** over 60.03 s (target < 1%, P95 1.74% / peak 1.92%).

The Windows x64 installer was cross-compiled and unsigned; its extracted frontend was checked in offline Chromium, while native Windows installation, WebView2 overhead, multi-monitor dragging, hit testing and live input remain unverified. The universal Mac build is ad hoc signed and unnotarized.

## Before release

Reproduce X74-01 through X74-04 end to end with an overnight task, external sources, a leap date, delayed private replies, screen reader focus and sequential cleanup. X75-01 uses shared ranking fixtures. For X75-02 through X75-04 verify simultaneous sharing windows, wake after midnight, a scaled second monitor, pointer passthrough and interruption during durable cleanup on isolated installations.

Run a real upgrade from V1.7.4 on each platform with test records and credentials. Verify unfinished tasks, outfits, the Windows credential store and DPAPI, native menus, accessibility and authenticated restart. Run the Windows test executables on Windows. Measure idle and continuous input, launch, navigation and saved totals with input monitoring explicitly enabled. The frontend emitted a chunk size warning above 500 kB. The Windows linker lacked Microsoft runtime debug symbols but linked successfully.

[Commands and test entry points](implementation.md#复测入口) · [Shared fixtures](samples.json) · [Combined acceptance scenarios](../v1.7/review.md)

# KeyMouseRank 1.7.2 · What changed this week?

**R1 approved for development** · [Implementation and verification](implementation.md) · [macOS](macOS-R1.html) · [Windows](Windows-R1.html) · [Detailed Chinese requirements](roadmap_and_spec.md) · [Scenario matrix](review.md)

## Client status

The development version is 1.7.2, Mac build 178. Open Key charts from Today or the sidebar, App changes from App statistics, and Local week from Reports or the system menu. Existing monthly, annual and merged views remain available. Both clients use local hot and archived days only. A single-key request returns only eligible counts for the requested key. Windows prefers discrete wheel steps where recorded.

The dedicated share window uses an allowlist of dates, coverage and global totals. It starts with keystrokes selected. Image generation uses checked metrics only. Live weeks freeze totals on opening so that clicks in the editor do not change the approved picture. Switching weeks, hiding, replacing history or crossing midnight invalidates the preview. The original demos below use fictional data.

The development checks passed 56 macOS XCTest cases, 65 Rust tests on macOS, 17 Windows frontend tests and 31 local server tests. A separate suite of 57 weekly assertions passed in Chromium and a nonpersistent WKWebView. The production frontend build and Windows MSVC target check passed. Windows hardware, live input, native cross-window behavior, real saving and copying, accessibility and resource targets remain separate device checks. No package, installation or publication was performed.

## Try the prototypes

Open either standalone HTML file in a desktop browser and choose EN. Both use fictional activity and local character art. Use the review bar to switch platforms, appearance, language and any of 16 scenarios. The palette in the app toolbar changes the theme. Reset or reload restores the sample. No build, installation, system access, real input listener, account, clipboard operation, upload or file export is required.

1. In **Key charts**, select Risers, open W and try the 7, 30 and 90 day charts. Move through dates with arrow keys. Check the character, inspect the app breakdown and return to the filtered list.
2. In **App changes**, switch from keystrokes to clicks and time. Compare a pair of dates. Try a changed identity, a missing day, no duration permission and a zero baseline.
3. In **Weekly report**, check the busiest recorded date, open a key from the heat map and review the global sharing fields. Try opening the preview in a separate window. Hide during simulation with Option or Alt + Shift + H. Restoring the app should return to anonymous Today.

## Product and platform scope

The design extends [the established desktop surfaces](../v1.7.1/phase4/implementation.md) and [the project guidelines](../../AGENTS.md). The review sidebar exposes the new destinations directly. The native product should place app changes under App statistics and the weekly view within Personal reports, preserving the other periods. Keep existing navigation, themes, characters, controls and type hierarchy. The Mac mock uses the Sakura theme, a filled selection and segmented controls. Windows starts in Ocean with the Fluent selection indicator. Platform switching affects presentation only.

Use main-window navigation for lists and detail. Restore the originating week, filter, focus and scroll position where still valid. In compact layouts remove optional bars before numeric values and risk messages. Use icons with accessible names. Give charts readable labels, keyboard controls and numbers in addition to color. Use a single modal layer, trap focus, prioritize Cancel and never default to a destructive action on Return. Mac places Cancel first, Windows last. Esc cancels. The preview has a title bar, close control and emergency hide. Use the lower corner to resize or the title bar to move it. A browser may block a separate window or reserve its own close shortcuts.

## Dates, sources and comparison eligibility

Use Beijing calendar days and a Monday week start. Compare the last completed week to the preceding week by default. The sample uses December 14–20, 2026 versus December 7–13. The simulated Wednesday is December 23. A week in progress shows provisional totals in reports and charts. App comparisons use Monday and Tuesday against the preceding Monday and Tuesday. Show today separately. On Monday there are no completed dates yet. Show both years when crossing January 1. Recheck dates on resume and rollover.

Only local aggregates enter the new comparisons. Existing merged reports must keep imported snapshots separate. Never add task totals or friend scores to local totals. Show the number of recorded days. That count cannot prove continuous observation. Keep a recorded zero distinct from a gap, a partially covered day, an unavailable store and an unlicensed metric. Omit changes when dates, coverage, identity or permissions cannot be reconciled. Never attribute a gap to user behavior.

## Key charts

Order canonical keys by positive counts. Rank equals one plus the number of keys with greater counts. Ties skip the following places. Use stable key IDs for display order within ties. Search affects visibility only. Use the full list when podium seats would exclude tied keys.

| Tab | Eligibility |
|---|---|
| Top keys | All positive recorded counts. Partial weeks have provisional results. |
| Risers | Positive previous rank minus current rank, both ranks known for comparable closed weeks. Sort by gain, then current place. |
| Debuts | First top-ten appearance in verifiable retained local history. Include ties at ten. Require a comparable earlier week and no unknown gap. |
| Streaks | Top three in at least two consecutive completed weeks. Include ties and stop at a gap. Do not imply repeated first place. |

Detail shows counts, current rank, highest recorded day and best eligible weekly rank through the period end. Use the earliest date for a tied peak. The 7, 30 and 90 day charts end on the selected period end. The app breakdown keeps the selected week even if the chart range changes. Read a single key only for apps eligible for that detail. In the sample S has 5,210 global presses and 3,791 visible app presses. A contribution of 2,497 is 65.9% of the visible denominator. Do not infer the remainder or divide by the full global count.

## App changes

Use existing app identities and daily aggregates for keystrokes, left plus middle plus right clicks, cursor meters, wheel steps, continuous scrolling points, active input time and foreground duration. Duration needs its own explicit consent. Keep units separate. Aggregate at full precision. Compute the signed difference and divide by the previous total for percent change. Round only for display. Show both totals and a reason instead of a change for zero totals, unknowns, identity changes or gaps.

Show the largest absolute increase and decrease by metric. Filter by sign, category or name. Sort by current total, magnitude or name. Filters leave overall highlights and denominators unchanged. Show recorded-day counts, two values and a common chart scale. The detail lists corresponding dates and readings. For comparable sets calculate each app's share of all recorded app keys in each period and subtract shares in percentage points. Do not infer inactivity from two weeks with no retained rows.

## Weekly report, protection and sharing

A deterministic local summary can describe the biggest rise, top key, ties or busiest recorded day. Avoid claims about health, work content or productivity. Show global keystrokes, clicks, cursor distance and wheel steps with selectable daily bars and a keyboard heat map. An app analysis link must carry only the selected period. App details and task metrics stay out of the report.

The sample share template initially selects only keystrokes. The user may explicitly add clicks, distance and wheel steps. Include the period, recorded-day count and incomplete flag. Disable submission with no selection or records. Construct only allowed fields. Never capture the current screen or pass app or task data, identifiers, search contents, individual keys or characters. Reopening starts from the minimum selection. On failure allow a manual retry. On close or hide invalidate pending work and discard previews. Real export is out of scope.

Keep app collection off on a fresh installation. Enabling totals, individual app key counts and duration are distinct choices. Do not grant shortcuts implicitly. More access requires explicit consent and a successful save. Apply restrictions immediately. Never backfill or restore permissions automatically. Keep the original exclusion, secure input, pause and lock boundaries. Hide removes sensitive UI, temporary identity reveals, search, focus references and previews across windows. Preserve independent pauses. Review app names only on explicit navigation. An anonymous Today reveal expires on focus loss, navigation, sharing or hiding.

Use existing encrypted stores, lazy history reads and version checks. Reject stale data after changes to scope, permissions or storage. Keep app and task records out of sharing, sync, widgets, diagnostics and logs. Never keep raw events, paths of motion, titles or typed text. No new input callbacks or idle refresh loops. Validate native performance later with active monitoring, including the 100 ms page readiness and below 1% idle single-core CPU goals.

## Review evidence and limits

Each standalone prototype passed the same 56 checks in Chromium and a nonpersistent macOS WKWebView. The groups cover key charts (16), app changes (21), weekly report (7), privacy (11) and presentation (1). Chromium also checked six viewport widths, five themes, consistency across 12 completed weeks and independent browser window behavior. See [the acceptance record](review.md). These are synthetic prototype checks. Native accessibility, authorization, actual tracking, real storage, desktop windows, WebView2, resource usage and export require separate validation after approval. No client, service, installed binary or release was changed.


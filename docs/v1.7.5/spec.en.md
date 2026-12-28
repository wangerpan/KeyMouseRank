# V1.7.5 · Journal and companion schedules

Merged proposal for macOS and Windows · [Previous](../v1.7.4/spec.en.md) · [Requirements](roadmap_and_spec.md) · [Next](../v1.7.6/spec.en.md)

[macOS prototype](macOS-R1.html) · [Windows prototype](Windows-R1.html). Select EN at the top. These offline previews use fictional data and simulate the overlay and linked pages. Reload to reset. [Prototype verification](review.md) covers Chromium and macOS WebKit only. Native app behavior and upgrades need separate testing.

Both features ship in one build. They share the local day ranking rule and [test vectors](samples.json), while reading independent dates. Selecting a date never changes the floating companion. Scheduling works without opening Journal. The combined acceptance set retains all 28 main cases and eight interaction scenarios. Check direct upgrades from 1.7.2, 1.7.3 and 1.7.4. No new permissions, input sources, exports or network services are required.

## [Journal](journal.md)

Open Journal from History. Preserve the original device filter on return. Use local Beijing dates with Monday as the first column. Switch among key presses, clicks, cursor distance and discrete wheel steps. Keep actual zero, missing, partial and future days distinct. Show ties for the highest recorded value among eligible completed days. Use the same local day once, preferring current storage over the archive.

Select a date to inspect its keys, mapped companion, heatmap, busiest fixed 15-minute period, verified unlocks and local highlights. Break equal peak periods by earliest start. Only identify leading keys when the histogram matches the total and the source is valid. Exclude unknown keys after validating the sum. Preserve every tied leader. The current day is provisional. Look back exactly one calendar year when the date exists. Never substitute a nearby date for February 29.

Open apps or receipts only on demand. Empty dates keep neutral links and reveal no app or task presence. Pass only the selected date and validate permissions at the destination. Receipts use the end date agreed in V1.7.3. The weekly report keeps its existing sharing allowlist. Generate journal pages on demand, keep no second history and invalidate on replacement, deletion or concealment. Review R74-01 through R74-14 and the [cross-version checks](../v1.7/review.md).

## [Companion schedules](rotation.md)

Open the schedule from Companions. Keep existing visibility, fixed look, position and display mode. Choose fixed, daily random favorites, weekday schedule, ordered rotation or yesterday’s leading key. Preview seven Beijing dates and save explicitly. Hiding and display restrictions take priority over today’s manual pin, the selected mode and its approved fallback. A pin expires on date change. Rotation advances by calendar days even if the computer sleeps. Do not replay missed transitions.

The leading-key option requires separate consent because a visible companion may suggest yesterday’s most used key. Use only yesterday’s valid local global counts. Pick the first eligible tied leader in stable key order. Never promote a runner-up. For incomplete, missing or unmapped results use the configured fallback. Never access apps, tasks, individual input events or external devices. Invalidate any previous result when the date, source or privacy state changes.

Keep explicit looks by stable character ID. Automatic changes must not overwrite fixed looks, unlock achievements, enable the floating window or alter a share card. Preserve click-through, edge hiding, multi-display behavior and reduced motion. Clear schedules, pins, favorites, consent and outfits on full history wipe. Review R75-01 through R75-14 and the [cross-version checks](../v1.7/review.md).

Only evaluate the previous Beijing day for an authorized saved mode when a companion can be displayed and there is no manual pin. Canceling leaves the saved configuration untouched. On lost eligibility, clear stale output and fall back safely. A companion-only window never substitutes numbers. The future workspace opens these pages without loading their data.

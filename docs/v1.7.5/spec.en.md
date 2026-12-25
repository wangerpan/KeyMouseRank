# V1.7.5 · Who’s on duty today?

R1 proposal for macOS and Windows · [Previous](../v1.7.4/spec.en.md) · [Detailed requirements](roadmap_and_spec.md) · [Next](../v1.7.6/spec.en.md)

Open the schedule from Companions. Keep existing visibility, fixed look, position and display mode. Choose fixed, daily random favorites, weekday schedule, ordered rotation or yesterday’s leading key. Preview seven Beijing dates and save explicitly. Hiding and display restrictions take priority over today’s manual pin, the selected mode and its approved fallback. A pin expires on date change. Rotation advances by calendar days even if the computer sleeps. Do not replay missed transitions.

The leading-key option requires separate consent because a visible companion may suggest yesterday’s most used key. Use only yesterday’s valid local global counts. Pick the first eligible tied leader in stable key order. Never promote a runner-up. For incomplete, missing or unmapped results use the configured fallback. Never access apps, tasks, individual input events or external devices. Invalidate any previous result when the date, source or privacy state changes.

Keep explicit looks by stable character ID. Automatic changes must not overwrite fixed looks, unlock achievements, enable the floating window or alter a share card. Preserve click-through, edge hiding, multi-display behavior and reduced motion. Clear schedules, pins, favorites, consent and outfits on full history wipe. Review R75-01 through R75-14 and the [cross-version checks](../v1.7/review.md).

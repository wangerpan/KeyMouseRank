# V1.7.6 · My workspace

R1 proposal for macOS and Windows · [Previous](../v1.7.5/spec.en.md) · [Detailed requirements](roadmap_and_spec.md) · [Series](../v1.7/README.md)

Start with the existing Today layout. Keep status, pause, emergency concealment, privacy, active timer state and actionable warnings outside the editable list. Hiding app rankings must not hide protection status or cause ranking reads. Entering layout editing immediately removes temporary app names. Use examples in the preview and drag image.

Choose Classic, Minimal, Work, Fun or Custom. Reorder, hide, add or resize supported cards using a pointer or keyboard. Save changes explicitly. Switching presets preserves the last saved custom arrangement. Restoring Classic leaves it recoverable. Deleting the custom layout requires confirmation. An empty custom list is valid. Keep the original settings when a newer format cannot be read.

Use the existing pages for work records, the journal and companion schedules. The weekly card compares completed weekdays with the same days of the preceding week. Show today separately. Monday has no completed comparison days. The full weekly report still includes today. Persist only presentation preferences. Changing a layout never starts a task, signs into sharing, enables a companion or changes consent. Review R76-01 through R76-14 and the [cross-version checks](../v1.7/review.md). No product implementation or release is included in this review.

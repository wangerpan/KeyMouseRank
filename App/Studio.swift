import SwiftUI

struct JourneyScreen: View {
  @ObservedObject var activity: ActivityStore
  let theme: AppTheme
  @State private var selectedDay: String?

  var body: some View {
    let days = activity.localPersonalDays()
    let reliable = activity.storageWarning == nil && activity.archiveWarning == nil
    VStack(spacing: 0) {
      if let date = selectedDay, let row = days[date], reliable {
        VStack(alignment: .leading, spacing: 12) {
          Button { selectedDay = nil } label: {
            Label(L10n.t("返回", "Back"), systemImage: "chevron.backward")
          }.keyboardShortcut(.cancelAction)
          Text(date).font(.title2.bold())
          Text(L10n.t("本机按键", "Local keys") + " · " + row.presses.formatted())
          Text(L10n.t("屏幕光标移动", "On-screen pointer") + " · " + String(format: "%.1f m", row.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint)))
          if let clicks = row.mouseClicks {
            Text(L10n.t("点击", "Clicks") + " · " + clicks.totalCount.formatted())
          }
          if let scrollSummary = row.scroll?.formattedSummary() {
            Text(L10n.t("滚动", "Scroll") + " · " + scrollSummary)
          }
          ForEach(row.topKeys.prefix(5)) { key in
            Text("\(LocalizedKeyName.display(key.name)) × \(key.count)")
          }
        }.padding(24).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
      }
      JourneyView(
        days: days, today: activity.today, reliable: reliable, theme: theme,
        onDay: { selectedDay = $0 },
        onShare: { pins in
          ShareWindow.present(ShareView(activity: activity, theme: theme, template: "collection", selected: pins))
        })
        .frame(height: selectedDay == nil ? nil : 0).clipped()
        .disabled(selectedDay != nil).accessibilityHidden(selectedDay != nil)
    }
    .onChange(of: reliable) { _ in selectedDay = nil }
    .onChange(of: activity.historyRevision) { _ in selectedDay = nil }
  }
}

struct RecapStudio: View {
  @ObservedObject var activity: ActivityStore
  @ObservedObject var friends: FriendsStore
  let theme: AppTheme
  let recaps: [GroupWeeklyRecap]
  @State private var week = ""
  var body: some View {
    VStack(spacing: 0) {
      Picker(
        L10n.t("小组周报", "Weekly recap"),
        selection: Binding(
          get: { week.isEmpty ? recaps[0].id : week }, set: { week = $0 }
        )
      ) {
        ForEach(recaps) { Text($0.weekLabel).tag($0.id) }
      }.fixedSize().padding(8)
      ShareView(
        activity: activity, theme: theme, friends: friends, template: "recap",
        recap: recaps.first { $0.id == week } ?? recaps.first
      ).id(week)
    }
  }
}

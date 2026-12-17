import SwiftUI

struct WeeklyTheme: View {
  @AppStorage("weeklyTheme.visible.v1") private var visible = true
  let challenge: GroupChallenge

  private typealias ThemeSpec = (
    week: Int, kind: String, title: String, detail: String, icon: String
  )
  private typealias PastSlot = (
    id: String, label: String, title: String, status: String, earned: Bool
  )

  var body: some View {
    if visible, let snapshot = challenge.snapshotDay, !snapshot.isEmpty,
      let currentMonday = Self.parseBeijingDay(challenge.weekStart)
    {
      let current = Self.currentTheme(
        slot: Self.cycleSlot(for: currentMonday), hasScroll: challenge.scrollGoal != nil)
      let awardsByWeek = Dictionary(grouping: challenge.awards) { Self.dayKey($0.weekStart) ?? "" }
        .mapValues { Set($0.map { $0.kind.rawValue }) }
      let recapWeeks = Set((challenge.recaps ?? []).compactMap { Self.dayKey($0.weekStart) })
      let pastSlots = (1...4).reversed().compactMap { offset -> PastSlot? in
        Self.beijingCalendar.date(byAdding: .day, value: -7 * offset, to: currentMonday)
          .map { Self.pastSlot(for: $0, awardsByWeek: awardsByWeek, recapWeeks: recapWeeks) }
      }

      VStack(alignment: .leading, spacing: 10) {
        HStack(spacing: 8) {
          Image(systemName: current.icon).foregroundColor(.accentColor)
          VStack(alignment: .leading, spacing: 2) {
            Text(
              L10n.t(
                "本周主题 · 第 \(current.week) 周 · \(current.title)",
                "Weekly Theme · Wk \(current.week) · \(current.title)")
            )
            .font(.subheadline.weight(.semibold))
            Text(current.detail).font(.caption).foregroundColor(.secondary)
          }
          Spacer()
          if challenge.participating {
            let earned = awardsByWeek[challenge.weekStart]?.contains(current.kind) == true
            Text(earned ? L10n.t("已达成", "Earned") : L10n.t("进行中", "In progress")).font(.caption)
          } else {
            Text(L10n.t("未开启共享 · 规则可见，可自愿参加", "Sharing off · Opt in to join"))
              .font(.caption2).foregroundColor(.secondary)
          }
        }

        HStack(spacing: 6) {
          ForEach(pastSlots, id: \.id) { item in
            VStack(alignment: .leading, spacing: 2) {
              Text(item.label).font(.caption2).foregroundColor(.secondary)
              Text(item.title).font(.caption.weight(.medium)).lineLimit(1)
              Text(item.status).font(.caption2).foregroundColor(item.earned ? .green : .secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(6)
            .background(RoundedRectangle(cornerRadius: 6).fill(Color.primary.opacity(0.04)))
          }
        }
      }
      .padding(10)
      .background(RoundedRectangle(cornerRadius: 10).fill(Color.primary.opacity(0.03)))
    }
  }

  private static let beijingTZ = TimeZone(secondsFromGMT: 8 * 3600) ?? .current
  private static let beijingCalendar: Calendar = {
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = beijingTZ
    return cal
  }()
  private static let dayFormatter: DateFormatter = {
    let fmt = DateFormatter()
    fmt.calendar = beijingCalendar
    fmt.timeZone = beijingTZ
    fmt.locale = Locale(identifier: "en_US_POSIX")
    fmt.dateFormat = "yyyy-MM-dd"
    return fmt
  }()
  private static let anchorMonday =
    dayFormatter.date(from: "2027-01-04") ?? Date(timeIntervalSince1970: 1_798_992_000)

  private static func parseBeijingDay(_ iso: String) -> Date? {
    if let date = ISO8601DateFormatter().date(from: iso) {
      return beijingCalendar.startOfDay(for: date)
    }
    return dayFormatter.date(from: String(iso.prefix(10))).map {
      beijingCalendar.startOfDay(for: $0)
    }
  }

  private static func dayKey(_ iso: String) -> String? {
    parseBeijingDay(iso).map { dayFormatter.string(from: $0) }
  }

  static func cycleSlot(for monday: Date) -> Int {
    let days = beijingCalendar.dateComponents([.day], from: anchorMonday, to: monday).day ?? 0
    let weeks = days >= 0 ? days / 7 : (days - 6) / 7
    return ((weeks % 4) + 4) % 4
  }

  private static func currentTheme(slot: Int, hasScroll: Bool) -> ThemeSpec {
    switch slot {
    case 0:
      return (
        1, "keys", L10n.t("拼齐一排", "Line Up a Row"), L10n.t("使用团队 6 键奖章", "Team 6-key award"),
        "keyboard"
      )
    case 1:
      return (
        2, "marathon", L10n.t("一起跑一公里", "Run a Kilometer"),
        L10n.t("使用团队基础 1,000 m 奖章", "Team 1,000 m relay award"), "figure.run"
      )
    case 2:
      return hasScroll
        ? (
          3, "scroll_surfer", L10n.t("滚轮冲浪", "Scroll Surfer"),
          L10n.t("周滚轮 100 m 奖章", "Weekly 100 m scroll award"), "computermouse"
        )
        : (
          3, "marathon", L10n.t("一起跑一公里", "Run a Kilometer"),
          L10n.t("缺少滚轮能力 · 基础接力", "No scroll goal · Base relay"), "figure.run"
        )
    default:
      return (
        4, "marathon_2k", L10n.t("环城散步", "City Stroll"),
        L10n.t("使用团队 2,000 m 阶段章", "Team 2,000 m stage award"), "figure.walk"
      )
    }
  }

  private static func pastSlot(
    for date: Date, awardsByWeek: [String: Set<String>], recapWeeks: Set<String>
  ) -> PastSlot {
    let key = dayFormatter.string(from: date)
    let label = String(key.suffix(5))
    let slot = cycleSlot(for: date)
    let kinds = awardsByWeek[key] ?? []
    let hasRecap = recapWeeks.contains(key)
    if slot == 2 {
      if kinds.contains("scroll_surfer") {
        return (key, label, L10n.t("滚轮冲浪", "Scroll Surfer"), L10n.t("已达成", "Earned"), true)
      }
      return (
        key, label, L10n.t("普通周报", "Ordinary Week"),
        hasRecap ? L10n.t("已记录", "Recorded") : L10n.t("暂无结果", "No Result"), false
      )
    }
    let spec = currentTheme(slot: slot, hasScroll: false)
    let earned = kinds.contains(spec.kind)
    let status =
      earned
      ? L10n.t("已达成", "Earned") : (hasRecap ? L10n.t("未达成", "Missed") : L10n.t("暂无结果", "No Result"))
    return (key, label, spec.title, status, earned)
  }
}

import SwiftUI
import WidgetKit

struct KeyMouseEntry: TimelineEntry {
    let date: Date
    let snapshot: WidgetSnapshot
}

struct KeyMouseProvider: TimelineProvider {
    func placeholder(in context: Context) -> KeyMouseEntry {
        KeyMouseEntry(date: .now, snapshot: Self.sampleSnapshot())
    }

    func getSnapshot(in context: Context, completion: @escaping (KeyMouseEntry) -> Void) {
        let data = WidgetSnapshotStore.read() ?? Self.sampleSnapshot()
        completion(KeyMouseEntry(date: .now, snapshot: data))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<KeyMouseEntry>) -> Void) {
        let now = Date.now
        let data = WidgetSnapshotStore.read() ?? Self.sampleSnapshot()
        let entry = KeyMouseEntry(date: now, snapshot: data)
        let nextRefresh = Calendar.current.date(byAdding: .minute, value: 15, to: now) ?? now.addingTimeInterval(900)
        completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
    }

    private static func sampleSnapshot() -> WidgetSnapshot {
        let fmt = DateFormatter()
        fmt.dateFormat = "yyyy-MM-dd"
        fmt.timeZone = TimeZone(identifier: "Asia/Shanghai")
        let today = fmt.string(from: .now)
        let bars = (0..<7).reversed().map { offset -> WidgetDayBar in
            let d = Calendar.current.date(byAdding: .day, value: -offset, to: .now) ?? .now
            return WidgetDayBar(day: fmt.string(from: d), presses: 1200 + (6 - offset) * 450)
        }
        return WidgetSnapshot(
            day: today,
            presses: 4280,
            cursorMeters: 36.4,
            scrollMeters: 18.2,
            streakDays: 5,
            recentDays: bars,
            status: "统计中",
            updatedAt: .now
        )
    }
}

struct KeyMouseRankWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    let entry: KeyMouseEntry

    private var lang: ResolvedLanguage {
        if let raw = entry.snapshot.language, let appLang = AppLanguage(rawValue: raw) {
            return L10n.resolve(appLang)
        }
        return L10n.current
    }

    private func t(_ zh: String, _ en: String) -> String {
        L10n.t(zh, en, language: lang)
    }

    private var statusColor: Color {
        switch entry.snapshot.status {
        case "统计中": return .green
        case "统计暂不可用": return .red
        default: return .orange
        }
    }

    private var localizedStatus: String {
        switch entry.snapshot.status {
        case "统计中": return t("统计中", "Active")
        case "已暂停": return t("已暂停", "Paused")
        case "待授权": return t("待授权", "Permission")
        case "统计暂不可用": return t("暂不可用", "Unavailable")
        default: return entry.snapshot.status
        }
    }

    private func formatMeters(_ meters: Double) -> String {
        if meters <= 0 { return t("0 米", "0 m") }
        if meters < 0.01 { return t("< 0.01 米", "< 0.01 m") }
        let places = meters < 1 ? 2 : 1
        let num = meters.formatted(.number.precision(.fractionLength(0...places)))
        return t("约 \(num) 米", "\(num) m")
    }

    var body: some View {
        Group {
            if family == .systemSmall {
                smallView
            } else {
                mediumView
            }
        }
        .modifier(WidgetBackgroundModifier())
    }

    private var smallView: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 5) {
                Image(systemName: "keyboard").font(.caption.weight(.semibold)).foregroundStyle(.blue)
                Text(t("今日键鼠", "Today")).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                Spacer()
                Circle().fill(statusColor).frame(width: 7, height: 7)
            }
            Spacer(minLength: 0)
            VStack(alignment: .leading, spacing: 2) {
                Text(entry.snapshot.presses.formatted())
                    .font(.system(size: 26, weight: .bold, design: .rounded))
                    .monospacedDigit()
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                Text(t("次按键", "presses"))
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
            HStack(spacing: 4) {
                Image(systemName: "cursorarrow").font(.caption2).foregroundStyle(.teal)
                Text(formatMeters(entry.snapshot.cursorMeters))
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            if entry.snapshot.streakDays > 0 {
                Label(t("连胜 \(entry.snapshot.streakDays) 天", "\(entry.snapshot.streakDays)d streak"), systemImage: "flame.fill")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.orange)
            }
        }
    }

    private var mediumView: some View {
        let maxPress = max(1, entry.snapshot.recentDays.map(\.presses).max() ?? 1)
        return HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 5) {
                    Image(systemName: "keyboard").font(.caption.weight(.semibold)).foregroundStyle(.blue)
                    Text(t("键鼠趣味榜", "KeyMouseRank")).font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    Circle().fill(statusColor).frame(width: 7, height: 7)
                }
                Text(t("\(entry.snapshot.presses.formatted()) 键", "\(entry.snapshot.presses.formatted()) keys"))
                    .font(.title2.bold())
                    .monospacedDigit()
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                if let goal = entry.snapshot.dailyPressGoal, goal > 0 {
                    let capReached = (entry.snapshot.handCarePressCap ?? Int.max) <= entry.snapshot.presses
                    let ratio = min(1.0, Double(entry.snapshot.presses) / Double(goal))
                    ProgressView(value: ratio)
                        .tint(capReached ? .orange : .blue)
                        .controlSize(.small)
                }
                HStack(spacing: 10) {
                    Label(formatMeters(entry.snapshot.cursorMeters), systemImage: "cursorarrow")
                    Label(formatMeters(entry.snapshot.scrollMeters), systemImage: "arrow.up.and.down")
                }
                .font(.caption.monospacedDigit())
                .foregroundStyle(.secondary)
                .lineLimit(1)
                Spacer(minLength: 0)
                Label(entry.snapshot.streakDays > 0
                      ? t("工作日连胜 \(entry.snapshot.streakDays) 天", "\(entry.snapshot.streakDays)d workday streak")
                      : localizedStatus,
                      systemImage: entry.snapshot.streakDays > 0 ? "flame.fill" : "pause.circle")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(entry.snapshot.streakDays > 0 ? .orange : .secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            VStack(alignment: .trailing, spacing: 6) {
                Text(t("近 7 日按键", "Last 7 Days")).font(.caption2).foregroundStyle(.secondary)
                HStack(alignment: .bottom, spacing: 5) {
                    ForEach(entry.snapshot.recentDays) { bar in
                        let isToday = bar.day == entry.snapshot.day
                        let height = bar.presses > 0 ? max(6, CGFloat(bar.presses) / CGFloat(maxPress) * 62) : 4
                        RoundedRectangle(cornerRadius: 3)
                            .fill(isToday ? Color.blue : Color.teal.opacity(bar.presses > 0 ? 0.65 : 0.18))
                            .frame(width: 11, height: height)
                    }
                }
                .frame(height: 64, alignment: .bottom)
            }
        }
    }
}

private struct WidgetBackgroundModifier: ViewModifier {
    func body(content: Content) -> some View {
        if #available(macOS 14.0, *) {
            content.containerBackground(.fill.tertiary, for: .widget)
        } else {
            content.padding(14).background(Color(nsColor: .windowBackgroundColor))
        }
    }
}

@main
struct KeyMouseRankWidget: Widget {
    let kind = "KeyMouseRankWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: KeyMouseProvider()) { entry in
            KeyMouseRankWidgetEntryView(entry: entry)
        }
        .configurationDisplayName(L10n.t("今日键鼠统计", "Today's KeyMouse"))
        .description(L10n.t("实时查看今日按键次数、光标与滚轮里程及工作日连胜。", "View today's presses, cursor/scroll distance, and workday streak."))
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

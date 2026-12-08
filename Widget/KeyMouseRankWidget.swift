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

    private var statusColor: Color {
        switch entry.snapshot.status {
        case "统计中": return .green
        case "统计暂不可用": return .red
        default: return .orange
        }
    }

    private func formatMeters(_ meters: Double) -> String {
        if meters <= 0 { return "0 米" }
        if meters < 0.01 { return "< 0.01 米" }
        let places = meters < 1 ? 2 : 1
        return "约 \(meters.formatted(.number.precision(.fractionLength(0...places)))) 米"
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
                Text("今日键鼠").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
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
                Text("次按键")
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
                Label("连胜 \(entry.snapshot.streakDays) 天", systemImage: "flame.fill")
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
                    Text("键鼠趣味榜").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    Circle().fill(statusColor).frame(width: 7, height: 7)
                }
                Text("\(entry.snapshot.presses.formatted()) 键")
                    .font(.title2.bold())
                    .monospacedDigit()
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                HStack(spacing: 10) {
                    Label(formatMeters(entry.snapshot.cursorMeters), systemImage: "cursorarrow")
                    Label(formatMeters(entry.snapshot.scrollMeters), systemImage: "arrow.up.and.down")
                }
                .font(.caption.monospacedDigit())
                .foregroundStyle(.secondary)
                .lineLimit(1)
                Spacer(minLength: 0)
                Label(entry.snapshot.streakDays > 0 ? "工作日连胜 \(entry.snapshot.streakDays) 天" : entry.snapshot.status,
                      systemImage: entry.snapshot.streakDays > 0 ? "flame.fill" : "pause.circle")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(entry.snapshot.streakDays > 0 ? .orange : .secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            VStack(alignment: .trailing, spacing: 6) {
                Text("近 7 日按键").font(.caption2).foregroundStyle(.secondary)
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
        .configurationDisplayName("今日键鼠统计")
        .description("实时查看今日按键次数、光标与滚轮里程及工作日连胜。")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

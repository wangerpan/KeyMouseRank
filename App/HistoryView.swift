import SwiftUI

enum HistoryMetric: String, CaseIterable, Identifiable {
    case presses = "按键次数"
    case distance = "光标距离"
    case scroll = "滚轮距离"
    case shortcuts = "快捷键"
    case left = "左键"
    case right = "右键"
    case middle = "中键"
    case clicks = "点击合计"
    case notches = "滚轮格数"
    case continuousScroll = "连续滚动"
    case active = "活跃分钟"

    var id: Self { self }

    var displayName: String {
        switch self {
        case .presses: return L10n.t("按键次数", "Presses")
        case .distance: return L10n.t("光标距离", "Distance")
        case .scroll: return L10n.t("滚动估算距离", "Est. Scroll Distance")
        case .shortcuts: return L10n.t("快捷键", "Shortcuts")
        case .left: return L10n.t("左键", "Left Click")
        case .right: return L10n.t("右键", "Right Click")
        case .middle: return L10n.t("中键", "Middle Click")
        case .clicks: return L10n.t("点击合计", "Total clicks")
        case .notches: return L10n.t("滚轮格数", "Scroll Notches")
        case .continuousScroll: return L10n.t("连续滚动", "Continuous Scroll")
        case .active: return L10n.t("活跃分钟", "Active Min")
        }
    }

    var unit: String {
        switch self {
        case .distance, .scroll: L10n.t("米", "m")
        case .notches: L10n.t("格", "notches")
        case .continuousScroll: L10n.t("点", "pt")
        case .active: L10n.t("分钟", "min")
        default: L10n.t("次", "")
        }
    }

    var helpText: String? {
        switch self {
        case .distance:
            return L10n.t("屏幕上的光标移动距离按显示器尺寸换算，旧记录按当前主屏幕估算。",
                          "On-screen cursor distance is scaled by display DPI; older entries use main display.")
        case .scroll:
            return L10n.t("基于滚轮与触控滚动量按参考尺寸估算的距离。",
                          "Estimated scroll distance scaled from wheel and continuous scroll points.")
        case .notches:
            return L10n.t("普通鼠标滚轮格数（不含连续滚动输入）。",
                          "Mouse wheel notches (excluding continuous scroll input).")
        case .continuousScroll:
            return L10n.t("触控板等连续滚动输入的累计点数；旧记录未单独记录时显示为暂无。",
                          "Accumulated continuous scroll points (such as trackpad input); older records without this field show no data.")
        default:
            return nil
        }
    }

    func formatted(_ value: Double?) -> String {
        guard let value, value.isFinite else { return L10n.t("暂无记录", "No data") }
        if self == .distance || self == .scroll { return CursorDistance.formatted(meters: value) }
        if self == .continuousScroll {
            let digits = abs(value) > 0 && abs(value) < 10 ? 2 : 1
            let num = value.formatted(.number.precision(.fractionLength(0...digits)))
            return unit.isEmpty ? num : "\(num) \(unit)"
        }
        let num = value.formatted(.number.precision(.fractionLength(0)))
        return unit.isEmpty ? num : "\(num) \(unit)"
    }
}

struct HistoryDay {
    let record: DailyActivity
    let estimatedMetersPerPoint: Double

    func value(_ metric: HistoryMetric) -> Double? {
        switch metric {
        case .presses: return Double(record.presses)
        case .distance: return record.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint)
        case .scroll: return record.scroll.map(\.totalMeters)
        case .shortcuts:
            return record.shortcutKeysObserved != nil || !record.shortcuts.isEmpty ? Double(record.shortcutTotal) : nil
        case .left: return record.mouseClicks.map { Double($0.left) }
        case .right: return record.mouseClicks.map { Double($0.right) }
        case .middle: return record.mouseClicks?.middle.map(Double.init)
        case .clicks: return record.mouseClicks.map { Double($0.totalCount) }
        case .notches: return record.scroll.map { Double($0.notches) }
        case .continuousScroll: return record.scroll?.continuousPoints
        case .active: return record.rhythm.map { Double(RhythmDay($0).total.activeMinutes) }
        }
    }
}

struct HistoryTimeline {
    let first: String
    let today: String
    let dates: [String]

    init(today: String, firstRecorded: String?, range: Int, selected: String) {
        self.today = today
        if range == 0 {
            first = min(firstRecorded ?? today, today)
        } else {
            first = Self.shift(today, by: 1 - range)
        }
        let first = self.first
        let reference = min(max(selected, first), today)
        let daysBack = RankDay.calendar.dateComponents(
            [.day], from: RankDay.date(reference) ?? .now, to: RankDay.date(today) ?? .now
        ).day ?? 0
        let pageEnd = range == 0 ? Self.shift(today, by: -(max(0, daysBack) / 30) * 30) : today
        dates = RankDay.recent(from: RankDay.date(pageEnd) ?? .now).prefix(range == 7 ? 7 : 30)
            .filter { $0 >= first }.reversed()
    }

    static func shift(_ day: String, by days: Int) -> String {
        guard let date = RankDay.date(day), let next = RankDay.calendar.date(byAdding: .day, value: days, to: date)
        else { return day }
        return RankDay.key(next)
    }

    static func label(_ day: String, relativeTo today: String, withWeekday: Bool = false) -> String {
        let monthDay = RankDay.label(day)
        let date = day.prefix(4) == today.prefix(4) ? monthDay : L10n.t("\(day.prefix(4))年\(monthDay)", "\(day.prefix(4)) \(monthDay)")
        guard withWeekday, let parsed = RankDay.date(day) else { return date }
        let weekdays = L10n.isEnglish
            ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
            : ["周日", "周一", "周二", "周三", "周四", "周五", "周六"]
        return "\(date) \(weekdays[RankDay.calendar.component(.weekday, from: parsed) - 1])"
    }
}

// Kept only for a visible navigation chain. The workspace drops the session
// when leaving history, closing the window, locking or using emergency hide.
final class HistorySession: ObservableObject {
    @Published var metric = HistoryMetric.presses
    @Published var detail = HistoryView.Detail.keys
    @Published var selectedDay = RankDay.key()
    @Published var range = 30
    @Published var keysExpanded = false
    @Published var journal = false
    @Published var selection = JournalSelection()
    let trendPosition = HistoryScrollPosition()
    var recordedTrend = false
}

struct HistoryView: View {
    enum Detail: String, CaseIterable, Identifiable {
        case keys = "常用按键", heatmap = "键盘热力图", shortcuts = "快捷键", rhythm = "使用节奏", tags = "标签"
        var id: Self { self }
        var displayName: String {
            switch self {
            case .keys: return L10n.t("常用按键", "Top Keys")
            case .heatmap: return L10n.t("键盘热力图", "Heatmap")
            case .shortcuts: return L10n.t("快捷键", "Shortcuts")
            case .rhythm: return L10n.t("使用节奏", "Rhythm")
            case .tags: return L10n.t("标签", "Tags")
            }
        }
    }

    @ObservedObject var activity: ActivityStore
    var controller: AppController? = nil
    var theme: AppTheme = .ocean
    @ObservedObject var session = HistorySession()
    private var metric: HistoryMetric { session.metric }
    private var detail: Detail { session.detail }
    private var selectedDay: String {
        get { session.selectedDay }
        nonmutating set { session.selectedDay = newValue }
    }
    private var range: Int { session.range }
    private var keysExpanded: Bool { session.keysExpanded }
    @Environment(\.colorScheme) private var colorScheme

    private var timeline: HistoryTimeline {
        HistoryTimeline(today: activity.today, firstRecorded: activity.days.keys.filter { $0 <= activity.today }.min(),
                        range: range, selected: selectedDay)
    }

    var body: some View {
        VStack(spacing:0) {
            HStack {
                Picker(L10n.t("历史视图","History view"), selection:Binding(get:{ session.journal }, set:{ journal in
                    if journal { openJournal(detail:false) }
                    else { session.journal = false }
                })) {
                    Text(L10n.t("趋势","Trends")).tag(false)
                    Text(L10n.t("手账","Journal")).tag(true)
                }.labelsHidden().pickerStyle(.segmented).fixedSize()
                if session.journal {
                    Label(L10n.t("手账 · 仅本机 · 北京时间","Journal · This device · Beijing time"),systemImage:"desktopcomputer")
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
            }.padding(.horizontal,18).padding(.top,10)
            if session.journal {
                JournalView(activity:activity, controller:controller, theme:theme, selection:$session.selection)
            } else { trend }
        }
    }

    private func openJournal(detail: Bool) {
        let today = RankDay.key()
        let day = HistorySafety.validDay(selectedDay) && selectedDay <= today ? selectedDay : today
        session.selection = JournalSelection(day:day, following:day == today && !detail, detail:detail)
        session.journal = true
    }

    private var trend: some View {
        let timeline = timeline
        return ScrollView {
            VStack(alignment: .leading, spacing: 15) {
                header(timeline)
                ContributionCalendarView(days: activity.days, today: activity.today,
                                         estimatedMetersPerPoint: activity.estimatedMetersPerPoint,
                                         selectedDay: $session.selectedDay,
                                         theme: theme)
                Divider()
                overview(timeline)
                Divider()
                HistoryTrend(dates: timeline.dates, today: timeline.today, days: activity.days,
                             estimatedMetersPerPoint: activity.estimatedMetersPerPoint,
                             accentColor: theme.primary,
                             metric: $session.metric, selectedDay: $session.selectedDay)
                if range == 0 {
                    paging(timeline)
                }
                Divider()
                dayDetail(timeline)
            }
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(HistoryScrollKeeper(position:session.trendPosition))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .onChange(of: timeline.first) { first in
            if selectedDay < first { selectedDay = activity.today }
        }
        .onChange(of: activity.today) { previous in
            if selectedDay == previous || selectedDay > activity.today { selectedDay = activity.today }
        }
        .onAppear {
            if !session.recordedTrend { session.recordedTrend = true; recordView(metric) }
        }
        .onChange(of: metric, perform: recordView)
    }

    private func recordView(_ metric: HistoryMetric) {
        switch metric {
        case .presses: MedalActions.view("keys", day: activity.today)
        case .clicks, .left, .right, .middle: MedalActions.view("clicks", day: activity.today)
        case .scroll, .notches, .continuousScroll: MedalActions.view("scroll", day: activity.today)
        default: break
        }
    }

    private func header(_ timeline: HistoryTimeline) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 3) {
                Text(L10n.t("历史统计", "History")).font(.title2.bold())
                Text("\(HistoryTimeline.label(timeline.first, relativeTo: timeline.today))–\(RankDay.label(timeline.today))")
                    .font(.caption).foregroundStyle(.secondary)
            }
            Spacer()
            if let controller {
                Button { controller.open(.report) } label: { Label(L10n.t("个人报告", "Report"), systemImage: "chart.bar.doc.horizontal") }
                Button { controller.open(.atlas) } label: { Label(L10n.t("图鉴", "Atlas"), systemImage: "trophy") }
            }
            Picker(L10n.t("范围", "Range"), selection: $session.range) {
                Text(L10n.t("最近 7 天", "Last 7 Days")).tag(7)
                Text(L10n.t("最近 30 天", "Last 30 Days")).tag(30)
                Text(L10n.t("全部记录", "All Time")).tag(0)
            }
            .fixedSize()
        }
    }

    private func overview(_ timeline: HistoryTimeline) -> some View {
        let days = activity.days.compactMap { key, record -> HistoryDay? in
            guard key >= timeline.first, key <= timeline.today else { return nil }
            return HistoryDay(record: record, estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        }
        func total(_ metric: HistoryMetric) -> (value: Double?, count: Int) {
            let values = days.compactMap { $0.value(metric) }
            return (values.isEmpty ? nil : values.reduce(0, +), values.count)
        }
        let presses = total(.presses)
        let distance = total(.distance)
        let shortcuts = total(.shortcuts)
        let active = total(.active)
        let left = total(.left)
        let right = total(.right)
        let middle = total(.middle)
        let clicks = left.value.flatMap { lhs in right.value.map { lhs + $0 + (middle.value ?? 0) } }
        let timingCoverage = shortcuts.count < days.count || active.count < days.count
            ? L10n.t("\n快捷键 \(shortcuts.count) 天 · 活跃 \(active.count) 天",
                     "\nShortcuts \(shortcuts.count)d · Active \(active.count)d") : ""
        let clickCoverage = left.count < days.count
            ? L10n.t("\n\(left.count) 天有点击数据", "\n\(left.count)d with click data") : ""
        let middleSuffix = (middle.value ?? 0) > 0
            ? L10n.t(" · 中 \(Int(middle.value ?? 0).formatted())", " · M \(Int(middle.value ?? 0).formatted())") : ""
        let previousRange: (presses: Double?, meters: Double?) = {
            guard range == 7 || range == 30 else { return (nil, nil) }
            let prevLast = HistoryTimeline.shift(timeline.first, by: -1)
            let prevFirst = HistoryTimeline.shift(timeline.first, by: -range)
            let prevDays = activity.days.compactMap { key, record -> HistoryDay? in
                guard key >= prevFirst, key <= prevLast else { return nil }
                return HistoryDay(record: record, estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
            }
            guard !prevDays.isEmpty else { return (nil, nil) }
            let prevP = prevDays.compactMap { $0.value(.presses) }.reduce(0, +)
            let prevM = prevDays.compactMap { $0.value(.distance) }.reduce(0, +)
            return (prevP > 0 ? prevP : nil, prevM > 0 ? prevM : nil)
        }()
        func deltaSuffix(current: Double?, previous: Double?) -> String {
            guard let current, let previous, previous > 0 else { return "" }
            let pct = Int((((current - previous) / previous) * 100).rounded())
            return L10n.t("\n较上周期 \(pct > 0 ? "+" : "")\(pct)%", "\nVs prev \(pct > 0 ? "+" : "")\(pct)%")
        }
        return VStack(alignment: .leading, spacing: 7) {
            Text(L10n.t("区间概览 · \(days.count.formatted()) 天有记录",
                        "Range Overview · \(days.count.formatted()) Active Days")).font(.subheadline.weight(.semibold))
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 4), spacing: 8) {
                summary(L10n.t("按键次数", "Keystrokes"), symbol: "keyboard", value: HistoryMetric.presses.formatted(presses.value),
                        note: presses.value.map {
                            L10n.t("日均 \(HistoryMetric.presses.formatted($0 / Double(presses.count)))",
                                   "Avg \(HistoryMetric.presses.formatted($0 / Double(presses.count)))/d") + deltaSuffix(current: presses.value, previous: previousRange.presses)
                        })
                summary(L10n.t("光标移动", "Cursor Distance"), symbol: "cursorarrow", value: HistoryMetric.distance.formatted(distance.value),
                        note: distance.value.map {
                            L10n.t("日均 \(HistoryMetric.distance.formatted($0 / Double(distance.count)))",
                                   "Avg \(HistoryMetric.distance.formatted($0 / Double(distance.count)))/d") + deltaSuffix(current: distance.value, previous: previousRange.meters)
                        })
                    .help(L10n.t("屏幕上的光标移动距离按显示器尺寸换算，旧记录按当前主屏幕估算。",
                                 "On-screen cursor distance is scaled by display DPI; older entries use main display."))
                summary(L10n.t("快捷键", "Shortcuts"), symbol: "command", value: HistoryMetric.shortcuts.formatted(shortcuts.value),
                        note: L10n.t("活跃 \(HistoryMetric.active.formatted(active.value))",
                                     "Active \(HistoryMetric.active.formatted(active.value))") + timingCoverage)
                summary(L10n.t("鼠标点击", "Mouse Clicks"), symbol: "computermouse", value: HistoryMetric.left.formatted(clicks),
                        note: left.value.map {
                            L10n.t("左 \($0.formatted()) · 右 \(right.value?.formatted() ?? "—")",
                                   "L \($0.formatted()) · R \(right.value?.formatted() ?? "—")") + middleSuffix + clickCoverage
                        })
            }
            let fun = FunMetrics(days: days.map(\.record), estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
            let notes = [fun.trackLapsText, fun.fingerWeightText, fun.scrollHeightText, fun.backspaceSummary, fun.copyPasteSummary].compactMap { $0 }
            if !notes.isEmpty {
                Text(notes.joined(separator: "  ·  "))
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(.secondary)
            }
        }
    }

    private func summary(_ title: String, symbol: String, value: String, note: String?) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Label(title, systemImage: symbol).font(.caption).foregroundStyle(.secondary)
            Text(value).font(.title3.weight(.semibold)).monospacedDigit()
                .lineLimit(1).minimumScaleFactor(0.65)
            Text(note ?? " ").font(.caption2).foregroundStyle(.secondary)
                .lineLimit(2, reservesSpace: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(Color.primary.opacity(0.055), in: RoundedRectangle(cornerRadius: 9))
        .accessibilityElement(children: .combine)
    }

    private func paging(_ timeline: HistoryTimeline) -> some View {
        let first = timeline.dates.first ?? selectedDay
        let last = timeline.dates.last ?? selectedDay
        return HStack {
            Button(L10n.t("较早日期", "Earlier")) { selectedDay = HistoryTimeline.shift(first, by: -1) }
                .disabled(first <= timeline.first)
            Text("\(HistoryTimeline.label(first, relativeTo: timeline.today))–\(HistoryTimeline.label(last, relativeTo: timeline.today))")
                .foregroundStyle(.secondary)
            Button(L10n.t("较近日期", "Later")) { selectedDay = HistoryTimeline.shift(last, by: 1) }
                .disabled(last >= timeline.today)
            Spacer()
        }
        .font(.caption)
    }

    private func dayDetail(_ timeline: HistoryTimeline) -> some View {
        let day = activity.days[selectedDay].map {
            HistoryDay(record: $0, estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        }
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 3) {
                    Text(L10n.t("单日明细", "Daily Breakdown")).font(.headline)
                    let label = HistoryTimeline.label(selectedDay, relativeTo: timeline.today, withWeekday: true)
                    Text(selectedDay == timeline.today ? L10n.t("\(label) · 今天 · 持续更新", "\(label) · Today · Live") : label)
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                Button(L10n.t("看这天的手账","Open day in journal")) { openJournal(detail:true) }
                Button(L10n.t("前一天", "Prev")) { selectedDay = HistoryTimeline.shift(selectedDay, by: -1) }
                    .disabled(selectedDay <= timeline.first)
                Button(L10n.t("后一天", "Next")) { selectedDay = HistoryTimeline.shift(selectedDay, by: 1) }
                    .disabled(selectedDay >= timeline.today)
                datePicker(timeline)
            }
            if let day {
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), alignment: .leading), count: 3), spacing: 6) {
                    ForEach(HistoryMetric.allCases) { metric in
                        HStack(spacing: 5) {
                            Text(metric.displayName).foregroundStyle(.secondary)
                            Text(metric.formatted(day.value(metric))).fontWeight(.medium).monospacedDigit()
                        }
                        .font(.caption)
                        .help(metric.helpText ?? "")
                        .accessibilityElement(children: .combine)
                    }
                }
            }
            Picker(L10n.t("明细类别", "Detail Tab"), selection: $session.detail) {
                ForEach(Detail.allCases) { option in Text(option.displayName).tag(option) }
            }
            .labelsHidden()
            .pickerStyle(.segmented)
            .frame(maxWidth: 420, alignment: .leading)

            if let day {
                detailContent(day.record)
            } else {
                Text(L10n.t("当天暂无统计记录", "No data recorded for this day")).foregroundStyle(.secondary)
            }
        }
    }

    @ViewBuilder
    private func datePicker(_ timeline: HistoryTimeline) -> some View {
        if let first = RankDay.date(timeline.first), let last = RankDay.date(timeline.today) {
            DatePicker("跳转日期", selection: Binding(
                get: { RankDay.date(selectedDay) ?? last },
                set: { selectedDay = RankDay.key($0) }
            ), in: first...last, displayedComponents: .date)
            .labelsHidden()
            .fixedSize()
            .environment(\.timeZone, RankDay.zone)
            .environment(\.calendar, RankDay.calendar)
        }
    }

    @ViewBuilder
    private func detailContent(_ record: DailyActivity) -> some View {
        switch detail {
        case .keys:
            let keys = record.topKeys
            if keys.isEmpty {
                Text(L10n.t("当天暂无按键数据", "No keystroke data for this day")).foregroundStyle(.secondary)
            } else {
                KeyFrequencyRows(keys: keys, totalPresses: record.presses, limit: keysExpanded ? nil : 3, accentColor: theme.primary)
                if keys.count > 3 {
                    Button {
                        session.keysExpanded.toggle()
                    } label: {
                        Label(keysExpanded
                              ? L10n.t("收起其他常用按键", "Collapse other keys")
                              : L10n.t("查看其余 \(keys.count - 3) 个常用按键", "Show \(keys.count - 3) more keys"),
                              systemImage: keysExpanded ? "chevron.up" : "chevron.down")
                    }
                    .accessibilityValue(keysExpanded ? "Expanded" : "Collapsed")
                }
            }
        case .heatmap:
            if record.keys.isEmpty {
                Text(L10n.t("当天暂无按键数据", "No keystroke data for this day")).foregroundStyle(.secondary)
            } else {
                KeyboardHeatmapView(keys: record.keys, theme: theme)
            }
        case .shortcuts:
            let report = ShortcutReport(record.shortcuts)
            if report.uses.isEmpty {
                Text(L10n.t("当天暂无快捷键记录", "No shortcuts recorded for this day")).foregroundStyle(.secondary)
            } else {
                ShortcutRows(uses: report.uses, total: record.shortcutTotal)
            }
        case .rhythm:
            if let slots = record.rhythm, !slots.isEmpty {
                let hours = RhythmDay(slots).hourly
                peakHour(L10n.t("按键最多的一小时", "Busiest Hour (Keys)"), metric: .presses, hours: hours) { Double($0.presses) }
                peakHour(L10n.t("光标移动最多的一小时", "Busiest Hour (Cursor)"), metric: .distance, hours: hours) { $0.meters }
                peakHour(L10n.t("最活跃的一小时", "Most Active Hour"), metric: .active, hours: hours) { Double($0.activeMinutes) }
            } else {
                Text(L10n.t("当天暂无分时记录", "No hourly data for this day")).foregroundStyle(.secondary)
            }
        case .tags:
            DayTagPanel(title: L10n.t("当天特色", "Day Profile"), report: activity.tags(for: selectedDay), theme: activity.tagTheme, showAll: true, accent: theme.primary)
        }
    }

    private func peakHour(_ title: String, metric: HistoryMetric, hours: [RhythmBucket],
                          value: (RhythmBucket) -> Double) -> some View {
        let values = hours.map(value)
        let maximum = values.max() ?? 0
        let hour = values.firstIndex(of: maximum) ?? 0
        let start = RhythmDay.timeLabel(hour * RhythmDay.slotsPerHour)
        let end = RhythmDay.timeLabel((hour + 1) * RhythmDay.slotsPerHour)
        return LabeledContent(title, value: maximum > 0 ? "\(start)–\(end) · \(metric.formatted(maximum))" : L10n.t("暂无记录", "No data"))
            .font(.callout)
    }
}

private struct HistoryTrend: View {
    let dates: [String]
    let today: String
    let days: [String: DailyActivity]
    let estimatedMetersPerPoint: Double
    var accentColor: Color = .rankBlue
    @Binding var metric: HistoryMetric
    @Binding var selectedDay: String
    @State private var hoveredDay: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 12) {
                Text(L10n.t("每日趋势", "Daily Trend")).font(.headline)
                Spacer(minLength: 8)
                ViewThatFits(in: .horizontal) {
                    metricPicker
                        .pickerStyle(.segmented)
                        .fixedSize()

                    metricPicker
                        .pickerStyle(.menu)
                        .fixedSize()
                }
            }
            HStack(alignment: .top, spacing: 14) {
                chart
                readout.frame(width: 172, alignment: .leading)
            }
        }
        .onChange(of: dates) { _ in hoveredDay = nil }
        .onChange(of: metric) { _ in hoveredDay = nil }
    }

    private var metricPicker: some View {
        Picker(L10n.t("趋势指标", "Trend Metric"), selection: $metric) {
            ForEach(HistoryMetric.allCases) { option in Text(option.displayName).tag(option) }
        }
        .labelsHidden()
    }

    private func day(_ key: String) -> HistoryDay? {
        days[key].map { HistoryDay(record: $0, estimatedMetersPerPoint: estimatedMetersPerPoint) }
    }

    private var chart: some View {
        let values = dates.map { day($0)?.value(metric) }
        let maximum = values.compactMap { $0 }.max() ?? 0
        let step = pow(10, floor(log10(maximum > 0 ? maximum : 1))) / 2
        let axisMax = maximum > 0 ? ceil(maximum / step) * step : 0
        let axisDigits = axisMax >= 10 ? 0 : (axisMax > 0 && axisMax < 0.01 ? 3 : 2)
        let axisFormat = FloatingPointFormatStyle<Double>.number.precision(.fractionLength(0...axisDigits))
        return VStack(alignment: .leading, spacing: 5) {
            Text(metric.unit.isEmpty ? metric.displayName : "\(metric.displayName) (\(metric.unit))").font(.caption).foregroundStyle(.secondary)
            HStack(alignment: .center, spacing: 8) {
                VStack(alignment: .trailing) {
                    if axisMax > 0 {
                        Text(axisMax.formatted(axisFormat))
                        Spacer(minLength: 0)
                        Text((axisMax / 2).formatted(axisFormat))
                        Spacer(minLength: 0)
                    } else {
                        Spacer(minLength: 0)
                    }
                    Text("0")
                }
                .frame(width: 48, height: 132, alignment: .trailing)
                .accessibilityHidden(true)
                GeometryReader { geometry in
                    let columnWidth = geometry.size.width / CGFloat(max(dates.count, 1))
                    HStack(alignment: .bottom, spacing: 0) {
                        ForEach(dates.indices, id: \.self) { index in
                            let key = dates[index]
                            let value = values[index]
                            bar(key, value: value, ceiling: axisMax, width: columnWidth, height: geometry.size.height)
                        }
                    }
                    .background {
                        VStack {
                            if axisMax > 0 {
                                Divider()
                                Spacer(minLength: 0)
                                Divider()
                                Spacer(minLength: 0)
                            }
                            Divider()
                        }
                    }
                    .onContinuousHover { phase in
                        switch phase {
                        case let .active(point):
                            if columnWidth > 0, !dates.isEmpty {
                                let index = min(max(Int(point.x / columnWidth), 0), dates.count - 1)
                                if hoveredDay != dates[index] { hoveredDay = dates[index] }
                            }
                        case .ended: hoveredDay = nil
                        }
                    }
                    .overlay(alignment: .topLeading) {
                        if let hoveredDay, let index = dates.firstIndex(of: hoveredDay) {
                            let width = min(200, geometry.size.width)
                            Text("\(HistoryTimeline.label(hoveredDay, relativeTo: today)) · \(metric.formatted(values[index]))")
                                .font(.caption.weight(.semibold)).monospacedDigit()
                                .foregroundStyle(.primary)
                                .lineLimit(1).minimumScaleFactor(0.75)
                                .padding(.horizontal, 8).padding(.vertical, 5)
                                .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 6))
                                .frame(width: width)
                                .offset(x: min(max((CGFloat(index) + 0.5) * columnWidth - width / 2, 0),
                                               geometry.size.width - width), y: 3)
                                .allowsHitTesting(false)
                                .accessibilityHidden(true)
                        }
                    }
                }
                .frame(height: 120)
            }
            HStack {
                if let first = dates.first {
                    Text(HistoryTimeline.label(first, relativeTo: today))
                    Spacer()
                    if dates.count >= 7 {
                        Text(HistoryTimeline.label(dates[dates.count / 2], relativeTo: today))
                        Spacer()
                    }
                    if let last = dates.last, last != first { Text(HistoryTimeline.label(last, relativeTo: today)) }
                }
            }
            .padding(.leading, 56)
        }
        .font(.caption)
        .foregroundStyle(.secondary)
        .frame(maxWidth: .infinity)
    }

    private func bar(_ key: String, value: Double?, ceiling: Double, width: CGFloat, height: CGFloat) -> some View {
        let selected = key == selectedDay
        let hovered = key == hoveredDay
        let color = value == nil ? Color.secondary.opacity(0.35)
            : accentColor.opacity(selected || hovered ? 1 : 0.54)
        let amount = ceiling > 0 ? CGFloat((value ?? 0) / ceiling) : 0
        return Button {
            selectedDay = key
        } label: {
            RoundedRectangle(cornerRadius: 3)
                .fill(color)
                .frame(width: max(1, min(36, width * (value == nil ? 0.32 : 0.68))),
                       height: max(value == nil ? 2 : 3, height * amount))
                .frame(width: width, height: height, alignment: .bottom)
                .background(
                    accentColor.opacity(hovered ? 0.2 : selected ? 0.11 : 0),
                    in: RoundedRectangle(cornerRadius: 4)
                )
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(HistoryTimeline.label(key, relativeTo: today, withWeekday: true))，\(metric.rawValue)，\(metric.formatted(value))")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private var readout: some View {
        let key = hoveredDay ?? selectedDay
        let entry = day(key)
        return VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 3) {
                Text(HistoryTimeline.label(key, relativeTo: today, withWeekday: true))
                    .fontWeight(.semibold).lineLimit(1).minimumScaleFactor(0.75)
                Spacer(minLength: 2)
                Text(key == selectedDay ? L10n.t("已选日期", "Selected") : L10n.t("预览", "Preview"))
                    .padding(.horizontal, 4).padding(.vertical, 1)
                    .background(accentColor.opacity(0.14), in: Capsule())
            }
            if let entry {
                ForEach(HistoryMetric.allCases) { metric in
                    LabeledContent(metric.displayName, value: metric.formatted(entry.value(metric)))
                        .monospacedDigit()
                        .lineLimit(1)
                        .minimumScaleFactor(0.72)
                }
            } else {
                Text(L10n.t("当天暂无统计记录", "No data for this day")).foregroundStyle(.secondary)
            }
        }
        .font(.caption)
        .padding(9)
        .background(Color.primary.opacity(0.055), in: RoundedRectangle(cornerRadius: 8))
    }
}

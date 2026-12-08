import SwiftUI

enum HistoryMetric: String, CaseIterable, Identifiable {
    case presses = "按键次数"
    case distance = "光标距离"
    case scroll = "滚轮距离"
    case shortcuts = "快捷键"
    case left = "左键"
    case right = "右键"
    case middle = "中键"
    case active = "活跃分钟"

    var id: Self { self }

    var unit: String {
        switch self {
        case .distance, .scroll: "米"
        case .active: "分钟"
        default: "次"
        }
    }

    func formatted(_ value: Double?) -> String {
        guard let value else { return "暂无记录" }
        if self == .distance || self == .scroll { return CursorDistance.formatted(meters: value) }
        return "\(value.formatted(.number.precision(.fractionLength(0)))) \(unit)"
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
        case .middle: return record.mouseClicks.map { Double($0.middleCount) }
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
        let date = day.prefix(4) == today.prefix(4) ? monthDay : "\(day.prefix(4))年\(monthDay)"
        guard withWeekday, let parsed = RankDay.date(day) else { return date }
        let weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"]
        return "\(date) \(weekdays[RankDay.calendar.component(.weekday, from: parsed) - 1])"
    }
}

struct HistoryView: View {
    private enum Detail: String, CaseIterable, Identifiable {
        case keys = "常用按键", heatmap = "键盘热力图", shortcuts = "快捷键", rhythm = "使用节奏", tags = "标签"
        var id: Self { self }
    }

    @ObservedObject var activity: ActivityStore
    var controller: AppController? = nil
    var theme: AppTheme = .ocean
    @State private var metric = HistoryMetric.presses
    @State private var detail = Detail.keys
    @State private var selectedDay = RankDay.key()
    @State private var range = 30
    @State private var keysExpanded = false
    @Environment(\.colorScheme) private var colorScheme

    private var timeline: HistoryTimeline {
        HistoryTimeline(today: activity.today, firstRecorded: activity.days.keys.filter { $0 <= activity.today }.min(),
                        range: range, selected: selectedDay)
    }

    var body: some View {
        let timeline = timeline
        ScrollView {
            VStack(alignment: .leading, spacing: 15) {
                header(timeline)
                ContributionCalendarView(days: activity.days, today: activity.today,
                                         estimatedMetersPerPoint: activity.estimatedMetersPerPoint,
                                         selectedDay: $selectedDay,
                                         theme: theme)
                Divider()
                overview(timeline)
                Divider()
                HistoryTrend(dates: timeline.dates, today: timeline.today, days: activity.days,
                             estimatedMetersPerPoint: activity.estimatedMetersPerPoint,
                             accentColor: theme.primary,
                             metric: $metric, selectedDay: $selectedDay)
                if range == 0 {
                    paging(timeline)
                }
                Divider()
                dayDetail(timeline)
            }
            .padding(20)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .onChange(of: timeline.first) { first in
            if selectedDay < first { selectedDay = activity.today }
        }
        .onChange(of: activity.today) { previous in
            if selectedDay == previous || selectedDay > activity.today { selectedDay = activity.today }
        }
    }

    private func header(_ timeline: HistoryTimeline) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 3) {
                Text("历史统计").font(.title2.bold())
                Text("\(HistoryTimeline.label(timeline.first, relativeTo: timeline.today))–\(RankDay.label(timeline.today))")
                    .font(.caption).foregroundStyle(.secondary)
            }
            Spacer()
            if let controller {
                Button { controller.open(.report) } label: { Label("个人报告", systemImage: "chart.bar.doc.horizontal") }
                Button { controller.open(.atlas) } label: { Label("图鉴", systemImage: "trophy") }
            }
            Picker("范围", selection: $range) {
                Text("最近 7 天").tag(7)
                Text("最近 30 天").tag(30)
                Text("全部记录").tag(0)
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
            ? "\n快捷键 \(shortcuts.count) 天 · 活跃 \(active.count) 天" : ""
        let clickCoverage = left.count < days.count ? "\n\(left.count) 天有点击数据" : ""
        let middleSuffix = (middle.value ?? 0) > 0 ? " · 中 \(Int(middle.value ?? 0).formatted())" : ""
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
            return "\n较上周期 \(pct > 0 ? "+" : "")\(pct)%"
        }
        return VStack(alignment: .leading, spacing: 7) {
            Text("区间概览 · \(days.count.formatted()) 天有记录").font(.subheadline.weight(.semibold))
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 4), spacing: 8) {
                summary("按键次数", symbol: "keyboard", value: HistoryMetric.presses.formatted(presses.value),
                        note: presses.value.map {
                            "日均 \(HistoryMetric.presses.formatted($0 / Double(presses.count)))\(deltaSuffix(current: presses.value, previous: previousRange.presses))"
                        })
                summary("光标移动", symbol: "cursorarrow", value: HistoryMetric.distance.formatted(distance.value),
                        note: distance.value.map {
                            "日均 \(HistoryMetric.distance.formatted($0 / Double(distance.count)))\(deltaSuffix(current: distance.value, previous: previousRange.meters))"
                        })
                    .help("光标距离按显示器尺寸换算，旧记录按当前主屏幕估算。")
                summary("快捷键", symbol: "command", value: HistoryMetric.shortcuts.formatted(shortcuts.value),
                        note: "活跃 \(HistoryMetric.active.formatted(active.value))\(timingCoverage)")
                summary("鼠标点击", symbol: "computermouse", value: HistoryMetric.left.formatted(clicks),
                        note: left.value.map { "左 \($0.formatted()) · 右 \(right.value?.formatted() ?? "—")\(middleSuffix)\(clickCoverage)" })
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
            Button("较早日期") { selectedDay = HistoryTimeline.shift(first, by: -1) }
                .disabled(first <= timeline.first)
            Text("\(HistoryTimeline.label(first, relativeTo: timeline.today))–\(HistoryTimeline.label(last, relativeTo: timeline.today))")
                .foregroundStyle(.secondary)
            Button("较近日期") { selectedDay = HistoryTimeline.shift(last, by: 1) }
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
                    Text("单日明细").font(.headline)
                    let label = HistoryTimeline.label(selectedDay, relativeTo: timeline.today, withWeekday: true)
                    Text(selectedDay == timeline.today ? "\(label) · 今天 · 持续更新" : label)
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                Button("前一天") { selectedDay = HistoryTimeline.shift(selectedDay, by: -1) }
                    .disabled(selectedDay <= timeline.first)
                Button("后一天") { selectedDay = HistoryTimeline.shift(selectedDay, by: 1) }
                    .disabled(selectedDay >= timeline.today)
                datePicker(timeline)
            }
            if let day {
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), alignment: .leading), count: 3), spacing: 6) {
                    ForEach(HistoryMetric.allCases) { metric in
                        HStack(spacing: 5) {
                            Text(metric.rawValue).foregroundStyle(.secondary)
                            Text(metric.formatted(day.value(metric))).fontWeight(.medium).monospacedDigit()
                        }
                        .font(.caption)
                        .accessibilityElement(children: .combine)
                    }
                }
            }
            Picker("明细类别", selection: $detail) {
                ForEach(Detail.allCases) { option in Text(option.rawValue).tag(option) }
            }
            .labelsHidden()
            .pickerStyle(.segmented)
            .frame(maxWidth: 420, alignment: .leading)

            if let day {
                detailContent(day.record)
            } else {
                Text("当天暂无统计记录").foregroundStyle(.secondary)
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
                Text("当天暂无按键数据").foregroundStyle(.secondary)
            } else {
                KeyFrequencyRows(keys: keys, totalPresses: record.presses, limit: keysExpanded ? nil : 3, accentColor: theme.primary)
                if keys.count > 3 {
                    Button {
                        keysExpanded.toggle()
                    } label: {
                        Label(keysExpanded ? "收起其他常用按键" : "查看其余 \(keys.count - 3) 个常用按键",
                              systemImage: keysExpanded ? "chevron.up" : "chevron.down")
                    }
                    .accessibilityValue(keysExpanded ? "已展开" : "已收起")
                }
            }
        case .heatmap:
            if record.keys.isEmpty {
                Text("当天暂无按键数据").foregroundStyle(.secondary)
            } else {
                KeyboardHeatmapView(keys: record.keys, theme: theme)
            }
        case .shortcuts:
            let report = ShortcutReport(record.shortcuts)
            if report.uses.isEmpty {
                Text("当天暂无快捷键记录").foregroundStyle(.secondary)
            } else {
                ShortcutRows(uses: report.uses, total: record.shortcutTotal)
            }
        case .rhythm:
            if let slots = record.rhythm, !slots.isEmpty {
                let hours = RhythmDay(slots).hourly
                peakHour("按键最多的一小时", metric: .presses, hours: hours) { Double($0.presses) }
                peakHour("光标移动最多的一小时", metric: .distance, hours: hours) { $0.meters }
                peakHour("最活跃的一小时", metric: .active, hours: hours) { Double($0.activeMinutes) }
            } else {
                Text("当天暂无分时记录").foregroundStyle(.secondary)
            }
        case .tags:
            DayTagPanel(title: "当天特色", report: activity.tags(for: selectedDay), theme: activity.tagTheme, showAll: true, accent: theme.primary)
        }
    }

    private func peakHour(_ title: String, metric: HistoryMetric, hours: [RhythmBucket],
                          value: (RhythmBucket) -> Double) -> some View {
        let values = hours.map(value)
        let maximum = values.max() ?? 0
        let hour = values.firstIndex(of: maximum) ?? 0
        let start = RhythmDay.timeLabel(hour * RhythmDay.slotsPerHour)
        let end = RhythmDay.timeLabel((hour + 1) * RhythmDay.slotsPerHour)
        return LabeledContent(title, value: maximum > 0 ? "\(start)–\(end) · \(metric.formatted(maximum))" : "暂无记录")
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
            HStack {
                Text("每日趋势").font(.headline)
                Spacer()
                Picker("趋势指标", selection: $metric) {
                    ForEach(HistoryMetric.allCases) { option in Text(option.rawValue).tag(option) }
                }
                .labelsHidden()
                .pickerStyle(.segmented)
                .fixedSize()
            }
            HStack(alignment: .top, spacing: 14) {
                chart
                readout.frame(width: 172, alignment: .leading)
            }
        }
        .onChange(of: dates) { _ in hoveredDay = nil }
        .onChange(of: metric) { _ in hoveredDay = nil }
    }

    private func day(_ key: String) -> HistoryDay? {
        days[key].map { HistoryDay(record: $0, estimatedMetersPerPoint: estimatedMetersPerPoint) }
    }

    private var chart: some View {
        let values = dates.map { day($0)?.value(metric) }
        let maximum = values.compactMap { $0 }.max() ?? 0
        let step = pow(10, floor(log10(maximum > 0 ? maximum : 1))) / 2
        let axisMax = maximum > 0 ? ceil(maximum / step) * step : 0
        let axisDigits = axisMax >= 10 ? 0 : 2
        let axisFormat = FloatingPointFormatStyle<Double>.number.precision(.fractionLength(0...axisDigits))
        return VStack(alignment: .leading, spacing: 5) {
            Text("\(metric.rawValue)（\(metric.unit)）").font(.caption).foregroundStyle(.secondary)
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
                Text(key == selectedDay ? "已选日期" : "预览")
                    .padding(.horizontal, 4).padding(.vertical, 1)
                    .background(accentColor.opacity(0.14), in: Capsule())
            }
            if let entry {
                ForEach(HistoryMetric.allCases) { metric in
                    LabeledContent(metric.rawValue, value: metric.formatted(entry.value(metric)))
                        .monospacedDigit()
                        .lineLimit(1)
                        .minimumScaleFactor(0.72)
                }
            } else {
                Text("当天暂无统计记录").foregroundStyle(.secondary)
            }
        }
        .font(.caption)
        .padding(9)
        .background(Color.primary.opacity(0.055), in: RoundedRectangle(cornerRadius: 8))
    }
}

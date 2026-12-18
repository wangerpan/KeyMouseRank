import SwiftUI

struct RhythmBucket: Codable, Equatable {
    var presses = 0
    var meters = 0.0
    var activeMinutes = 0
    var mouseClicks: MouseClicks?

    mutating func add(presses: Int, meters: Double, click: MouseButton?, activeMinute: Bool) {
        self.presses += presses
        self.meters += meters
        if activeMinute { activeMinutes = min(RhythmDay.minutesPerSlot, activeMinutes + 1) }
        if mouseClicks == nil { mouseClicks = MouseClicks() }
        if let click { mouseClicks?.record(click) }
    }

    mutating func merge(_ bucket: Self) {
        presses += bucket.presses
        meters += bucket.meters
        activeMinutes += bucket.activeMinutes
        if let clicks = bucket.mouseClicks {
            let mergedMiddle = (mouseClicks?.middleCount ?? 0) + clicks.middleCount
            mouseClicks = MouseClicks(left: (mouseClicks?.left ?? 0) + clicks.left,
                                      right: (mouseClicks?.right ?? 0) + clicks.right,
                                      middle: mergedMiddle > 0 ? mergedMiddle : nil)
        }
    }
}

struct RhythmInsight {
    let title: String
    let detail: String
}

struct DayRhythmComparison {
    let endSlot: Int
    let activeMinutes: Int
    let referenceDays: [String]
    let pressesPerMinute: Double
    let metersPerMinute: Double
    let usualPresses: Double
    let usualMeters: Double

    var period: String {
        endSlot == RhythmDay.slotsPerDay
            ? L10n.t("全天", "Full day")
            : L10n.t("截至 \(RhythmDay.timeLabel(endSlot))", "As of \(RhythmDay.timeLabel(endSlot))")
    }
    var historyDays: Int { referenceDays.count }

    var insight: String? {
        let keyboard = usualPresses > 0 ? pressesPerMinute / usualPresses - 1 : 0
        let pointer = usualMeters > 0 ? metersPerMinute / usualMeters - 1 : 0
        let keyboardLeads = abs(keyboard) >= abs(pointer)
        let change = keyboardLeads ? keyboard : pointer
        guard abs(change) >= 0.20 else { return nil }
        let metric = keyboardLeads ? L10n.t("按键节奏", "Typing pace") : L10n.t("光标移动节奏", "Cursor pace")
        let pct = abs(change).formatted(.percent.precision(.fractionLength(0)))
        return change > 0
            ? L10n.t("\(metric)比平时同期快 \(pct)", "\(metric) \(pct) faster than usual")
            : L10n.t("\(metric)比平时同期慢 \(pct)", "\(metric) \(pct) slower than usual")
    }

    var discovery: DailyDiscovery? {
        guard let insight else { return nil }
        let number = FloatingPointFormatStyle<Double>.number.precision(.fractionLength(0...2))
        let keys = L10n.t("\(pressesPerMinute.formatted(number)) 次按键（通常 \(usualPresses.formatted(number)) 次）",
                          "\(pressesPerMinute.formatted(number)) keys/min (usual \(usualPresses.formatted(number)))")
        let cursor = L10n.t("\(metersPerMinute.formatted(number)) 米（通常 \(usualMeters.formatted(number)) 米）",
                            "\(metersPerMinute.formatted(number)) m/min (usual \(usualMeters.formatted(number)) m)")
        return DailyDiscovery(
            title: insight,
            detail: L10n.t("\(period)，每活跃分钟 \(keys) · \(cursor)。",
                           "\(period): \(keys) · \(cursor) per active min."),
            referenceDays: referenceDays
        )
    }
}

struct RhythmComparisonView: View {
    let comparison: DayRhythmComparison
    var accent: Color = .rankBlue

    var body: some View {
        let number = FloatingPointFormatStyle<Double>.number.precision(.fractionLength(0...2))
        VStack(alignment: .leading, spacing: 5) {
            Text(L10n.t("每活跃分钟 · \(comparison.period)", "Per Active Min · \(comparison.period)"))
                .font(.callout.weight(.semibold))
            Text(L10n.t("按键 \(comparison.pressesPerMinute.formatted(number)) 次 · 同期通常 \(comparison.usualPresses.formatted(number)) 次",
                        "Keys \(comparison.pressesPerMinute.formatted(number))/min · Usual \(comparison.usualPresses.formatted(number))"))
            Text(L10n.t("光标移动 \(comparison.metersPerMinute.formatted(number)) 米 · 同期通常 \(comparison.usualMeters.formatted(number)) 米",
                        "Cursor \(comparison.metersPerMinute.formatted(number)) m/min · Usual \(comparison.usualMeters.formatted(number)) m"))
            Text(L10n.t("参考 \(comparison.historyDays) 个可比记录日 · 本次比较包含 \(comparison.activeMinutes) 个活跃分钟",
                        "Compared with \(comparison.historyDays) similar days · \(comparison.activeMinutes) active min"))
                .foregroundStyle(.secondary)
        }
        .font(.caption.monospacedDigit())
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(accent.opacity(0.09), in: RoundedRectangle(cornerRadius: 8))
    }
}

struct RhythmDay {
    static let minutesPerSlot = 15
    static let slotsPerHour = 60 / minutesPerSlot
    static let slotsPerDay = 24 * slotsPerHour
    let slots: [Int: RhythmBucket]

    init(_ slots: [Int: RhythmBucket]?) {
        self.slots = slots ?? [:]
    }

    static func minuteStamp(_ date: Date) -> Int {
        Int(floor(date.timeIntervalSince1970 / 60))
    }

    static func slot(at date: Date) -> Int {
        let time = RankDay.calendar.dateComponents([.hour, .minute], from: date)
        return ((time.hour ?? 0) * 60 + (time.minute ?? 0)) / minutesPerSlot
    }

    static func timeLabel(_ slot: Int) -> String {
        let minutes = slot * minutesPerSlot
        return String(format: "%02d:%02d", minutes / 60, minutes % 60)
    }

    static func intervalLabel(_ slot: Int) -> String {
        "\(timeLabel(slot))–\(timeLabel(slot + 1))"
    }

    static func week(containing date: Date, offset: Int = 0) -> [String] {
        let calendar = RankDay.calendar
        let weekday = (calendar.component(.weekday, from: date) + 5) % 7
        return (0..<7).compactMap { index in
            calendar.date(byAdding: .day, value: 7 * offset + index - weekday, to: date).map { RankDay.key($0) }
        }
    }

    var total: RhythmBucket {
        total(before: Self.slotsPerDay)
    }

    func total(before endSlot: Int) -> RhythmBucket {
        slots.reduce(into: RhythmBucket()) { total, entry in
            if entry.key >= 0 && entry.key < endSlot { total.merge(entry.value) }
        }
    }

    var hourly: [RhythmBucket] {
        var hours = Array(repeating: RhythmBucket(), count: 24)
        for (slot, bucket) in slots where (0..<Self.slotsPerDay).contains(slot) {
            hours[slot / Self.slotsPerHour].merge(bucket)
        }
        return hours
    }

    var keyboardPeakHalf: Int? {
        guard slots.values.filter({ $0.presses > 0 }).reduce(0, { $0 + $1.activeMinutes }) >= 5 else { return nil }
        let first = slots.filter { $0.key < Self.slotsPerDay / 2 }.values.reduce(0) { $0 + $1.presses }
        let second = total.presses - first
        guard first != second else { return nil }
        return first > second ? 0 : 1
    }

    var insight: RhythmInsight? {
        guard total.activeMinutes >= 5 else { return nil }
        let keyboard = peak(using: { Double($0.presses) })
        let cursor = peak(using: \.meters)
        if let best = [keyboard, cursor].compactMap({ $0 }).max(by: { $0.share < $1.share }),
           best.share >= 0.20 {
            let name = best == keyboard ? L10n.t("按键", "Keystrokes") : L10n.t("光标移动", "Cursor")
            let half = best.slot < Self.slotsPerDay / 2 ? L10n.t("中午前", "Morning") : L10n.t("中午后", "Afternoon")
            let percent = best.share.formatted(.percent.precision(.fractionLength(0)))
            return RhythmInsight(
                title: L10n.t("\(name)高峰在\(half)", "\(name) Peaked in \(half)"),
                detail: L10n.t("\(Self.intervalLabel(best.slot)) 占今日\(name)的 \(percent)",
                               "\(Self.intervalLabel(best.slot)) accounted for \(percent) of today's \(name.lowercased())")
            )
        }
        if keyboard != nil || cursor != nil {
            return RhythmInsight(
                title: L10n.t("今天的操作分布较均匀", "Balanced Activity Across Today"),
                detail: L10n.t("活动较多的 15 分钟也只占对应每日总量的不到 20%",
                               "Even the busiest 15-min slot accounted for under 20% of today's total")
            )
        }
        return nil
    }

    private struct Peak: Equatable {
        let slot: Int
        let share: Double
    }

    private func peak(using value: (RhythmBucket) -> Double) -> Peak? {
        let sample = slots.filter { value($0.value) > 0 }
        guard sample.values.reduce(0, { $0 + $1.activeMinutes }) >= 5,
              let best = sample.max(by: { lhs, rhs in
                  let left = value(lhs.value)
                  let right = value(rhs.value)
                  return left == right ? lhs.key > rhs.key : left < right
              }) else { return nil }
        let total = sample.values.reduce(0) { $0 + value($1) }
        return Peak(slot: best.key, share: value(best.value) / total)
    }
}

struct RhythmPreview: View {
    let day: RhythmDay
    let discovery: DailyDiscovery?
    let emptyReason: String
    var embedded = false
    var primaryColor: Color = .rankBlue
    var secondaryColor: Color = .teal
    let openTimeline: () -> Void

    var body: some View {
        let content = VStack(alignment: .leading, spacing: 8) {
            HStack {
                Label(L10n.t("今日发现", "Today's Discovery"), systemImage: "waveform").font(.subheadline.weight(.semibold))
                Spacer(minLength: 8)
                Button(L10n.t("时间轴", "Timeline"), action: openTimeline).font(.caption)
            }
            if !day.slots.isEmpty {
                RhythmBars(buckets: day.hourly, primaryColor: primaryColor, secondaryColor: secondaryColor)
                    .accessibilityHidden(true)
            }
            if let discovery {
                DisclosureGroup(discovery.title) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(discovery.detail)
                        Text(discovery.referenceText)
                    }
                    .foregroundStyle(.secondary)
                    .padding(.top, 4)
                }
                .font(.caption)
            } else {
                Text(emptyReason).font(.caption).foregroundStyle(.secondary)
            }
        }
        if embedded {
            content
        } else {
            content
                .padding(10)
                .background(Color.primary.opacity(0.065), in: RoundedRectangle(cornerRadius: 8))
        }
    }
}

struct RhythmView: View {
    private enum Page: String, CaseIterable {
        case day
        case week
        var label: String {
            switch self {
            case .day: return L10n.t("今日时间轴", "Today Timeline")
            case .week: return L10n.t("本周节奏", "Weekly Rhythm")
            }
        }
    }

    private struct WeekHour: Equatable {
        let dayIndex: Int
        let hour: Int

        var interval: String {
            let start = hour * RhythmDay.slotsPerHour
            return "\(RhythmDay.timeLabel(start))–\(RhythmDay.timeLabel(start + RhythmDay.slotsPerHour))"
        }
    }

    @ObservedObject var activity: ActivityStore
    var theme: AppTheme = .ocean
    @State private var page = Page.day
    @State private var selectedSlot: Int?
    @State private var weekOffset = 0
    @State private var selectedWeekHour: WeekHour?
    @Environment(\.colorScheme) private var colorScheme

    private var today: RhythmDay { RhythmDay(activity.current.rhythm) }

    private var cardSurface: Color {
        Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Picker("节奏视图", selection: $page) {
                    ForEach(Page.allCases, id: \.self) { Text($0.label).tag($0) }
                }
                .pickerStyle(.segmented)
                .labelsHidden()
                .frame(maxWidth: 280)
                Spacer()
                Text(L10n.t("北京时间 · 有按键或光标移动的分钟计为活跃",
                            "Beijing Time · Minutes with key or cursor activity count as active"))
                    .font(.caption).foregroundStyle(.secondary)
            }
            ScrollView {
                Group {
                    if page == .day { timeline } else { week }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.trailing, 2)
            }
        }
        .padding(20)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .onChange(of: activity.today) { _ in
            selectedSlot = nil
            selectedWeekHour = nil
        }
        .onChange(of: weekOffset) { _ in selectedWeekHour = nil }
    }

    private var timeline: some View {
        let day = today
        let slots = day.slots.keys.sorted()
        let selection = Binding<Int?>(
            get: { selectedSlot ?? slots.last },
            set: { selectedSlot = $0 }
        )
        return VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    Text(L10n.t("\(RankDay.label(activity.today)) · 24 小时使用节奏",
                                "\(RankDay.label(activity.today)) · 24h Usage Rhythm")).font(.headline)
                    Spacer()
                    legend
                }
                if day.slots.isEmpty {
                    VStack(alignment: .leading, spacing: 6) {
                        Label(L10n.t("暂无分时记录", "No Interval Data Yet"), systemImage: "clock").font(.headline)
                        Text(L10n.t("开启统计后，每 15 分钟自动汇总按键次数与光标移动里程。",
                                    "When tracking is active, counts and cursor distance are bucketed every 15 minutes."))
                            .font(.callout).foregroundStyle(.secondary)
                    }
                    .padding(.vertical, 20)
                } else {
                    RhythmBars(
                        buckets: (0..<RhythmDay.slotsPerDay).map { day.slots[$0] ?? RhythmBucket() },
                        selection: selection,
                        primaryColor: theme.primary,
                        secondaryColor: theme.secondary
                    )
                    timeAxis
                    if let insight = day.insight {
                        HStack(spacing: 8) {
                            Image(systemName: "waveform.path.ecg").foregroundStyle(theme.primary)
                            Text(insight.title).font(.subheadline.weight(.semibold))
                            Text("· \(insight.detail)").font(.callout).foregroundStyle(.secondary)
                        }
                        .padding(10)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(theme.primary.opacity(0.09), in: RoundedRectangle(cornerRadius: 8))
                    } else {
                        Text(L10n.t("观察中 · 有更多活跃分钟后生成节奏发现",
                                    "Observing · More active minutes needed to surface rhythm insights"))
                            .font(.callout).foregroundStyle(.secondary)
                    }
                }
            }
            .padding(14)
            .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

            if !day.slots.isEmpty {
                HStack(alignment: .top, spacing: 14) {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack {
                            Label(L10n.t("时段明细", "Slot Detail"), systemImage: "clock").font(.headline)
                            Spacer()
                            Picker(L10n.t("时段", "Slot"), selection: selection) {
                                ForEach(slots, id: \.self) { slot in
                                    Text(RhythmDay.intervalLabel(slot)).tag(Optional(slot))
                                }
                            }
                            .labelsHidden()
                            .frame(width: 140)
                        }
                        if let slot = selection.wrappedValue, let bucket = day.slots[slot] {
                            HStack(spacing: 10) {
                                ActivityMetricCard(value: L10n.t("\(bucket.presses.formatted()) 次", "\(bucket.presses.formatted())"),
                                                   title: L10n.t("该时段按键", "Slot Presses"),
                                                   symbol: "keyboard", accent: theme.primary)
                                ActivityMetricCard(value: CursorDistance.formatted(meters: bucket.meters),
                                                   title: L10n.t("该时段光标", "Slot Distance"),
                                                   symbol: "cursorarrow", accent: theme.secondary)
                                    .help(L10n.t("屏幕上的光标移动距离", "On-screen cursor distance"))
                            }
                            Text(L10n.t("该 15 分钟内活跃 \(bucket.activeMinutes) 分钟",
                                        "Active \(bucket.activeMinutes) min in this 15-min slot"))
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        let total = day.total
                        if total.activeMinutes > 0 {
                            Divider()
                            let minutes = Double(total.activeMinutes)
                            let presses = (Double(total.presses) / minutes).formatted(.number.precision(.fractionLength(0...1)))
                            Text(L10n.t("今日每活跃分钟平均：\(presses) 次按键 · \(CursorDistance.formatted(meters: total.meters / minutes))",
                                        "Today avg/active min: \(presses) keys · \(CursorDistance.formatted(meters: total.meters / minutes))"))
                                .foregroundStyle(.secondary).font(.caption.monospacedDigit())
                        }
                    }
                    .padding(14)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                    .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                    VStack(alignment: .leading, spacing: 10) {
                        Label(L10n.t("同期历史比较", "Vs. Historical Baseline"), systemImage: "chart.line.uptrend.xyaxis").font(.headline)
                        if let comparison = activity.tags(for: activity.today).rhythm {
                            RhythmComparisonView(comparison: comparison, accent: theme.primary)
                        } else {
                            let minutes = day.total(before: RhythmDay.slot(at: .now)).activeMinutes
                            Text(minutes < 30
                                 ? L10n.t("观察中 · 今日已结束时段累计 \(minutes) 个活跃分钟，满 30 分钟后与历史同期比较。",
                                          "Observing · \(minutes) active min so far; unlocks comparison at 30 min.")
                                 : L10n.t("观察中 · 满足 30 分钟活跃的可比历史日不足 5 天。",
                                          "Observing · Fewer than 5 comparable days with 30+ active min."))
                                .font(.callout).foregroundStyle(.secondary)
                                .padding(.vertical, 12)
                        }
                    }
                    .padding(14)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                    .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
                }

                quarterDistributionCard(day: day)

                HStack(alignment: .top, spacing: 14) {
                    topSprintsCard(day: day)
                    flowBlocksCard(day: day)
                }
            }
        }
    }

    private struct DayQuarterBand: Identifiable {
        let id: String
        let title: String
        let subtitle: String
        let icon: String
        let bucket: RhythmBucket
    }

    private func quarterDistributionCard(day: RhythmDay) -> some View {
        let bands: [DayQuarterBand] = [
            DayQuarterBand(id: "morning", title: L10n.t("上午", "Morning"), subtitle: "06–12", icon: "sunrise.fill", bucket: bucketTotal(in: day, slots: 24..<48)),
            DayQuarterBand(id: "noon", title: L10n.t("午间", "Noon"), subtitle: "12–14", icon: "sun.max.fill", bucket: bucketTotal(in: day, slots: 48..<56)),
            DayQuarterBand(id: "afternoon", title: L10n.t("下午", "Afternoon"), subtitle: "14–18", icon: "sun.haze.fill", bucket: bucketTotal(in: day, slots: 56..<72)),
            DayQuarterBand(id: "evening", title: L10n.t("晚间", "Evening"), subtitle: "18–24", icon: "moon.stars.fill", bucket: bucketTotal(in: day, slots: 72..<96))
        ]
        let earlyMorning = bucketTotal(in: day, slots: 0..<24)
        let totalPresses = max(1, day.total.presses)
        let peakID = bands.filter { $0.bucket.presses > 0 }.max(by: { $0.bucket.presses < $1.bucket.presses })?.id

        return VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .firstTextBaseline) {
                Label(L10n.t("全天四大时段能量分布", "Daytime Energy Distribution"), systemImage: "sun.and.horizon").font(.headline)
                Spacer()
                if earlyMorning.presses > 0 || earlyMorning.activeMinutes > 0 {
                    Text(L10n.t("含凌晨 00–06：\(earlyMorning.presses.formatted()) 键 · 活跃 \(earlyMorning.activeMinutes) 分",
                                "00–06 Late Night: \(earlyMorning.presses.formatted()) keys · \(earlyMorning.activeMinutes)m active"))
                        .font(.caption.monospacedDigit())
                        .foregroundStyle(.secondary)
                } else {
                    Text(L10n.t("按北京时间划分时段占比", "Share by Beijing Time blocks"))
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }

            HStack(spacing: 12) {
                ForEach(bands) { band in
                    let isPeak = band.id == peakID
                    let share = day.total.presses > 0 ? Double(band.bucket.presses) / Double(totalPresses) : 0
                    let barColor = isPeak ? theme.primary : theme.secondary
                    VStack(alignment: .leading, spacing: 8) {
                        HStack(spacing: 6) {
                            Image(systemName: band.icon)
                                .font(.caption)
                                .foregroundStyle(isPeak ? theme.primary : .secondary)
                            Text("\(band.title) \(band.subtitle)")
                                .font(.callout.weight(.semibold))
                            Spacer(minLength: 4)
                            Text(share.formatted(.percent.precision(.fractionLength(0))))
                                .font(.caption.monospacedDigit().weight(.semibold))
                                .foregroundStyle(isPeak ? theme.primary : .secondary)
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background((isPeak ? theme.primary : Color.primary).opacity(isPeak ? 0.14 : 0.06), in: Capsule())
                        }

                        Text(L10n.t("\(band.bucket.presses.formatted()) 次", "\(band.bucket.presses.formatted())"))
                            .font(.title3.weight(.bold).monospacedDigit())

                        GeometryReader { proxy in
                            ZStack(alignment: .leading) {
                                Capsule()
                                    .fill(Color.primary.opacity(0.08))
                                Capsule()
                                    .fill(barColor.opacity(band.bucket.presses > 0 ? 0.88 : 0.16))
                                    .frame(width: max(4, proxy.size.width * share))
                            }
                        }
                        .frame(height: 6)

                        Text(L10n.t("活跃 \(band.bucket.activeMinutes) 分钟 · \(CursorDistance.formatted(meters: band.bucket.meters))",
                                    "\(band.bucket.activeMinutes)m active · \(CursorDistance.formatted(meters: band.bucket.meters))"))
                            .font(.caption.monospacedDigit())
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                    .padding(11)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(isPeak ? theme.primary.opacity(0.09) : Color.primary.opacity(0.03), in: RoundedRectangle(cornerRadius: 10))
                    .overlay {
                        RoundedRectangle(cornerRadius: 10)
                            .strokeBorder(isPeak ? theme.primary.opacity(0.32) : Color.primary.opacity(0.06))
                    }
                }
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private func bucketTotal(in day: RhythmDay, slots range: Range<Int>) -> RhythmBucket {
        var total = RhythmBucket()
        for slot in range {
            if let bucket = day.slots[slot] {
                total.merge(bucket)
            }
        }
        return total
    }

    private struct SprintEntry: Identifiable {
        let slot: Int
        let bucket: RhythmBucket
        var id: Int { slot }
    }

    private func topSprintsCard(day: RhythmDay) -> some View {
        let sprints = day.slots
            .filter { $0.value.presses > 0 || $0.value.activeMinutes > 0 }
            .sorted {
                if $0.value.presses != $1.value.presses { return $0.value.presses > $1.value.presses }
                if $0.value.meters != $1.value.meters { return $0.value.meters > $1.value.meters }
                return $0.key < $1.key
            }
            .prefix(3)
            .map { SprintEntry(slot: $0.key, bucket: $0.value) }

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Label(L10n.t("今日高能冲刺 Top 3", "Top 3 Sprints Today"), systemImage: "flame.fill").font(.headline)
                Spacer()
                Text(L10n.t("点击定位时段明细", "Click to inspect slot"))
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            if sprints.isEmpty {
                Text(L10n.t("今日暂无冲刺时段记录，保持输入后将自动排序最忙碌的 15 分钟。",
                            "No sprints yet; busiest 15-min slots will rank here."))
                    .font(.callout)
                    .foregroundStyle(.secondary)
                    .padding(.vertical, 14)
            } else {
                VStack(spacing: 8) {
                    ForEach(Array(sprints.enumerated()), id: \.element.id) { index, item in
                        let isSelected = selectedSlot == item.slot
                        let speed = Int(round(Double(item.bucket.presses) / Double(max(1, item.bucket.activeMinutes))))
                        Button {
                            selectedSlot = item.slot
                        } label: {
                            HStack(spacing: 10) {
                                Text("#\(index + 1)")
                                    .font(.caption.weight(.bold).monospacedDigit())
                                    .foregroundStyle(index == 0 ? .white : theme.primary)
                                    .frame(width: 26, height: 22)
                                    .background(index == 0 ? theme.primary : theme.primary.opacity(0.14), in: RoundedRectangle(cornerRadius: 6))

                                VStack(alignment: .leading, spacing: 2) {
                                    Text(RhythmDay.intervalLabel(item.slot))
                                        .font(.callout.weight(.semibold).monospacedDigit())
                                    Text(L10n.t("活跃 \(item.bucket.activeMinutes) 分钟 · 约 \(speed) 键/分",
                                                "\(item.bucket.activeMinutes)m active · ~\(speed) keys/min"))
                                        .font(.caption.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }

                                Spacer(minLength: 8)

                                VStack(alignment: .trailing, spacing: 2) {
                                    Text(L10n.t("\(item.bucket.presses.formatted()) 键", "\(item.bucket.presses.formatted()) keys"))
                                        .font(.callout.weight(.bold).monospacedDigit())
                                    Text(CursorDistance.formatted(meters: item.bucket.meters))
                                        .font(.caption.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }
                            }
                            .padding(.horizontal, 10)
                            .padding(.vertical, 8)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background((isSelected ? theme.primary : Color.primary).opacity(isSelected ? 0.14 : 0.04), in: RoundedRectangle(cornerRadius: 9))
                            .overlay {
                                RoundedRectangle(cornerRadius: 9)
                                    .strokeBorder(isSelected ? theme.primary.opacity(0.55) : Color.primary.opacity(0.06))
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private struct FlowBlock: Identifiable {
        let startSlot: Int
        let endSlot: Int
        let bucket: RhythmBucket
        let peakSlot: Int
        var id: Int { startSlot }
        var slotCount: Int { endSlot - startSlot + 1 }
    }

    private func computeFlowBlocks(from day: RhythmDay) -> [FlowBlock] {
        var blocks: [FlowBlock] = []
        var currentStart: Int?
        var currentBucket = RhythmBucket()
        var currentPeakSlot = 0
        var currentPeakPresses = -1

        for slot in 0..<RhythmDay.slotsPerDay {
            if let bucket = day.slots[slot], bucket.activeMinutes > 0 {
                if currentStart == nil {
                    currentStart = slot
                    currentBucket = RhythmBucket()
                    currentPeakSlot = slot
                    currentPeakPresses = -1
                }
                currentBucket.merge(bucket)
                if bucket.presses > currentPeakPresses {
                    currentPeakPresses = bucket.presses
                    currentPeakSlot = slot
                }
            } else if let start = currentStart {
                blocks.append(FlowBlock(startSlot: start, endSlot: slot - 1, bucket: currentBucket, peakSlot: currentPeakSlot))
                currentStart = nil
            }
        }
        if let start = currentStart {
            blocks.append(FlowBlock(startSlot: start, endSlot: RhythmDay.slotsPerDay - 1, bucket: currentBucket, peakSlot: currentPeakSlot))
        }
        return blocks
    }

    private func flowBlocksCard(day: RhythmDay) -> some View {
        let allBlocks = computeFlowBlocks(from: day)
        let peakBlockID = allBlocks.max(by: {
            if $0.bucket.activeMinutes != $1.bucket.activeMinutes { return $0.bucket.activeMinutes < $1.bucket.activeMinutes }
            return $0.bucket.presses < $1.bucket.presses
        })?.id
        let displayed = allBlocks
            .sorted {
                if $0.bucket.activeMinutes != $1.bucket.activeMinutes { return $0.bucket.activeMinutes > $1.bucket.activeMinutes }
                return $0.bucket.presses > $1.bucket.presses
            }
            .prefix(3)
            .sorted { $0.startSlot < $1.startSlot }

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Label(L10n.t("连续专注波段（Flow Blocks）", "Focus Flow Blocks"), systemImage: "waveform.path.ecg").font(.headline)
                Spacer()
                if !allBlocks.isEmpty {
                    let longest = allBlocks.map(\.bucket.activeMinutes).max() ?? 0
                    Text(L10n.t("共 \(allBlocks.count) 段 · 最长活跃 \(longest) 分钟",
                                "\(allBlocks.count) blocks · Longest \(longest)m active"))
                        .font(.caption.monospacedDigit())
                        .foregroundStyle(.secondary)
                }
            }

            if displayed.isEmpty {
                Text(L10n.t("连续产生有效输入的 15 分钟窗口会自动合并为专注波段。",
                            "Consecutive active 15-min windows merge into Flow Blocks automatically."))
                    .font(.callout)
                    .foregroundStyle(.secondary)
                    .padding(.vertical, 14)
            } else {
                VStack(spacing: 8) {
                    ForEach(displayed) { block in
                        let isPeak = block.id == peakBlockID
                        Button {
                            selectedSlot = block.peakSlot
                        } label: {
                            HStack(spacing: 10) {
                                Circle()
                                    .fill(isPeak ? theme.primary : theme.secondary)
                                    .frame(width: 8, height: 8)

                                VStack(alignment: .leading, spacing: 2) {
                                    HStack(spacing: 6) {
                                        Text("\(RhythmDay.timeLabel(block.startSlot))–\(RhythmDay.timeLabel(block.endSlot + 1))")
                                            .font(.callout.weight(.semibold).monospacedDigit())
                                        if isPeak {
                                            Text(L10n.t("最长波段", "Longest"))
                                                .font(.caption2.weight(.semibold))
                                                .foregroundStyle(theme.primary)
                                                .padding(.horizontal, 6)
                                                .padding(.vertical, 1)
                                                .background(theme.primary.opacity(0.14), in: Capsule())
                                        }
                                    }
                                    Text(L10n.t("窗口 \(block.slotCount * 15) 分钟 · 实际活跃 \(block.bucket.activeMinutes) 分钟",
                                                "Span \(block.slotCount * 15)m · \(block.bucket.activeMinutes)m active"))
                                        .font(.caption.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }

                                Spacer(minLength: 8)

                                VStack(alignment: .trailing, spacing: 2) {
                                    Text(L10n.t("\(block.bucket.presses.formatted()) 键", "\(block.bucket.presses.formatted()) keys"))
                                        .font(.callout.weight(.bold).monospacedDigit())
                                    Text(CursorDistance.formatted(meters: block.bucket.meters))
                                        .font(.caption.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }
                            }
                            .padding(.horizontal, 10)
                            .padding(.vertical, 8)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background((isPeak ? theme.primary : Color.primary).opacity(isPeak ? 0.08 : 0.04), in: RoundedRectangle(cornerRadius: 9))
                            .overlay {
                                RoundedRectangle(cornerRadius: 9)
                                    .strokeBorder(isPeak ? theme.primary.opacity(0.28) : Color.primary.opacity(0.06))
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private var legend: some View {
        HStack(spacing: 14) {
            Label(L10n.t("按键", "Keys"), systemImage: "keyboard").foregroundStyle(theme.primary)
            Label(L10n.t("光标", "Cursor"), systemImage: "cursorarrow").foregroundStyle(theme.secondary)
        }
        .font(.caption)
    }

    private var timeAxis: some View {
        HStack {
            Text("00:00")
            Spacer()
            Text("06:00")
            Spacer()
            Text("12:00")
            Spacer()
            Text("18:00")
            Spacer()
            Text("24:00")
        }
        .font(.caption2.monospacedDigit()).foregroundStyle(.secondary)
    }

    private var week: some View {
        let date = RankDay.date(activity.today) ?? .now
        let days = RhythmDay.week(containing: date, offset: weekOffset)
        let records = days.map { $0 <= activity.today ? activity.days[$0] : nil }
        let dailyTotals = records.compactMap { $0 }
        let presses = dailyTotals.reduce(0) { $0 + $1.presses }
        let meters = dailyTotals.reduce(0.0) {
            $0 + $1.cursorMeters(estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        }
        let summaries = records.map { RhythmDay($0?.rhythm) }
        let hours = summaries.map(\.hourly)
        let latestHour = hours.lastIndex { $0.contains { $0 != RhythmBucket() } }.flatMap { dayIndex in
            hours[dayIndex].lastIndex { $0 != RhythmBucket() }.map { WeekHour(dayIndex: dayIndex, hour: $0) }
        }
        let selection = selectedWeekHour ?? latestHour
        let hasEarlierWeek = activity.days.keys.contains { $0 < (days.first ?? activity.today) }
        let weekdays = L10n.isEnglish
            ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
            : ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
        return VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text(weekOffset == 0 ? L10n.t("本周节奏", "This Week's Rhythm") : L10n.t("每周节奏", "Weekly Rhythm")).font(.title2.bold())
                Text(days.map(RankDay.label).prefix(1).joined() + "–" + RankDay.label(days.last ?? activity.today))
                    .foregroundStyle(.secondary)
                Spacer()
                Button { weekOffset -= 1 } label: { Image(systemName: "chevron.left") }
                    .accessibilityLabel(L10n.t("上一周", "Previous Week")).disabled(!hasEarlierWeek)
                Button { weekOffset += 1 } label: { Image(systemName: "chevron.right") }
                    .accessibilityLabel(L10n.t("下一周", "Next Week")).disabled(weekOffset == 0)
            }
            HStack(spacing: 12) {
                ActivityMetricCard(value: L10n.t("\(presses.formatted()) 次", "\(presses.formatted())"),
                                   title: L10n.t("本周按键次数", "Weekly Presses"),
                                   symbol: "keyboard", accent: theme.primary)
                ActivityMetricCard(value: CursorDistance.formatted(meters: meters),
                                   title: L10n.t("本周光标移动", "Weekly Cursor"),
                                   symbol: "cursorarrow", accent: theme.secondary)
                    .help(L10n.t("屏幕上的光标移动距离", "On-screen cursor distance"))
            }
            .help(L10n.t("按所选周的每日统计汇总，包含已有历史记录", "Summed across the selected week including local history"))

            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text(L10n.t("7×24 小时活跃分布", "7×24 Hourly Activity")).font(.headline)
                    Spacer()
                    Text(L10n.t("颜色越深，该小时有输入的分钟越多", "Darker cells indicate more active minutes"))
                        .font(.caption).foregroundStyle(.secondary)
                }
                VStack(spacing: 7) {
                    ForEach(days.indices, id: \.self) { index in
                        HStack(spacing: 10) {
                            Text(weekdays[index]).font(.caption)
                                .foregroundStyle(days[index] > activity.today ? .tertiary : .secondary)
                                .frame(width: 33, alignment: .leading)
                            HStack(spacing: 3) {
                                ForEach(Array(hours[index].enumerated()), id: \.offset) { hour, bucket in
                                    let cell = WeekHour(dayIndex: index, hour: hour)
                                    hourCell(cell, bucket: bucket, weekday: weekdays[index], selected: cell == selection)
                                        .disabled(days[index] > activity.today)
                                }
                            }
                            .accessibilityElement(children: .contain)
                            .accessibilityLabel(weekdays[index] + " " + RankDay.label(days[index]))
                        }
                    }
                    timeAxis.padding(.leading, 43)
                }
            }
            .padding(14)
            .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

            HStack(alignment: .top, spacing: 14) {
                if let selection {
                    hourDetail(selection, bucket: hours[selection.dayIndex][selection.hour],
                               weekday: weekdays[selection.dayIndex])
                        .frame(maxWidth: .infinity)
                }

                VStack(alignment: .leading, spacing: 8) {
                    Label(L10n.t("本周作息观察", "Weekly Pattern"), systemImage: "calendar.badge.clock").font(.headline)
                    let halves = summaries.prefix(5).compactMap(\.keyboardPeakHalf)
                    let later = halves.filter { $0 == 1 }.count
                    let earlier = halves.count - later
                    if max(earlier, later) >= 3 {
                        Text(later > earlier
                             ? L10n.t("这周有 \(max(earlier, later)) 个工作日的按键主要集中在中午后。",
                                      "\(max(earlier, later)) workdays this week peaked in the afternoon.")
                             : L10n.t("这周有 \(max(earlier, later)) 个工作日的按键主要集中在中午前。",
                                      "\(max(earlier, later)) workdays this week peaked in the morning."))
                            .font(.callout.weight(.medium))
                    } else if halves.count >= 3 {
                        Text(L10n.t("这周的工作日，按键活动出现在不同的半天。",
                                    "Activity on workdays was spread across both halves of the day."))
                            .font(.callout.weight(.medium))
                    } else {
                        Text(summaries.allSatisfy { $0.slots.isEmpty }
                             ? L10n.t("这周暂无分时记录", "No hourly data recorded this week")
                             : L10n.t("多记录几天后，就能看到工作日的节奏。", "More days needed to spot a workday pattern."))
                            .font(.callout).foregroundStyle(.secondary)
                    }
                }
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
            }
        }
    }

    private func hourCell(_ cell: WeekHour, bucket: RhythmBucket, weekday: String, selected: Bool) -> some View {
        let fill = bucket.activeMinutes == 0 ? Color.primary.opacity(0.075)
            : theme.primary.opacity(0.22 + 0.78 * Double(bucket.activeMinutes) / 60)
        let shape = RoundedRectangle(cornerRadius: 2)
        let label = L10n.t("\(weekday) \(cell.interval) · \(bucket.activeMinutes) 分钟活跃",
                           "\(weekday) \(cell.interval) · \(bucket.activeMinutes)m active")
        return Button {
            selectedWeekHour = cell
        } label: {
            shape.fill(selected ? theme.highlight : fill)
                .overlay { shape.strokeBorder(Color.primary.opacity(selected ? 0.9 : 0), lineWidth: 1.5) }
                .frame(height: 18)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help(label)
        .accessibilityLabel(label)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func hourDetail(_ cell: WeekHour, bucket: RhythmBucket, weekday: String) -> some View {
        let recorded = bucket != RhythmBucket()
        return VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("\(weekday) · \(cell.interval)").font(.headline)
                Spacer()
                if !recorded {
                    Text(L10n.t("该时段暂无分时记录", "No activity in this hour")).font(.caption).foregroundStyle(.secondary)
                }
            }
            HStack(spacing: 12) {
                hourValue(recorded ? L10n.t("\(bucket.presses.formatted()) 次", "\(bucket.presses.formatted())") : "—",
                          title: L10n.t("按键次数", "Presses"))
                Divider().frame(height: 28)
                hourValue(recorded ? CursorDistance.formatted(meters: bucket.meters) : "—",
                          title: L10n.t("光标移动", "Cursor"))
                Divider().frame(height: 28)
                hourValue(recorded ? L10n.t("\(bucket.activeMinutes) 分钟", "\(bucket.activeMinutes) min") : "—",
                          title: L10n.t("活跃时间", "Active Time"))
            }
            Divider()
            MouseClickCountsRow(counts: bucket.mouseClicks)
        }
        .padding(14)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private func hourValue(_ value: String, title: String) -> some View {
        VStack(spacing: 3) {
            Text(value).font(.headline.monospacedDigit())
            Text(title).font(.caption).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }
}

private struct RhythmBars: View {
    let buckets: [RhythmBucket]
    var selection: Binding<Int?>?
    var primaryColor: Color = .rankBlue
    var secondaryColor: Color = .teal

    var body: some View {
        let peakKeys = max(1, buckets.map(\.presses).max() ?? 0)
        let peakMeters = max(Double.leastNormalMagnitude, buckets.map(\.meters).max() ?? 0)
        let height: CGFloat = selection == nil ? 13 : 45
        HStack(spacing: selection == nil ? 3 : 1) {
            ForEach(buckets.indices, id: \.self) { index in
                let bucket = buckets[index]
                let keys = Double(bucket.presses) / Double(peakKeys)
                let meters = bucket.meters / peakMeters
                let bars = VStack(spacing: 2) {
                    stripe(keys, color: primaryColor, height: height)
                    stripe(meters, color: secondaryColor, height: height)
                }
                .background(selection?.wrappedValue == index ? primaryColor.opacity(0.24) : .clear)
                .contentShape(Rectangle())
                if let selection, bucket.activeMinutes > 0 {
                    Button {
                        selection.wrappedValue = index
                    } label: {
                        bars
                    }
                    .buttonStyle(.plain)
                    .help(RhythmDay.intervalLabel(index) + L10n.t(" · \(bucket.presses) 次按键", " · \(bucket.presses) keys"))
                    .accessibilityAddTraits(selection.wrappedValue == index ? .isSelected : [])
                    .accessibilityLabel(RhythmDay.intervalLabel(index))
                } else {
                    bars.accessibilityHidden(true)
                }
            }
        }
    }

    private func stripe(_ proportion: Double, color: Color, height: CGFloat) -> some View {
        VStack {
            Spacer(minLength: 0)
            RoundedRectangle(cornerRadius: 2)
                .fill(color.opacity(proportion > 0 ? 0.86 : 0.10))
                .frame(height: max(2, height * proportion))
        }
        .frame(maxWidth: .infinity)
        .frame(height: height)
    }
}

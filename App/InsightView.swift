import SwiftUI

enum InsightTab: Int, Identifiable, CaseIterable {
    case profile, compare, records, practice, devices
    var id: Int { rawValue }
    var label: String {
        switch self {
        case .profile: return L10n.t("个人档案", "My profile")
        case .compare: return L10n.t("历史对比", "Compare")
        case .records: return L10n.t("个人纪录", "Records")
        case .practice: return L10n.t("快捷键计划", "Practice")
        case .devices: return L10n.t("设备分析", "Devices")
        }
    }
}

struct InsightView: View {
    @ObservedObject var store: ActivityStore
    let theme: AppTheme
    @State var tab: InsightTab
    @State var length = 30
    let back: () -> Void
    @State private var scope = "local"
    @State private var index: [String: InsightDay] = [:]
    @State private var deviceData: [String: [String: InsightDay]] = [:]
    @State private var events: [PersonalRecord] = []
    @State private var ready = false
    @State private var axis: Int?
    @State private var category = -1
    @State private var selectedYear = ""
    @AppStorage("profile.hide.v1") private var hide = false
    @State private var share: GrowthCard?
    @State private var preset = 7
    @State private var custom = Array(repeating: "", count: 4)
    @State private var swap = false
    @State private var average = 0
    @State private var metric = HistoryMetric.presses
    @State private var plot = 0
    @State private var point = 0
    @State private var detail = false
    @State private var read = Set(UserDefaults.standard.stringArray(forKey: "records.read.v1") ?? [])
    private var request: String { "\(store.historyRevision):\(scope):\(store.today):\(store.countsShortcuts)" }
    private var dates: [String] { InsightPeriod.recent(length, today: store.today) }
    private var devices: [(String, String)] {
        [("local", store.deviceLabel)] + store.externalDevices.map { ("device:" + $0.id, $0.label) }
    }

    var body: some View {
        VStack(spacing: 14) {
            HStack {
                Button(action: back) {
                    Label(L10n.t("返回", "Back"), systemImage: "chevron.backward")
                }.keyboardShortcut(.cancelAction)
                Picker("", selection: $tab) {
                    ForEach(InsightTab.allCases) { Text($0.label).tag($0) }
                }.labelsHidden().pickerStyle(.segmented)
            }
            HStack {
                if tab == .profile || tab == .devices {
                    Picker("", selection: $length) {
                        ForEach([7, 30, 90], id: \.self) { Text("\($0) " + L10n.t("天", "days")).tag($0) }
                    }.pickerStyle(.segmented).labelsHidden().frame(width: 210)
                }
                if tab != .practice && tab != .devices {
                    Picker(L10n.t("设备", "Device"), selection: $scope) {
                        ForEach(devices, id: \.0) { Text($0.1).tag($0.0) }
                        Text(L10n.t("全部设备", "All devices")).tag("all")
                    }.frame(maxWidth: 280)
                }
                Spacer()
                Text("\(store.today) · UTC+8").font(.caption).foregroundStyle(.secondary)
            }
            Divider()
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if tab == .practice {
                        PracticeView(store: store)
                    } else if !ready {
                        ProgressView()
                    } else {
                        switch tab {
                        case .profile: profile
                        case .compare: comparison
                        case .records: records
                        case .devices: contributions
                        case .practice: EmptyView()
                        }
                    }
                }.frame(maxWidth: .infinity, alignment: .leading).padding(4)
            }.id(tab)
        }.padding(20).frame(maxWidth: .infinity, maxHeight: .infinity)
            .task(id: request) {
                ready = false
                share = nil
                axis = nil
                let source = InsightSource(store)
                let selected = scope
                let ids = devices.map(\.0)
                if selected != "all" && !ids.contains(selected) {
                    scope = "local"
                    return
                }
                let result = await Task.detached(priority: .userInitiated) {
                    var all: [String: [String: InsightDay]] = [:]
                    for id in ids { all[id] = source.index(scope: id) }
                    let current = all[selected] ?? source.index(scope: selected)
                    return (all, current, PersonalRecord.build(current))
                }.value
                guard !Task.isCancelled else { return }
                (deviceData, index, events) = result
                ready = true
            }
            .onChange(of: share?.id) { _ in
                guard let card = share else { return }
                ShareWindow.present(ShareView(activity: store, theme: theme, card: card))
                share = nil
            }
            .onChange(of: length) { _ in axis = nil }
            .tint(theme.primary)
    }

    private func period(_ dates: [String]) -> InsightPeriod { InsightPeriod(dates: dates, values: index) }
    private func coverage(_ p: InsightPeriod) -> String {
        let estimated = p.estimated > 0 ? " · \(p.estimated) " + L10n.t("天按节奏估算时长", "estimated from rhythm") : ""
        return "\(p.usable.count)/\(p.dates.count) " + L10n.t("天可比", "comparable days") + estimated
    }
    private func coverageDetails(_ p: InsightPeriod) -> some View {
        DisclosureGroup(coverage(p)) {
            Text(
                L10n.t(
                    "观测满 30 分钟，或缺少观测时长时按节奏估算满 30 分钟。合并估算按同一时段取最大活跃分钟。其余记录只计总量。",
                    "30 observed minutes qualify. Older records can use 30 active minutes, using each slot’s maximum across devices. Other records count toward totals only."
                ))
            ForEach(p.dates.filter { p.values[$0] != nil && p.values[$0]?.coverage != .measured }, id: \.self) { day in
                if let row = p.values[day] { Text(day + " · " + reason(row)) }
            }
        }.font(.caption)
    }
    private func reason(_ r: InsightDay) -> String {
        switch r.coverage {
        case .estimated: return L10n.t("按节奏估算时长", "Rhythm estimate")
        case .short: return L10n.t("不足 30 分钟", "Under 30 min")
        case .missing: return L10n.t("缺少时长与节奏", "No timing or rhythm")
        case .measured: return L10n.t("观测达标", "Observed")
        }
    }
    private func fmt(_ n: Double?, _ digits: Int = 0) -> String {
        guard let n, n.isFinite else { return "—" }
        return n.formatted(.number.precision(.fractionLength(digits)))
    }
    private func fmtDistance(_ n: Double?) -> String {
        guard let n, n.isFinite else { return "—" }
        return CursorDistance.formatted(meters: n)
    }
    private func fmtMetricValue(_ metric: HistoryMetric, _ n: Double?, average: Bool) -> String {
        guard let n, n.isFinite else { return "—" }
        switch metric {
        case .distance, .scroll:
            return CursorDistance.formatted(meters: n)
        case .continuousScroll:
            let digits = abs(n) > 0 && abs(n) < 10 ? 2 : 1
            return n.formatted(.number.precision(.fractionLength(0...digits)))
        default:
            return fmt(n, average ? 1 : 0)
        }
    }
    private func fmtMetricDelta(_ metric: HistoryMetric, _ diff: Double, average: Bool) -> String {
        guard diff.isFinite else { return "—" }
        switch metric {
        case .distance, .scroll:
            let sign = diff > 0 ? "+" : (diff < 0 ? "-" : "")
            return sign + CursorDistance.formatted(meters: abs(diff))
        case .continuousScroll:
            let digits = abs(diff) > 0 && abs(diff) < 10 ? 2 : 1
            return (diff > 0 ? "+" : "") + diff.formatted(.number.precision(.fractionLength(0...digits)))
        default:
            return (diff > 0 ? "+" : "") + fmt(diff, average ? 1 : 0)
        }
    }

    private var profile: some View {
        let p = period(dates)
        let current = HabitProfile(p, shortcutsEnabled: store.countsShortcuts)
        let previous = HabitProfile(
            period(InsightPeriod.recent(length, today: store.today, offset: length)), shortcutsEnabled: store.countsShortcuts
        )
        return VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 10) {
                    Text(hide ? L10n.t("我的键鼠习惯", "Input patterns") : current.title.label).font(.title.bold())
                    Text(p.label).foregroundStyle(.secondary)
                    Text(
                        L10n.t("日均按键", "Keys/day") + "  " + fmt(p.sample(.presses, average: true).value) + "   ·   "
                            + fmtDistance(p.sample(.distance, average: true).value))
                    if current.title == .forming {
                        Text(
                            L10n.t(
                                "还需 \(max(0,5-p.usable.count)) 个可比日。",
                                "\(max(0,5-p.usable.count)) more comparable days needed."))
                    } else {
                        if let n = current.nightShare {
                            Button(L10n.t("夜间按键占比", "Night share") + " \(fmt(n*100,1))%") { axis = 5 }
                        }
                        Button(L10n.t("生成分享卡", "Share card")) {
                            var card = GrowthCard(
                                title: hide ? InsightTab.profile.label : current.title.label,
                                summary: "\(length) " + L10n.t("天的五维档案", "day profile"), illustration: .profile,
                                scores: current.axes)
                            card.details = [
                                (L10n.t("日期", "Dates"), p.label),
                                (
                                    L10n.t("精确数值", "Exact counts"),
                                    fmt(current.ratios[0].0) + " " + L10n.t("键", "keys") + " · "
                                        + fmtDistance(current.ratios[1].0)
                                ),
                            ]
                            if let peak = current.peak { card.details.append((L10n.t("峰值时段", "Peak hour"), "\(peak):00")) }
                            if let key = current.topLetter { card.details.append((L10n.t("常用键", "Top key"), key)) }
                            share = card
                        }.buttonStyle(.borderedProminent)
                    }
                    Toggle(L10n.t("隐藏称号", "Hide titles"), isOn: $hide)
                }
                Spacer()
                VStack {
                    ProfileRadar(scores: current.axes, previous: previous.axes, color: theme.primary).frame(
                        width: 220, height: 170)
                    Text(L10n.t("实线 本期 · 虚线 上期", "Solid current · Dashed prior")).font(.caption)
                }
                VStack(alignment: .leading, spacing: 9) {
                    ForEach(0..<5, id: \.self) { i in
                        Button {
                            axis = i
                        } label: {
                            HStack {
                                Text(["K", "P", "S", "R", "D"][i]).bold()
                                Text(HabitProfile.labels[i])
                                Spacer()
                                Text(current.axes[i].map(String.init) ?? "—").bold()
                            }
                        }.buttonStyle(.link)
                    }
                }.frame(width: 144)
            }.padding().background(theme.primary.opacity(0.07), in: RoundedRectangle(cornerRadius: 14))
            coverageDetails(p)
            if p.rows.count > 0 && current.title == .forming {
                let pressesText = fmt(p.sample(.presses, average: false).value)
                let metersText = fmtDistance(p.sample(.distance, average: false).value)
                let totalsLine = "\(L10n.t("已记录累计", "Recorded totals")) · \(pressesText) \(L10n.t("键", "keys")) · \(metersText)"
                Text(totalsLine)
            }
            if let hours = p.hourly {
                HStack(alignment: .bottom, spacing: 4) {
                    ForEach(0..<24, id: \.self) { h in
                        RoundedRectangle(cornerRadius: 3).fill(h < 5 || h >= 21 ? theme.primary : theme.secondary)
                            .frame(height: max(1, 64 * hours[h] / max(1, hours.max() ?? 1))).help(
                                "\(h):00 · \(fmt(hours[h],1))")
                    }
                }
                HStack {
                    ForEach([0, 6, 12, 18, 24], id: \.self) { h in
                        if h > 0 { Spacer() }
                        Text("\(h):00")
                    }
                }.font(.caption)
            }
            if current.title != .forming {
                HStack {
                    if let peak = current.peak { Button(L10n.t("高峰", "Peak") + " \(peak):00") { axis = 3 } }
                    if current.axes[2] != nil {
                        Button(
                            L10n.t("每千键快捷键", "Shortcuts per 1k") + " "
                                + fmt(1000 * current.ratios[2].0 / current.ratios[2].1, 1)
                        ) { axis = 2 }
                    }
                    if let key = current.topLetter { Button(L10n.t("常用字母", "Top letter") + " " + key) { axis = 4 } }
                }
            }
            if let axis {
                let ratio = current.ratios[axis]
                Text(HabitProfile.labels[axis] + " · \(fmt(ratio.0,1)) / \(fmt(ratio.1,1))").bold()
                Text(explanation(axis))
                Text(current.samples[axis].joined(separator: " · ")).font(.caption).textSelection(.enabled)
                if axis == 2 && !store.countsShortcuts {
                    Text(L10n.t("快捷键统计已关闭。", "Shortcut tracking is off."))
                } else if current.samples[axis].count < 5 {
                    Text(L10n.t("该项需至少 5 个有数据的可比日。", "This metric needs five comparable days with data."))
                }
            }
            Button(L10n.t("对比这两段时间", "Compare these periods")) {
                preset = length
                swap = false
                average = 2
                metric = axis == 1 ? .distance : axis == 2 ? .shortcuts : .presses
                plot = axis == 4 ? 1 : axis == 3 || axis == 5 ? 2 : 0
                point = plot == 2 ? current.peak ?? 0 : 0
                tab = .compare
            }
            if !hide {
                Divider()
                Text(L10n.t("称号变化", "Profile history")).font(.headline)
                ForEach(titleHistory(), id: \.0) { date, name in
                    HStack {
                        Text(date)
                        Spacer()
                        Text(name)
                    }
                }
            }
        }
    }
    private func explanation(_ i: Int) -> String {
        [
            L10n.t("按键总量 ÷ 可比日，满刻度 10,000。", "Presses per comparable day, scale 10,000."),
            L10n.t("光标米数 ÷ 可比日，满刻度 150 米。", "Meters per comparable day, scale 150."),
            L10n.t("快捷键 ÷ 统计按键 × 1,000，满刻度 40。", "Shortcuts per 1,000 observed keys, scale 40."),
            L10n.t("高峰落在最常见小时 ±1 小时的日期占比。", "Share of peak hours within one hour of the mode."),
            L10n.t("日均按下至少五次的字母种数，满刻度 26。", "Letters used at least 5 times per day, scale 26."),
            L10n.t("00–05 时和 21–24 时占比 ≥ 35%，键盘分 ≥ 鼠标分且键盘分 ≥ 20。", "00–05 and 21–24 share ≥ 35%, K ≥ P and K ≥ 20."),
        ][i]
    }
    private func titleHistory() -> [(String, String)] {
        var runs: [(String, String, String)] = []
        guard let first = index.keys.min() else { return [] }
        for n in 0..<12 {
            let p = period(InsightPeriod.recent(length, today: store.today, offset: n * length))
            if p.dates.last! < first { break }
            let name = HabitProfile(p, shortcutsEnabled: store.countsShortcuts).title.label
            if name == runs.last?.2 {
                runs[runs.count - 1].0 = p.dates[0]
            } else {
                runs.append((p.dates[0], p.dates.last!, name))
            }
        }
        return runs.map { ($0.0 + " – " + $0.1, $0.2) }
    }

    private func ranges() -> [[String]]? {
        let today = store.today
        let result: [[String]]
        switch preset {
        case 0:
            guard let a = InsightPeriod.range(custom[0], custom[1], today: today),
                let b = InsightPeriod.range(custom[2], custom[3], today: today)
            else { return nil }
            result = [a, b]
        case -1: result = [-1, -2].map { RhythmDay.week(containing: RankDay.date(today)!, offset: $0) }
        case -2:
            let days = InsightPeriod.recent(30, today: today)
            result = [false, true].map { weekend in
                days.filter {
                    [1, 7].contains(RankDay.calendar.component(.weekday, from: RankDay.date($0)!)) == weekend
                }
            }
        default:
            result = [0, preset].map { InsightPeriod.recent(preset, today: today, offset: $0) }
        }
        return swap ? Array(result.reversed()) : result
    }
    @ViewBuilder private var comparison: some View {
        HStack {
            Picker("", selection: $preset) {
                ForEach([7, 30, 90], id: \.self) { Text(L10n.t("最近 \($0) 天", "Last \($0) days")).tag($0) }
                Text(L10n.t("上个自然周", "Last calendar week")).tag(-1)
                Text(L10n.t("周内与周末", "Weekdays vs weekends")).tag(-2)
                Text(L10n.t("自定义区间", "Custom dates")).tag(0)
            }.labelsHidden().frame(width: 184).onChange(of: preset) { _ in
                swap = false
                point = 0
                if preset == 0 && custom[0].isEmpty {
                    custom = [-7, -1, -14, -8].map { HistoryTimeline.shift(store.today, by: $0) }
                }
            }
            Button(L10n.t("交换", "Swap")) {
                if preset == 0 { custom = [custom[2], custom[3], custom[0], custom[1]] } else { swap.toggle() }
            }
            Button(L10n.t("恢复默认", "Reset")) {
                custom = Array(repeating: "", count: 4)
                detail = false
                preset = 7
                average = 0
                swap = false
                point = 0
                metric = .presses
                plot = 0
            }
            Spacer()
            Picker("", selection: $average) {
                Text(L10n.t("自动", "Auto")).tag(0)
                Text(L10n.t("总量", "Total")).tag(1)
                Text(L10n.t("日均", "Daily mean")).tag(2)
            }.labelsHidden().pickerStyle(.segmented).frame(width: 220)
        }
        if preset == 0 {
            HStack {
                ForEach(0..<4, id: \.self) { i in
                    if i % 2 == 0 { Text(i == 0 ? "A" : "B") }
                    TextField("YYYY-MM-DD", text: $custom[i])
                }
            }
        }
        if let periods = ranges() {
            let a = period(periods[0])
            let b = period(periods[1])
            Color.clear.frame(height: 0).task(id: periods) {
                if !a.usable.isEmpty && !b.usable.isEmpty {
                    MedalActions.mark(29, day: store.today)
                }
            }
            let avg =
                average == 2
                || (average == 0
                    && (preset == -2 || a.dates.count != b.dates.count || a.usable.count != b.usable.count
                        || a.rows.count != b.rows.count
                        || a.sample(metric, average: true).count != b.sample(metric, average: true).count
                        || a.sample(metric, average: false).count != b.sample(metric, average: false).count))
            HStack(alignment: .top) {
                VStack(alignment: .leading) {
                    Text("A · " + a.label).foregroundStyle(theme.primary)
                    coverageDetails(a)
                }
                Spacer()
                VStack(alignment: .leading) {
                    Text("B · " + b.label).foregroundStyle(theme.secondary)
                    coverageDetails(b)
                }
            }
            HStack {
                Picker("", selection: $plot) {
                    Text(L10n.t("双线趋势", "Trend")).tag(0)
                    Text(L10n.t("键位差异", "Key map")).tag(1)
                    Text(L10n.t("24 小时节奏", "24 hours")).tag(2)
                }.labelsHidden().pickerStyle(.segmented).frame(width: 350)
                if plot == 0 {
                    Picker("", selection: $metric) { ForEach(HistoryMetric.allCases) { Text($0.displayName).tag($0) } }
                        .labelsHidden()
                }
            }
            if plot == 1 {
                keyMap(a, b)
            } else {
                let series = [a, b].map { p -> [Double?] in
                    if plot == 2 { return p.hourly?.map { Optional($0) } ?? Array(repeating: nil, count: 24) }
                    return p.dates.map { d in
                        guard let day = index[d], !avg || day.comparable else { return nil }
                        return day.metrics[metric]
                    }
                }
                let size = max(series[0].count, series[1].count)
                let i = min(point, size - 1)
                ComparePlot(series: series, bar: plot == 2, theme: theme, point: $point).frame(height: 154)
                if plot == 2 {
                    Text(
                        L10n.t("节奏覆盖", "Rhythm coverage")
                            + " · A \(a.rows.compactMap(\.hours).count) / B \(b.rows.compactMap(\.hours).count)")
                }
                HStack {
                    Stepper("\(i+1)/\(size)", value: Binding(get: { i }, set: { point = $0 }), in: 0...max(1, size - 1))
                        .fixedSize().disabled(size < 2)
                    ForEach(0..<2, id: \.self) { j in
                        if i < series[j].count {
                            let label = plot == 2 ? "\(i):00" : periods[j][i]
                            let valueText = plot == 0 ? (series[j][i].map { metric.formatted($0) } ?? "—") : fmt(series[j][i], 1)
                            Text((j == 0 ? "A  " : "B  ") + label + "  " + valueText).foregroundStyle(
                                j == 0 ? theme.primary : theme.secondary)
                        }
                    }
                    Spacer()
                    if plot == 0 { Button(L10n.t("单日明细", "Day details")) { detail.toggle() } }
                }
                if detail && plot == 0 {
                    ForEach(0..<2, id: \.self) { j in
                        if periods[j].indices.contains(i), let row = index[periods[j][i]] { dayDetail(periods[j][i], row) }
                    }
                }
            }
            Divider()
            Grid(alignment: .trailing, horizontalSpacing: 24, verticalSpacing: 9) {
                GridRow {
                    Text(avg ? L10n.t("日均", "Daily mean") : L10n.t("总量", "Totals"))
                    Text("A")
                    Text("B")
                    Text("A − B")
                    Text(L10n.t("变化", "Change"))
                }.bold()
                ForEach(HistoryMetric.allCases) { key in
                    let x = a.sample(key, average: avg)
                    let y = b.sample(key, average: avg)
                    GridRow {
                        Button(key.displayName) {
                            metric = key
                            plot = 0
                        }.buttonStyle(.link)
                        Text(fmtMetricValue(key, x.value, average: avg) + "  (\(x.count)/\(a.dates.count))")
                        Text(fmtMetricValue(key, y.value, average: avg) + "  (\(y.count)/\(b.dates.count))")
                        if let first = x.value, let second = y.value {
                            Text(fmtMetricDelta(key, first - second, average: avg))
                            Text(
                                first == second
                                    ? L10n.t("持平", "Equal")
                                    : second == 0
                                        ? L10n.t("新增", "New")
                                        : (first > second ? "+" : "") + fmt(100 * (first - second) / second, 1) + "%"
                            )
                            .foregroundStyle(first < second ? theme.highlight : theme.primary)
                        } else {
                            Text("—")
                            Text(L10n.t("无法比较", "Unavailable"))
                        }
                    }
                }
            }.monospacedDigit()
        } else {
            Text(L10n.t("每段须为 1～366 天，起日不晚于止日，最晚为昨天。", "Choose 1–366 days in order, ending by yesterday.")).foregroundStyle(
                .orange)
        }
    }
    @ViewBuilder private func keyMap(_ a: InsightPeriod, _ b: InsightPeriod) -> some View {
        let x = a.keyShares
        let y = b.keyShares
        if x.isEmpty || y.isEmpty {
            Text(L10n.t("缺少非修饰键汇总", "Missing key summaries"))
        } else {
            let changes = Set(x.keys).union(y.keys).sorted().map { ($0, (x[$0] ?? 0) - (y[$0] ?? 0)) }
            let ranked = changes.sorted { abs($0.1) > abs($1.1) }
            Text(L10n.t("非修饰键占比变化 · 百分点", "Non-modifier key share · percentage points"))
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 70))]) {
                ForEach(changes, id: \.0) { name, v in
                    VStack {
                        Text(LocalizedKeyName.display(name)).lineLimit(1)
                        Text((v > 0 ? "+" : "") + fmt(v, 1))
                    }
                    .frame(maxWidth: .infinity).padding(6)
                    .background(
                        (v >= 0 ? theme.primary : theme.highlight).opacity(min(0.45, abs(v) * 0.09 + 0.06)),
                        in: RoundedRectangle(cornerRadius: 8)
                    )
                    .help("A \(fmt(x[name] ?? 0,1))% · B \(fmt(y[name] ?? 0,1))%")
                }
            }
            Button(L10n.t("分享键盘磨损对比", "Share key wear")) {
                let names = ranked.prefix(5).map {
                    LocalizedKeyName.display($0.0) + ($0.1 > 0 ? " ↑" : $0.1 < 0 ? " ↓" : " =")
                }.joined(separator: " · ")
                share = GrowthCard(
                    title: L10n.t("键盘磨损对比", "Key wear"),
                    summary: ranked.first?.1 == 0
                        ? L10n.t("两期键位占比相同", "Key shares were unchanged") : L10n.t("两期键位占比发生变化", "Key shares shifted"),
                    illustration: .wear,
                    changes: ranked.prefix(5).map { $0.1 / 100 },
                    details: [
                        (L10n.t("日期", "Dates"), a.label + " / " + b.label), (L10n.t("键名差异", "Key names"), names),
                        (L10n.t("最大变化", "Largest shift"), fmt(ranked.first?.1, 1) + " pp"),
                    ])
            }
        }
    }

    private func dayDetail(_ day: String, _ row: InsightDay) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(day + " · " + reason(row)).bold()
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 150), alignment: .leading)]) {
                ForEach(HistoryMetric.allCases) { k in Text(k.displayName + "  " + k.formatted(row.metrics[k])) }
            }
        }.padding().background(.quaternary, in: RoundedRectangle(cornerRadius: 10))
    }

    @ViewBuilder private var records: some View {
        let filtered = events.filter { category == -1 || $0.category == category }
        let grouped = Dictionary(grouping: filtered, by: \.groupID)
        let shown = filtered.filter { grouped[$0.groupID]?.first?.id == $0.id }
        HStack {
            Picker("", selection: $category) {
                Text(L10n.t("全部", "All")).tag(-1)
                Text(L10n.t("单日", "Bests")).tag(0)
                Text(L10n.t("累计", "Totals")).tag(1)
                Text(L10n.t("使用纪念", "Days")).tag(2)
                Text(L10n.t("键帽", "Keycaps")).tag(3)
            }.pickerStyle(.segmented).labelsHidden()
            let years = Set(index.keys.map { String($0.prefix(4)) }).sorted(by: >)
            let year = years.contains(selectedYear) ? selectedYear : years.first ?? String(store.today.prefix(4))
            if years.count > 1 {
                Picker(L10n.t("年份", "Year"), selection: Binding(get: { year }, set: { selectedYear = $0 })) {
                    ForEach(years, id: \.self) { Text($0).tag($0) }
                }.labelsHidden().frame(width: 90)
            }
            let yearly = period(index.keys.filter { $0.hasPrefix(year) }.sorted())
            Button(L10n.t("年度使用纪念", "Year card")) {
                share = GrowthCard(
                    title: String(year), summary: L10n.t("年度使用纪念", "Year in review"), illustration: .year,
                    details: [
                        (L10n.t("日期", "Dates"), yearly.label),
                        (L10n.t("记录日", "Days"), "\(yearly.dates.count) " + L10n.t("天", "days")),
                        (
                            L10n.t("按键", "Keys"),
                            fmt(yearly.sample(.presses, average: false).value) + " " + L10n.t("键", "keys")
                        ),
                        (L10n.t("光标", "Cursor"), fmtDistance(yearly.sample(.distance, average: false).value)),
                    ])
            }.disabled(yearly.dates.isEmpty)
        }
        if shown.isEmpty { Text(L10n.t("暂无已结算纪录。", "No completed records yet.")) }
        ForEach(shown) { e in
            let group = grouped[e.groupID] ?? [e]
            let amount = group.reversed().map(\.formatted).joined(separator: " · ")
            let ids = group.map { "v1:" + scope + ":" + $0.id }
            let keyName = e.key.map { LocalizedKeyName.display($0) }
            DisclosureGroup {
                if let row = index[e.day] { dayDetail(e.day, row) }
                HStack {
                    Button(L10n.t("查看当天", "Compare day")) {
                        let before = HistoryTimeline.shift(e.day, by: -1)
                        custom = [e.day, e.day, before, before]
                        preset = 0
                        plot = 0
                        point = 0
                        average = 1
                        swap = false
                        metric = e.metric ?? .presses
                        detail = true
                        tab = .compare
                    }
                    Button(L10n.t("生成纪念卡", "Share record")) {
                        var card = GrowthCard(
                            title: e.title, summary: L10n.t("记录这一刻", "A milestone worth keeping"),
                            details: [(L10n.t("日期", "Date"), e.day), (L10n.t("数量", "Amount"), amount)])
                        if let key = keyName { card.details.append((L10n.t("键名", "Key name"), key)) }
                        share = card
                    }
                    if !ids.allSatisfy(read.contains) {
                        Button(L10n.t("标记已读", "Mark read")) {
                            read.formUnion(ids)
                            UserDefaults.standard.set(Array(read), forKey: "records.read.v1")
                        }
                    }
                }
            } label: {
                HStack {
                    Text(e.day).foregroundStyle(.secondary)
                    Text(e.title)
                    Spacer()
                    Text((keyName ?? "") + " " + amount).bold()
                }
            }
        }
    }

    @ViewBuilder private var contributions: some View {
        let snapshots = devices.map { InsightPeriod(dates: dates, values: deviceData[$0.0] ?? [:]) }
        let sums = snapshots.map { $0.sample(.presses, average: false).value ?? 0 }
        let meters = snapshots.map { $0.sample(.distance, average: false).value ?? 0 }
        let total = sums.reduce(0, +)
        let distance = meters.reduce(0, +)
        Text(
            L10n.t(
                "合账仅用于个人分析。好友榜、练习和导出只使用本机记录。",
                "Combined data is for personal insights. Sharing, practice and backups use local records."))
        if devices.count == 1 { Text(L10n.t("可在设置中选择同步目录。", "Choose a sync folder in Settings.")) }
        ForEach(devices.indices, id: \.self) { i in
            let device = devices[i]
            let p = snapshots[i]
            VStack(alignment: .leading, spacing: 8) {
                Text(device.1).font(.headline)
                if i > 0 {
                    let peer = store.externalDevices[i - 1]
                    Text((peer.platform ?? "") + " · " + peer.importedAt).font(.caption)
                } else {
                    Text("macOS · " + L10n.t("本机", "Local")).font(.caption)
                }
                Text(p.label + " · " + coverage(p))
                Text(L10n.t("按键", "Keys") + " \(fmt(sums[i])) · " + (total > 0 ? fmt(100 * sums[i] / total, 1) + "%" : "—"))
                ProgressView(value: total > 0 ? sums[i] / total : 0)
                Text(
                    L10n.t("光标", "Cursor") + " \(fmtDistance(meters[i])) · "
                        + (distance > 0 ? fmt(100 * meters[i] / distance, 1) + "%" : "—"))
                ProgressView(value: distance > 0 ? meters[i] / distance : 0)
                let scrollValue = p.sample(.scroll, average: false).value
                let scrollText = fmtDistance(scrollValue)
                let notchesText = fmt(p.sample(.notches, average: false).value)
                let continuousValue = p.sample(.continuousScroll, average: false).value
                let continuousText = continuousValue.map {
                    fmtMetricValue(.continuousScroll, $0, average: false) + " " + HistoryMetric.continuousScroll.unit
                } ?? "—"
                let clicksText = fmt(p.sample(.clicks, average: false).value)
                let deviceSummary = "\(HistoryMetric.scroll.displayName) \(scrollText) · \(notchesText) \(HistoryMetric.notches.unit) · \(HistoryMetric.continuousScroll.displayName) \(continuousText) · \(HistoryMetric.clicks.displayName) \(clicksText)"
                Text(deviceSummary)
                let shares = p.keyShares
                let top =
                    shares.keys.sorted { $0.utf8.lexicographicallyPrecedes($1.utf8) }.max(by: { shares[$0]! < shares[$1]! })
                    ?? "—"
                let peak = p.hourly?.enumerated().max(by: { $0.element < $1.element })?.offset
                let peakText = peak.map { "\($0):00" } ?? "—"
                let topKeyText = LocalizedKeyName.display(top)
                let shortcutsText = fmt(p.sample(.shortcuts, average: false).value)
                let detailLine = "\(L10n.t("高峰", "Peak")) \(peakText) · \(topKeyText) · \(HistoryMetric.shortcuts.displayName) \(shortcutsText)"
                Text(detailLine)
                HStack {
                    Button(InsightTab.profile.label) {
                        scope = device.0
                        tab = .profile
                    }
                    Button(InsightTab.compare.label) {
                        scope = device.0
                        preset = length
                        swap = false
                        tab = .compare
                    }
                }
            }.padding().background(.quaternary, in: RoundedRectangle(cornerRadius: 12))
        }
        ForEach(devices.indices.dropFirst(), id: \.self) { i in
            if sums[0] + sums[i] > 0 && !snapshots[0].rows.isEmpty && !snapshots[i].rows.isEmpty {
                Button(L10n.t("分享双设备对比", "Share two devices") + " · " + devices[0].1 + " / " + devices[i].1) {
                    let ratio = 100 * sums[0] / (sums[0] + sums[i])
                    share = GrowthCard(
                        title: L10n.t("双设备按键对比", "Key share"), summary: "A \(fmt(ratio,1))% · B \(fmt(100-ratio,1))%",
                        illustration: .devices(ratio / 100),
                        details: [
                            (L10n.t("设备名称", "Device names"), devices[0].1 + " / " + devices[i].1),
                            (L10n.t("具体日期", "Dates"), snapshots[0].label),
                            (L10n.t("数量", "Counts"), fmt(sums[0]) + " / " + fmt(sums[i])),
                        ])
                }
            }
        }
    }
}

private struct ComparePlot: View {
    let series: [[Double?]]
    let bar: Bool
    let theme: AppTheme
    @Binding var point: Int
    var body: some View {
        Canvas { ctx, size in
            let count = series.map(\.count).max() ?? 1
            let ceiling = max(1, series.flatMap { $0 }.compactMap { $0 }.max() ?? 1)
            let w = size.width / Double(count)
            let x = w * (Double(min(point, count - 1)) + 0.5)
            ctx.fill(Path(CGRect(x: x - 1, y: 0, width: 2, height: size.height)), with: .color(.gray.opacity(0.4)))
            for (j, values) in series.enumerated() {
                let color = j == 0 ? theme.primary : theme.secondary
                var path = Path()
                var prior = false
                for (i, optional) in values.enumerated() {
                    guard let v = optional else {
                        prior = false
                        continue
                    }
                    let x = (Double(i) + 0.5) * w
                    let h = (size.height - 10) * v / ceiling
                    let p = CGPoint(x: x, y: size.height - 5 - h)
                    if bar {
                        ctx.fill(
                            Path(CGRect(x: x + (j == 0 ? -0.37 : 0.03) * w, y: p.y, width: w * 0.34, height: h)),
                            with: .color(color))
                    } else {
                        if prior { path.addLine(to: p) } else { path.move(to: p) }
                        prior = true
                        ctx.fill(Path(ellipseIn: CGRect(x: p.x - 2, y: p.y - 2, width: 4, height: 4)), with: .color(color))
                    }
                }
                ctx.stroke(path, with: .color(color), style: StrokeStyle(lineWidth: 2, dash: j == 0 ? [] : [6, 4]))
            }
        }.overlay {
            GeometryReader { g in
                Color.clear.contentShape(Rectangle()).gesture(
                    DragGesture(minimumDistance: 0).onChanged { event in
                        let n = series.map(\.count).max() ?? 1
                        point = max(0, min(n - 1, Int(event.location.x / max(1, g.size.width) * Double(n))))
                    })
            }
        }
    }
}

import Foundation

// Immutable input. Never combine an already merged dashboard with an external snapshot.
struct InsightSource {
    let today: String
    let local: [String: DailyActivity]
    let peers: [ExternalDeviceSnapshot]
    let factor: Double
    let shortcutsEnabled: Bool

    @MainActor init(_ store: ActivityStore) {
        today = store.today
        local = store.localPersonalDays()
        peers = store.externalDevices
        factor = store.estimatedMetersPerPoint
        shortcutsEnabled = store.countsShortcuts
    }

    func index(scope: String) -> [String: InsightDay] {
        var byDay: [String: [DailyActivity]] = [:]
        func include(_ days: [String: DailyActivity]) {
            for (day, record) in days where day < today && record.hasRecordedInput {
                byDay[day, default: []].append(record)
            }
        }
        if scope == "local" || scope == "all" { include(local) }
        for peer in peers where scope == "all" || scope == "device:" + peer.id { include(peer.days) }
        return byDay.mapValues { InsightDay($0, factor: factor) }
    }
}

extension DailyActivity {
    var hasRecordedInput: Bool {
        presses > 0 || distance > 0 || (screenDistance?.meters ?? 0) > 0 || mouseClicks?.hasClicks == true
            || scroll?.hasScroll == true || shortcutTotal > 0
    }
}

struct InsightDay {
    enum Coverage { case measured, estimated, short, missing }
    let coverage: Coverage
    let metrics: [HistoryMetric: Double]
    let keys: [String: Int]
    let observedKeys: Int
    let observedShortcuts: Int
    let keyDataComplete: Bool
    let hours: [Int]?
    var comparable: Bool { coverage == .measured || coverage == .estimated }

    init(_ records: [DailyActivity], factor: Double) {
        let inputs = records.filter(\.hasRecordedInput)
        var slots = Array(repeating: 0, count: 96)
        var legacy = slots
        var totals: [HistoryMetric: Double] = [:]
        var frequencies: [String: Int] = [:]
        var hourly = Array(repeating: 0, count: 24)
        var hasRhythm = false
        var estimated = false
        for r in inputs {
            let history = HistoryDay(record: r, estimatedMetersPerPoint: factor)
            for metric in HistoryMetric.allCases where metric != .active {
                if let v = history.value(metric) { totals[metric, default: 0] += v }
            }
            for (key, value) in r.keys { frequencies[key, default: 0] += value }
            guard let rhythm = r.rhythm else { continue }
            hasRhythm = true
            if r.observedSeconds == nil { estimated = true }
            for (slot, b) in rhythm where (0..<96).contains(slot) {
                let active = min(15, max(0, b.activeMinutes))
                slots[slot] = max(slots[slot], active)
                if r.observedSeconds == nil { legacy[slot] = max(legacy[slot], active) }
                hourly[slot / 4] += b.presses
            }
        }
        if inputs.contains(where: { ($0.observedSeconds ?? 0) >= 1800 }) {
            coverage = .measured
        } else if estimated && legacy.reduce(0, +) >= 30 {
            coverage = .estimated
        } else if estimated || inputs.contains(where: { $0.observedSeconds != nil }) {
            coverage = .short
        } else {
            coverage = .missing
        }
        if hasRhythm { totals[.active] = Double(slots.reduce(0, +)) }
        hours = hasRhythm ? hourly : nil
        metrics = totals
        keys = frequencies
        keyDataComplete = inputs.allSatisfy { $0.presses == 0 || !$0.keys.isEmpty }
        observedShortcuts = inputs.filter { ($0.shortcutKeysObserved ?? 0) > 0 }.reduce(0) { $0 + $1.shortcutTotal }
        observedKeys = inputs.reduce(0) { $0 + ($1.shortcutKeysObserved ?? 0) }
    }
}

struct InsightPeriod {
    let dates: [String]
    let values: [String: InsightDay]
    var rows: [InsightDay] { dates.compactMap { values[$0] } }
    var usable: [InsightDay] { rows.filter(\.comparable) }
    var estimated: Int { rows.filter { $0.coverage == .estimated }.count }
    var label: String { "\(dates.first ?? "—") – \(dates.last ?? "—")" }

    static func range(_ first: String, _ last: String, today: String) -> [String]? {
        guard HistorySafety.validDay(first), HistorySafety.validDay(last), first <= last, last < today,
            let a = RankDay.date(first), let b = RankDay.date(last),
            let distance = RankDay.calendar.dateComponents([.day], from: a, to: b).day,
            (0..<366).contains(distance)
        else { return nil }
        return (0...distance).map { HistoryTimeline.shift(first, by: $0) }
    }

    static func recent(_ n: Int, today: String, offset: Int = 0) -> [String] {
        (1...n).reversed().map { HistoryTimeline.shift(today, by: -$0 - offset) }
    }

    func sample(_ metric: HistoryMetric, average: Bool) -> (value: Double?, count: Int) {
        let known = (average ? usable : rows).compactMap { $0.metrics[metric] }
        return (known.isEmpty ? nil : known.reduce(0, +) / (average ? Double(known.count) : 1), known.count)
    }

    var hourly: [Double]? {
        let timed = rows.compactMap(\.hours)
        guard !timed.isEmpty else { return nil }
        return (0..<24).map { h in Double(timed.reduce(0) { $0 + $1[h] }) / Double(timed.count) }
    }

    var keyShares: [String: Double] {
        guard rows.allSatisfy(\.keyDataComplete) else { return [:] }
        var counts: [String: Int] = [:]
        for r in rows {
            for (name, count) in r.keys
            where !KeyboardKey.nonPrimaryNames.contains(name) && !["Alt", "Win", "fn"].contains(name) {
                counts[name, default: 0] += count
            }
        }
        let total = counts.values.reduce(0, +)
        return total > 0 ? counts.mapValues { 100 * Double($0) / Double(total) } : [:]
    }
}

struct HabitProfile {
    enum Title: String {
        case forming, night, navigator, shortcuts, rhythm, keyboard, balanced
        var label: String {
            switch self {
            case .forming: return L10n.t("正在形成档案", "Building your profile")
            case .night: return L10n.t("夜行键盘侠", "Night typist")
            case .navigator: return L10n.t("光标航海家", "Cursor navigator")
            case .shortcuts: return L10n.t("快捷键达人", "Shortcut pro")
            case .rhythm: return L10n.t("节奏领航员", "Steady navigator")
            case .keyboard: return L10n.t("键盘演奏家", "Keyboard virtuoso")
            case .balanced: return L10n.t("键鼠多面手", "All-rounder")
            }
        }
    }
    let title: Title
    let axes: [Int?]
    let samples: [[String]]
    let ratios: [(Double, Double)]
    let nightShare: Double?
    let peak: Int?
    let topLetter: String?
    static var labels: [String] {
        [
            L10n.t("键盘使用", "Keyboard"), L10n.t("鼠标使用", "Mouse"), L10n.t("快捷键", "Shortcuts"),
            L10n.t("规律性", "Regularity"), L10n.t("键位多样性", "Key variety"), L10n.t("夜间按键", "Night keys"),
        ]
    }

    init(_ period: InsightPeriod, shortcutsEnabled: Bool = true) {
        var dates = Array(repeating: [String](), count: 6)
        var sums = Array(repeating: (0.0, 0.0), count: 6)
        var peaks: [Int] = []
        var letters: [String: Int] = [:]
        for day in period.dates {
            guard let r = period.values[day], r.comparable else { continue }
            func append(_ i: Int, _ value: Double, _ base: Double = 1) {
                dates[i].append(day)
                sums[i].0 += value
                sums[i].1 += base
            }
            if let k = r.metrics[.presses] { append(0, k) }
            if let m = r.metrics[.distance] { append(1, m) }
            if shortcutsEnabled, r.observedKeys > 0 { append(2, Double(r.observedShortcuts), Double(r.observedKeys)) }
            if let h = r.hours, let maxValue = h.max(), maxValue > 0 {
                peaks.append(h.firstIndex(of: maxValue)!)
                append(3, 0)
                let night = h.prefix(5).reduce(0, +) + h.suffix(3).reduce(0, +)
                append(5, Double(night), Double(h.reduce(0, +)))
            }
            if !r.keys.isEmpty {
                let alphabet = r.keys.filter { $0.key.utf8.count == 1 && ("A"..."Z").contains($0.key) }
                append(4, Double(alphabet.values.filter { $0 >= 5 }.count))
                for (letter, n) in alphabet { letters[letter, default: 0] += n }
            }
        }
        let modal = (0..<24).max { a, b in peaks.filter { $0 == a }.count < peaks.filter { $0 == b }.count } ?? 0
        sums[3].0 = Double(peaks.filter { abs($0 - modal) <= 1 || abs($0 - modal) == 23 }.count)
        peak = peaks.isEmpty ? nil : modal
        topLetter = letters.keys.sorted().max { letters[$0]! < letters[$1]! }
        ratios = sums
        samples = dates
        func ratio(_ i: Int) -> Double? {
            dates[i].count >= 5 && sums[i].1 > 0 ? sums[i].0 / sums[i].1 : nil
        }
        axes = [10000.0, 150, 0.040, 1, 26].enumerated().map { i, scale in
            ratio(i).map { Int((min(1, $0 / scale) * 100).rounded()) }
        }
        nightShare = ratio(5)
        guard let k = axes[0], let p = axes[1] else {
            title = .forming
            return
        }
        if (nightShare ?? 0) >= 0.35 && k >= p && k >= 20 {
            title = .night
        } else if p >= k + 15 {
            title = .navigator
        } else if (axes[2] ?? 0) >= 80 {
            title = .shortcuts
        } else if (axes[3] ?? 0) >= 80 {
            title = .rhythm
        } else if k >= p + 15 {
            title = .keyboard
        } else {
            title = .balanced
        }
    }
}

struct PersonalRecord: Identifiable {
    let id: String
    let day: String
    let category: Int
    let metric: HistoryMetric?
    let amount: Double
    let key: String?
    var title: String {
        switch category {
        case 0: return (metric?.displayName ?? "") + L10n.t("单日新纪录", " daily best")
        case 1: return (metric?.displayName ?? "") + L10n.t("累计里程碑", " milestone")
        case 2: return L10n.t("使用纪念", "Days recorded")
        default: return L10n.t("键帽纪念", "Keycap milestone")
        }
    }
    var groupID: String { "\(day):\(category):\(metric?.rawValue ?? key ?? "")" }
    var formatted: String { metric?.formatted(amount) ?? amount.formatted() }
    static func build(_ values: [String: InsightDay]) -> [Self] {
        var result: [Self] = []
        var totals: [HistoryMetric: Double] = [:]
        var best: [HistoryMetric: Double] = [:]
        var space = 0
        var letters = Set<String>()
        let goals: [HistoryMetric: [Double]] = [
            .presses: [1e5, 1e6, 1e7], .distance: [1e4, 1e5, 1e6], .scroll: [1000, 8848.86],
        ]
        for (i, day) in values.keys.sorted().enumerated() {
            let row = values[day]!
            func add(_ id: String, _ category: Int, _ value: Double, _ metric: HistoryMetric? = nil, _ key: String? = nil) {
                result.append(Self(id: id, day: day, category: category, metric: metric, amount: value, key: key))
            }
            for metric in [HistoryMetric.presses, .distance, .scroll, .shortcuts] {
                guard let value = row.metrics[metric], value > 0 else { continue }
                let previous = best[metric] ?? 0
                if value > previous {
                    if previous > 0 { add("best-\(metric.rawValue)-\(day)", 0, value, metric) }
                    best[metric] = value
                }
                let before = totals[metric] ?? 0
                totals[metric] = before + value
                for goal in goals[metric] ?? [] where before < goal && before + value >= goal {
                    add("sum-\(metric.rawValue)-\(goal)", 1, goal, metric)
                }
            }
            if [7, 30, 100, 365].contains(i + 1) { add("days-\(i+1)", 2, Double(i + 1)) }
            let count = row.keys["空格"] ?? row.keys["Space"] ?? 0
            for goal in [10000, 100000] where space < goal && space + count >= goal {
                add("space-\(goal)", 3, Double(goal), nil, "空格")
            }
            space += count
            let before = letters.count
            letters.formUnion(
                row.keys.filter { $0.value > 0 && $0.key.utf8.count == 1 && ("A"..."Z").contains($0.key) }.keys)
            if before < 26 && letters.count == 26 { add("alphabet", 3, 26, nil, "A–Z") }
        }
        return result.reversed()
    }
}

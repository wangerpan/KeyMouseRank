import Foundation

/// Validates all counters, including unranked keys, before finding the leaders.
/// The same result is used by the journal and by the opt-in buddy schedule.
struct JournalChampion: Equatable {
    // Same exact integer range as the Rust → React journal contract.
    static let maximumCount = 9_007_199_254_740_991
    enum Status { case ready, missing, partial, invalid, unknown, zero, unverified }
    private(set) var status: Status = .invalid
    private(set) var leaders: [String] = []
    private(set) var count = 0

    init(_ record: DailyActivity?) {
        self.init(total: record?.presses, counts: record?.keys, partial: record?.partial == true)
    }

    init(total: Int?, counts: [String:Int]?, partial: Bool = false, local: Bool = true) {
        guard local else { status = .unverified; return }
        guard !partial else { status = .partial; return }
        guard let total, let counts else { status = .missing; return }
        guard let normalized = Self.validated(total: total, counts: counts) else { return }
        guard total > 0 else { status = .zero; return }
        count = normalized.values.max() ?? 0
        guard count > 0 else { status = .unknown; return }
        leaders = normalized.keys.filter { normalized[$0] == count }.sorted(by: InsightMetrics.keyOrder)
        status = .ready
    }

    static func validated(total: Int, counts: [String:Int]) -> [String:Int]? {
        guard (0...maximumCount).contains(total) else { return nil }
        var remaining = total
        var valid = [String:Int]()
        for (raw,n) in counts {
            guard n >= 0, n <= remaining else { return nil }
            remaining -= n
            guard n > 0, raw != KeyboardKey.unknown, !raw.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty else { continue }
            let key: String
            switch raw {
            case "左", "←": key = "← 左"
            case "右", "→": key = "→ 右"
            case "上", "↑": key = "↑ 上"
            case "下", "↓": key = "↓ 下"
            case "\\": key = "反斜杠"
            default: key = raw
            }
            valid[key, default:0] += n
        }
        return remaining == 0 ? valid : nil
    }
}

struct JournalCalendar {
    let dates: [String]
    let offset: Int
    var rows: Int { (offset + dates.count + 6) / 7 }

    init(_ day: String) {
        let first = String(day.prefix(7)) + "-01"
        guard let date = RankDay.date(first), let range = RankDay.calendar.range(of:.day,in:.month,for:date) else {
            dates = []; offset = 0; return
        }
        dates = InsightMetrics.days(first, range.count)
        offset = (RankDay.calendar.component(.weekday,from:date) + 5) % 7
    }

    static func shift(_ day: String, months: Int, today: String) -> String {
        guard let date = RankDay.date(day), let next = RankDay.calendar.date(byAdding:.month,value:months,to:date)
        else { return day }
        return min(RankDay.key(next), today)
    }

    static func anniversary(_ day: String) -> String? {
        guard let year = Int(day.prefix(4)), year > 1 else { return nil }
        let key = String(format:"%04d", year - 1) + day.suffix(6)
        return HistorySafety.validDay(key) ? key : nil
    }
}

/// A month never retains key tables, rhythm buckets or unlock records.
struct JournalSummary {
    static let metrics: [HistoryMetric] = [.presses,.clicks,.distance,.notches]
    let values: [HistoryMetric: Double]
    let partial: Bool
    let first: String?
    let ties: Int
    static func validSum<S: Sequence>(_ values:S) -> Bool where S.Element == Int {
        var budget = JournalChampion.maximumCount
        for value in values {
            guard value >= 0, value <= budget else { return false }
            budget -= value
        }
        return true
    }
    static func safeCount(_ count: Int) -> Int? {
        (0...JournalChampion.maximumCount).contains(count) ? count : nil
    }

    // Validate before converting to Double. Keep independent valid metrics.
    static func value(_ metric: HistoryMetric, in day: HistoryDay) -> Double? {
        if metric == .presses { return safeCount(day.record.presses).map(Double.init) }
        if metric == .notches { return day.record.scroll.flatMap { safeCount($0.notches) }.map(Double.init) }
        return day.value(metric)
    }

    static func checkedMetrics(_ source: DailyActivity) -> DailyActivity {
        var record = source
        if let clicks = source.mouseClicks, !validSum([clicks.left, clicks.right, clicks.middleCount]) {
            record.mouseClicks = nil
        }
        return record
    }
    init(_ record: DailyActivity, scale: Double) {
        let day = HistoryDay(record:Self.checkedMetrics(record), estimatedMetersPerPoint:scale)
        var readings = [HistoryMetric:Double]()
        for metric in Self.metrics {
            if let n = Self.value(metric, in:day), n.isFinite, n >= 0 { readings[metric] = n }
        }
        values = readings
        partial = record.partial == true
        let rank = JournalChampion(record)
        first = rank.leaders.first
        ties = rank.leaders.count
    }
}

struct JournalMonth {
    let calendar: JournalCalendar
    var summaries = [String: JournalSummary]()
    var failed = Set<String>()

    init(day: String, today: String, read: (String) throws -> JournalSummary?) {
        calendar = JournalCalendar(day)
        for date in calendar.dates where date <= today {
            do { summaries[date] = try read(date) }
            catch { failed.insert(date) }
        }
    }

    struct Scale {
        let maxValue: Double
        let finishedPeak: Double
        func level(_ summary: JournalSummary?, metric: HistoryMetric) -> Int {
            guard let summary, !summary.partial, maxValue > 0, let value = summary.values[metric], value > 0 else { return 0 }
            return min(4, Int(ceil(value / maxValue * 4)))
        }
    }

    func scale(_ metric: HistoryMetric, today: String) -> Scale {
        var maxValue = 0.0, finished = 0.0
        for (day,summary) in summaries where day <= today && !summary.partial {
            guard let n = summary.values[metric] else { continue }
            maxValue = max(maxValue,n)
            if day < today { finished = max(finished,n) }
        }
        return Scale(maxValue:maxValue, finishedPeak:finished)
    }
}

struct JournalDetail {
    enum Anniversary {
        case noDate, missing, failed(String), available(String,Int?,JournalChampion)
    }
    let record: DailyActivity
    let champion: JournalChampion
    let heatmap: [String:Int]
    let shortcuts: [Shortcut]
    let anniversary: Anniversary

    func tags(day: String, theme: TagTheme) -> [DayTagMatch] {
        guard !heatmap.isEmpty else { return [] }
        var verified = record
        verified.keys = heatmap
        return DayTagEngine.journalTags(TagDay(date:day,activity:verified),theme:theme)
    }

    init(day: String, record source: DailyActivity, unlocked: [String:String], read: (String) throws -> DailyActivity?) {
        var record = JournalSummary.checkedMetrics(source)
        record.rhythm = source.rhythm?.filter { slot, bucket in
            (0..<96).contains(slot) && bucket.presses >= 0 && bucket.presses <= source.presses &&
                bucket.presses <= JournalChampion.maximumCount
        }
        if source.partial == true || !JournalSummary.validSum(source.shortcuts.values) { record.shortcuts = [:] }
        self.record = record
        champion = JournalChampion(record)
        heatmap = champion.status == .ready ? JournalChampion.validated(total:record.presses, counts:record.keys) ?? [:] : [:]
        shortcuts = record.shortcuts.keys.sorted().compactMap { id in
            guard unlocked[id] == day, (record.shortcuts[id] ?? 0) > 0 else { return nil }
            return ShortcutCatalog.lookup(id)
        }
        if let date = JournalCalendar.anniversary(day) {
            do {
                if let last = try read(date) { anniversary = .available(date,JournalSummary.safeCount(last.presses),JournalChampion(last)) }
                else { anniversary = .missing }
            } catch { anniversary = .failed(date) }
        } else { anniversary = .noDate }
    }
}

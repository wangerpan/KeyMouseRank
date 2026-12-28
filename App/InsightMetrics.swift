import Foundation

// Computations use the calendar labels supplied by the local store. A missing
// metric stays nil throughout aggregation, comparison and chart rendering.
enum InsightMetrics {
    typealias Record = [String: Any]
    static let global = ["keys", "clicks", "meters", "notches"]
    static let weekly = global + ["scroll", "active", "focus"]
    static let metrics = weekly + ["left", "right", "middle"]
    static let weeklyViews = ["board", "weekly", "keyWeek", "distribution", "changes", "changeDay"]
    static func at(_ label: String, _ delta: Int) -> String {
        guard let date = RankDay.date(label), let next = RankDay.calendar.date(byAdding: .day, value: delta, to: date)
        else { return label }
        return RankDay.key(next)
    }
    static func monday(_ label: String) -> String {
        guard let date = RankDay.date(label) else { return label }
        let weekday = RankDay.calendar.component(.weekday, from: date)
        return at(label, -((weekday + 5) % 7))
    }
    static func days(_ label: String, _ n: Int = 7) -> [String] { (0..<n).map { at(label,$0) } }
    static func dayCount(_ from: String, _ to: String) -> Int {
        guard let a = RankDay.date(from), let b = RankDay.date(to), RankDay.key(a) == from, RankDay.key(b) == to,
              let diff = RankDay.calendar.dateComponents([.day], from:a, to:b).day else { return 0 }
        return diff + 1
    }
    struct Query: Equatable {
        var page: String
        var id: String?
        var period = "today"
        var from = ""
        var to = ""
        var pinned: String?
        var ids = [String]()
        var scan = false
        var isWeekly: Bool { weeklyViews.contains(page) }
        var isGlobal: Bool { ["weekly","board","keyWeek","distribution"].contains(page) }
        mutating func selectJournalDay(_ day: String) {
            guard day.utf8.count == 10, InsightMetrics.dayCount(day,day) == 1 else { return }
            if isWeekly { pinned = InsightMetrics.monday(day) }
            if page == "apps" { period = "custom"; from = day; to = day }
        }
        func dates(_ today: String) -> (String, String) {
            switch period {
            case "custom": return (from,to)
            case "all": return ("",today)
            case "week": return (monday(today),today)
            case "lastWeek": return (at(monday(today),-7),at(monday(today),-1))
            case "month": return (String(today.prefix(7)) + "-01",today)
            case "year": return (String(today.prefix(4)) + "-01-01",today)
            case "yesterday": return (at(today,-1),at(today,-1))
            default: return (at(today,1-(Int(period.dropFirst()) ?? 1)),today)
            }
        }
    }
    struct Week {
        let start: String
        let end: String
        let live: Bool
        let dates: [String]
        let compared: [String]
        let previous: [String]
        init(_ today: String, _ pinned: String?) {
            let current = monday(today)
            if pinned == "current" { start = current }
            else if let pinned, pinned <= current { start = monday(pinned) }
            else { start = at(current,-7) }
            live = start == current
            dates = days(start).filter { $0 <= today }
            end = dates.last ?? today
            compared = dates.filter { $0 < today }
            previous = compared.map { at($0,-7) }
        }
    }
    struct Day {
        let date: String
        let partial: Bool
        let counts: [String:Int]
        let keyCounts: [String:Int]
        let shortcuts: [String:Int]
        let values: [String:Double]
        let complete: Bool
        init(_ record: Record, label: String? = nil) {
            date = label ?? record["date"] as? String ?? ""
            partial = record["partial"] as? Bool ?? false
            counts = record["counts"] as? [String:Int] ?? [:]
            keyCounts = record["keyCounts"] as? [String:Int] ?? [:]
            shortcuts = record["shortcuts"] as? [String:Int] ?? [:]
            var totals = [String:Double]()
            for (name,raw) in record {
                if let n = (raw as? NSNumber)?.doubleValue, n.isFinite, n >= 0 { totals[name] = n }
            }
            if let l = totals["left"], let r = totals["right"], let m = totals["middle"] {
                totals["clicks"] = l + r + m
            }
            values = totals
            complete = !partial && record["counts"] != nil && counts.values.reduce(0.0) { $0 + Double($1) } == totals["keys"]
        }
        func value(_ metric: String) -> Double? {
            if metric.hasPrefix("key:") { return keyCounts[String(metric.dropFirst(4))].map(Double.init) }
            return values[metric]
        }
        func count(_ key: String) -> Double? { counts[key].map(Double.init) ?? (complete ? 0 : nil) }
    }
    struct Application: Identifiable {
        let id: String
        let name: String
        let mode: Int
        let category: String
        let star: Bool
        let short: Bool
        let conflict: Bool
        let recordCount: Int
        var rows: [Day]
        init?(_ raw: Record) {
            guard let identity = raw["id"] as? String, let label = raw["name"] as? String else { return nil }
            id = identity; name = label
            mode = raw["mode"] as? Int ?? 0
            category = raw["category"] as? String ?? ""
            star = raw["star"] as? Bool ?? false
            short = raw["short"] as? Bool ?? false
            conflict = raw["conflict"] as? Bool ?? false
            recordCount = raw["recordCount"] as? Int ?? 0
            rows = (raw["rows"] as? [Record] ?? []).map { Day($0) }
        }
    }
    struct Snapshot {
        let today: String
        let revision: Int
        let history: Int?
        let enabled: Bool
        let duration: Bool
        let globalShort: Bool
        let paused: Bool
        let earlier: Bool
        var apps: [Application]
        var historyDays: [String:Day]
        init(_ raw: Record) throws {
            let fault = raw["fault"] as? String ?? ""
            guard raw["protected"] as? Bool != true, raw["wipePending"] == nil,
                  let date = raw["today"] as? String, let revision = raw["revision"] as? Int,
                  fault.isEmpty || fault == "permission" else { throw ReadError.unavailable }
            today = date; self.revision = revision
            history = raw["history"] as? Int
            enabled = raw["enabled"] as? Bool ?? false
            duration = raw["duration"] as? Bool ?? false
            globalShort = raw["globalShort"] as? Bool ?? false
            paused = !fault.isEmpty || raw["paused"] as? Bool == true || raw["appPaused"] as? Bool == true
            earlier = raw["earlier"] as? Bool ?? false
            apps = (raw["apps"] as? [Record] ?? []).compactMap { Application($0) }
            let records = raw["days"] as? [String:Record] ?? [:]
            historyDays = Dictionary(uniqueKeysWithValues: records.map { ($0.key,Day($0.value,label:$0.key)) })
        }
    }
    enum ReadError: Error { case unavailable, invalidRange }
    @MainActor static func read(_ q: Query, cached: Snapshot?, request: (Record) async throws -> Record) async throws -> Snapshot {
        func load(_ page: String, _ extra: Record = [:]) async throws -> Snapshot {
            try Task.checkCancellation()
            let response = try await request(extra.merging(["page":page,"action":"read"]) { _,v in v })
            try Task.checkCancellation()
            return try Snapshot(response)
        }
        let meta = try await load(q.isGlobal ? "week":"calendar")
        func matched(_ result: Snapshot, week: Bool = false) throws -> Snapshot {
            guard meta.today == result.today, meta.revision == result.revision,
                  !week || (meta.history != nil && meta.history == result.history) else { throw ReadError.unavailable }
            return result
        }
        let p = Week(meta.today,q.pinned)
        if q.page == "changes" || q.page == "changeDay" {
            return try matched(await load("apps",["rangeStart":at(p.start,-7),"rangeEnd":p.end,"weeklyTotals":true]))
        }
        if q.page == "distribution" {
            guard let key = q.id else { throw ReadError.unavailable }
            var app = try matched(await load("reverse",["rangeStart":p.start,"rangeEnd":p.end,"weeklyKey":key]))
            let global = try matched(await load("week",["rangeStart":p.start,"rangeEnd":p.end]),week:true)
            app.historyDays = global.historyDays
            return app
        }
        let reuse = cached?.today == meta.today && cached?.revision == meta.revision
        if q.isGlobal {
            if reuse, var cached, cached.history == meta.history {
                guard p.live else { return cached }
                let today = try matched(await load("week",["rangeStart":p.end,"rangeEnd":p.end]),week:true)
                cached.historyDays[p.end] = today.historyDays[p.end]
                return cached
            }
            var data = meta
            var end = p.end
            repeat {
                let start = q.scan ? at(end,-181) : at(p.start,-7)
                let batch = try matched(await load("week",["rangeStart":start,"rangeEnd":end,"scan":q.scan]),week:true)
                data.historyDays.merge(batch.historyDays) { current,_ in current }
                if !q.scan || !batch.earlier { return data }
                end = at(start,-1)
                await Task.yield()
            } while true
        }
        let (from,to) = q.dates(meta.today)
        if q.period != "all" && (dayCount(from,to) <= 0 || to > meta.today) { throw ReadError.invalidRange }
        if q.page != "compare" {
            var params: Record = [:]
            if q.page == "detail" { params["detailId"] = q.id }
            if q.period == "today" { params["currentDay"] = true }
            else if q.period != "all" { params["rangeStart"] = from; params["rangeEnd"] = to }
            return try matched(await load(q.page,params))
        }
        guard dayCount(from,to) <= 366, q.ids.count <= 4, Set(q.ids).count == q.ids.count else { throw ReadError.invalidRange }
        var accumulated = [String:[Day]]()
        if reuse, let cached {
            for app in cached.apps { accumulated[app.id] = app.rows.filter { $0.date != meta.today } }
        }
        let single = reuse || q.ids.isEmpty
        var end = single ? meta.today : to
        repeat {
            let start = single ? end : max(String(end.prefix(7))+"-01",from)
            let selected = end > to ? [] : q.ids
            var next = try matched(await load("compare",["rangeStart":start,"rangeEnd":end,"compareIds":selected]))
            for app in next.apps { accumulated[app.id,default:[]].append(contentsOf:app.rows) }
            if single || start == from {
                for i in next.apps.indices { next.apps[i].rows = accumulated[next.apps[i].id] ?? [] }
                return next
            }
            end = at(start,-1)
            await Task.yield()
        } while true
    }
    struct Summary {
        let recorded: Int
        let partial: Int
        let total: Double?
        let full: Bool
        init(_ rows: [Day?], _ metric: String) {
            let valid = rows.compactMap { $0 }.filter { $0.value(metric) != nil }
            recorded = valid.count
            partial = valid.filter(\.partial).count
            total = valid.isEmpty ? nil : valid.compactMap { $0.value(metric) }.reduce(0,+)
            full = !valid.isEmpty && recorded == rows.count && partial == 0
        }
    }
    struct KeySum: Identifiable {
        let id: String
        let total: Double
    }
    static func keyOrder(_ a: String, _ b: String) -> Bool {
        a.utf16.lexicographicallyPrecedes(b.utf16)
    }
    static func keyTotals(_ rows: [Day], _ field: KeyPath<Day,[String:Int]>) -> [KeySum] {
        var totals: [String:Double] = [:]
        for row in rows {
            for (key,value) in row[keyPath:field] where !key.isEmpty && value > 0 { totals[key,default:0] += Double(value) }
        }
        return totals.map { KeySum(id:$0.key,total:$0.value) }.sorted { a,b in
            a.total == b.total ? keyOrder(a.id,b.id) : a.total > b.total
        }
    }
    struct Rank: Identifiable {
        let id: String
        let total: Double
        let rank: Int
        var before: Double?
        var gain: Int?
        var streak = 0
        var seen = false
    }
    static func ranked(_ source: [String:Day], _ dates: [String]) -> [Rank] {
        var rows: [Rank] = []
        for key in keyTotals(dates.compactMap { source[$0] },\.counts) where key.id != "其他键" {
            let rank = rows.last?.total == key.total ? (rows.last?.rank ?? 1) : rows.count+1
            rows.append(Rank(id:key.id,total:key.total,rank:rank))
        }
        return rows
    }
    struct Board {
        var rows: [Rank]
        var full: Bool
        var comparable: Bool
        var verified: Bool
        var peak: (String,Int)?
        var best: Int?
        var risers: [Rank] {
            rows.filter { ($0.gain ?? 0) > 0 }.sorted {
                $0.gain == $1.gain ? $0.rank < $1.rank : ($0.gain ?? 0) > ($1.gain ?? 0)
            }
        }
        func list(_ tab: Int) -> [Rank] {
            switch tab {
            case 1: return risers
            case 2: return rows.filter { verified && $0.rank <= 10 && !$0.seen }
            case 3: return rows.filter { $0.streak >= 2 }.sorted { $0.streak == $1.streak ? $0.rank < $1.rank : $0.streak > $1.streak }
            default: return rows
            }
        }
        init(_ source: [String:Day], _ p: Week, scan: Bool, key: String? = nil) {
            let valid: ([String])->Bool = { $0.count == 7 && $0.allSatisfy { source[$0]?.complete == true } }
            let prior = days(at(p.start,-7))
            full = !p.live && valid(p.dates)
            comparable = full && valid(prior)
            verified = scan && comparable
            rows = ranked(source,p.dates)
            let before = Dictionary(uniqueKeysWithValues:ranked(source,prior).map { ($0.id,$0) })
            for i in rows.indices {
                let previous = before[rows[i].id]
                rows[i].before = previous?.total
                if let previous, comparable { rows[i].gain = previous.rank - rows[i].rank }
                if full && rows[i].rank <= 3 { rows[i].streak = 1 }
            }
            guard scan, let earliest = source.keys.min() else { return }
            if let key {
                if full { best = rows.first { $0.id == key }?.rank }
                for date in source.keys.sorted() {
                    if let n = source[date]?.counts[key], n > (peak?.1 ?? 0) { peak = (date,n) }
                }
            }
            var start = prior[0], index = 1, continuous = true
            while at(start,6) >= earliest {
                let ds = days(start)
                if valid(ds) {
                    let previous = index == 1 ? before : Dictionary(uniqueKeysWithValues: ranked(source,ds).map { ($0.id,$0) })
                    if let key, let rank = previous[key]?.rank { best = min(rank,best ?? rank) }
                    if continuous {
                        for i in rows.indices where rows[i].rank <= 10 {
                            if let place = previous[rows[i].id]?.rank {
                                if place <= 10 { rows[i].seen = true }
                                if place <= 3 && rows[i].streak == index { rows[i].streak += 1 }
                            }
                        }
                    }
                } else {
                    verified = false; continuous = false
                    if key == nil { break }
                }
                index += 1; start = at(start,-7)
            }
        }
    }
    struct Change: Identifiable {
        let app: Application
        let byDay: [String:Day]
        let current: Summary
        let previous: Summary
        let today: Double?
        let reason: String
        let diff: Double?
        let rate: Double?
        var share: Double?
        var previousShare: Double?
        var id: String { app.id }
        static func magnitude(_ a: Change, _ b: Change) -> Bool {
            if (a.diff == nil) != (b.diff == nil) { return a.diff != nil }
            if abs(a.diff ?? 0) != abs(b.diff ?? 0) { return abs(a.diff ?? 0) > abs(b.diff ?? 0) }
            if a.current.total != b.current.total { return (a.current.total ?? 0) > (b.current.total ?? 0) }
            return a.id < b.id
        }
    }
    static func changes(_ apps: [Application], _ p: Week, _ metric: String) -> [Change] {
        var result: [Change] = []
        for app in apps where app.mode >= 2 && (app.recordCount > 0 || !app.rows.isEmpty) {
            let byDay = Dictionary(app.rows.map { ($0.date,$0) }, uniquingKeysWith: { old,_ in old })
            let a = Summary(p.compared.map { byDay[$0] },metric), b = Summary(p.previous.map { byDay[$0] },metric)
            let reason: String
            if app.conflict { reason = "identity" }
            else if p.compared.isEmpty { reason = "monday" }
            else if a.recorded == 0 && b.recorded == 0 { reason = "empty" }
            else if a.recorded == 0 || b.recorded == 0 { reason = "missing" }
            else if !a.full || !b.full { reason = "partial" }
            else if b.total == 0 { reason = "baseline" }
            else if a.total == 0 { reason = "zero" }
            else { reason = "" }
            var diff: Double?, rate: Double?
            if reason.isEmpty, let x = a.total, let y = b.total { diff = x-y; rate = (x-y)*100/y }
            result.append(Change(app:app,byDay:byDay,current:a,previous:b,today:byDay[p.end]?.value(metric),
                                 reason:reason,diff:diff,rate:rate))
        }
        let present = result.filter { $0.current.recorded > 0 || $0.previous.recorded > 0 }
        if metric == "keys" && present.allSatisfy({ $0.current.full && $0.previous.full && !$0.app.conflict }) {
            let x = present.compactMap(\.current.total).reduce(0,+), y = present.compactMap(\.previous.total).reduce(0,+)
            if x > 0 && y > 0 {
                for i in result.indices where result[i].reason.isEmpty {
                    result[i].share = (result[i].current.total ?? 0)*100/x
                    result[i].previousShare = (result[i].previous.total ?? 0)*100/y
                }
            }
        }
        return result
    }
}

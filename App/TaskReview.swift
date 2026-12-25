import Foundation

// A query uses one immutable snapshot. Neither pagination nor the visible
// 31-day trend window limits totals. No event history or all-ID list leaves here.
struct TaskReview {
    struct Filter: Decodable {
        var period: String
        var from: String?
        var to: String?
        var cats: [Int]
        var len: Int
        var longest: Bool
        var segment: Int
    }
    struct Query: Decodable {
        var taskFilter: Filter?
        var taskIds: [String]?
        var receiptId: String?
        var offset: Int?
    }
    private struct Totals {
        var count = 0, keys = 0, clicks = 0, ties = 0
        var seconds = 0.0, longest = 0.0
        mutating func add(_ r: TaskReceipt) throws {
            guard r.keys <= TaskReview.limit - keys, r.left+r.middle+r.right <= TaskReview.limit-clicks,
                  seconds + r.seconds <= Double(TaskReview.limit) else { throw PrivacyFailure.outdated }
            count += 1
            seconds += r.seconds
            keys += r.keys
            clicks += r.left+r.middle+r.right
            if r.seconds > longest { longest = r.seconds; ties = 1 }
            else if r.seconds == longest { ties += 1 }
        }
        var fields: [String:Any] {
            ["count":count,"seconds":seconds,"keys":keys,"clicks":clicks,"longest":longest,"ties":ties]
        }
    }
    static let limit = 9_007_199_254_740_991
    static func day(_ key: String) -> Date? {
        guard key.utf8.count == 10, let d = RankDay.date(key), RankDay.key(d) == key else { return nil }
        return d
    }
    static func valid(_ r: TaskReceipt) -> Bool {
        !r.id.isEmpty && (0..<8).contains(r.kind) && r.number > 0 &&
        [r.keys,r.left,r.middle,r.right,r.pauses,r.notches,r.number].allSatisfy { (0...limit).contains($0) } &&
        r.left+r.middle+r.right <= limit &&
        [r.seconds,r.meters,r.scroll].allSatisfy { $0.isFinite && $0 >= 0 && $0 <= Double(limit) }
    }
    let history: [TaskReceipt]
    let draftID: String?
    let today: String
    let request: Query

    // Mutations validate identity and integrity without building charts, detail
    // dictionaries or a filtered list on the event-handling thread.
    static func validate(_ rows: [TaskReceipt], draftID: String?, today: String) throws {
        var seen = Set<String>(), checked = Set<String>()
        for row in rows {
            guard valid(row), row.id != draftID, seen.insert(row.id).inserted,
                  let end = row.end, row.day <= end, end <= today else { throw PrivacyFailure.outdated }
            for key in [end,row.day] where checked.insert(key).inserted {
                guard day(key) != nil else { throw PrivacyFailure.outdated }
            }
        }
    }

    func read() throws -> [String: Any] {
        let invalid = PrivacyFailure.outdated
        let f = request.taskFilter ?? Filter(period:"all",cats:[],len:0,longest:false,segment:0)
        guard (0...4).contains(f.len), f.segment >= 0, f.cats.count <= 8,
              f.cats.allSatisfy({ (0..<8).contains($0) }), let now = Self.day(today) else { throw invalid }
        let calendar = RankDay.calendar
        func shifted(_ date: Date, _ days: Int) -> Date {
            calendar.date(byAdding: .day, value:days, to:date)!
        }
        var from = today, to = today
        switch f.period {
        case "all": from = history.compactMap(\.end).min() ?? today
        case "today": break
        case "week": from = RankDay.key(shifted(now, -((calendar.component(.weekday, from:now)+5)%7)))
        case "month": from = String(today.prefix(8))+"01"
        case "custom":
            guard let a=f.from, let b=f.to, a<=b, b<=today else { throw invalid }
            from=a; to=b
        default: throw invalid
        }
        guard let first=Self.day(from), let last=Self.day(to),
              let days = calendar.dateComponents([.day],from:first,to:last).day, days >= 0 else { throw invalid }
        let segment = min(f.segment,days/31)
        let end = shifted(last,-31*segment)
        let dates = (0...min(30,days-31*segment)).reversed().map { RankDay.key(shifted(end,-$0)) }
        var trend = Dictionary(uniqueKeysWithValues:dates.map{ ($0,Totals()) })
        try Self.validate(history, draftID:draftID, today:today)
        var matches = [TaskReceipt]()
        var peak = 0.0
        for row in history.reversed() {
            guard let day = row.end else { throw invalid }
            let bucket = row.seconds < 900 ? 1 : row.seconds < 1800 ? 2 : row.seconds < 3600 ? 3 : 4
            guard day >= from, day <= to, f.cats.isEmpty || f.cats.contains(row.kind),
                  f.len == 0 || bucket == f.len else { continue }
            matches.append(row)
            peak = max(peak,row.seconds)
        }
        if f.longest { matches.removeAll { $0.seconds != peak } }
        var total = Totals(), groups = Array(repeating:Totals(),count:8)
        for row in matches {
            try total.add(row)
            try groups[row.kind].add(row)
            if let d=row.end { try trend[d]?.add(row) }
        }
        var summary = total.fields
        summary["from"]=from; summary["to"]=to
        summary["segment"]=segment; summary["segments"]=days/31+1
        summary["groups"] = groups.indices.filter { groups[$0].count>0 }.map { i -> [String:Any] in
            var g = groups[i].fields; g["k"]=i; return g
        }
        summary["trend"] = dates.map { d -> [String:Any] in
            let a=trend[d]!
            return ["date":d,"time":a.seconds,"count":a.count]
        }
        var offset = min(max(0,request.offset ?? 0)/10, max(0,matches.count-1)/10)*10
        var reply: [String:Any] = ["taskCount":history.count,"taskSummary":summary]
        var order = matches
        if let ids=request.taskIds {
            guard (2...4).contains(ids.count), Set(ids).count == ids.count else { throw invalid }
            order = try ids.map { id in
                guard let row = matches.first(where: { $0.id == id }) else { throw invalid }
                return row
            }
            reply["taskCompare"] = order.map { $0.view(detail:true) }
        }
        if let id=request.receiptId {
            guard let i=order.firstIndex(where: { $0.id == id }) else { throw invalid }
            if request.taskIds == nil { offset=i/10*10 }
            reply["receipt"] = order[i].view(detail:true)
            reply["ticketPosition"] = i
            reply["ticketTotal"] = order.count
            if i>0 { reply["previousTicket"]=order[i-1].id }
            if i+1<order.count { reply["nextTicket"]=order[i+1].id }
        }
        reply["offset"] = offset
        reply["tickets"] = matches.dropFirst(offset).prefix(10).map{ $0.view(detail:false) }
        return reply
    }
}

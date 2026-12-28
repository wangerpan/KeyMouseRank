import Foundation
import Combine

// IDs belong to the artwork. Rank keys are locale-independent labels, not role IDs.
enum BuddyRoster {
    static let byID = Dictionary(BuddyLabel.catalog.map { ($1.id, $0) }, uniquingKeysWith: { a,_ in a })
    static let all = Set(byID.keys)
    // See Characters/engine/portrait.js (manualOnly).
    static let manual: Set<String> = ["Fn", "F13", "F14", "F15"]
    static func label(_ id: String?) -> String {
        guard let id else { return r3t("未设置","Not set") }
        guard let key = byID[id], let role = BuddyLabel.catalog[key] else { return r3t("资源不可用","Unavailable") }
        return LocalizedKeyName.display(key) + " · " + role.name
    }
}

extension StudioGear {
    static func plain(_ id: String) -> Self {
        Self(id:id, hat:"none", neck:"none", eyes:"none", tone:0, finish:0)
    }

    // Same slots and unlock thresholds as the wardrobe. Only earned pieces require
    // a recheck, never use a previous role's accessories as defaults.
    var needsUnlocks: Bool {
        ["bow","crown"].contains(hat) || ["leaf","camera"].contains(neck) || finish > 0
    }

    func checked(days: Int, presses: Int) -> Self {
        var gear = self
        let hats = ["none","beret","wool","cap","cowboy","wizard","bucket","chef","aviator"]
        let necks = ["none","knit","sailor","tie","bell","phones","watch","longtie","wreath"]
        let glasses = ["none","round","square","sun","star","monocle","heart","goggles","half","pixel","pilot"]
        if !hats.contains(hat) && !(hat == "bow" && days >= 7 || hat == "crown" && days >= 30) { gear.hat = "none" }
        if !necks.contains(neck) && !(neck == "leaf" && days >= 1 || neck == "camera" && days >= 7) { gear.neck = "none" }
        if !glasses.contains(eyes) { gear.eyes = "none" }
        if !(0...4).contains(tone) { gear.tone = 0 }
        let n = BuddyRoster.manual.contains(id) ? 0 : presses
        let levels = [0,1000,5000,20000,50000]
        if finish == 5 ? days < 30 : (!levels.indices.contains(finish) || n < levels[finish]) { gear.finish = 0 }
        return gear
    }
}

struct BuddyPlan: Codable, Equatable {
    enum Mode: String, Codable, CaseIterable {
        case fixed, random, weekly, queue, champion
        var title: String {
            switch self {
            case .fixed: return r3t("固定伙伴","Fixed")
            case .random: return r3t("每日随机","Daily shuffle")
            case .weekly: return r3t("每周排班","Weekly")
            case .queue: return r3t("轮流上班","In order")
            case .champion: return r3t("昨日冠军","Yesterday’s winner")
            }
        }
    }
    enum Slot: Codable, Equatable, Hashable {
        case fallback, random, role(String)
    }
    struct Pin: Codable, Equatable {
        let day, id: String
    }
    enum Reason: Equatable {
        case unset, fixed, pin, random, weekly, queue, champion, tie, waiting, future, fallback, empty, noWinner, unavailable
        var label: String {
            switch self {
            case .unset: return r3t("请先选择伙伴","Choose a companion")
            case .fixed: return r3t("长期固定","Fixed companion")
            case .pin: return r3t("今天固定","Pinned for today")
            case .random: return r3t("随机收藏","Shuffled favorites")
            case .weekly: return r3t("星期指定","Weekday pick")
            case .queue: return r3t("轮流上班","In order")
            case .champion: return r3t("昨日冠军","Yesterday’s winner")
            case .tie: return r3t("并列第一中选取","Selected from tied winners")
            case .waiting: return r3t("恢复展示时确定","Decided when visible")
            case .future: return r3t("届时确定","To be decided")
            case .fallback: return r3t("使用后备伙伴","Using fallback")
            case .empty: return r3t("收藏不可用，改用后备","No eligible favorites, using fallback")
            case .noWinner: return r3t("无可核实的合格冠军，改用后备","No eligible verified winner, using fallback")
            case .unavailable: return r3t("伙伴不可用，请重新选择","Companion unavailable. Choose another.")
            }
        }
    }
    struct Pick: Equatable {
        let id: String?
        let reason: Reason
        static let unset = Pick(id:nil,reason:.unset)
    }

    var version = 1
    var revision: UUID?
    var mode: Mode = .fixed
    var consent = false
    var fixed: String?
    var fallback: String?
    var favorites = Set<String>()
    var excluded = Set<String>()
    var week = [Slot](repeating:.fallback, count:7)
    var queue = [String]()
    var start: String?
    var seed = UUID().uuidString
    var pin: Pin?
    var looks = [String:StudioGear]()

    init(legacy: StudioGear? = nil) {
        if let legacy, BuddyRoster.all.contains(legacy.id) {
            fixed = legacy.id
            looks[legacy.id] = legacy
            if !BuddyRoster.manual.contains(legacy.id) { fallback = legacy.id }
        }
    }

    func look(_ id: String) -> StudioGear {
        guard let saved = looks[id], saved.id == id else { return .plain(id) }
        return saved
    }

    var structurallyValid: Bool {
        version == 1 && revision != nil && !seed.isEmpty && week.count == 7 &&
            Set(queue).count == queue.count && (mode == .champion) == consent &&
            (mode != .queue || (start != nil && !queue.isEmpty)) &&
            [start, pin?.day].compactMap { $0 }.allSatisfy { day in
                day.count == 10 && RankDay.date(day).map { RankDay.key($0) == day } == true
            }
    }

    static func weekday(_ day: String) -> Int {
        guard let date = RankDay.date(day) else { return 0 }
        return (RankDay.calendar.component(.weekday,from:date)+5)%7
    }

    static func shuffle(seed: String, day: String, ids: Set<String>) -> String? {
        guard !ids.isEmpty else { return nil }
        let sorted = ids.sorted { $0.utf16.lexicographicallyPrecedes($1.utf16) }
        let input = [seed, day, sorted.joined(separator:",")].joined(separator:"|")
        let result = input.utf8.reduce(UInt32(2_166_136_261)) { ($0 ^ UInt32($1)) &* 16_777_619 }
        return sorted[Int(result) % sorted.count]
    }

    var eligible: Set<String> { BuddyRoster.all.subtracting(BuddyRoster.manual).subtracting(excluded) }
    var randomPool: Set<String> { favorites.intersection(eligible) }
    func restarts(_ old: Self) -> Bool { mode == .queue && (old.mode != .queue || old.queue != queue) }
    func unpins(_ old: Self) -> Bool { old.pin != nil && (mode != old.mode || fixed != old.fixed) }
    func prepared(from old: Self, today: String) -> Self {
        var result = self
        if restarts(old) { result.start = today }
        if unpins(old) || pin?.day != today { result.pin = nil }
        if mode != .champion { result.consent = false }
        return result
    }

    func issue() -> String? {
        let available = eligible
        if mode == .fixed {
            if let fixed, !BuddyRoster.all.contains(fixed) { return Reason.unavailable.label }
        } else if !available.contains(fallback ?? "") {
            return r3t("请选择可自动值班的后备伙伴。","Choose an eligible fallback companion.")
        }
        if (mode == .random || (mode == .weekly && week.contains(.random))) && randomPool.isEmpty {
            return r3t("请至少收藏一位可自动值班的伙伴。","Add at least one eligible favorite.")
        }
        if mode == .queue && queue.isEmpty { return r3t("请先添加轮班成员。","Add a companion to the queue.") }
        if let index = queue.firstIndex(where: { !available.contains($0) }) {
            return r3t("轮流名单第 \(index+1) 位不可用，请移除或替换。","Remove or replace queue entry \(index+1).")
        }
        for (index,slot) in week.enumerated() {
            if case .role(let id) = slot, !available.contains(id) {
                return r3t("第 \(index+1) 个星期格不可用，请重新选择。","Replace the unavailable companion in weekday slot \(index+1).")
            }
        }
        return nil
    }

    // A preview never has a reader. The host supplies a single-day reader only
    // when a committed choice is permitted to appear on the floating panel.
    func pick(day: String, today: String, visible: Bool, resources: Set<String> = BuddyRoster.all,
              read: ((String) -> [String])? = nil) -> Pick {
        let allowed = resources.subtracting(excluded).subtracting(BuddyRoster.manual)
        func backup(_ reason: Reason) -> Pick {
            guard let fallback, allowed.contains(fallback) else { return Pick(id:nil,reason:.unavailable) }
            return Pick(id:fallback,reason:reason)
        }
        func random() -> Pick {
            guard let id = Self.shuffle(seed:seed,day:day,ids:favorites.intersection(allowed)) else { return backup(.empty) }
            return Pick(id:id,reason:.random)
        }
        if let pin, pin.day == day && day == today {
            return resources.contains(pin.id) ? Pick(id:pin.id,reason:.pin) : backup(.fallback)
        }
        switch mode {
        case .fixed:
            guard let fixed else { return .unset }
            return resources.contains(fixed) ? Pick(id:fixed,reason:.fixed) : Pick(id:nil,reason:.unavailable)
        case .random: return random()
        case .weekly:
            let weekday = Self.weekday(day)
            guard week.indices.contains(weekday) else { return backup(.fallback) }
            switch week[weekday] {
            case .fallback: return backup(.fallback)
            case .random: return random()
            case .role(let id): return allowed.contains(id) ? Pick(id:id,reason:.weekly) : backup(.fallback)
            }
        case .queue:
            guard !queue.isEmpty, let start, let first = RankDay.date(start), let date = RankDay.date(day),
                  let days = RankDay.calendar.dateComponents([.day],from:first,to:date).day else { return backup(.fallback) }
            let id = queue[((days % queue.count) + queue.count) % queue.count]
            return allowed.contains(id) ? Pick(id:id,reason:.queue) : backup(.fallback)
        case .champion:
            guard consent else {
                return Pick(id:fixed.flatMap { resources.contains($0) ? $0 : nil },reason:.fixed)
            }
            guard day == today else { return Pick(id:nil,reason:.future) }
            guard visible else { return Pick(id:nil,reason:.waiting) }
            guard let read else { return Pick(id:nil,reason:.future) }
            let leaders = read(HistoryTimeline.shift(day,by:-1))
            for key in leaders {
                if let id = BuddyLabel.catalog[key]?.id, allowed.contains(id) {
                    return Pick(id:id,reason:leaders.count > 1 ? .tie : .champion)
                }
            }
            return backup(.noWinner)
        }
    }
}

// The single writer is the host, never the drawing surface. No event stream,
// rank table, task data, or auto-selected ID is serialized in a BuddyPlan.
@MainActor
final class BuddyRotation: ObservableObject {
    enum Display: Equatable { case off, digits, visible, protected }
    struct Stamp: Equatable {
        let revision: UUID?
        let day: String
        let lifetime: UUID
        let history: Int
    }
    struct Route: Equatable {
        let token = UUID()
        let stamp: Stamp
        let pin: String?
    }
    private struct Input: Equatable {
        let day: String
        let revision: UUID?
        let display: Display
        let history: Int
        let readable: Bool
        let archiveOK: Bool
    }

    private unowned let activity: ActivityStore
    private let defaults: UserDefaults?
    private var last: Input?
    private var lifetime = UUID()
    private var reloadRequired = true
    private var expired: UUID?
    private var concealedPin: (revision: UUID, day: String)?
    private var gear: StudioGear?
    @Published private(set) var plan = BuddyPlan()
    @Published private(set) var pick = BuddyPlan.Pick.unset
    @Published private(set) var display: Display = .off
    @Published private(set) var invalid = false
    @Published var route: Route?
    var changed: (() -> Void)?

    init(activity: ActivityStore, defaults: UserDefaults?) {
        self.activity = activity
        self.defaults = defaults
    }
    var stamp: Stamp {
        Stamp(revision:plan.revision,day:RankDay.key(),lifetime:lifetime,history:activity.historyRevision)
    }
    var usable: Bool {
        !activity.presentation && !activity.sessionHidden && !activity.privacy.blocked && !activity.buddyShielded
    }
    var hasCompanion: Bool { plan.pin != nil || plan.fixed != nil || plan.mode != .fixed }
    var editable: Bool { usable && !invalid && !reloadRequired && display != .protected }
    var legacy: StudioGear? {
        guard let bytes = defaults?.data(forKey:SavedBuddy.key), bytes.count <= 4096 else { return nil }
        return try? JSONDecoder().decode(StudioGear.self,from:bytes)
    }

    private func load() {
        reloadRequired = false
        let original = BuddyPlan(legacy:legacy)
        do {
            let saved = try activity.privacy.buddyPlan()
            let value = saved ?? original
            if plan.revision != value.revision || plan.fixed != value.fixed || plan.looks != value.looks || plan.pin != value.pin {
                plan = value
            }
            if invalid { invalid = false }
        } catch {
            if !invalid || plan.mode != .fixed { plan = original }
            invalid = true
        }
    }

    func conceal(at date: Date = .now) {
        // Keep no character or selection evidence while concealed. Observe the
        // host's day change even if the clock rolls back before unlocking.
        if let pin = plan.pin, let revision = plan.revision { concealedPin = (revision,pin.day) }
        if let concealedPin, concealedPin.day != RankDay.key(date) {
            expired = concealedPin.revision
            self.concealedPin = nil
        }
        guard !reloadRequired || display != .protected else { return }
        last = nil
        gear = nil
        reloadRequired = true
        lifetime = UUID()
        route = nil
        pick = .unset
        plan = BuddyPlan()
        display = .protected
    }

    func checked(_ outfit: StudioGear) -> StudioGear {
        guard outfit.needsUnlocks, let key = BuddyRoster.byID[outfit.id],
              activity.journalReadable, activity.archiveWarning == nil else {
            return outfit.checked(days:0,presses:0)
        }
        // Match JourneyAnalysis and the wardrobe: completed local days only.
        // Look up just this key, and only when a saved finish actually needs it.
        var days = 0, presses = 0
        for (day,row) in activity.localPersonalDays()
        where JourneyState.countsForWardrobe(day,row:row,today:activity.today) {
            days += 1
            if (1...4).contains(outfit.finish) { presses += min(50_000,max(0,row.keys[key] ?? 0)) }
            if days >= 30 && (!(1...4).contains(outfit.finish) || presses >= 50_000) { break }
        }
        return outfit.checked(days:days,presses:presses)
    }

    @discardableResult
    func refresh(_ requested: Display, reload: Bool = false) -> StudioGear? {
        guard requested != .protected, usable else { conceal(); return nil }
        let day = RankDay.key()
        if reload || reloadRequired {
            load()
            last = nil
            concealedPin = nil
        }
        if let pin = plan.pin, pin.day != day || expired == plan.revision {
            expired = plan.revision
            var next = plan
            next.pin = nil
            next.revision = UUID()
            do {
                try activity.privacy.saveBuddy(next,replacing:plan.revision)
                expired = nil
            } catch {
                // Even if storage is unavailable, a clock rollback cannot revive the pin.
                next.revision = plan.revision
                invalid = true
            }
            plan = next
        }
        let input = Input(day:day,revision:plan.revision,display:requested,history:activity.historyRevision,
                          readable:activity.journalReadable,archiveOK:activity.archiveWarning == nil)
        if last == input { return gear }
        last = input
        if display != requested { display = requested }
        let visible = requested == .visible
        let result = plan.pick(day:day,today:day,visible:visible) { [activity] yesterday in
            guard activity.journalReadable, activity.today == day, yesterday < day else { return [] }
            return (try? activity.localChampion(on:yesterday).leaders) ?? []
        }
        guard usable, day == RankDay.key(), plan.revision == input.revision,
              input.history == activity.historyRevision else { conceal(); return nil }
        if pick != result { pick = result }
        gear = visible ? result.id.map { checked(plan.look($0)) } : nil
        return gear
    }

    private func require(_ expected: Stamp) throws {
        guard editable, stamp == expected, expected.day == activity.today else { throw PrivacyFailure.outdated }
    }
    private func commit(_ updated: BuddyPlan, from expected: Stamp, fixedImage: Data? = nil,
                        joy: Data? = nil, legend: String? = nil) throws {
        try require(expected)
        let previous = plan
        var next = updated
        next.revision = UUID()
        guard next.structurallyValid else { throw PrivacyFailure.denied }
        let fixed = next.fixed.map(next.look)
        let updateFixed = fixed != previous.fixed.map(previous.look)
        let encoded = try fixed.map { try JSONEncoder().encode($0) }
        try activity.privacy.saveBuddy(next,replacing:expected.revision)
        plan = next
        if updateFixed, let defaults, let fixed, let encoded {
            // Only a deliberate change to the long-term look updates legacy sharing.
            // Never touch visibleKey, modeKey or the window enable flag here.
            defaults.set(encoded,forKey:SavedBuddy.key)
            defaults.set(fixedImage,forKey:SavedBuddy.imageKey)
            defaults.set(joy,forKey:SavedBuddy.joyKey)
            defaults.set(legend ?? fixed.id,forKey:SavedBuddy.legendKey)
            defaults.set(BuddyRoster.byID[fixed.id].flatMap { BuddyLabel.catalog[$0]?.hello },forKey:SavedBuddy.helloKey)
        }
        changed?()
        if updateFixed { NotificationCenter.default.post(name:SavedBuddy.didSaveNotification,object:nil) }
    }
    func save(_ draft: BuddyPlan, from expected: Stamp, approveChampion: Bool, image: Data? = nil) throws {
        try require(expected)
        var next = draft.prepared(from:plan,today:expected.day)
        guard next.issue() == nil, next.looks == plan.looks, draft.pin == plan.pin,
              draft.seed == plan.seed, next.fixed != nil || plan.fixed == nil
        else { throw PrivacyFailure.denied }
        next.consent = next.mode == .champion && (approveChampion || (plan.mode == .champion && plan.consent))
        guard next.mode != .champion || next.consent else { throw PrivacyFailure.denied }
        if next.fixed != plan.fixed, let id = next.fixed {
            guard next.mode == .fixed, BuddyRoster.all.contains(id) else { throw PrivacyFailure.denied }
            next.looks[id] = checked(next.look(id))
        }
        try commit(next,from:expected,fixedImage:image)
    }
    func saveLook(_ look: Drawing.Look, png: Data, joy: Data, setFixed: Bool, from expected: Stamp) throws {
        try require(expected)
        let gear = look.gear
        guard BuddyRoster.all.contains(gear.id), gear == checked(gear) else { throw PrivacyFailure.denied }
        var next = plan
        next.looks[gear.id] = gear
        if setFixed {
            next.mode = .fixed
            next.consent = false
            next.fixed = gear.id
            if next.fallback == nil && next.eligible.contains(gear.id) { next.fallback = gear.id }
        }
        try commit(next.prepared(from:plan,today:expected.day),from:expected,fixedImage:png,joy:joy,legend:look.legend)
    }
    func pin(_ id: String?, from expected: Stamp) throws {
        try require(expected)
        guard id.map(BuddyRoster.all.contains) ?? (plan.pin != nil) else { throw PrivacyFailure.denied }
        var next = plan
        next.pin = id.map { BuddyPlan.Pin(day:expected.day,id:$0) }
        try commit(next,from:expected)
    }
}

import AppKit
import ApplicationServices
import Carbon.HIToolbox

struct CursorDistance: Codable, Equatable {
    static let referenceMetersPerPoint = 0.0254 / 72

    var points = 0.0
    var meters = 0.0

    struct Display {
        let bounds: CGRect
        private let horizontal: Double
        private let vertical: Double

        init?(bounds: CGRect, millimeters: CGSize) {
            guard bounds.width > 0, bounds.height > 0,
                  millimeters.width.isFinite, millimeters.height.isFinite,
                  millimeters.width > 0, millimeters.height > 0 else { return nil }
            self.bounds = bounds
            horizontal = millimeters.width / (1_000 * bounds.width)
            vertical = millimeters.height / (1_000 * bounds.height)
        }

        var metersPerPoint: Double {
            distance(dx: bounds.width, dy: bounds.height) / hypot(bounds.width, bounds.height)
        }

        func distance(dx: Double, dy: Double) -> Double {
            hypot(dx * horizontal, dy * vertical)
        }

        func fraction(from point: CGPoint, dx: Double, dy: Double) -> Double {
            guard let x = interval(start: point.x, delta: dx, low: bounds.minX, high: bounds.maxX),
                  let y = interval(start: point.y, delta: dy, low: bounds.minY, high: bounds.maxY) else { return 0 }
            return max(0, min(x.upperBound, y.upperBound) - max(x.lowerBound, y.lowerBound))
        }

        private func interval(start: Double, delta: Double, low: Double, high: Double) -> ClosedRange<Double>? {
            if delta == 0 { return start >= low && start < high ? 0...1 : nil }
            let first = (low - start) / delta
            let second = (high - start) / delta
            let lower = max(0, min(first, second))
            let upper = min(1, max(first, second))
            return upper > lower ? lower...upper : nil
        }
    }

    mutating func record(from start: CGPoint, to end: CGPoint, length: Double, displays: [Display]) {
        let dx = end.x - start.x
        let dy = end.y - start.y
        if let display = displays.first(where: { $0.bounds.contains(start) && $0.bounds.contains(end) }) {
            points += length
            meters += display.distance(dx: dx, dy: dy)
            return
        }
        for display in displays {
            let fraction = display.fraction(from: start, dx: dx, dy: dy)
            points += length * fraction
            meters += display.distance(dx: dx, dy: dy) * fraction
        }
    }

    static func formatted(meters: Double) -> String {
        if meters == 0 { return "0 米" }
        if meters < 0.01 { return "小于 0.01 米" }
        let places = meters < 1 ? 2 : 1
        return "约 \(meters.formatted(.number.precision(.fractionLength(0...places)))) 米"
    }
}

enum MouseButton: Hashable {
    case left
    case right
}

struct MouseClicks: Codable, Equatable {
    var left = 0
    var right = 0

    var hasClicks: Bool { left > 0 || right > 0 }

    mutating func record(_ button: MouseButton) {
        switch button {
        case .left: left += 1
        case .right: right += 1
        }
    }
}

struct DailyActivity: Codable, Equatable {
    struct KeyFrequency: Identifiable {
        let name: String
        let count: Int

        var id: String { name }
    }

    var presses = 0
    var distance = 0.0
    var keys: [String: Int] = [:]
    var shortcuts: [Shortcut.ID: Int] = [:]
    var observedSeconds: Double?
    var shortcutKeysObserved: Int?
    var screenDistance: CursorDistance?
    var rhythm: [Int: RhythmBucket]?
    var mouseClicks: MouseClicks?

    var favoriteKeys: [String] {
        guard let maximum = keys.values.max(), maximum > 0 else { return [] }
        return keys.keys.filter { keys[$0] == maximum }.sorted()
    }

    var topKeys: [KeyFrequency] {
        let ranked = keys.compactMap { name, count -> KeyFrequency? in
            guard count > 0, name != KeyboardKey.unknown else { return nil }
            return KeyFrequency(name: name, count: count)
        }.sorted {
            $0.count == $1.count ? $0.name < $1.name : $0.count > $1.count
        }
        return Array(ranked.prefix(10))
    }

    var distancePoints: Int { Int(distance.rounded()) }
    var shortcutTotal: Int { shortcuts.values.reduce(0, +) }

    func cursorMeters(estimatedMetersPerPoint: Double) -> Double {
        let measured = screenDistance ?? CursorDistance()
        return measured.meters + max(0, distance - measured.points) * estimatedMetersPerPoint
    }

    mutating func record(_ press: KeyPress, countShortcuts: Bool) {
        if countShortcuts, !KeyboardKey.nonPrimaryNames.contains(press.name) {
            if shortcutKeysObserved == nil {
                shortcutKeysObserved = shortcuts.isEmpty ? 0 : keys.reduce(0) {
                    $0 + (KeyboardKey.nonPrimaryNames.contains($1.key) ? 0 : $1.value)
                }
            }
            shortcutKeysObserved? += 1
        }
        presses += 1
        keys[press.name, default: 0] += 1
        if countShortcuts, let id = press.shortcutID {
            shortcuts[id, default: 0] += 1
        }
    }
}

extension DailyActivity {
    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        presses = try values.decode(Int.self, forKey: .presses)
        distance = try values.decode(Double.self, forKey: .distance)
        keys = try values.decode([String: Int].self, forKey: .keys)
        shortcuts = try values.decodeIfPresent([Shortcut.ID: Int].self, forKey: .shortcuts) ?? [:]
        observedSeconds = try values.decodeIfPresent(Double.self, forKey: .observedSeconds)
        shortcutKeysObserved = try values.decodeIfPresent(Int.self, forKey: .shortcutKeysObserved)
        screenDistance = try values.decodeIfPresent(CursorDistance.self, forKey: .screenDistance)
        rhythm = try values.decodeIfPresent([Int: RhythmBucket].self, forKey: .rhythm)
        mouseClicks = try values.decodeIfPresent(MouseClicks.self, forKey: .mouseClicks)
    }
}

struct KeyPress {
    let name: String
    let shortcutID: Shortcut.ID?

    init(modifier name: String) {
        self.name = name
        shortcutID = nil
    }

    init?(code: Int64, flags: CGEventFlags, isRepeat: Bool, fnHeld: Bool) {
        guard !isRepeat else { return nil }
        name = KeyboardKey.names[code] ?? KeyboardKey.unknown
        shortcutID = ShortcutCatalog.match(keyCode: Int(code), flags: flags, fnHeld: fnHeld)?.id
    }
}

enum RankDay {
    static let zone = TimeZone(identifier: "Asia/Shanghai")!
    static var calendar: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = zone
        return calendar
    }

    static func key(_ date: Date = .now) -> String {
        let parts = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", parts.year!, parts.month!, parts.day!)
    }

    static func recent(from date: Date = .now) -> [String] {
        let calendar = calendar
        return (0..<30).compactMap {
            calendar.date(byAdding: .day, value: -$0, to: date).map { key($0) }
        }
    }

    static func label(_ day: String) -> String {
        let parts = day.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return day }
        return "\(parts[1])月\(parts[2])日"
    }

    static func date(_ key: String) -> Date? {
        let parts = key.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        return calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
    }

    static func referenceCutoff(for day: String) -> String {
        guard let date = date(day), let cutoff = calendar.date(byAdding: .day, value: -30, to: date)
        else { return day }
        return key(cutoff)
    }
}

struct SharedScore: Codable, Equatable {
    var day: String
    var presses = 0
    var distance = 0.0
}

struct ChallengeScore: Encodable {
    let day: String
    let topKey: String?
    let keyCount: Int
    let keyTotal: Int
    let altKey: String?
    let altKeyCount: Int
    let meters: Double
    let leftClicks: Int
    let rightClicks: Int

    var qualifyingKey: String? {
        keyTotal >= 80 && keyCount >= 10 && keyCount * 100 >= keyTotal * 8 ? topKey : nil
    }

    var qualifyingAltKey: String? {
        keyTotal >= 80 && altKeyCount >= 10 && altKeyCount * 100 >= keyTotal * 8 ? altKey : nil
    }
}

private struct ChallengeActivity: Codable {
    var keys: [String: Int] = [:]
    var meters = 0.0
    var clicks = MouseClicks()

    var hasActivity: Bool { !keys.isEmpty || meters > 0 || clicks.hasClicks }

    func score(day: String) -> ChallengeScore {
        let top = keys.max { first, second in
            first.value == second.value ? first.key > second.key : first.value < second.value
        }
        let alt = keys
            .filter { $0.key != "退格" && $0.key != "空格" && $0.value > 0 }
            .max { first, second in
                first.value == second.value ? first.key > second.key : first.value < second.value
            }
        return ChallengeScore(day: day, topKey: top?.key, keyCount: top?.value ?? 0,
                              keyTotal: keys.values.reduce(0, +),
                              altKey: alt?.key, altKeyCount: alt?.value ?? 0,
                              meters: meters,
                              leftClicks: clicks.left, rightClicks: clicks.right)
    }
}

private struct ActivityFile: Codable {
    var days: [String: DailyActivity] = [:]
    var shared: [String: SharedScore] = [:]
    var challenge: [String: ChallengeActivity]?
    var unlockedShortcuts: [Shortcut.ID: String]?
}

@MainActor
final class ActivityStore: ObservableObject {
    enum Status: String {
        case unauthorized = "待授权"
        case paused = "已暂停"
        case active = "统计中"
        case unavailable = "统计暂不可用"
    }

    @Published private(set) var status = Status.paused
    @Published private(set) var today = RankDay.key()
    @Published private(set) var days: [String: DailyActivity] = [:]
    @Published private(set) var unlockedShortcuts: [Shortcut.ID: String] = [:]
    @Published private(set) var storageWarning: String?
    @Published private(set) var estimatedMetersPerPoint = CursorDistance.referenceMetersPerPoint
    @Published var onboardingFinished = UserDefaults.standard.bool(forKey: "onboardingFinished")
    @Published var countsShortcuts = UserDefaults.standard.object(forKey: "countsShortcuts") as? Bool ?? true {
        didSet { UserDefaults.standard.set(countsShortcuts, forKey: "countsShortcuts") }
    }
    @Published var tagTheme = TagTheme(rawValue: UserDefaults.standard.string(forKey: "tagTheme") ?? "") ?? .general {
        didSet { UserDefaults.standard.set(tagTheme.rawValue, forKey: "tagTheme") }
    }
    let health = HealthReminderController()

    private var data = ActivityFile()
    private var dirty = false
    private var cannotReadHistory = false
    private let fileURL: URL
    private let listener = InputListener()
    private var publishTimer: Timer?
    private var saveTimer: Timer?
    private var observers: [(NotificationCenter, NSObjectProtocol)] = []
    private var isSuspended = false
    private var sessionInactive = false
    private var screenLocked = false
    private var observedAt: Date?
    private var tagHistoryDate: String?
    private var tagHistory: [TagDay] = []
    private(set) var settledKeyDiscovery: DailyDiscovery?
    private var displays: [CursorDistance.Display] = []
    private var rhythmDay: String?
    private var rhythmMinute: (stamp: Int, slot: Int)?
    private var activeRhythmMinutes: Set<Int> = []
    private var resumedRhythmMinute: Int?
    var sharesActivity = false {
        didSet {
            if oldValue != sharesActivity {
                lastPoint = nil
                lastPointDay = nil
            }
        }
    }
    var sharesChallengeDetails = false {
        didSet {
            if sharesChallengeDetails != oldValue { lastPoint = nil }
        }
    }

    var current: DailyActivity { days[today, default: DailyActivity()] }
    var todayQualifyingKey: String? { data.challenge?[today]?.score(day: today).qualifyingKey }
    var todayQualifyingAltKey: String? { data.challenge?[today]?.score(day: today).qualifyingAltKey }
    var todayChallengeMeters: Double { data.challenge?[today]?.meters ?? 0 }

    var hasLastWeekReport: Bool {
        let lastWeek = RhythmDay.week(containing: RankDay.date(today) ?? .now, offset: -1)
        return lastWeek.filter { (days[$0]?.presses ?? 0) > 0 }.count >= 3
    }

    func weeklyRecommendedShortcut(unlocked: Set<Shortcut.ID>) -> Shortcut? {
        let candidates = ShortcutCatalog.recommendedIDs.filter { !unlocked.contains($0) }
        guard !candidates.isEmpty else { return nil }
        let weekNum = RankDay.calendar.component(.weekOfYear, from: RankDay.date(today) ?? .now)
        let id = candidates[abs(weekNum) % candidates.count]
        return ShortcutCatalog.lookup(id)
    }

    func challengeMeters(from first: String, through last: String) -> Double {
        data.challenge?.reduce(0.0) { total, entry in
            entry.key >= first && entry.key <= last ? total + entry.value.meters : total
        } ?? 0
    }

    func tags(for day: String) -> DayTagReport {
        guard let record = days[day] else { return DayTagReport() }
        return DayTagEngine.evaluate(TagDay(date: day, activity: record),
                                     history: tagHistory, theme: tagTheme, live: day == today)
    }

    var canShareToday: Bool {
        !current.favoriteKeys.isEmpty || current.mouseClicks?.hasClicks == true ||
            !tags(for: today).confirmed.isEmpty || RhythmDay(current.rhythm).insight != nil
    }

    init(fileURL: URL = URL.applicationSupportDirectory.appending(path: "KeyMouseRank/activity.json")) {
        self.fileURL = fileURL
        do {
            data = try JSONDecoder().decode(ActivityFile.self, from: Data(contentsOf: fileURL))
            backfillUnlockedShortcuts()
            if let modified = try? fileURL.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate,
               RhythmDay.minuteStamp(modified) == RhythmDay.minuteStamp(.now) {
                resumedRhythmMinute = RhythmDay.minuteStamp(modified)
            }
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
            // A fresh installation starts with an empty history.
        } catch {
            cannotReadHistory = true
            storageWarning = "历史记录无法读取。清除本机历史后可重新保存。"
        }
        listener.onInput = { [weak self] in self?.record($0) }
        listener.onInterrupted = { [weak self] in self?.resetInput() }
        observeSession()
        refreshDisplays()
        tick()
        publishTimer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.tick() }
        }
        saveTimer = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.save() }
        }
    }

    func finishOnboarding() {
        onboardingFinished = true
        UserDefaults.standard.set(true, forKey: "onboardingFinished")
    }

    func requestPermission() {
        finishOnboarding()
        UserDefaults.standard.set(true, forKey: "collectActivity")
        if !CGPreflightListenEventAccess(), !CGRequestListenEventAccess() {
            if let url = URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent") {
                NSWorkspace.shared.open(url)
            }
        }
        tick()
    }

    func toggleTracking() {
        if UserDefaults.standard.bool(forKey: "collectActivity"), status != .unauthorized {
            UserDefaults.standard.set(false, forKey: "collectActivity")
            listener.stop()
            save()
        } else if CGPreflightListenEventAccess() {
            UserDefaults.standard.set(true, forKey: "collectActivity")
        } else {
            requestPermission()
        }
        tick()
    }

    func clearLocalHistory() {
        data.days.removeAll()
        data.unlockedShortcuts = nil
        activeRhythmMinutes.removeAll()
        resumedRhythmMinute = nil
        rhythmMinute = nil
        tagHistoryDate = nil
        observedAt = nil
        cannotReadHistory = false
        storageWarning = nil
        resetInput()
        dirty = true
        publish()
        save()
    }

    private func backfillUnlockedShortcuts() {
        var unlocked = data.unlockedShortcuts ?? [:]
        for day in data.days.keys.sorted() {
            guard let shortcuts = data.days[day]?.shortcuts else { continue }
            for (id, count) in shortcuts where count > 0 && unlocked[id] == nil {
                unlocked[id] = day
            }
        }
        if !unlocked.isEmpty { data.unlockedShortcuts = unlocked }
    }

    func clearSharedScores() {
        data.shared.removeAll()
        data.challenge = nil
        dirty = true
        save()
    }

    func clearChallengeScores() {
        data.challenge = nil
        dirty = true
        save()
    }

    func scores() -> [SharedScore] {
        let dates = Set(RankDay.recent())
        return data.shared.values.filter { dates.contains($0.day) }.sorted { $0.day < $1.day }
    }

    func challengeScores() -> [ChallengeScore] {
        RankDay.recent().compactMap { day in
            guard let contribution = data.challenge?[day], contribution.hasActivity else { return nil }
            return contribution.score(day: day)
        }
    }

    func save() {
        guard dirty, !cannotReadHistory else { return }
        do {
            try FileManager.default.createDirectory(at: fileURL.deletingLastPathComponent(),
                                                    withIntermediateDirectories: true,
                                                    attributes: [.posixPermissions: 0o700])
            try JSONEncoder().encode(data).write(to: fileURL, options: .atomic)
            dirty = false
            if storageWarning != nil { storageWarning = nil }
        } catch {
            if storageWarning == nil { storageWarning = "无法保存累计数据。应用会继续尝试保存。" }
        }
    }

    private var lastPoint: CGPoint?
    private var lastPointDay: String?

    private func record(_ input: InputListener.Input) {
        guard status == .active else { return }
        let now = Date.now
        let day = RankDay.key(now)
        let presses: Int
        let meters: Double
        let click: MouseButton?
        var challenge = sharesActivity && sharesChallengeDetails ? (data.challenge?[day] ?? ChallengeActivity()) : nil
        switch input {
        case .key(let press):
            data.days[day, default: DailyActivity()].record(press, countShortcuts: countsShortcuts)
            if countsShortcuts, let id = press.shortcutID, data.unlockedShortcuts?[id] == nil {
                if data.unlockedShortcuts == nil { data.unlockedShortcuts = [:] }
                data.unlockedShortcuts?[id] = day
            }
            if sharesActivity { data.shared[day, default: SharedScore(day: day)].presses += 1 }
            if !KeyboardKey.nonPrimaryNames.contains(press.name) { challenge?.keys[press.name, default: 0] += 1 }
            presses = 1
            meters = 0
            click = nil
        case .move(let point):
            defer {
                lastPoint = point
                lastPointDay = day
            }
            guard let previous = lastPoint, lastPointDay == day else { return }
            let segment = hypot(point.x - previous.x, point.y - previous.y)
            guard segment.isFinite, segment > 0 else { return }
            var record = data.days[day, default: DailyActivity()]
            var movement = CursorDistance()
            movement.record(from: previous, to: point, length: segment, displays: displays)
            record.screenDistance = CursorDistance(points: (record.screenDistance?.points ?? 0) + movement.points,
                                                   meters: (record.screenDistance?.meters ?? 0) + movement.meters)
            record.distance += segment
            data.days[day] = record
            if sharesActivity { data.shared[day, default: SharedScore(day: day)].distance += segment }
            challenge?.meters += movement.meters
            presses = 0
            meters = movement.meters + max(0, segment - movement.points) * estimatedMetersPerPoint
            click = nil
        case .click(let button):
            presses = 0
            meters = 0
            click = button
            challenge?.clicks.record(button)
        }
        if let challenge, challenge.hasActivity {
            if data.challenge == nil { data.challenge = [:] }
            data.challenge?[day] = challenge
        }
        var clicks = data.days[day]?.mouseClicks ?? MouseClicks()
        if let click { clicks.record(click) }
        data.days[day, default: DailyActivity()].mouseClicks = clicks
        recordRhythm(at: now, day: day, presses: presses, meters: meters, click: click)
        health.recordActivity(at: now, day: day)
        dirty = true
    }

    private func recordRhythm(at date: Date, day: String, presses: Int, meters: Double, click: MouseButton?) {
        if rhythmDay != day {
            rhythmDay = day
            activeRhythmMinutes.removeAll(keepingCapacity: true)
        }
        let stamp = RhythmDay.minuteStamp(date)
        if rhythmMinute?.stamp != stamp { rhythmMinute = (stamp, RhythmDay.slot(at: date)) }
        guard let slot = rhythmMinute?.slot else { return }
        if data.days[day]?.rhythm == nil { data.days[day]?.rhythm = [:] }
        let firstInMinute = activeRhythmMinutes.insert(stamp).inserted
        let hasPriorMinutes = (data.days[day]?.rhythm?[slot]?.activeMinutes ?? 0) > 0
        data.days[day]?.rhythm?[slot, default: RhythmBucket()]
            .add(presses: presses, meters: meters, click: click,
                 activeMinute: firstInMinute && (stamp != resumedRhythmMinute || !hasPriorMinutes))
    }

    private func resetInput() {
        lastPoint = nil
        lastPointDay = nil
        listener.resetState()
        health.resetStreak()
    }

    private func refreshDisplays() {
        let current = NSScreen.screens.compactMap { screen -> (id: CGDirectDisplayID, display: CursorDistance.Display)? in
            guard let number = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber else {
                return nil
            }
            let id = CGDirectDisplayID(number.uint32Value)
            guard CGDisplayMirrorsDisplay(id) == kCGNullDirectDisplay else { return nil }
            let bounds = CGDisplayBounds(id)
            var dimensions = CGDisplayScreenSize(id)
            let angle = abs(CGDisplayRotation(id).truncatingRemainder(dividingBy: 180))
            if angle == 90, (dimensions.width > dimensions.height) != (bounds.width > bounds.height) {
                dimensions = CGSize(width: dimensions.height, height: dimensions.width)
            }
            return CursorDistance.Display(bounds: bounds, millimeters: dimensions).map { (id, $0) }
        }
        displays = current.map(\.display)
        let reference = current.first(where: { $0.id == CGMainDisplayID() })?.display ?? displays.first
        estimatedMetersPerPoint = reference?.metersPerPoint ?? CursorDistance.referenceMetersPerPoint
        resetInput()
    }

    private func publish() {
        let day = RankDay.key()
        if tagHistoryDate != day {
            tagHistory = data.days.compactMap { date, activity in
                date < day ? TagDay(date: date, activity: activity) : nil
            }
            tagHistoryDate = day
            settledKeyDiscovery = DayTagEngine.settledKeyDiscovery(in: tagHistory, relativeTo: day)
        }
        if today != day { today = day }
        if days != data.days { days = data.days }
        let unlocked = data.unlockedShortcuts ?? [:]
        if unlockedShortcuts != unlocked { unlockedShortcuts = unlocked }
    }

    private func tick() {
        updateObservedTime()
        let allowed = CGPreflightListenEventAccess()
        let requested = UserDefaults.standard.bool(forKey: "collectActivity")
        var next = Status.paused
        if !allowed {
            next = .unauthorized
        } else if requested, !isSuspended, !sessionInactive, !screenLocked {
            next = listener.start() ? .active : .unavailable
        }
        if next != .active { listener.stop() }
        if next != status {
            resetInput()
            status = next
        }
        let cutoff = RankDay.recent().last!
        if data.shared.keys.contains(where: { $0 < cutoff }) {
            data.shared = data.shared.filter { $0.key >= cutoff }
            dirty = true
        }
        if let contributions = data.challenge, contributions.keys.contains(where: { $0 < cutoff }) {
            data.challenge = contributions.filter { $0.key >= cutoff }
            dirty = true
        }
        publish()
    }

    private func updateObservedTime() {
        let now = Date.now
        defer { observedAt = now }
        guard status == .active, let previous = observedAt else { return }
        let elapsed = now.timeIntervalSince(previous)
        guard elapsed > 0, elapsed <= 10 else { return }
        let day = RankDay.key(now)
        guard RankDay.key(previous) == day, var record = data.days[day] else { return }
        record.observedSeconds = (record.observedSeconds ?? 0) + elapsed
        data.days[day] = record
        dirty = true
    }

    private func observeSession() {
        let center = NSWorkspace.shared.notificationCenter
        observe(center, NSWorkspace.willSleepNotification) { $0.isSuspended = true; $0.tick(); $0.save() }
        observe(center, NSWorkspace.didWakeNotification) { $0.isSuspended = false; $0.resetInput(); $0.tick() }
        observe(center, NSWorkspace.sessionDidResignActiveNotification) { $0.sessionInactive = true; $0.tick(); $0.save() }
        observe(center, NSWorkspace.sessionDidBecomeActiveNotification) { $0.sessionInactive = false; $0.resetInput(); $0.tick() }
        let distributed = DistributedNotificationCenter.default()
        observe(distributed, .init("com.apple.screenIsLocked")) { $0.screenLocked = true; $0.tick(); $0.save() }
        observe(distributed, .init("com.apple.screenIsUnlocked")) { $0.screenLocked = false; $0.resetInput(); $0.tick() }
        observe(.default, NSApplication.didChangeScreenParametersNotification) { $0.refreshDisplays() }
    }

    private func observe(_ center: NotificationCenter, _ name: Notification.Name,
                         action: @escaping (ActivityStore) -> Void) {
        let token = center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { if let self { action(self) } }
        }
        observers.append((center, token))
    }
}

@MainActor
private final class InputListener {
    enum Input {
        case key(KeyPress)
        case move(CGPoint)
        case click(MouseButton)
    }

    var onInput: ((Input) -> Void)?
    var onInterrupted: (() -> Void)?
    private var tap: CFMachPort?
    private var source: CFRunLoopSource?
    private var downModifiers: Set<Int64> = []
    private var fnHeld = false
    private var pendingClicks: Set<MouseButton> = []

    func start() -> Bool {
        if let tap, CFMachPortIsValid(tap), CGEvent.tapIsEnabled(tap: tap) { return true }
        stop()
        let kinds: [CGEventType] = [.keyDown, .flagsChanged, .mouseMoved, .leftMouseDown, .leftMouseUp,
                                    .rightMouseDown, .rightMouseUp, .leftMouseDragged, .rightMouseDragged, .otherMouseDragged]
        let mask = kinds.reduce(CGEventMask(0)) { $0 | (1 << $1.rawValue) }
        guard let tap = CGEvent.tapCreate(tap: .cgSessionEventTap, place: .tailAppendEventTap,
                                          options: .listenOnly, eventsOfInterest: mask,
                                          callback: { _, type, event, info in
            guard let info else { return Unmanaged.passUnretained(event) }
            MainActor.assumeIsolated {
                Unmanaged<InputListener>.fromOpaque(info).takeUnretainedValue().receive(type, event)
            }
            return Unmanaged.passUnretained(event)
        }, userInfo: Unmanaged.passUnretained(self).toOpaque()),
              let source = CFMachPortCreateRunLoopSource(nil, tap, 0) else { return false }
        self.tap = tap
        self.source = source
        CFRunLoopAddSource(CFRunLoopGetMain(), source, .commonModes)
        CGEvent.tapEnable(tap: tap, enable: true)
        return true
    }

    func stop() {
        if let source { CFRunLoopRemoveSource(CFRunLoopGetMain(), source, .commonModes) }
        if let tap { CFMachPortInvalidate(tap) }
        source = nil
        tap = nil
        resetState()
    }

    func resetState() {
        downModifiers.removeAll()
        fnHeld = false
        pendingClicks.removeAll()
    }

    private func receive(_ type: CGEventType, _ event: CGEvent) {
        switch type {
        case .keyDown:
            let code = event.getIntegerValueField(.keyboardEventKeycode)
            let isRepeat = event.getIntegerValueField(.keyboardEventAutorepeat) != 0
            if let press = KeyPress(code: code, flags: event.flags, isRepeat: isRepeat, fnHeld: fnHeld) {
                onInput?(.key(press))
            }
        case .flagsChanged:
            let code = event.getIntegerValueField(.keyboardEventKeycode)
            if code == Int64(kVK_Function) {
                fnHeld = event.flags.contains(.maskSecondaryFn)
                return
            }
            guard let modifier = KeyboardKey.modifiers[code] else { return }
            if code == 57 {
                // Caps Lock produces a flags-change when it toggles in either direction.
                onInput?(.key(KeyPress(modifier: modifier.name)))
                return
            }
            let down = event.flags.contains(modifier.flag) &&
                (modifier.side == 0 || event.flags.rawValue & modifier.side != 0)
            if down {
                if downModifiers.insert(code).inserted { onInput?(.key(KeyPress(modifier: modifier.name))) }
            } else {
                downModifiers.remove(code)
            }
        case .leftMouseDown, .rightMouseDown:
            pendingClicks.insert(type == .leftMouseDown ? .left : .right)
            onInput?(.move(event.location))
        case .leftMouseUp, .rightMouseUp:
            let button: MouseButton = type == .leftMouseUp ? .left : .right
            if pendingClicks.remove(button) != nil { onInput?(.click(button)) }
        case .leftMouseDragged, .rightMouseDragged, .otherMouseDragged:
            pendingClicks.removeAll()
            onInput?(.move(event.location))
        case .mouseMoved:
            onInput?(.move(event.location))
        case .tapDisabledByTimeout, .tapDisabledByUserInput:
            onInterrupted?()
        default:
            break
        }
    }

}

enum KeyboardKey {
    static let unknown = "其他键"
    static let nonPrimaryNames = Set(modifiers.values.map(\.name)).union([unknown])

    static let modifiers: [Int64: (name: String, flag: CGEventFlags, side: UInt64)] = [
        54: ("⌘ Command", .maskCommand, 0x10), 55: ("⌘ Command", .maskCommand, 0x08),
        56: ("⇧ Shift", .maskShift, 0x02), 60: ("⇧ Shift", .maskShift, 0x04),
        58: ("⌥ Option", .maskAlternate, 0x20), 61: ("⌥ Option", .maskAlternate, 0x40),
        59: ("⌃ Control", .maskControl, 0x01), 62: ("⌃ Control", .maskControl, 0x2000),
        57: ("Caps Lock", .maskAlphaShift, 0)
    ]
    static let names: [Int64: String] = [
        0:"A", 1:"S", 2:"D", 3:"F", 4:"H", 5:"G", 6:"Z", 7:"X", 8:"C", 9:"V",
        11:"B", 12:"Q", 13:"W", 14:"E", 15:"R", 16:"Y", 17:"T", 18:"1", 19:"2",
        20:"3", 21:"4", 22:"6", 23:"5", 24:"=", 25:"9", 26:"7", 27:"-", 28:"8",
        29:"0", 30:"]", 31:"O", 32:"U", 33:"[", 34:"I", 35:"P", 36:"回车", 37:"L",
        38:"J", 39:"'", 40:"K", 41:";", 42:"反斜杠", 43:",", 44:"/", 45:"N", 46:"M",
        47:".", 48:"Tab", 49:"空格", 50:"反引号", 51:"退格", 53:"Esc", 65:"小键盘 .",
        67:"小键盘 *", 69:"小键盘 +", 71:"Clear", 75:"小键盘 /", 76:"小键盘回车",
        78:"小键盘 -", 81:"小键盘 =", 82:"小键盘 0", 83:"小键盘 1", 84:"小键盘 2",
        85:"小键盘 3", 86:"小键盘 4", 87:"小键盘 5", 88:"小键盘 6", 89:"小键盘 7",
        91:"小键盘 8", 92:"小键盘 9", 96:"F5", 97:"F6", 98:"F7", 99:"F3",
        100:"F8", 101:"F9", 103:"F11", 109:"F10", 111:"F12", 115:"Home",
        116:"Page Up", 117:"向前删除", 118:"F4", 119:"End", 120:"F2", 121:"Page Down",
        122:"F1", 123:"← 左", 124:"→ 右", 125:"↓ 下", 126:"↑ 上"
    ]
}

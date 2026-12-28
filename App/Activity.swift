import AppKit
import ApplicationServices
import Carbon.HIToolbox
import WidgetKit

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

        func interval(from point: CGPoint, dx: Double, dy: Double) -> ClosedRange<Double>? {
            guard let x = interval(start: point.x, delta: dx, low: bounds.minX, high: bounds.maxX),
                  let y = interval(start: point.y, delta: dy, low: bounds.minY, high: bounds.maxY) else { return nil }
            let lower = max(x.lowerBound, y.lowerBound)
            let upper = min(x.upperBound, y.upperBound)
            return upper > lower ? lower...upper : nil
        }

        func fraction(from point: CGPoint, dx: Double, dy: Double) -> Double {
            guard let range = interval(from: point, dx: dx, dy: dy) else { return 0 }
            return range.upperBound - range.lowerBound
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

    mutating func record(from start: CGPoint, to end: CGPoint, length: Double,
                         displays: [Display], fallbackMetersPerPoint: Double? = nil) {
        guard length.isFinite, length > 0 else { return }
        let dx = end.x - start.x
        let dy = end.y - start.y
        if let display = displays.first(where: { $0.bounds.contains(start) && $0.bounds.contains(end) }) {
            points += length
            meters += display.distance(dx: dx, dy: dy)
            return
        }
        var uncovered: [ClosedRange<Double>] = [0...1]
        var coveredFraction = 0.0
        for display in displays {
            guard !uncovered.isEmpty else { break }
            guard let hit = display.interval(from: start, dx: dx, dy: dy) else { continue }
            var matched = 0.0
            var nextUncovered: [ClosedRange<Double>] = []
            nextUncovered.reserveCapacity(uncovered.count + 1)
            for piece in uncovered {
                if hit.upperBound <= piece.lowerBound || hit.lowerBound >= piece.upperBound {
                    nextUncovered.append(piece)
                    continue
                }
                let overlapLow = max(piece.lowerBound, hit.lowerBound)
                let overlapHigh = min(piece.upperBound, hit.upperBound)
                if overlapHigh > overlapLow {
                    matched += overlapHigh - overlapLow
                    if overlapLow > piece.lowerBound {
                        nextUncovered.append(piece.lowerBound...overlapLow)
                    }
                    if overlapHigh < piece.upperBound {
                        nextUncovered.append(overlapHigh...piece.upperBound)
                    }
                } else {
                    nextUncovered.append(piece)
                }
            }
            uncovered = nextUncovered
            if matched > 0 {
                coveredFraction += matched
                meters += display.distance(dx: dx, dy: dy) * matched
            }
        }
        if let fallback = fallbackMetersPerPoint, fallback.isFinite, fallback > 0 {
            let remaining = uncovered.reduce(0.0) { $0 + ($1.upperBound - $1.lowerBound) }
            points += length
            if remaining > 0 {
                meters += length * remaining * fallback
            }
        } else if coveredFraction > 0 {
            points += length * coveredFraction
        }
    }

    static func formatted(meters: Double) -> String {
        if meters == 0 { return L10n.t("0 米", "0 m") }
        if meters < 0.01 { return L10n.t("小于 0.01 米", "< 0.01 m") }
        let places = meters < 1 ? 2 : 1
        let num = meters.formatted(.number.precision(.fractionLength(0...places)))
        return L10n.t("约 \(num) 米", "\(num) m")
    }
}

enum MouseButton: Hashable {
    case left
    case right
    case middle
}

struct MouseClicks: Codable, Equatable {
    var left = 0
    var right = 0
    var middle: Int?

    var middleCount: Int { middle ?? 0 }
    var totalCount: Int { left + right + middleCount }
    var hasClicks: Bool { left > 0 || right > 0 || middleCount > 0 }

    mutating func record(_ button: MouseButton) {
        switch button {
        case .left: left += 1
        case .right: right += 1
        case .middle: middle = (middle ?? 0) + 1
        }
    }
}

struct MouseScroll: Codable, Equatable {
    struct Sample: Equatable {
        let vertical: Double
        let horizontal: Double
        let notches: Int
        let continuousPoints: Double
    }

    static let pointsPerNotch = 54.0
    private static let maxRawDeltaPerEvent: UInt64 = 1_000
    private static let maxPointDeltaPerEvent = 100_000.0

    var verticalPoints = 0.0
    var horizontalPoints = 0.0
    var notches = 0
    var continuousPoints: Double? = nil

    var totalPoints: Double { verticalPoints + horizontalPoints }
    var verticalMeters: Double { verticalPoints * CursorDistance.referenceMetersPerPoint }
    var totalMeters: Double { totalPoints * CursorDistance.referenceMetersPerPoint }
    var hasScroll: Bool {
        (verticalPoints.isFinite && verticalPoints > 0) ||
            (horizontalPoints.isFinite && horizontalPoints > 0) ||
            notches > 0 ||
            (continuousPoints.map { $0.isFinite && $0 > 0 } ?? false)
    }

    mutating func record(vertical: Double, horizontal: Double, notches: Int, continuousPoints: Double? = nil) {
        if vertical > 0, vertical.isFinite { verticalPoints += vertical }
        if horizontal > 0, horizontal.isFinite { horizontalPoints += horizontal }
        if notches > 0 { self.notches += notches }
        if let continuousPoints, continuousPoints.isFinite, continuousPoints >= 0 {
            self.continuousPoints = (self.continuousPoints ?? 0) + continuousPoints
        }
    }

    static func sample(isContinuous: Int64, momentumPhase: Int64,
                       deltaAxis1: Int64, deltaAxis2: Int64,
                       pointDeltaAxis1: Double, pointDeltaAxis2: Double) -> (vertical: Double, horizontal: Double, notches: Int)? {
        guard let sampled = sample(
            isContinuous: isContinuous,
            momentumPhase: momentumPhase,
            deltaAxis1: deltaAxis1,
            deltaAxis2: deltaAxis2,
            rawDeltaAxis1: deltaAxis1,
            rawDeltaAxis2: deltaAxis2,
            pointDeltaAxis1: pointDeltaAxis1,
            pointDeltaAxis2: pointDeltaAxis2
        ) else { return nil }
        if isContinuous != 0 {
            return (abs(pointDeltaAxis1), abs(pointDeltaAxis2), 0)
        }
        return (sampled.vertical, sampled.horizontal, sampled.notches)
    }

    static func sample(isContinuous: Int64, momentumPhase: Int64,
                       deltaAxis1: Int64, deltaAxis2: Int64,
                       rawDeltaAxis1: Int64, rawDeltaAxis2: Int64,
                       pointDeltaAxis1: Double, pointDeltaAxis2: Double,
                       display: CursorDistance.Display? = nil,
                       fallbackMetersPerPoint: Double = CursorDistance.referenceMetersPerPoint) -> Sample? {
        // Filter out trackpad / Magic Mouse inertial momentum after finger lift.
        guard momentumPhase == 0 else { return nil }
        guard pointDeltaAxis1.isFinite, pointDeltaAxis2.isFinite else { return nil }
        let pv = abs(pointDeltaAxis1)
        let ph = abs(pointDeltaAxis2)
        guard pv <= maxPointDeltaPerEvent, ph <= maxPointDeltaPerEvent else { return nil }
        let fallbackRate = (fallbackMetersPerPoint.isFinite && fallbackMetersPerPoint > 0)
            ? fallbackMetersPerPoint
            : CursorDistance.referenceMetersPerPoint

        func referenceComponents(vertical v: Double, horizontal h: Double) -> (vertical: Double, horizontal: Double) {
            let sum = v + h
            guard sum > 0 else { return (0, 0) }
            let meters = display?.distance(dx: h, dy: v) ?? (hypot(v, h) * fallbackRate)
            let totalRefPoints = meters / CursorDistance.referenceMetersPerPoint
            return (totalRefPoints * (v / sum), totalRefPoints * (h / sum))
        }

        if isContinuous == 0 {
            let rawVMag = rawDeltaAxis1.magnitude
            let rawHMag = rawDeltaAxis2.magnitude
            let rawAvailable = (rawVMag > 0 || rawHMag > 0) &&
                rawVMag <= maxRawDeltaPerEvent &&
                rawHMag <= maxRawDeltaPerEvent
            let notchV: Int
            let notchH: Int
            if rawAvailable {
                notchV = Int(rawVMag)
                notchH = Int(rawHMag)
            } else {
                notchV = (rawDeltaAxis1 != 0 || deltaAxis1 != 0 || pv > 0) ? 1 : 0
                notchH = (rawDeltaAxis2 != 0 || deltaAxis2 != 0 || ph > 0) ? 1 : 0
            }
            let notchCount = notchV + notchH
            guard notchCount > 0 else { return nil }
            if pv > 0 || ph > 0 {
                let (v, h) = referenceComponents(vertical: pv, horizontal: ph)
                guard v.isFinite, h.isFinite else { return nil }
                return Sample(vertical: v, horizontal: h, notches: notchCount, continuousPoints: 0)
            }
            let fv = Double(notchV) * pointsPerNotch
            let fh = Double(notchH) * pointsPerNotch
            let sum = fv + fh
            let total = hypot(fv, fh)
            return Sample(vertical: total * (fv / sum),
                          horizontal: total * (fh / sum),
                          notches: notchCount,
                          continuousPoints: 0)
        }

        guard pv > 0 || ph > 0 else { return nil }
        let (v, h) = referenceComponents(vertical: pv, horizontal: ph)
        let continuous = hypot(pv, ph)
        guard v.isFinite, h.isFinite, continuous.isFinite else { return nil }
        return Sample(vertical: v, horizontal: h, notches: 0, continuousPoints: continuous)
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
    var scroll: MouseScroll?
    // Only an explicit source flag establishes partial coverage on legacy days.
    var partial: Bool?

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

    mutating func mergeAdditive(_ other: DailyActivity, estimatedMetersPerPoint: Double) {
        presses += other.presses
        let selfMeters = cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint)
        let otherMeters = other.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint)
        distance += other.distance
        if screenDistance != nil || other.screenDistance != nil {
            screenDistance = CursorDistance(points: distance, meters: selfMeters + otherMeters)
        }
        for (key, count) in other.keys {
            keys[key, default: 0] += count
        }
        for (id, count) in other.shortcuts {
            shortcuts[id, default: 0] += count
        }
        if let obs = other.observedSeconds {
            observedSeconds = max(observedSeconds ?? 0,obs)
        }
        if let sk = other.shortcutKeysObserved {
            shortcutKeysObserved = (shortcutKeysObserved ?? 0) + sk
        }
        if let otherRhythm = other.rhythm {
            var target = rhythm ?? [:]
            for (slot, bucket) in otherRhythm {
                var existing = target[slot] ?? RhythmBucket()
                // Counts add, but simultaneous activity occupies the same quarter hour.
                let minutes = max(existing.activeMinutes, bucket.activeMinutes)
                existing.merge(bucket)
                existing.activeMinutes = min(15,minutes)
                target[slot] = existing
            }
            rhythm = target
        }
        if let clicks = other.mouseClicks {
            var target = mouseClicks ?? MouseClicks()
            target.left += clicks.left
            target.right += clicks.right
            let totalMiddle = target.middleCount + clicks.middleCount
            target.middle = totalMiddle > 0 ? totalMiddle : nil
            mouseClicks = target
        }
        if let otherScroll = other.scroll {
            var target = scroll ?? MouseScroll()
            target.record(vertical: otherScroll.verticalPoints,
                          horizontal: otherScroll.horizontalPoints,
                          notches: otherScroll.notches,
                          continuousPoints: otherScroll.continuousPoints)
            scroll = target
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
        scroll = try values.decodeIfPresent(MouseScroll.self, forKey: .scroll)
        partial = try values.decodeIfPresent(Bool.self, forKey: .partial)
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

// Per-consumer cache. Never assume local time or a fixed number of seconds
// per day, and recompute in either direction on a clock change.
struct BeijingDayCache {
    private var range: DateInterval?
    private var value = ""
    mutating func key(_ date: Date) -> String {
        if let range, date >= range.start && date < range.end { return value }
        range = RankDay.calendar.dateInterval(of: .day, for: date)
        value = RankDay.key(date)
        return value
    }
}

enum RankDay {
    static let zone = TimeZone(identifier: "Asia/Shanghai")!
    static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = zone
        return calendar
    }()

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
        return L10n.t("\(parts[1])月\(parts[2])日", "\(parts[1])/\(parts[2])")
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
    let scrollMeters: Double?
    let scrollNotches: Int?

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
    var scrollMeters: Double?
    var scrollNotches: Int?

    var hasActivity: Bool {
        !keys.isEmpty || meters > 0 || clicks.hasClicks || (scrollMeters ?? 0) > 0 || (scrollNotches ?? 0) > 0
    }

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
                              leftClicks: clicks.left, rightClicks: clicks.right,
                              scrollMeters: scrollMeters ?? 0,
                              scrollNotches: scrollNotches ?? 0)
    }
}

struct DailyGoalsConfig: Codable, Equatable {
    static let defaultsKey = "dailyGoalsConfig"

    var dailyPressGoal: Int = 12_000
    var dailyCursorGoalMeters: Double = 150
    var handCarePressCap: Int = 25_000
    var sedentaryMinutesCap: Int = 50
    var remindersEnabled: Bool = true

    static func load() -> DailyGoalsConfig {
        guard let data = UserDefaults.standard.data(forKey: defaultsKey),
              let decoded = try? JSONDecoder().decode(DailyGoalsConfig.self, from: data) else {
            return DailyGoalsConfig()
        }
        return decoded
    }

    func save() {
        if let data = try? JSONEncoder().encode(self) {
            UserDefaults.standard.set(data, forKey: Self.defaultsKey)
        }
    }
}

struct ExternalDeviceSnapshot: Codable, Equatable, Identifiable {
    var deviceId: String
    var label: String
    var platform: String?
    var importedAt: String
    var days: [String: DailyActivity]

    var id: String { deviceId }
    var totalPresses: Int { days.values.reduce(0) { $0 + $1.presses } }
}

private struct ActivityFile: Codable {
    var days: [String: DailyActivity] = [:]
    var shared: [String: SharedScore] = [:]
    var challenge: [String: ChallengeActivity]?
    var groupShared: [String: [String: SharedScore]]?
    var groupChallenge: [String: [String: ChallengeActivity]]?
    var unlockedShortcuts: [Shortcut.ID: String]?
    var externalDevices: [String: ExternalDeviceSnapshot]?

    init() {}

    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        days = try values.decodeIfPresent([String: DailyActivity].self, forKey: .days) ?? [:]
        shared = try values.decodeIfPresent([String: SharedScore].self, forKey: .shared) ?? [:]
        challenge = try values.decodeIfPresent([String: ChallengeActivity].self, forKey: .challenge)
        groupShared = try values.decodeIfPresent([String: [String: SharedScore]].self, forKey: .groupShared)
        groupChallenge = try values.decodeIfPresent([String: [String: ChallengeActivity]].self, forKey: .groupChallenge)
        unlockedShortcuts = try values.decodeIfPresent([Shortcut.ID: String].self, forKey: .unlockedShortcuts)
        externalDevices = try values.decodeIfPresent([String: ExternalDeviceSnapshot].self, forKey: .externalDevices)
    }
}

struct LocalHistoryBackup: Codable, Equatable {
    var version: Int
    var exportedAt: String
    var deviceId: String?
    var deviceLabel: String?
    var platform: String?
    var days: [String: DailyActivity]
    var unlockedShortcuts: [Shortcut.ID: String]?

    init(version: Int, exportedAt: String, deviceId: String? = nil, deviceLabel: String? = nil,
         platform: String? = nil, days: [String: DailyActivity], unlockedShortcuts: [Shortcut.ID: String]? = nil) {
        self.version = version
        self.exportedAt = exportedAt
        self.deviceId = deviceId
        self.deviceLabel = deviceLabel
        self.platform = platform
        self.days = days
        self.unlockedShortcuts = unlockedShortcuts
    }
}

enum BackupImportMode {
    case merge
    case replace
    case externalDevice
}

enum BackupError: LocalizedError, Equatable {
    case staleSnapshot
    case writeFailed
    case invalidFormat
    case invalidDayKey(String)
    case invalidValues(String)

    var errorDescription: String? {
        switch self {
        case .staleSnapshot:
            return L10n.t("已有更新的设备快照，已保留现有数据。", "A newer snapshot is already available.")
        case .writeFailed:
            return L10n.t("数据尚未保存，应用会重试。", "Changes have not been saved. Retrying.")
        case .invalidFormat:
            return "备份文件格式无效，无法解析为本机汇总记录。"
        case .invalidDayKey(let day):
            return "备份中包含无效日期键「\(day)」，已取消导入。"
        case .invalidValues(let day):
            return "备份中「\(day)」的统计数值异常，已取消导入。"
        }
    }
}

@MainActor
final class ActivityStore: ObservableObject {
    enum Status: String {
        case unauthorized = "待授权"
        case paused = "已暂停"
        case active = "统计中"
        case unavailable = "统计暂不可用"
    }

    private struct ExecutableStamp: Equatable {
        let inode: UInt64?
        let modifiedAt: Date?

        static func read(_ url: URL) -> ExecutableStamp? {
            guard let attrs = try? FileManager.default.attributesOfItem(atPath: url.path) else { return nil }
            let inode = (attrs[.systemFileNumber] as? NSNumber)?.uint64Value
            let modifiedAt = attrs[.modificationDate] as? Date
            guard inode != nil || modifiedAt != nil else { return nil }
            return ExecutableStamp(inode: inode, modifiedAt: modifiedAt)
        }
    }

    private struct PendingMove {
        let day: String
        let minuteStamp: Int
        let startedAt: Date
        var lastDate: Date
        var points: Double = 0
        var meters: Double = 0
    }

    private struct PendingScroll {
        let day: String
        let minuteStamp: Int
        let startedAt: Date
        var lastDate: Date
        var verticalPoints: Double = 0
        var horizontalPoints: Double = 0
        var notches: Int = 0
        var continuousPoints: Double = 0
    }

    private static let moveFlushInterval: TimeInterval = 0.25
    private nonisolated static let defaultFileURL = URL.applicationSupportDirectory.appending(path: "KeyMouseRank/activity.json")

    @Published private(set) var sessionHidden = false
    @Published private(set) var status = Status.paused
    @Published private(set) var today = RankDay.key()
    @Published private(set) var current = DailyActivity()
    @Published private(set) var days: [String: DailyActivity] = [:]
    @Published private(set) var externalDevices: [ExternalDeviceSnapshot] = []
    @Published private(set) var streak = WorkdayStreakStats(
        currentStreak: 0, longestStreak: 0, weekendBonusDays: 0, bestPressDay: nil, bestDistanceDay: nil
    )
    @Published private(set) var unlockedShortcuts: [Shortcut.ID: String] = [:]
    @Published private(set) var storageWarning: String?
    @Published private(set) var permissionWarning: String?
    @Published private(set) var estimatedMetersPerPoint = CursorDistance.referenceMetersPerPoint
    let deviceID: String
    @Published var deviceLabel: String {
        didSet { UserDefaults.standard.set(deviceLabel, forKey: "deviceLabel") }
    }
    @Published var onboardingFinished = UserDefaults.standard.bool(forKey: "onboardingFinished")
    let privacy: AppPrivacy
    lazy var rotation = BuddyRotation(activity:self, defaults:fileURL == Self.defaultFileURL ? .standard : nil)
    var countsShortcuts: Bool { !privacy.blocked && privacy.state.globalShort }
    @Published private(set) var presentation = false
    @Published private(set) var presentationPaused = false
    @Published private(set) var privacyRevision = 0
    private var sensitiveDepth = 0
    @Published private(set) var buddyShielded = false
    private var taskMoveReady = false
    private var ending = false
    var onHideShortcut: (() -> Void)?
    var onSessionUnavailable: (() -> Void)?
    var canSendScores: Bool { !ending && !sessionHidden && !privacy.blocked && storageWarning == nil }
    var canControlTask: Bool { status == .active && !collectionBlocked && !presentation && !sessionHidden }
    private var collectionBlocked: Bool {
        ending || sessionHidden || presentationPaused || sensitiveDepth > 0 || !privacy.permitted ||
            listener.gameFocused || IsSecureEventInputEnabled()
    }
    func beginSensitive() {
        sensitiveDepth += 1
        if sensitiveDepth == 1 { buddyShielded = true }
        resetInput()
        tick()
    }
    func endSensitive() {
        sensitiveDepth = max(0, sensitiveDepth - 1)
        if sensitiveDepth == 0 { buddyShielded = false }
        resetInput()
        tick()
    }
    func presentPrivately(_ enabled: Bool, pause: Bool = false) {
        guard !sessionHidden || enabled else { return }
        if enabled { privacy.interruptTask() }
        presentation = enabled
        presentationPaused = enabled && pause
        privacy.discardDrafts()
        privacy.changed()
        tick()
    }
    func pauseFor(_ minutes: Int?) {
        resetInput()
        do {
            try privacy.pause(minutes)
            if minutes == nil {
                UserDefaults.standard.set(true, forKey: "collectActivity")
                if !CGPreflightListenEventAccess() { requestPermission() }
            }
        } catch { listener.stop() }
        tick()
    }
    func shutdown(clean: Bool) {
        ending = true
        privacy.markGap()
        listener.stop()
        resetInput()
        save(synchronous: true)
        if clean && storageWarning == nil { privacy.finish() }
    }
    func privacySnapshot(_ request: [String: Any], friends: FriendsStore) -> [String: Any] {
        let covered = presentation || sessionHidden
        var out = privacy.snapshot(covered ? [:] : request)
        out["protected"] = covered
        out["showPause"] = presentationPaused
        out["paused"] = privacy.state.paused || !UserDefaults.standard.bool(forKey: "collectActivity") || presentationPaused
        if privacy.fault.isEmpty && (status == .unauthorized || status == .unavailable) { out["fault"] = "permission" }
        if covered { out["apps"] = [] }
        out["folder"] = syncFolderPath != nil
        let page = request["page"] as? String
        if page == "tasks" {
            out["available"] = status == .active && !collectionBlocked && !covered
            return out
        }
        if page == "compare" || page == "calendar" || request["weeklyTotals"] != nil || request["weeklyKey"] != nil { return out }
        let groups = friends.privacySnapshot(detailed: !covered && page == "sharing")
        if !covered && page == "local" {
            out["groups"] = zip(groups, friends.groups).map { item, g in item.merging(["title":g.membership.title]) { _, new in new } }
        } else { out["groups"] = groups }
        if friends.privacyAvailable { out["unconfirmedRemovals"] = friends.unconfirmedRemovals }
        else { out["groups"] = nil }
        return out
    }
    func privacyRequest(_ request: [String: Any], friends: FriendsStore, selectedApplication: URL? = nil) async throws -> [String: Any] {
        guard !sessionHidden && !presentation else { throw PrivacyFailure.denied }
        let action = request["action"] as? String
        if request["page"] as? String == "week" {
            guard action == "read" else { throw PrivacyFailure.denied }
            return try weeklyRead(request)
        }
        var extra = [String: Any]()
        if request["page"] as? String == "tasks" {
            guard sensitiveDepth == 0, action == "read" || action == "task" else { throw PrivacyFailure.denied }
            // A menu may have opened before the Beijing day changed.
            privacy.expire()
            if action == "task" {
                try privacy.taskCommand(request, available:status == .active && !collectionBlocked)
                if let op = request["op"] as? String, ["start","resume","repeat"].contains(op) {
                    // Drop pre-start movement and pending clicks. Buffered global
                    // counts already belong to the global ledger and stay there.
                    taskMoveReady = false
                    listener.resetState()
                }
                privacyRevision = privacy.revision
            }
            var reply = privacySnapshot(["page":"tasks","timerOnly":true], friends:friends)
            if request["timerOnly"] as? Bool == true || reply["taskCount"] == nil { return reply }
            let stamp = privacy.revision
            let query = try privacy.taskReview(request)
            let result = await Task.detached(priority:.userInitiated) { try? query.read() }.value
            guard !presentation, !sessionHidden, sensitiveDepth == 0, !privacy.blocked, privacy.revision == stamp,
                  query.today == reply["today"] as? String, query.today == RankDay.key()
                else { throw PrivacyFailure.outdated }
            if let result { reply.merge(result) { _,v in v } }
            else { reply["taskError"] = true }
            return reply
        }
        if action == "task" { throw PrivacyFailure.denied }
        if request["page"] as? String == "calendar" || request["weeklyTotals"] != nil || request["weeklyKey"] != nil {
            guard action == "read" else { throw PrivacyFailure.denied }
        }
        if request["page"] as? String == "compare", action != "read" { throw PrivacyFailure.denied }
        // Include pending motion and elapsed time in the snapshot being checked.
        if action == "check" { tick() }
        if action == "restore" && privacy.state.recovery {
            try privacy.validate(request)
            guard request["confirmed"] as? Bool == true else { throw PrivacyFailure.denied }
            try friends.blockScores()
        }
        if action == "group" {
            privacy.expire()
            let op = request["op"] as? String ?? ""
            guard request["revision"] as? Int == privacy.revision else { throw PrivacyFailure.outdated }
            guard request["confirmed"] as? Bool == true || ["verify","members","retry","retryChallenge","retryPlatform","retryDisable","retryLeave"].contains(op),
                  canSendScores || !["enable","enableChallenge","enablePlatform","resume"].contains(op) else { throw PrivacyFailure.denied }
            try await friends.handlePrivacy(request)
        } else if action == "wipe" {
            resetInput()
            try privacy.wipe(request) { extended in
                if extended { try friends.blockScores() }
                clearLocalHistory(extended: extended)
                guard storageWarning == nil && archiveWarning == nil,
                      fileURL != Self.defaultFileURL || SavedBuddy.cleared else { throw PrivacyFailure.incomplete }
            }
        } else {
            extra = try privacy.command(request, selectedApplication:selectedApplication)
        }
        guard !sessionHidden && !presentation else { throw PrivacyFailure.denied }
        if action != "read" && action != "check" { tick() }
        return privacySnapshot(request, friends: friends).merging(extra) { _, new in new }
    }
    @Published var tagTheme = TagTheme(rawValue: UserDefaults.standard.string(forKey: "tagTheme") ?? "") ?? .general {
        didSet { UserDefaults.standard.set(tagTheme.rawValue, forKey: "tagTheme") }
    }
    @Published var goals = DailyGoalsConfig.load() {
        didSet {
            goals.save()
            syncWidgetSnapshot(force: true)
        }
    }
    @Published private(set) var syncFolderPath: String?
    @Published private(set) var lastSyncAt: Date?
    @Published private(set) var syncFolderNotice: String?
    let health = HealthReminderController()

    private var data = ActivityFile()
    @Published private(set) var historyRevision = 0
    @Published private(set) var archiveWarning: String?
    private var archivedDays: [String: DailyActivity] = [:]
    private var unavailableArchiveYears = Set<Int>()
    private var archiveWriteFailed = false
    private var dirty = false
    private var syncFolderDirty = false
    private var cannotReadHistory = false
    private let fileURL: URL
    private let executableURL: URL?
    private let initialExecutableStamp: ExecutableStamp?
    private let saveQueue = DispatchQueue(label: "com.opc.keymouserank.save", qos: .utility)
    private let listener = InputListener()
    private var publishTimer: Timer?
    private var saveTimer: Timer?
    private var syncFolderURL: URL?
    private var syncFolderBookmarkActive = false
    private var syncFolderWatcher: DispatchSourceFileSystemObject?
    private var syncFolderFD: Int32 = -1
    private var lastSyncWriteAt = Date.distantPast
    private var lastSyncScanAt = Date.distantPast
    private var lastHandCareNotifiedDay: String?
    private var observers: [(NotificationCenter, NSObjectProtocol)] = []
    enum SessionInterruption { case sleep, inactive, locked }
    private var sessionInterruptions: Set<SessionInterruption> = []
    private var observedAt: Date?
    private var tagHistoryDate: String?
    private var tagHistory: [TagDay] = []
    private(set) var settledKeyDiscovery: DailyDiscovery?
    private var displays: [CursorDistance.Display] = []
    private var rhythmDay: String?
    private var rhythmMinute: (stamp: Int, slot: Int)?
    private var activeRhythmMinutes: Set<Int> = []
    private var resumedRhythmMinute: Int?
    private var pendingMove: PendingMove?
    private var pendingScroll: PendingScroll?
    private var cachedDayKey = ""
    private var cachedDayStart = Date.distantFuture
    private var cachedNextMidnight = Date.distantPast
    private var todayInputDirty = false
    private var observedSecondsDirty = false
    private var observedTickCount = 0
    private var executableCheckTick = 0
    private var unlockedShortcutsDirty = true
    private var todayQualifiesStreak = false
    private var lastWidgetSyncAt = Date.distantPast
    var activeSharedMemberIDs: Set<String> = [] {
        willSet {
            if newValue != activeSharedMemberIDs {
                flushPendingMove()
                lastPoint = nil
                lastPointDay = nil
            }
        }
    }
    var activeChallengeMemberIDs: Set<String> = [] {
        willSet {
            if newValue != activeChallengeMemberIDs {
                flushPendingMove()
                lastPoint = nil
                lastPointDay = nil
            }
        }
    }

    func todayQualifyingKey(for memberID: String) -> String? {
        data.groupChallenge?[memberID]?[today]?.score(day: today).qualifyingKey
    }

    func todayQualifyingAltKey(for memberID: String) -> String? {
        data.groupChallenge?[memberID]?[today]?.score(day: today).qualifyingAltKey
    }

    func todayChallengeMeters(for memberID: String) -> Double {
        let saved = data.groupChallenge?[memberID]?[today]?.meters ?? 0
        guard activeSharedMemberIDs.contains(memberID), activeChallengeMemberIDs.contains(memberID),
              let pending = pendingMove, pending.day == today else { return saved }
        return saved + pending.meters
    }

    var hasLastWeekReport: Bool {
        let lastWeek = RhythmDay.week(containing: RankDay.date(today) ?? .now, offset: -1)
        return lastWeek.filter { (days[$0]?.presses ?? 0) > 0 }.count >= 3
    }

    var hasCurrentWeekReport: Bool {
        let thisWeek = RhythmDay.week(containing: RankDay.date(today) ?? .now, offset: 0)
        return thisWeek.filter { (days[$0]?.presses ?? 0) > 0 }.count >= 3
    }

    var hasLastMonthReport: Bool {
        guard let date = RankDay.date(today),
              let prevMonth = RankDay.calendar.date(byAdding: .month, value: -1, to: date) else { return false }
        let comps = RankDay.calendar.dateComponents([.year, .month], from: prevMonth)
        let prefix = String(format: "%04d-%02d-", comps.year ?? 2026, comps.month ?? 1)
        return days.filter { $0.key.hasPrefix(prefix) && $0.value.presses > 0 }.count >= 3
    }

    func weeklyRecommendedShortcut(unlocked: Set<Shortcut.ID>) -> Shortcut? {
        let candidates = ShortcutCatalog.recommendedIDs.filter { !unlocked.contains($0) }
        guard !candidates.isEmpty else { return nil }
        let weekNum = RankDay.calendar.component(.weekOfYear, from: RankDay.date(today) ?? .now)
        let id = candidates[abs(weekNum) % candidates.count]
        return ShortcutCatalog.lookup(id)
    }

    func challengeMeters(for memberID: String, from first: String, through last: String) -> Double {
        let saved = data.groupChallenge?[memberID]?.reduce(0.0) { total, entry in
            entry.key >= first && entry.key <= last ? total + entry.value.meters : total
        } ?? 0
        guard activeSharedMemberIDs.contains(memberID), activeChallengeMemberIDs.contains(memberID),
              let pending = pendingMove, pending.day >= first, pending.day <= last else { return saved }
        return saved + pending.meters
    }

    func tags(for day: String) -> DayTagReport {
        let record = day == today ? current : days[day]
        guard let record else { return DayTagReport() }
        return DayTagEngine.evaluate(TagDay(date: day, activity: record),
                                     history: tagHistory, theme: tagTheme, live: day == today)
    }

    var canShareToday: Bool {
        !current.favoriteKeys.isEmpty || current.mouseClicks?.hasClicks == true ||
            current.scroll?.hasScroll == true ||
            !tags(for: today).confirmed.isEmpty || RhythmDay(current.rhythm).insight != nil
    }

    private var archiveDirectory: URL {
        fileURL.deletingLastPathComponent().appending(path: "archives", directoryHint: .isDirectory)
    }

    private func annualArchiveURL(year: Int) -> URL {
        fileURL.deletingLastPathComponent().appending(path: "archive-\(year).json")
    }

    var archivedYearsCount: Int {
        Set(archivedDays.keys.compactMap { Int($0.prefix(4)) }).count
    }

    var archivedDayCount: Int { archivedDays.count }

    var handCareCapReachedToday: Bool {
        goals.handCarePressCap > 0 && current.presses >= goals.handCarePressCap
    }

    init(fileURL: URL = ActivityStore.defaultFileURL, executableURL: URL? = Bundle.main.executableURL) {
        privacy = AppPrivacy(persistent: fileURL == Self.defaultFileURL &&
            ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] == nil)
        self.fileURL = fileURL
        self.executableURL = executableURL
        self.initialExecutableStamp = executableURL.flatMap(ExecutableStamp.read)
        if let savedID = UserDefaults.standard.string(forKey: "deviceId"), !savedID.isEmpty {
            deviceID = savedID
        } else {
            let generated = UUID().uuidString
            UserDefaults.standard.set(generated, forKey: "deviceId")
            deviceID = generated
        }
        let savedLabel = UserDefaults.standard.string(forKey: "deviceLabel")?.trimmingCharacters(in: .whitespacesAndNewlines)
        deviceLabel = (savedLabel?.isEmpty == false ? savedLabel : nil) ?? "我的 Mac"
        do {
            let loaded = try JSONDecoder().decode(ActivityFile.self, from: Data(contentsOf: fileURL))
            try HistorySafety.validate(loaded.days)
            data = loaded
            loadYearlyArchivesIfPresent()
            backfillUnlockedShortcuts()
            if let modified = try? fileURL.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate,
               RhythmDay.minuteStamp(modified) == RhythmDay.minuteStamp(.now) {
                resumedRhythmMinute = RhythmDay.minuteStamp(modified)
            }
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
            loadYearlyArchivesIfPresent()
        } catch {
            cannotReadHistory = true
            storageWarning = L10n.t("历史记录无法读取。清除本机历史后可重新保存。",
                                    "Unable to read history. Clear local history to reset storage.")
        }
        if fileURL == Self.defaultFileURL {
            restoreSyncFolderBookmarkIfPresent()
        }
        privacy.onChange = { [weak self] in
            guard let self else { return }
            resetInput()
            privacyRevision = privacy.revision
        }
        listener.verified = { [weak self] task, result in
            self?.privacy.verified(task, identity: result) == true
        }
        listener.route = { [weak self] mouse, pid in
            guard let self, status == .active, !collectionBlocked else { return .denied }
            return privacy.route(mouse: mouse, target: pid) { self.resetInput(keepTime: true) }
        }
        listener.shouldConceal = { [weak self] in
            guard let self, !sessionHidden, privacy.state.hotkey else { return false }
            if !presentation { onHideShortcut?() }
            return true
        }
        listener.onInput = { [weak self] in self?.record($0) }
        listener.onInterrupted = { [weak self] in self?.resetInput() }
        observeSession()
        refreshDisplays()
        publish(forceHistoryRebuild: true)
        tick()
        publishTimer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.tick() }
        }
        saveTimer = Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.privacy.scheduleFlush()
                self?.save()
                self?.syncFolderIfNeeded(force: false)
            }
        }
    }

    private var rollbackURL: URL { fileURL.deletingLastPathComponent().appendingPathComponent("restore.rollback") }

    private func archiveFiles() throws -> [URL] {
        let fm = FileManager.default
        let dir = fileURL.deletingLastPathComponent()
        guard fm.fileExists(atPath: dir.path) else { return [] }
        var files = try fm.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil).filter {
            $0.lastPathComponent.range(of: #"^archive-[0-9]{4}\.json(\.previous)?$"#, options: .regularExpression) != nil
        }
        if fm.fileExists(atPath: archiveDirectory.path) {
            files += try fm.contentsOfDirectory(at: archiveDirectory, includingPropertiesForKeys: nil).filter {
                $0.pathExtension == "json"
            }
        }
        return files
    }

    private func loadYearlyArchivesIfPresent(only requestedYear: Int? = nil) {
        do {
            for url in try archiveFiles() where url.pathExtension == "json" {
                let year = Int(url.deletingPathExtension().lastPathComponent.suffix(4))
                if let requestedYear, year != requestedYear { continue }
                do {
                    let archive = try JSONDecoder().decode([String: DailyActivity].self, from: Data(contentsOf: url))
                    try HistorySafety.validate(archive, year: year)
                    for (day, record) in archive {
                        if let old = archivedDays[day] {
                            if HistorySafety.contains(old, record) { continue }
                            guard HistorySafety.contains(record, old) else { throw BackupError.invalidValues(day) }
                        }
                        archivedDays[day] = record
                    }
                } catch {
                    unavailableArchiveYears.insert(year ?? 0)
                    archiveWarning = Self.archiveError
                }
            }
        } catch {
            unavailableArchiveYears.insert(0)
            archiveWarning = Self.archiveError
        }
    }

    private static var archiveError: String {
        L10n.t(
            "归档不可读、写入失败或同日数据冲突。已保留原始记录，请检查后重试。",
            "Archive unavailable or conflicting. Original records retained. Review and retry.")
    }

    private func rollPastYearsToArchives(currentYearKey: String) {
        guard !cannotReadHistory, let year = Int(currentYearKey) else { return }
        let pending = Dictionary(
            grouping: data.days.keys.filter { $0.prefix(4) < currentYearKey }, by: { Int($0.prefix(4)) ?? year })
        for (y, keys) in pending where y < year {
            do {
                let entries = data.days.filter { keys.contains($0.key) }
                let url = annualArchiveURL(year: y)
                let merged = try saveQueue.sync { try HistorySafety.archive(entries, year: y, at: url) }
                var next = data
                for (day, record) in entries where next.days[day] == record { next.days.removeValue(forKey: day) }
                try saveQueue.sync {
                    try Self.writeSnapshot(next, to: fileURL)
                    let hot = try JSONDecoder().decode(ActivityFile.self, from: Data(contentsOf: fileURL))
                    guard hot.days == next.days else { throw BackupError.invalidFormat }
                }
                archivedDays.merge(merged) { _, new in new }
                data = next
                syncFolderDirty = true
            } catch {
                unavailableArchiveYears.insert(y)
                archiveWriteFailed = true
                archiveWarning = Self.archiveError
            }
        }
    }

    func retryArchive() {
        archiveWarning = nil
        archiveWriteFailed = false
        unavailableArchiveYears.removeAll()
        loadYearlyArchivesIfPresent()
        rollPastYearsToArchives(currentYearKey: String(today.prefix(4)))
        publish(forceHistoryRebuild: true)
        save(synchronous: true)
    }

    func checkHistory() throws -> Int {
        guard !cannotReadHistory else { throw BackupError.invalidFormat }
        try HistorySafety.validate(data.days)
        if FileManager.default.fileExists(atPath: fileURL.path) {
            let raw = try saveQueue.sync { try Data(contentsOf: fileURL) }
            let hot = try JSONDecoder().decode(ActivityFile.self, from: raw)
            try HistorySafety.validate(hot.days)
        }
        if hasRollback { _ = try Self.validateBackup(rollbackData()) }
        let saved = try archiveFiles()
        for file in saved where file.pathExtension == "json" {
            let days = try JSONDecoder().decode([String: DailyActivity].self, from: Data(contentsOf: file))
            try HistorySafety.validate(days, year: Int(file.deletingPathExtension().lastPathComponent.suffix(4)))
        }
        for (id, device) in data.externalDevices ?? [:] {
            guard id == device.deviceId, id != deviceID else { throw BackupError.invalidFormat }
            try HistorySafety.validate(device.days)
        }
        return Set(data.days.keys).intersection(archivedDays.keys).count
    }

    // Stage archives until the new hot file is durable. No group identity or scores are imported.
    private func replaceHistory(_ replacement: ActivityFile, clear: Bool) throws {
        let fm = FileManager.default
        var files = try archiveFiles()
        if clear && fm.fileExists(atPath: rollbackURL.path) { files.append(rollbackURL) }
        if clear {
            // Complete a confirmed clear interrupted after the archive rename.
            for folder in [fileURL.deletingLastPathComponent(), archiveDirectory] where fm.fileExists(atPath:folder.path) {
                for file in try fm.contentsOfDirectory(at:folder,includingPropertiesForKeys:nil) where file.pathExtension == "staged" {
                    let staged = file.deletingPathExtension()
                    guard UUID(uuidString:staged.pathExtension) != nil else { continue }
                    let original = staged.deletingPathExtension()
                    guard original == rollbackURL || original.lastPathComponent.range(of: #"^archive-[0-9]{4}\.json(\.previous)?$"#,options:.regularExpression) != nil ||
                          folder == archiveDirectory && original.pathExtension == "json" else { continue }
                    try fm.removeItem(at:file)
                }
            }
        }
        try saveQueue.sync {
            var staged: [(URL, URL)] = []
            do {
                for src in files {
                    let dst = src.appendingPathExtension(UUID().uuidString + ".staged")
                    try fm.moveItem(at: src, to: dst)
                    staged.append((src, dst))
                }
                try Self.writeSnapshot(replacement, to: fileURL)
            } catch {
                for (src, dst) in staged.reversed() { try fm.moveItem(at: dst, to: src) }
                throw error
            }
            for (_, dst) in staged {
                if clear { try fm.removeItem(at: dst) }
                else { try? fm.removeItem(at: dst) }
            }
        }
        data = replacement
        archivedDays.removeAll()
        archiveWriteFailed = false
        unavailableArchiveYears.removeAll()
        archiveWarning = nil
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
        if status == .active { pauseFor(0) }
        else { pauseFor(nil) }
    }

    func clearLocalHistory(extended: Bool = false) {
        var next = data
        if extended {
            next.shared.removeAll()
            next.challenge = nil
            next.groupShared = nil
            next.groupChallenge = nil
        }
        next.days.removeAll()
        next.unlockedShortcuts = nil
        do { try replaceHistory(next, clear: true) } catch { storageWarning = Self.archiveError; return }
        if fileURL == Self.defaultFileURL {
            JourneyState.clearPreferences()
            MedalActions.clear()
            SavedBuddy.clear()
            PracticeBook.resetHistory(today: today)
            UserDefaults.standard.removeObject(forKey: "firstWeek.seen.v1")
            UserDefaults.standard.removeObject(forKey: "firstWeek.later.v1")
        }
        pendingMove = nil
        pendingScroll = nil
        activeRhythmMinutes.removeAll()
        resumedRhythmMinute = nil
        rhythmMinute = nil
        tagHistoryDate = nil
        observedAt = nil
        cannotReadHistory = false
        storageWarning = nil
        unlockedShortcutsDirty = true
        syncFolderDirty = true
        resetInput()
        dirty = true
        publish(forceHistoryRebuild: true)
        save(synchronous: true)
        syncWidgetSnapshot(force: true)
    }

    private func backfillUnlockedShortcuts() {
        var unlocked = data.unlockedShortcuts ?? [:]
        for source in [archivedDays, data.days] {
            for day in source.keys.sorted() {
                guard let shortcuts = source[day]?.shortcuts else { continue }
                for (id, count) in shortcuts where count > 0 && unlocked[id] == nil {
                    unlocked[id] = day
                }
            }
        }
        if !unlocked.isEmpty { data.unlockedShortcuts = unlocked }
    }

    func migrateLegacyGroupData(to memberID: String) {
        var migrated = false
        if !data.shared.isEmpty {
            let legacyShared = data.shared
            var groupShared = data.groupShared ?? [:]
            if groupShared[memberID] == nil {
                groupShared[memberID] = legacyShared
            }
            data.groupShared = groupShared
            data.shared.removeAll()
            migrated = true
        }
        if let legacyChallenge = data.challenge {
            var groupChallenge = data.groupChallenge ?? [:]
            if groupChallenge[memberID] == nil {
                groupChallenge[memberID] = legacyChallenge
            }
            data.groupChallenge = groupChallenge
            data.challenge = nil
            migrated = true
        }
        if migrated {
            dirty = true
            save(synchronous: true)
        }
    }

    func clearSharedScores(for memberID: String) {
        flushPendingMove()
        data.groupShared?.removeValue(forKey: memberID)
        if data.groupShared?.isEmpty == true { data.groupShared = nil }
        data.groupChallenge?.removeValue(forKey: memberID)
        if data.groupChallenge?.isEmpty == true { data.groupChallenge = nil }
        dirty = true
        save(synchronous: true)
    }

    func clearChallengeScores(for memberID: String) {
        flushPendingMove()
        data.groupChallenge?.removeValue(forKey: memberID)
        if data.groupChallenge?.isEmpty == true { data.groupChallenge = nil }
        dirty = true
        save(synchronous: true)
    }

    func scores(for memberID: String) -> [SharedScore] {
        flushPendingMove()
        let dates = Set(RankDay.recent())
        return (data.groupShared?[memberID]?.values.filter { dates.contains($0.day) } ?? [])
            .sorted { $0.day < $1.day }
    }

    func challengeScores(for memberID: String) -> [ChallengeScore] {
        flushPendingMove()
        let entries = data.groupChallenge?[memberID]
        return RankDay.recent().compactMap { day in
            guard let contribution = entries?[day], contribution.hasActivity else { return nil }
            return contribution.score(day: day)
        }
    }

    var localToday: DailyActivity { data.days[today] ?? DailyActivity() }

    var journalReadable: Bool {
        !ending && !sessionHidden && !presentation && !privacy.blocked && sensitiveDepth == 0 &&
            !cannotReadHistory && storageWarning == nil
    }

    // Bounded, synchronous lookups on the main actor. No combined snapshots,
    // task/app queries, or persisted journal cache participate in this path.
    private func journalRecord(_ day: String) throws -> DailyActivity? {
        guard journalReadable, HistorySafety.validDay(day), day <= RankDay.key() else { throw PrivacyFailure.unavailable }
        if let hot = data.days[day] { return hot }
        guard !unavailableArchiveYears.contains(0), !unavailableArchiveYears.contains(Int(day.prefix(4)) ?? 0)
        else { throw PrivacyFailure.unavailable }
        return archivedDays[day]
    }

    func localChampion(on day: String) throws -> JournalChampion {
        JournalChampion(try journalRecord(day))
    }

    func journalSummary(_ day: String) throws -> JournalSummary? {
        try journalRecord(day).map { JournalSummary($0, scale:estimatedMetersPerPoint) }
    }

    func journalDetail(_ day: String) throws -> JournalDetail? {
        guard let record = try journalRecord(day) else { return nil }
        return JournalDetail(day:day, record:record, unlocked:data.unlockedShortcuts ?? [:], read:journalRecord)
    }

    func journalActionDates(_ day: String) -> [String:String] {
        guard fileURL == Self.defaultFileURL, journalReadable else { return [:] }
        return MedalActions.earned.filter { $0.value == day }
    }

    // A manual retry can reload a repaired archive. Unlike retryArchive, it
    // must not repartition, write or replace any file, or clear a write fault.
    func retryJournalArchive(_ day: String) {
        guard journalReadable, HistorySafety.validDay(day), let year = Int(day.prefix(4)),
              !archiveWriteFailed, unavailableArchiveYears.contains(year),
              let files = try? archiveFiles(),
              files.contains(where:{ $0.pathExtension == "json" && Int($0.deletingPathExtension().lastPathComponent.suffix(4)) == year })
        else { return }
        unavailableArchiveYears.remove(year)
        loadYearlyArchivesIfPresent(only:year)
        if unavailableArchiveYears.isEmpty { archiveWarning = nil }
        publish(forceHistoryRebuild:true)
    }

    // Read calendar labels directly from the local hot file and archive. Never use mergedDays.
    func weeklyRead(_ request: [String: Any]) throws -> [String: Any] {
        let today = RankDay.key()
        guard !sessionHidden, !presentation, !cannotReadHistory, storageWarning == nil, archiveWarning == nil,
              privacy.state.wipePending == nil else { throw PrivacyFailure.unavailable }
        var result: [String: Any] = ["today": today, "revision": privacy.revision, "history": historyRevision]
        guard request["rangeStart"] != nil || request["rangeEnd"] != nil else { return result }
        guard let start = request["rangeStart"] as? String, let end = request["rangeEnd"] as? String,
              let first = RankDay.date(start), let last = RankDay.date(end),
              RankDay.key(first) == start, RankDay.key(last) == end, start <= end, end <= today,
              (RankDay.calendar.dateComponents([.day], from:first, to:last).day ?? 182) < 182
        else { throw PrivacyFailure.denied }
        var days: [String: [String: Any]] = [:]
        var date = first
        while date <= last {
            let key = RankDay.key(date)
            if let d = data.days[key] ?? archivedDays[key] {
                var row: [String: Any] = ["keys": d.presses, "meters": d.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint)]
                if request["totalsOnly"] as? Bool != true { row["counts"] = d.keys }
                if let clicks = d.mouseClicks { row["clicks"] = clicks.totalCount }
                if let wheel = d.scroll { row["notches"] = wheel.notches }
                days[key] = row
            }
            date = date.addingTimeInterval(86400)
        }
        result["days"] = days
        if request["scan"] as? Bool == true {
            result["earlier"] = data.days.keys.contains { $0 < start } || archivedDays.keys.contains { $0 < start }
        }
        return result
    }

    func localPersonalDays() -> [String: DailyActivity] {
        var combined = archivedDays
        for (day, record) in data.days {
            combined[day] = record
        }
        return combined
    }

    func exportBackupJSON() throws -> Data {
        guard !cannotReadHistory else { throw BackupError.invalidFormat }
        flushPendingMove()
        let backup = LocalHistoryBackup(
            version: 2,
            exportedAt: Date.now.ISO8601Format(.init(includingFractionalSeconds:true)),
            deviceId: deviceID,
            deviceLabel: deviceLabel,
            platform: "macos",
            days: localPersonalDays(),
            unlockedShortcuts: data.unlockedShortcuts
        )
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        return try encoder.encode(backup)
    }

    func inspectBackup(_ rawData: Data) -> LocalHistoryBackup? {
        try? Self.validateBackup(rawData)
    }

    func restoreSummary(_ backup: LocalHistoryBackup, mode: BackupImportMode) -> RestoreSummary {
        let existing =
            mode == .externalDevice ? data.externalDevices?[backup.deviceId ?? ""]?.days ?? [:] : localPersonalDays()
        var summary = RestoreSummary()
        for (day, next) in backup.days {
            guard let prev = existing[day] else { summary.added += 1; continue }
            if next == prev || (mode == .merge && HistorySafety.contains(prev, next)) {
                summary.skipped += 1
            } else if mode != .merge || HistorySafety.contains(next, prev) {
                summary.replaced += 1
            } else {
                summary.conflicts += 1
            }
        }
        return summary
    }

    func rollbackData() throws -> Data { try Data(contentsOf: rollbackURL) }
    var hasRollback: Bool { FileManager.default.fileExists(atPath: rollbackURL.path) }

    private static func validateBackup(_ rawData: Data) throws -> LocalHistoryBackup {
        guard let backup = try? JSONDecoder().decode(LocalHistoryBackup.self, from: rawData),
              backup.version == 1 || backup.version == 2 else {
            throw BackupError.invalidFormat
        }
        try HistorySafety.validate(backup.days)
        if let unlocked = backup.unlockedShortcuts {
            for (_, unlockDay) in unlocked {
                guard isValidDayKey(unlockDay) else { throw BackupError.invalidDayKey(unlockDay) }
            }
        }
        return backup
    }

    @discardableResult
    func importBackupJSON(_ rawData: Data, mode: BackupImportMode, customLabel: String? = nil) throws -> Int {
        guard !privacy.failed, !privacy.locked, privacy.state.wipePending == nil else { throw PrivacyFailure.incomplete }
        let backup = try Self.validateBackup(rawData)

        flushPendingMove()
        let currentYearKey = String(RankDay.key().prefix(4))
        var imported = backup.days.count
        switch mode {
        case .replace:
            guard !cannotReadHistory, archiveWarning == nil else { throw BackupError.invalidFormat }
            let rollback = try exportBackupJSON()
            try saveQueue.sync {
                try HistorySafety.write(rollback, to: rollbackURL) { _ = try Self.validateBackup($0) }
            }
            var next = data
            next.days = backup.days
            next.unlockedShortcuts = backup.unlockedShortcuts
            try replaceHistory(next, clear: false)
            rollPastYearsToArchives(currentYearKey: currentYearKey)
            syncFolderDirty = true
        case .merge:
            guard !cannotReadHistory else { throw BackupError.invalidFormat }
            let existing = localPersonalDays()
            for (day, incoming) in backup.days {
                if let old = existing[day], incoming == old || !HistorySafety.contains(incoming, old) {
                    imported -= 1
                    continue
                }
                data.days[day] = incoming
            }
            rollPastYearsToArchives(currentYearKey: currentYearKey)
            if let unlocked = backup.unlockedShortcuts {
                if data.unlockedShortcuts == nil { data.unlockedShortcuts = [:] }
                for (id, unlockDay) in unlocked {
                    if let existingDay = data.unlockedShortcuts?[id] {
                        if unlockDay < existingDay { data.unlockedShortcuts?[id] = unlockDay }
                    } else {
                        data.unlockedShortcuts?[id] = unlockDay
                    }
                }
            }
            syncFolderDirty = true
        case .externalDevice:
            guard !cannotReadHistory, backup.deviceId?.trimmingCharacters(in: .whitespacesAndNewlines) != deviceID
            else { throw BackupError.invalidFormat }
            let extID: String
            if let incomingID = backup.deviceId?.trimmingCharacters(in: .whitespacesAndNewlines),
               !incomingID.isEmpty, incomingID != deviceID {
                extID = incomingID
            } else {
                extID = "ext-\(UUID().uuidString)"
            }
            if let previous = data.externalDevices?[extID],
                let previousTime = HistorySafety.timestamp(previous.importedAt)
            {
                guard let stamp = HistorySafety.timestamp(backup.exportedAt), stamp >= previousTime else {
                    throw BackupError.staleSnapshot
                }
            }
            let fallbackLabel: String
            switch backup.platform {
            case "windows": fallbackLabel = L10n.t("导入的 Windows", "Imported Windows")
            case "macos": fallbackLabel = L10n.t("导入的 Mac", "Imported Mac")
            default: fallbackLabel = L10n.t("其他设备", "Other Device")
            }
            let resolvedLabel = customLabel?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
                ?? backup.deviceLabel?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty
                ?? fallbackLabel
            let snapshot = ExternalDeviceSnapshot(
                deviceId: extID,
                label: resolvedLabel,
                platform: backup.platform,
                importedAt: backup.exportedAt,
                days: backup.days
            )
            if data.externalDevices == nil { data.externalDevices = [:] }
            data.externalDevices?[extID] = snapshot
        }

        backfillUnlockedShortcuts()
        cannotReadHistory = false
        storageWarning = nil
        unlockedShortcutsDirty = true
        dirty = true
        publish(forceHistoryRebuild: true)
        save(synchronous: true)
        syncWidgetSnapshot(force: true)
        guard storageWarning == nil else { throw BackupError.writeFailed }
        return imported
    }

    // MARK: - M2 Multi-Device Sync Folder

    private static let syncFolderBookmarkKey = "syncFolderBookmark"

    func configureSyncFolder(url: URL, saveBookmark: Bool = true) {
        guard !PrivacyVault.overlaps(url) else {
            syncFolderNotice = L10n.t("同步目录不能包含隐私保护库。","The sync folder cannot overlap privacy storage.")
            return
        }
        stopSyncFolderWatcher()
        if syncFolderBookmarkActive, let prev = syncFolderURL {
            prev.stopAccessingSecurityScopedResource()
            syncFolderBookmarkActive = false
        }
        if saveBookmark {
            if let bookmark = try? url.bookmarkData(options: .withSecurityScope,
                                                    includingResourceValuesForKeys: nil,
                                                    relativeTo: nil) {
                UserDefaults.standard.set(bookmark, forKey: Self.syncFolderBookmarkKey)
            }
        }
        syncFolderBookmarkActive = url.startAccessingSecurityScopedResource()
        if syncFolderURL != url { lastSyncAt = nil }
        syncFolderURL = url
        syncFolderPath = url.path
        syncFolderDirty = true
        syncFolderNotice = nil
        startSyncFolderWatcher(url: url)
        syncFolderNow()
    }

    func clearSyncFolder() {
        stopSyncFolderWatcher()
        if syncFolderBookmarkActive, let prev = syncFolderURL {
            prev.stopAccessingSecurityScopedResource()
            syncFolderBookmarkActive = false
        }
        if fileURL == Self.defaultFileURL { UserDefaults.standard.removeObject(forKey: Self.syncFolderBookmarkKey) }
        syncFolderURL = nil
        syncFolderPath = nil
        syncFolderNotice = nil
        lastSyncAt = nil
        syncFolderDirty = false
    }

    private func restoreSyncFolderBookmarkIfPresent() {
        guard let bookmark = UserDefaults.standard.data(forKey: Self.syncFolderBookmarkKey) else { return }
        var stale = false
        guard let url = try? URL(resolvingBookmarkData: bookmark,
                                 options: [.withSecurityScope],
                                 relativeTo: nil,
                                 bookmarkDataIsStale: &stale) else {
            return
        }
        guard !PrivacyVault.overlaps(url) else { clearSyncFolder(); return }
        if stale, let refreshed = try? url.bookmarkData(options: .withSecurityScope,
                                                        includingResourceValuesForKeys: nil,
                                                        relativeTo: nil) {
            UserDefaults.standard.set(refreshed, forKey: Self.syncFolderBookmarkKey)
        }
        syncFolderBookmarkActive = url.startAccessingSecurityScopedResource()
        syncFolderURL = url
        syncFolderPath = url.path
        startSyncFolderWatcher(url: url)
        scanSyncFolderPeers(from: url)
    }

    private func startSyncFolderWatcher(url: URL) {
        let fd = open(url.path, O_EVTONLY)
        guard fd >= 0 else { return }
        syncFolderFD = fd
        let source = DispatchSource.makeFileSystemObjectSource(fileDescriptor: fd, eventMask: [.write, .rename, .delete], queue: .main)
        source.setEventHandler { [weak self] in
            MainActor.assumeIsolated {
                guard let self, let dir = self.syncFolderURL else { return }
                self.scanSyncFolderPeers(from: dir)
            }
        }
        source.setCancelHandler { [fd] in
            close(fd)
        }
        source.resume()
        syncFolderWatcher = source
    }

    private func stopSyncFolderWatcher() {
        syncFolderWatcher?.cancel()
        syncFolderWatcher = nil
        syncFolderFD = -1
    }

    func syncFolderNow() {
        syncFolderIfNeeded(force: true)
    }

    func syncFolderIfNeeded(force: Bool = false) {
        guard let dir = syncFolderURL, !cannotReadHistory else { return }
        guard !PrivacyVault.overlaps(dir) else {
            clearSyncFolder()
            syncFolderNotice = L10n.t("已停止与隐私库重叠的目录同步。","Stopped sync for a folder overlapping privacy storage.")
            return
        }
        var folder: ObjCBool = false
        guard FileManager.default.fileExists(atPath: dir.path, isDirectory: &folder), folder.boolValue else {
            syncFolderNotice = L10n.t("同步目录不可用，已保留快照。", "Folder unavailable. Snapshots kept.")
            syncFolderDirty = true
            return
        }
        let now = Date.now
        if force || (syncFolderDirty && now.timeIntervalSince(lastSyncWriteAt) >= 60) {
            do {
                guard archiveWarning == nil else { throw BackupError.invalidFormat }
                let payload = try exportBackupJSON()
                let target = dir.appending(path: "device-\(deviceID).json")
                try saveQueue.sync { try HistorySafety.write(payload, to: target,createDirectory:false) }
                lastSyncWriteAt = now
                syncFolderDirty = false
                lastSyncAt = now
                syncFolderNotice = nil
            } catch {
                syncFolderDirty = true
                syncFolderNotice =
                    archiveWarning
                    ?? L10n.t("目录写入失败，保留上次成功时间，将重试。", "Folder write failed. Last success retained. Will retry.")
            }
        }
        if force || now.timeIntervalSince(lastSyncScanAt) >= 120 {
            lastSyncScanAt = now
            scanSyncFolderPeers(from: dir)
        }
    }

    private func scanSyncFolderPeers(from dir: URL) {
        guard
            let files = try? FileManager.default.contentsOfDirectory(
                at: dir, includingPropertiesForKeys: nil, options: [.skipsHiddenFiles])
        else {
            syncFolderNotice = L10n.t("同步目录不可用，已保留快照。", "Folder unavailable. Snapshots kept.")
            return
        }
        var candidates: [String: (Date, ExternalDeviceSnapshot)] = [:]
        var conflicts = Set<String>()
        var invalid = false
        for url in files where url.lastPathComponent.hasPrefix("device-") && url.pathExtension == "json" {
            guard let raw = try? Data(contentsOf: url), let b = try? Self.validateBackup(raw), b.version == 2,
                let id = b.deviceId?.trimmingCharacters(in: .whitespacesAndNewlines).nilIfEmpty,
                let stamp = HistorySafety.timestamp(b.exportedAt)
            else { invalid = true; continue }
            guard id != deviceID else { continue }
            let peer = ExternalDeviceSnapshot(
                deviceId: id, label: b.deviceLabel?.nilIfEmpty ?? b.platform ?? L10n.t("其他设备", "Other device"),
                platform: b.platform, importedAt: b.exportedAt, days: b.days)
            if let (date, other) = candidates[id] {
                if stamp < date { continue }
                if stamp == date {
                    if other.days != peer.days || other.platform != peer.platform || other.label != peer.label {
                        conflicts.insert(id)
                    }
                    continue
                }
            }
            candidates[id] = (stamp, peer)
            conflicts.remove(id)
        }
        var changed = false
        for (id, (stamp, peer)) in candidates where !conflicts.contains(id) {
            if let old = data.externalDevices?[id], let prev = HistorySafety.timestamp(old.importedAt), stamp <= prev {
                if stamp == prev && (old.days != peer.days || old.platform != peer.platform || old.label != peer.label) {
                    conflicts.insert(id)
                }
                continue
            }
            if data.externalDevices == nil { data.externalDevices = [:] }
            data.externalDevices?[id] = peer
            changed = true
        }
        if !conflicts.isEmpty || invalid {
            syncFolderNotice = L10n.t(
                "跳过无效或同一时间内容冲突的快照，请核对后手动选择备份。",
                "Invalid or conflicting snapshots skipped. Review and select a backup manually.")
        }
        if changed {
            dirty = true
            publish(forceHistoryRebuild: true)
            save()
        }
    }

    @discardableResult
    func removeExternalDevice(id: String) -> Bool {
        guard data.externalDevices?.removeValue(forKey: id) != nil else { return false }
        if data.externalDevices?.isEmpty == true { data.externalDevices = nil }
        dirty = true
        publish(forceHistoryRebuild: true)
        save(synchronous: true)
        syncWidgetSnapshot(force: true)
        return true
    }

    func exportSummaryCSV() -> String {
        flushPendingMove()
        let combined = mergedDays()
        var lines = ["date,presses,cursor_meters,left_clicks,right_clicks,active_minutes,shortcuts,middle_clicks,scroll_meters,scroll_notches"]
        for day in combined.keys.sorted() {
            guard let record = combined[day] else { continue }
            let meters = String(format: "%.2f", record.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint))
            let left = record.mouseClicks?.left ?? 0
            let right = record.mouseClicks?.right ?? 0
            let middle = record.mouseClicks?.middleCount ?? 0
            let scrollMeters = String(format: "%.2f", record.scroll?.totalMeters ?? 0.0)
            let scrollNotches = record.scroll?.notches ?? 0
            let activeMinutes = record.rhythm.map { RhythmDay($0).total.activeMinutes } ?? 0
            lines.append("\(day),\(record.presses),\(meters),\(left),\(right),\(activeMinutes),\(record.shortcutTotal),\(middle),\(scrollMeters),\(scrollNotches)")
        }
        return "\u{FEFF}" + lines.joined(separator: "\n") + "\n"
    }

    private static func isValidDayKey(_ day: String) -> Bool {
        guard day.range(of: #"^\d{4}-\d{2}-\d{2}$"#, options: .regularExpression) != nil,
              let parsed = RankDay.date(day) else { return false }
        return RankDay.key(parsed) == day
    }

    private nonisolated static func writeSnapshot(_ snapshot: ActivityFile, to targetURL: URL) throws {
        try HistorySafety.write(JSONEncoder().encode(snapshot), to: targetURL)
    }

    func save(synchronous: Bool = false) {
        flushPendingMove()
        guard !cannotReadHistory else { return }
        guard dirty else {
            if synchronous {
                saveQueue.sync {}
                if syncFolderDirty { syncFolderIfNeeded(force: true) }
            }
            return
        }
        let snapshot = data
        let targetURL = fileURL
        dirty = false
        if synchronous {
            var failed = false
            saveQueue.sync {
                do {
                    try Self.writeSnapshot(snapshot, to: targetURL)
                } catch {
                    failed = true
                }
            }
            if failed {
                dirty = true
                if storageWarning == nil { storageWarning = L10n.t("无法保存累计数据。应用会继续尝试保存。", "Failed to save local data. Will retry.") }
            } else if storageWarning != nil {
                storageWarning = nil
            }
            if !failed && syncFolderDirty { syncFolderIfNeeded(force: true) }
            return
        }
        saveQueue.async { [weak self] in
            do {
                try Self.writeSnapshot(snapshot, to: targetURL)
                Task { @MainActor [weak self] in
                    if self?.storageWarning != nil { self?.storageWarning = nil }
                }
            } catch {
                Task { @MainActor [weak self] in
                    guard let self else { return }
                    self.dirty = true
                    if self.storageWarning == nil { self.storageWarning = "无法保存累计数据。应用会继续尝试保存。" }
                }
            }
        }
    }

    private var lastPoint: CGPoint?
    private var lastPointDay: String?

    private func dayKey(for date: Date) -> String {
        if date >= cachedDayStart, date < cachedNextMidnight, !cachedDayKey.isEmpty {
            return cachedDayKey
        }
        let key = RankDay.key(date)
        let start = RankDay.calendar.startOfDay(for: date)
        if let next = RankDay.calendar.date(byAdding: .day, value: 1, to: start) {
            cachedDayKey = key
            cachedDayStart = start
            cachedNextMidnight = next
        } else {
            cachedDayKey = ""
            cachedDayStart = .distantFuture
            cachedNextMidnight = .distantPast
        }
        return key
    }

    private func flushPendingMove() {
        flushMoveBuffer()
        flushScrollBuffer()
    }

    private func flushMoveBuffer() {
        guard let move = pendingMove else { return }
        pendingMove = nil
        guard move.points > 0 || move.meters > 0 else { return }
        var record = data.days[move.day, default: DailyActivity()]
        record.screenDistance = CursorDistance(
            points: (record.screenDistance?.points ?? 0) + move.points,
            meters: (record.screenDistance?.meters ?? 0) + move.meters
        )
        record.distance += move.points
        data.days[move.day] = record
        let sharedDistance = move.meters / CursorDistance.referenceMetersPerPoint
        if sharedDistance > 0, !activeSharedMemberIDs.isEmpty {
            if data.groupShared == nil { data.groupShared = [:] }
            for memberID in activeSharedMemberIDs {
                var scores = data.groupShared?[memberID] ?? [:]
                scores[move.day, default: SharedScore(day: move.day)].distance += sharedDistance
                data.groupShared?[memberID] = scores
            }
        }
        if move.meters > 0 {
            let challengeMembers = activeSharedMemberIDs.intersection(activeChallengeMemberIDs)
            if !challengeMembers.isEmpty {
                if data.groupChallenge == nil { data.groupChallenge = [:] }
                for memberID in challengeMembers {
                    var entries = data.groupChallenge?[memberID] ?? [:]
                    entries[move.day, default: ChallengeActivity()].meters += move.meters
                    data.groupChallenge?[memberID] = entries
                }
            }
        }
        recordRhythm(at: move.lastDate, day: move.day, presses: 0, meters: move.meters, click: nil)
        health.recordActivity(at: move.lastDate, day: move.day)
        dirty = true
        syncFolderDirty = true
        todayInputDirty = true
    }

    private func flushScrollBuffer() {
        guard let scroll = pendingScroll else { return }
        pendingScroll = nil
        guard scroll.verticalPoints > 0 || scroll.horizontalPoints > 0 || scroll.notches > 0 || scroll.continuousPoints > 0 else { return }
        var record = data.days[scroll.day, default: DailyActivity()]
        var existing = record.scroll ?? MouseScroll()
        existing.record(vertical: scroll.verticalPoints,
                        horizontal: scroll.horizontalPoints,
                        notches: scroll.notches,
                        continuousPoints: scroll.continuousPoints)
        record.scroll = existing
        data.days[scroll.day] = record
        let deltaMeters = (scroll.verticalPoints + scroll.horizontalPoints) * CursorDistance.referenceMetersPerPoint
        if deltaMeters > 0 || scroll.notches > 0 {
            let challengeMembers = activeSharedMemberIDs.intersection(activeChallengeMemberIDs)
            if !challengeMembers.isEmpty {
                if data.groupChallenge == nil { data.groupChallenge = [:] }
                for memberID in challengeMembers {
                    var entries = data.groupChallenge?[memberID] ?? [:]
                    var item = entries[scroll.day, default: ChallengeActivity()]
                    item.scrollMeters = (item.scrollMeters ?? 0) + deltaMeters
                    item.scrollNotches = (item.scrollNotches ?? 0) + scroll.notches
                    entries[scroll.day] = item
                    data.groupChallenge?[memberID] = entries
                }
            }
        }
        recordRhythm(at: scroll.lastDate, day: scroll.day, presses: 0, meters: 0, click: nil)
        health.recordActivity(at: scroll.lastDate, day: scroll.day)
        dirty = true
        syncFolderDirty = true
        todayInputDirty = true
    }

    #if KMR_FIXTURES
    var fixtureDistance: Double { data.days[RankDay.key()]?.distance ?? 0 }
    // Drive a real WebKit command without starting an event tap. Available
    // only inside XCTest with an isolated, non-default activity file.
    func fixtureWatchAvailable(_ active: Bool) throws {
        guard fileURL != Self.defaultFileURL, ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil
            else { throw PrivacyFailure.denied }
        privacy.syntheticFront = active
        status = active ? .active : .paused
        if !active { privacy.interruptTask() }
        privacy.changed()
    }
    func runSyntheticMotion(_ identity: AppIdentity, rate: Int, seconds: Int) async throws {
        guard fileURL != Self.defaultFileURL, ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil,
              let process = LiveProcess.read(getpid()) else { throw PrivacyFailure.denied }
        let old = status
        privacy.syntheticFront = true
        status = .active
        defer {
            privacy.syntheticFront = false
            status = old
            flushPendingMove()
        }
        guard privacy.verified(LiveVerification(process: process, revision: privacy.revision, url: nil), identity: identity)
        else { throw PrivacyFailure.denied }
        try await listener.syntheticMotion(rate: rate, seconds: seconds)
    }

    func fixtureMouseBurst(at now: Date) {
        guard fileURL != Self.defaultFileURL, ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil,
              !collectionBlocked else { return }
        let old = status
        status = .active
        defer { status = old; flushPendingMove() }
        lastPoint = nil
        record(.move(.zero),at:now)
        record(.move(CGPoint(x:3,y:4)),at:now)
        record(.scroll(.init(isContinuous:0,momentumPhase:0,deltaAxis1:2,deltaAxis2:0,
                            rawDeltaAxis1:2,rawDeltaAxis2:0,pointDeltaAxis1:0,pointDeltaAxis2:0,location:.zero)),at:now)
        record(.click(.right),at:now)
        record(.click(.middle),at:now)
    }

    // Drive the same counter and sharing paths without installing a system event tap.
    // Available only to the debug test host with a separate activity file.
    @discardableResult
    func applyFixture(_ front: AppIdentity?, receiver: AppIdentity?, key: KeyPress?, at now: Date = .now) -> Bool {
        guard fileURL != Self.defaultFileURL, ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil,
              !collectionBlocked else { return false }
        guard privacy.accept(front: front, receiver: receiver, now: now, cut: { self.resetInput(keepTime: true) }) else {
            resetInput()
            return false
        }
        let old = status
        status = .active
        defer { status = old }
        if let key { record(.key(key), at: now) }
        else { record(.click(.left), at: now) }
        return true
    }
    #endif

    private func record(_ input: InputListener.Input, at now: Date = .now) {
        guard status == .active else { return }
        let day = dayKey(for: now)
        let taskInput = privacy.timingTask && (fileURL != Self.defaultFileURL || NSApp?.isActive != true)
        if !taskInput { taskMoveReady = false }
        let presses: Int
        let click: MouseButton?
        switch input {
        case .key(let press):
            flushPendingMove()
            if taskInput { privacy.countTask { $0.keys += 1 } }
            privacy.record(day) { row, detail, combos in row.count(press, detail: detail, combinations: combos) }
            data.days[day, default: DailyActivity()].record(press, countShortcuts: countsShortcuts)
            if countsShortcuts, let id = press.shortcutID, data.unlockedShortcuts?[id] == nil {
                if data.unlockedShortcuts == nil { data.unlockedShortcuts = [:] }
                data.unlockedShortcuts?[id] = day
                unlockedShortcutsDirty = true
            }
            if !activeSharedMemberIDs.isEmpty {
                if data.groupShared == nil { data.groupShared = [:] }
                for memberID in activeSharedMemberIDs {
                    var scores = data.groupShared?[memberID] ?? [:]
                    scores[day, default: SharedScore(day: day)].presses += 1
                    data.groupShared?[memberID] = scores
                }
            }
            if !KeyboardKey.nonPrimaryNames.contains(press.name) {
                let challengeMembers = activeSharedMemberIDs.intersection(activeChallengeMemberIDs)
                if !challengeMembers.isEmpty {
                    if data.groupChallenge == nil { data.groupChallenge = [:] }
                    for memberID in challengeMembers {
                        var entries = data.groupChallenge?[memberID] ?? [:]
                        entries[day, default: ChallengeActivity()].keys[press.name, default: 0] += 1
                        data.groupChallenge?[memberID] = entries
                    }
                }
            }
            presses = 1
            click = nil
        case .move(let point):
            defer {
                lastPoint = point
                lastPointDay = day
                taskMoveReady = taskInput
            }
            guard let previous = lastPoint, lastPointDay == day else { return }
            let segment = hypot(point.x - previous.x, point.y - previous.y)
            guard segment.isFinite, segment > 0 else { return }
            var movement = CursorDistance()
            movement.record(from: previous, to: point, length: segment, displays: displays,
                            fallbackMetersPerPoint: estimatedMetersPerPoint)
            let stamp = RhythmDay.minuteStamp(now)
            if taskInput && taskMoveReady { privacy.countTask { $0.meters += movement.meters } }
            privacy.record(day) { row, _, _ in row.meters += movement.meters }
            if let existing = pendingMove,
               (existing.day != day || existing.minuteStamp != stamp) {
                flushMoveBuffer()
            }
            if var move = pendingMove {
                move.lastDate = now
                move.points += movement.points
                move.meters += movement.meters
                pendingMove = move
                if now.timeIntervalSince(move.startedAt) >= Self.moveFlushInterval {
                    flushMoveBuffer()
                }
            } else {
                pendingMove = PendingMove(
                    day: day,
                    minuteStamp: stamp,
                    startedAt: now,
                    lastDate: now,
                    points: movement.points,
                    meters: movement.meters
                )
            }
            return
        case .click(let button):
            flushPendingMove()
            presses = 0
            click = button
            if taskInput {
                privacy.countTask { row in
                    switch button {
                    case .left: row.left += 1
                    case .right: row.right += 1
                    case .middle: row.middle += 1
                    }
                }
            }
            var clicks = data.days[day]?.mouseClicks ?? MouseClicks()
            privacy.record(day) { row, _, _ in
                switch button {
                case .left: row.left += 1
                case .right: row.right += 1
                case .middle: row.middle += 1
                }
            }
            clicks.record(button)
            data.days[day, default: DailyActivity()].mouseClicks = clicks
            if button != .middle {
                let challengeMembers = activeSharedMemberIDs.intersection(activeChallengeMemberIDs)
                if !challengeMembers.isEmpty {
                    if data.groupChallenge == nil { data.groupChallenge = [:] }
                    for memberID in challengeMembers {
                        var entries = data.groupChallenge?[memberID] ?? [:]
                        entries[day, default: ChallengeActivity()].clicks.record(button)
                        data.groupChallenge?[memberID] = entries
                    }
                }
            }
        case .scroll(let scrollEvent):
            let display = displays.first(where: { $0.bounds.contains(scrollEvent.location) })
            guard let sample = MouseScroll.sample(
                isContinuous: scrollEvent.isContinuous,
                momentumPhase: scrollEvent.momentumPhase,
                deltaAxis1: scrollEvent.deltaAxis1,
                deltaAxis2: scrollEvent.deltaAxis2,
                rawDeltaAxis1: scrollEvent.rawDeltaAxis1,
                rawDeltaAxis2: scrollEvent.rawDeltaAxis2,
                pointDeltaAxis1: scrollEvent.pointDeltaAxis1,
                pointDeltaAxis2: scrollEvent.pointDeltaAxis2,
                display: display,
                fallbackMetersPerPoint: estimatedMetersPerPoint
            ) else { return }
            let stamp = RhythmDay.minuteStamp(now)
            if taskInput {
                privacy.countTask { row in
                    row.notches += sample.notches; row.scroll += sample.continuousPoints
                }
            }
            privacy.record(day) { row, _, _ in
                row.notches += sample.notches; row.scroll += sample.continuousPoints
            }
            if let existing = pendingScroll,
               (existing.day != day || existing.minuteStamp != stamp) {
                flushScrollBuffer()
            }
            if var scroll = pendingScroll {
                scroll.lastDate = now
                scroll.verticalPoints += sample.vertical
                scroll.horizontalPoints += sample.horizontal
                scroll.notches += sample.notches
                scroll.continuousPoints += sample.continuousPoints
                pendingScroll = scroll
                if now.timeIntervalSince(scroll.startedAt) >= Self.moveFlushInterval {
                    flushScrollBuffer()
                }
            } else {
                pendingScroll = PendingScroll(
                    day: day,
                    minuteStamp: stamp,
                    startedAt: now,
                    lastDate: now,
                    verticalPoints: sample.vertical,
                    horizontalPoints: sample.horizontal,
                    notches: sample.notches,
                    continuousPoints: sample.continuousPoints
                )
            }
            return
        }
        recordRhythm(at: now, day: day, presses: presses, meters: 0, click: click)
        health.recordActivity(at: now, day: day)
        dirty = true
        syncFolderDirty = true
        todayInputDirty = true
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

    // Focus changes clear held buttons and the distance baseline without toggling collection.
    func gameFocusChanged(_ focused: Bool) {
        guard listener.gameFocused != focused else { return }
        resetInput()
        listener.gameFocused = focused
    }

    private func resetInput(keepTime: Bool = false) {
        if !keepTime { privacy.endSegment(); observedAt = nil }
        flushPendingMove()
        lastPoint = nil
        lastPointDay = nil
        listener.resetState(boundary: !keepTime)
        health.resetStreak()
    }

    private func refreshDisplays() {
        resetInput()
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
        streak = WorkdayStreakStats.compute(days: mergedDays(), today: today, estimatedMetersPerPoint: estimatedMetersPerPoint)
    }

    private func mergedDays() -> [String: DailyActivity] {
        var combined = localPersonalDays()
        if let externals = data.externalDevices?.values {
            for snapshot in externals {
                for (day, extRecord) in snapshot.days {
                    if var existing = combined[day] {
                        existing.mergeAdditive(extRecord, estimatedMetersPerPoint: estimatedMetersPerPoint)
                        combined[day] = existing
                    } else {
                        combined[day] = extRecord
                    }
                }
            }
        }
        return combined
    }

    private func combinedRecord(for day: String) -> DailyActivity? {
        var base = data.days[day] ?? archivedDays[day]
        if let externals = data.externalDevices?.values {
            for snapshot in externals {
                if let extRecord = snapshot.days[day] {
                    if var existing = base {
                        existing.mergeAdditive(extRecord, estimatedMetersPerPoint: estimatedMetersPerPoint)
                        base = existing
                    } else {
                        base = extRecord
                    }
                }
            }
        }
        return base
    }

    private var widgetSnapshotTargetURL: URL {
        if fileURL == Self.defaultFileURL {
            return WidgetSnapshotStore.snapshotURL()
        }
        return fileURL.deletingLastPathComponent().appending(path: WidgetSnapshot.fileName)
    }

    private func syncWidgetSnapshot(force: Bool = false) {
        let now = Date.now
        guard force || now.timeIntervalSince(lastWidgetSyncAt) >= 300 else { return }
        lastWidgetSyncAt = now
        let recentBars: [WidgetDayBar] = Array(RankDay.recent().prefix(7).reversed()).map { key in
            WidgetDayBar(day: key, presses: days[key]?.presses ?? 0)
        }
        let snap = WidgetSnapshot(
            day: today,
            presses: current.presses,
            cursorMeters: current.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint),
            scrollMeters: current.scroll?.totalMeters ?? 0,
            streakDays: streak.currentStreak,
            recentDays: recentBars,
            status: status.rawValue,
            updatedAt: now,
            dailyPressGoal: goals.dailyPressGoal,
            handCarePressCap: goals.handCarePressCap,
            language: L10n.storedLanguage.rawValue
        )
        let targetURL = widgetSnapshotTargetURL
        let reloadTimelines = ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] == nil
        saveQueue.async {
            try? WidgetSnapshotStore.write(snap, to: targetURL)
            if reloadTimelines {
                WidgetCenter.shared.reloadAllTimelines()
            }
        }
    }

    private func qualifiesStreak(_ activity: DailyActivity) -> Bool {
        if activity.presses >= 500 { return true }
        return (activity.rhythm.map { RhythmDay($0).total.activeMinutes } ?? 0) >= 30
    }

    private func publish(forceHistoryRebuild: Bool = false) {
        let day = dayKey(for: .now)
        let dayChanged = day != today || tagHistoryDate != day
        if dayChanged {
            rollPastYearsToArchives(currentYearKey: String(day.prefix(4)))
        }
        if dayChanged || forceHistoryRebuild {
            historyRevision &+= 1
            let combined = mergedDays()
            tagHistory = combined.compactMap { date, activity in
                date < day ? TagDay(date: date, activity: activity) : nil
            }
            tagHistoryDate = day
            settledKeyDiscovery = DayTagEngine.settledKeyDiscovery(in: tagHistory, relativeTo: day)
            if today != day { today = day }
            days = combined
            externalDevices = Array((data.externalDevices ?? [:]).values).sorted { $0.label < $1.label }
            let nextCurrent = combined[day, default: DailyActivity()]
            current = nextCurrent
            todayQualifiesStreak = qualifiesStreak(nextCurrent)
            streak = WorkdayStreakStats.compute(days: combined, today: day, estimatedMetersPerPoint: estimatedMetersPerPoint)
            todayInputDirty = false
            observedSecondsDirty = false
            observedTickCount = 0
            syncWidgetSnapshot(force: dayChanged)
        } else if todayInputDirty || (observedSecondsDirty && observedTickCount >= 15) {
            let nextCurrent = combinedRecord(for: day) ?? DailyActivity()
            if current != nextCurrent { current = nextCurrent }
            if let existing = combinedRecord(for: day) {
                days[day] = existing
            }
            if !todayQualifiesStreak && qualifiesStreak(nextCurrent) {
                todayQualifiesStreak = true
                streak = WorkdayStreakStats.compute(days: days, today: day, estimatedMetersPerPoint: estimatedMetersPerPoint)
            }
            todayInputDirty = false
            if observedTickCount >= 15 {
                observedTickCount = 0
                observedSecondsDirty = false
            }
            syncWidgetSnapshot(force: false)
        } else if observedSecondsDirty {
            observedTickCount += 1
        }
        if unlockedShortcutsDirty {
            let unlocked = data.unlockedShortcuts ?? [:]
            if unlockedShortcuts != unlocked { unlockedShortcuts = unlocked }
            unlockedShortcutsDirty = false
        }
    }

    func checkExecutableIntegrity() {
        guard permissionWarning == nil, let url = executableURL, let initial = initialExecutableStamp else { return }
        if ExecutableStamp.read(url) != initial {
            permissionWarning = L10n.t(
                "检测到应用已在磁盘上被重新构建或更新，系统「输入监控」权限可能已失效。请退出并重新启动应用；若重启后仍无统计，请在系统设置 → 隐私与安全性 → 输入监控中移除并重新添加本应用。",
                "App binary changed on disk; Input Monitoring permission may be stale. Quit and relaunch the app, and re-add it in System Settings → Privacy & Security → Input Monitoring if counts stay at zero."
            )
        }
    }

    private func tick() {
        #if KMR_FIXTURES
        if privacy.syntheticFront { return }
        #endif
        if !sessionHidden { privacy.expire() }
        executableCheckTick += 1
        if executableCheckTick >= 10 {
            executableCheckTick = 0
            checkExecutableIntegrity()
        }
        flushPendingMove()
        updateObservedTime()
        let allowed = CGPreflightListenEventAccess()
        let requested = fileURL == Self.defaultFileURL && UserDefaults.standard.bool(forKey: "collectActivity")
        var next = Status.paused
        if !allowed {
            next = .unauthorized
        } else if requested, !collectionBlocked {
            next = listener.start() ? .active : .unavailable
        }
        if next != .active { privacy.interruptTask(); listener.stop() }
        let statusChanged = next != status
        if statusChanged {
            privacy.markGap()
            resetInput()
            status = next
            privacy.changed()
        }
        if status == .active { privacy.sampleTime(.now) }
        let cutoff = RankDay.key(RankDay.calendar.date(byAdding: .day, value: -29, to: .now)!)
        if data.shared.keys.contains(where: { $0 < cutoff }) {
            data.shared = data.shared.filter { $0.key >= cutoff }
            dirty = true
        }
        if let contributions = data.challenge, contributions.keys.contains(where: { $0 < cutoff }) {
            data.challenge = contributions.filter { $0.key >= cutoff }
            dirty = true
        }
        if var allShared = data.groupShared {
            var changed = false
            for (memberID, entries) in allShared where entries.keys.contains(where: { $0 < cutoff }) {
                let filtered = entries.filter { $0.key >= cutoff }
                if filtered.isEmpty { allShared.removeValue(forKey: memberID) }
                else { allShared[memberID] = filtered }
                changed = true
            }
            if changed {
                data.groupShared = allShared.isEmpty ? nil : allShared
                dirty = true
            }
        }
        if var allChallenge = data.groupChallenge {
            var changed = false
            for (memberID, entries) in allChallenge where entries.keys.contains(where: { $0 < cutoff }) {
                let filtered = entries.filter { $0.key >= cutoff }
                if filtered.isEmpty { allChallenge.removeValue(forKey: memberID) }
                else { allChallenge[memberID] = filtered }
                changed = true
            }
            if changed {
                data.groupChallenge = allChallenge.isEmpty ? nil : allChallenge
                dirty = true
            }
        }
        publish()
        if statusChanged { syncWidgetSnapshot(force: true) }
    }

    private func updateObservedTime() {
        let now = Date.now
        defer { observedAt = now }
        guard status == .active, !collectionBlocked, let previous = observedAt else { return }
        let elapsed = now.timeIntervalSince(previous)
        guard elapsed > 0, elapsed <= 10 else { return }
        let day = dayKey(for: now)
        guard dayKey(for: previous) == day, var record = data.days[day] else { return }
        record.observedSeconds = (record.observedSeconds ?? 0) + elapsed
        data.days[day] = record
        dirty = true
        observedSecondsDirty = true
    }

    // Session interruptions can overlap. Only the user controls presentation and its pause.
    func setSessionInterruption(_ reason: SessionInterruption, active: Bool) {
        if active { sessionInterruptions.insert(reason) }
        else { sessionInterruptions.remove(reason) }
        let unavailable = !sessionInterruptions.isEmpty
        guard unavailable != sessionHidden else { return }
        sessionHidden = unavailable
        resetInput()
        if unavailable {
            privacy.markGap()
            privacy.lock()
            onSessionUnavailable?()
        } else {
            privacy.unlock()
        }
        tick()
        if unavailable { save(synchronous: true) }
    }

    private func observeSession() {
        let center = NSWorkspace.shared.notificationCenter
        observe(center, NSWorkspace.didActivateApplicationNotification) { store in
            if store.privacy.state.running || store.privacy.state.excluded { store.resetInput() }
        }
        observe(center, NSWorkspace.willSleepNotification) { $0.setSessionInterruption(.sleep, active: true) }
        observe(center, NSWorkspace.didWakeNotification) { $0.setSessionInterruption(.sleep, active: false) }
        observe(center, NSWorkspace.sessionDidResignActiveNotification) { $0.setSessionInterruption(.inactive, active: true) }
        observe(center, NSWorkspace.sessionDidBecomeActiveNotification) { $0.setSessionInterruption(.inactive, active: false) }
        let distributed = DistributedNotificationCenter.default()
        observe(distributed, .init("com.apple.screenIsLocked")) { $0.setSessionInterruption(.locked, active: true) }
        observe(distributed, .init("com.apple.screenIsUnlocked")) { $0.setSessionInterruption(.locked, active: false) }
        observe(.default, NSApplication.didChangeScreenParametersNotification) { $0.refreshDisplays() }
    }

    private func observe(_ center: NotificationCenter, _ name: Notification.Name,
                         action: @escaping (ActivityStore) -> Void) {
        let token = center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self else { return }
                #if KMR_FIXTURES
                // A change of the real desktop must not cut a synthetic session.
                if self.privacy.syntheticFront { return }
                #endif
                action(self)
            }
        }
        observers.append((center, token))
    }
}

@MainActor
private final class InputListener {
    struct ScrollEvent {
        let isContinuous: Int64
        let momentumPhase: Int64
        let deltaAxis1: Int64
        let deltaAxis2: Int64
        let rawDeltaAxis1: Int64
        let rawDeltaAxis2: Int64
        let pointDeltaAxis1: Double
        let pointDeltaAxis2: Double
        let location: CGPoint
    }

    enum Input {
        case key(KeyPress)
        case move(CGPoint)
        case click(MouseButton)
        case scroll(ScrollEvent)
    }

    var route: ((Bool, pid_t) -> InputDecision)?
    var verified: ((LiveVerification, AppIdentity?) -> Bool)?
    var shouldConceal: (() -> Bool)?
    var onInput: ((Input) -> Void)?
    var onInterrupted: (() -> Void)?
    private var pump: Pump?

    // Only the OS callback owns the event. Do not queue events, store key sequences,
    // or block the UI waiting on Security.framework. Synchronous delivery from the
    // serial tap keeps down/up, modifiers and movement in their original order.
    private final class Pump: @unchecked Sendable {
        weak var listener: InputListener?
        var tap: CFMachPort?
        private var runSource: CFRunLoopSource?
        func dispatch(_ type: CGEventType, _ event: CGEvent) {
            var probes: [LiveVerification] = []
            var front: pid_t?
            var initialDay: String?
            DispatchQueue.main.sync {
                guard let sink = listener, sink.pump === self else { return }
                if case let .verify(pid, tasks) = sink.receive(type, event) {
                    probes = tasks
                    front = pid
                    initialDay = sink.dayCache.key(.now)
                }
            }
            guard !probes.isEmpty else { return }
            let results = probes.map { $0.verify() }
            DispatchQueue.main.sync {
                guard let sink = listener, sink.pump === self, event.timestamp >= sink.cutoff else { return }
                guard initialDay == sink.dayCache.key(.now),
                      front == NSWorkspace.shared.frontmostApplication?.processIdentifier,
                      zip(probes, results).allSatisfy({ sink.verified?($0.0, $0.1) == true })
                else { sink.onInterrupted?(); return }
                if case .verify = sink.receive(type, event) { sink.onInterrupted?() }
            }
        }
        func run(_ source: CFRunLoopSource) {
            runSource = source
            Thread.detachNewThread { [self] in
                Thread.current.name = "KeyMouseRank input"
                guard let tap, let source = runSource, CFMachPortIsValid(tap) else { return }
                let loop = CFRunLoopGetCurrent()
                CFRunLoopAddSource(loop, source, .defaultMode)
                while CFMachPortIsValid(tap) {
                    autoreleasepool { _ = CFRunLoopRunInMode(.defaultMode, 5, false) }
                }
                CFRunLoopRemoveSource(loop, source, .defaultMode)
                withExtendedLifetime(self) {}
            }
        }
    }
    #if KMR_FIXTURES
    // An in-memory fixture only. Never create a tap or post an event.
    func syntheticMotion(rate: Int, seconds: Int) async throws {
        guard pump == nil, ProcessInfo.processInfo.environment["XCTestConfigurationFilePath"] != nil else {
            throw PrivacyFailure.denied
        }
        let relay = Pump()
        relay.listener = self
        pump = relay
        defer { pump = nil }
        try await Task.detached {
            guard let event = CGEvent(source: nil) else { throw PrivacyFailure.unavailable }
            event.setIntegerValueField(.eventTargetUnixProcessID, value: Int64(getpid()))
            var scale = mach_timebase_info_data_t()
            mach_timebase_info(&scale)
            let start = mach_absolute_time()
            let ticks = UInt64(scale.denom) * 1_000_000_000 / UInt64(scale.numer)
            for i in 0...rate * seconds {
                let due = start + UInt64(i) * ticks / UInt64(rate)
                if due > mach_absolute_time() { mach_wait_until(due) }
                event.timestamp = DispatchTime.now().uptimeNanoseconds
                event.location = CGPoint(x: 100 + (i % 2), y: 100)
                relay.dispatch(.mouseMoved, event)
            }
        }.value
    }
    #endif
    private var downModifiers: Set<Int64> = []
    // Hold only unresolved modifier codes, in memory and without times or ordering.
    private var possibleHideModifiers: Set<Int64> = []
    private func countHeldModifiers() {
        let modifiers = possibleHideModifiers
        possibleHideModifiers.removeAll()
        for code in modifiers {
            if let name = KeyboardKey.modifiers[code]?.name { onInput?(.key(KeyPress(modifier:name))) }
        }
    }
    private var cutoff: UInt64 = 0
    private var currentDay = RankDay.key()
    private var dayCache = BeijingDayCache()
    private var fnHeld = false
    private var pendingClicks: Set<MouseButton> = []

    func start() -> Bool {
        if let tap = pump?.tap, CFMachPortIsValid(tap), CGEvent.tapIsEnabled(tap: tap) { return true }
        stop()
        let relay = Pump()
        relay.listener = self
        let kinds: [CGEventType] = [.keyDown, .flagsChanged, .mouseMoved, .leftMouseDown, .leftMouseUp,
                                    .rightMouseDown, .rightMouseUp, .otherMouseDown, .otherMouseUp,
                                    .leftMouseDragged, .rightMouseDragged, .otherMouseDragged, .scrollWheel]
        let mask = kinds.reduce(CGEventMask(0)) { $0 | (1 << $1.rawValue) }
        guard let tap = CGEvent.tapCreate(tap: .cgAnnotatedSessionEventTap, place: .tailAppendEventTap,
                                          options: .listenOnly, eventsOfInterest: mask,
                                          callback: { _, type, event, info in
            guard let info else { return Unmanaged.passUnretained(event) }
            autoreleasepool {
                Unmanaged<Pump>.fromOpaque(info).takeUnretainedValue().dispatch(type, event)
            }
            return Unmanaged.passUnretained(event)
        }, userInfo: Unmanaged.passUnretained(relay).toOpaque()),
              let source = CFMachPortCreateRunLoopSource(nil, tap, 0) else { return false }
        pump = relay
        relay.tap = tap
        relay.run(source)
        CGEvent.tapEnable(tap: tap, enable: true)
        return true
    }

    func stop() {
        let prior = pump
        pump = nil
        if let tap = prior?.tap { CFMachPortInvalidate(tap) }
        resetState()
    }

    func resetState(boundary: Bool = true) {
        if boundary { cutoff = DispatchTime.now().uptimeNanoseconds }
        downModifiers.removeAll()
        fnHeld = false
        pendingClicks.removeAll()
        possibleHideModifiers.removeAll()
    }

    var gameFocused = false

    private func receive(_ type: CGEventType, _ event: CGEvent) -> InputDecision {
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput { onInterrupted?(); return .denied }
        if type == .keyDown, event.getIntegerValueField(.keyboardEventKeycode) == kVK_ANSI_H,
           event.flags.intersection([.maskCommand,.maskControl,.maskShift,.maskAlternate]) == [.maskShift,.maskAlternate],
           shouldConceal?() == true { resetState(); return .denied }
        guard event.timestamp >= cutoff else { return .denied }
        let day = dayCache.key(.now)
        if day != currentDay {
            currentDay = day
            onInterrupted?()
        }
        let mouse = type != .keyDown && type != .flagsChanged
        let target = mouse ? pid_t(exactly: event.getIntegerValueField(.eventTargetUnixProcessID)) ?? 0 : 0
        let decision = gameFocused ? .denied : (route?(mouse, target) ?? .denied)
        switch decision {
        case .accepted: count(type, event)
        case .denied: onInterrupted?()
        case .verify: break
        }
        return decision
    }

    private func count(_ type: CGEventType, _ event: CGEvent) {
        if type == .keyDown { countHeldModifiers() }
        switch type {
        case .keyDown:
            if IsSecureEventInputEnabled() {
                downModifiers.removeAll()
                fnHeld = false
                return
            }
            let code = event.getIntegerValueField(.keyboardEventKeycode)
            let isRepeat = event.getIntegerValueField(.keyboardEventAutorepeat) != 0
            if let press = KeyPress(code: code, flags: event.flags, isRepeat: isRepeat, fnHeld: fnHeld) {
                let held = downModifiers.reduce(into: CGEventFlags()) { flags, key in
                    if let modifier = KeyboardKey.modifiers[key] { flags.insert(modifier.flag) }
                }
                let used = event.flags.intersection([.maskCommand,.maskAlternate,.maskControl,.maskShift])
                // A chord held across a switch, revocation or pause has no post-boundary proof.
                let verified = used.isSubset(of: held)
                onInput?(.key(verified ? press : KeyPress(modifier: press.name)))
            }
        case .flagsChanged:
            if IsSecureEventInputEnabled() {
                downModifiers.removeAll()
                fnHeld = false
                return
            }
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
                if downModifiers.insert(code).inserted {
                    if modifier.flag == .maskAlternate || modifier.flag == .maskShift {
                        possibleHideModifiers.insert(code)
                    } else {
                        onInput?(.key(KeyPress(modifier: modifier.name)))
                    }
                }
            } else {
                if possibleHideModifiers.remove(code) != nil { onInput?(.key(KeyPress(modifier:modifier.name))) }
                downModifiers.remove(code)
            }
        case .leftMouseDown, .rightMouseDown:
            pendingClicks.insert(type == .leftMouseDown ? .left : .right)
            onInput?(.move(event.location))
        case .leftMouseUp, .rightMouseUp:
            let button: MouseButton = type == .leftMouseUp ? .left : .right
            if pendingClicks.remove(button) != nil { onInput?(.click(button)) }
        case .otherMouseDown:
            if event.getIntegerValueField(.mouseEventButtonNumber) == 2 {
                pendingClicks.insert(.middle)
            }
            onInput?(.move(event.location))
        case .otherMouseUp:
            if event.getIntegerValueField(.mouseEventButtonNumber) == 2,
               pendingClicks.remove(.middle) != nil {
                onInput?(.click(.middle))
            }
        case .leftMouseDragged, .rightMouseDragged, .otherMouseDragged:
            pendingClicks.removeAll()
            onInput?(.move(event.location))
        case .mouseMoved:
            onInput?(.move(event.location))
        case .scrollWheel:
            if IsSecureEventInputEnabled() { return }
            onInput?(.scroll(ScrollEvent(
                isContinuous: event.getIntegerValueField(.scrollWheelEventIsContinuous),
                momentumPhase: event.getIntegerValueField(.scrollWheelEventMomentumPhase),
                deltaAxis1: event.getIntegerValueField(.scrollWheelEventDeltaAxis1),
                deltaAxis2: event.getIntegerValueField(.scrollWheelEventDeltaAxis2),
                rawDeltaAxis1: event.getIntegerValueField(.scrollWheelEventRawDeltaAxis1),
                rawDeltaAxis2: event.getIntegerValueField(.scrollWheelEventRawDeltaAxis2),
                pointDeltaAxis1: event.getDoubleValueField(.scrollWheelEventPointDeltaAxis1),
                pointDeltaAxis2: event.getDoubleValueField(.scrollWheelEventPointDeltaAxis2),
                location: event.location
            )))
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

private extension String {
    var nilIfEmpty: String? { isEmpty ? nil : self }
}

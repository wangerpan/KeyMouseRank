import AppKit
import Foundation
import SwiftUI

// MARK: - Core Pure Engine API

struct JourneyState: Equatable {
    static func countsForWardrobe(_ day: String, row: DailyActivity, today: String) -> Bool {
        day < today && JourneyAnalysis.isCanonicalDay(day) && JourneyAnalysis.isRecordedDay(row)
    }
    let dates: [String]
    let level: Int
    let earned: [String: String] // rule id -> ISO day

    private static let baseThresholds: [Int] = [0, 1, 3, 7, 14, 30, 60, 100, 180, 270, 365]

    static func calculate(days: [String: DailyActivity], today: String, actions: [String: String] = [:]) -> JourneyState {
        JourneyAnalysis.build(days: days, today: today, actions: actions).state
    }

    static func threshold(_ level: Int) -> Int {
        guard level > 0 else { return 0 }
        if level < baseThresholds.count {
            return baseThresholds[level]
        }
        return 365 + (level - 10) * 100
    }

    static func title(_ level: Int) -> String {
        switch max(0, level) {
        case 0:
            return L10n.t("准备出发", "Ready to start")
        case 1:
            return L10n.t("初次启程", "First steps")
        case 2:
            return L10n.t("键鼠探索者", "Key explorer")
        case 3:
            return L10n.t("一周收藏家", "Week collector")
        case 4:
            return L10n.t("两周探索者", "Fortnight explorer")
        case 5:
            return L10n.t("月历收藏家", "Calendar collector")
        case 6:
            return L10n.t("节律漫游者", "Rhythm rover")
        case 7:
            return L10n.t("百日相伴", "100-day companion")
        case 8:
            return L10n.t("半年收藏家", "Half-year collector")
        case 9:
            return L10n.t("四季漫游者", "Season explorer")
        default:
            return L10n.t("年度收藏家", "Year collector")
        }
    }

    static var pins: [String] {
        JourneyPreferencesStore.load().pins
    }

    static func clearPreferences() {
        JourneyPreferencesStore.clear()
    }

    fileprivate static func level(forDays count: Int) -> Int {
        guard count > 0 else { return 0 }
        if count >= 365 {
            return 10 + (count - 365) / 100
        }
        var result = 0
        for candidate in 1..<baseThresholds.count {
            if count >= baseThresholds[candidate] {
                result = candidate
            } else {
                break
            }
        }
        return result
    }
}

// MARK: - Stable Rules & Pure Analysis

private struct JourneyRule: Identifiable, Equatable {
    let id: String
    let number: Int
    let imageName: String
    let target: Int
    let zh: String
    let en: String
    let goal: String
    let englishGoal: String

    var title: String { L10n.t(zh, en) }
    var conditionText: String { L10n.t(goal, englishGoal) }
    var series: Int { [8,16,24,30,36,42,48].firstIndex { number <= $0 } ?? 0 }
    var isHidden: Bool { number >= 43 }
    static var seriesNames: [String] {
        [L10n.t("成长","Growth"), L10n.t("键盘","Keyboard"), L10n.t("鼠标","Mouse"),
         L10n.t("使用习惯","Habits"), L10n.t("好友互动","Friends"), L10n.t("伙伴收藏","Companions"),
         L10n.t("隐藏彩蛋","Secrets")]
    }
    var hiddenHint: String {
        switch number {
        case 43: return L10n.t("试试翻到下个月", "Try turning to the next month")
        case 44: return L10n.t("留意四季的变化", "Watch the seasons")
        case 45: return L10n.t("每个月都有两个特别的日子", "Look at the edges of the calendar")
        case 46: return L10n.t("仔细看看你的藏品", "Explore your collection")
        case 47: return L10n.t("登山时带点什么？", "What would you pack for a climb?")
        default: return L10n.t("云朵鲸喜欢夜空", "Cirrus loves the night sky")
        }
    }

    var evidenceTitle: String {
        switch id {
        case "days.1":
            return L10n.t("首个记录日详情", "First Recorded Day")
        case "days.7", "days.30", "days.100":
            return L10n.t("使用纪念", "Usage Milestone")
        case "letters.26":
            return L10n.t("已有字母纪念", "Collected Letters")
        case "both.3":
            return L10n.t("达标日期", "Qualifying Days")
        case "scroll.5":
            return L10n.t("滚动统计", "Scroll Activity")
        case "months.3":
            return L10n.t("月历足迹（跨年有效）", "Monthly Calendar (Cross-Year)")
        default:
            return L10n.t("记录依据", "Evidence")
        }
    }

    static let all: [JourneyRule] = [
        JourneyRule(id: "days.1", number: 1, imageName: "Medal0", target: 1,
                    zh: "初次见面", en: "First Hello", goal: "首个记录日", englishGoal: "First recorded day"),
        JourneyRule(id: "days.7", number: 2, imageName: "Medal1", target: 7,
                    zh: "一周留影", en: "Week Snapshot", goal: "累计 7 个记录日", englishGoal: "7 recorded days"),
        JourneyRule(id: "collection.03", number: 3, imageName: "Medal8", target: 14,
                    zh: "双周足迹", en: "Two Weeks", goal: "累计 14 个记录日", englishGoal: "14 recorded days"),
        JourneyRule(id: "days.30", number: 4, imageName: "Medal2", target: 30,
                    zh: "月历收藏家", en: "Calendar Collector", goal: "累计 30 个记录日", englishGoal: "30 recorded days"),
        JourneyRule(id: "days.100", number: 5, imageName: "Medal3", target: 100,
                    zh: "百日相伴", en: "100-Day Companion", goal: "累计 100 个记录日", englishGoal: "100 recorded days"),
        JourneyRule(id: "collection.06", number: 6, imageName: "Medal9", target: 180,
                    zh: "半年足迹", en: "Half-Year Trail", goal: "累计 180 个记录日", englishGoal: "180 recorded days"),
        JourneyRule(id: "collection.07", number: 7, imageName: "Medal10", target: 365,
                    zh: "年度印记", en: "Year Stamp", goal: "累计 365 个记录日", englishGoal: "365 recorded days"),
        JourneyRule(id: "collection.08", number: 8, imageName: "Medal11", target: 2,
                    zh: "跨年相伴", en: "Across Years", goal: "在两个不同自然年留下记录", englishGoal: "Record activity in two calendar years"),
        JourneyRule(id: "letters.26", number: 9, imageName: "Medal4", target: 26,
                    zh: "字母全家福", en: "Alphabet Family", goal: "A 至 Z 全部出现过", englishGoal: "Use every letter from A to Z"),
        JourneyRule(id: "collection.10", number: 10, imageName: "Medal12", target: 10,
                    zh: "数字排排坐", en: "Number Line", goal: "主键盘 0 至 9 全部出现过", englishGoal: "Use all ten main-row digits"),
        JourneyRule(id: "collection.11", number: 11, imageName: "Medal13", target: 4,
                    zh: "方向领航员", en: "Navigator", goal: "四个方向键都出现过", englishGoal: "Use all four arrow keys"),
        JourneyRule(id: "collection.12", number: 12, imageName: "Medal14", target: 5,
                    zh: "编辑小队", en: "Edit Crew", goal: "用过空格、回车、退格、Esc 和 Tab", englishGoal: "Use Space, Enter, Backspace, Esc and Tab"),
        JourneyRule(id: "collection.13", number: 13, imageName: "Medal15", target: 4,
                    zh: "成双成对", en: "Perfect Pairs", goal: "用过左右方括号和正反斜杠", englishGoal: "Use both square brackets and both slashes"),
        JourneyRule(id: "collection.14", number: 14, imageName: "Medal16", target: 3,
                    zh: "快捷起步", en: "Shortcut Starter", goal: "有 3 个记录日出现已识别快捷键", englishGoal: "Use recognized shortcuts on 3 days"),
        JourneyRule(id: "collection.15", number: 15, imageName: "Medal17", target: 5,
                    zh: "快捷图鉴", en: "Shortcut Atlas", goal: "累计出现 5 种已识别快捷键", englishGoal: "Use 5 distinct recognized shortcuts"),
        JourneyRule(id: "collection.16", number: 16, imageName: "Medal18", target: 3,
                    zh: "键帽藏家", en: "Keycap Collector", goal: "3 枚不同键帽达到铜质或更高", englishGoal: "Get 3 keys to bronze or above"),
        JourneyRule(id: "scroll.5", number: 17, imageName: "Medal6", target: 5,
                    zh: "滚轮漫游", en: "Scroll Voyager", goal: "5 个不同记录日有滚轮活动", englishGoal: "Scroll on 5 days"),
        JourneyRule(id: "collection.18", number: 18, imageName: "Medal19", target: 1,
                    zh: "指针启程", en: "First Glide", goal: "首次出现正的光标距离", englishGoal: "First day with pointer movement"),
        JourneyRule(id: "collection.19", number: 19, imageName: "Medal20", target: 14,
                    zh: "桌上散步", en: "Desk Walk", goal: "有光标移动的记录日累计 14 天", englishGoal: "Move the pointer on 14 days"),
        JourneyRule(id: "collection.20", number: 20, imageName: "Medal21", target: 2,
                    zh: "左右点点", en: "Left and Right", goal: "左键、右键均出现过点击", englishGoal: "Use the left and right buttons"),
        JourneyRule(id: "collection.21", number: 21, imageName: "Medal22", target: 7,
                    zh: "双键搭档", en: "Button Buddies", goal: "7 个不同记录日都有左键和右键点击", englishGoal: "Use both mouse buttons on 7 days"),
        JourneyRule(id: "collection.22", number: 22, imageName: "Medal23", target: 30,
                    zh: "滚轮常客", en: "Scroll Regular", goal: "30 个不同记录日有滚轮活动", englishGoal: "Scroll on 30 days"),
        JourneyRule(id: "collection.23", number: 23, imageName: "Medal24", target: 1,
                    zh: "指尖三重奏", en: "Trio", goal: "同一天有光标移动、点击和滚动", englishGoal: "Move, click and scroll in one day"),
        JourneyRule(id: "collection.24", number: 24, imageName: "Medal25", target: 6,
                    zh: "环月旅行", en: "Moon Tour", goal: "6 个不同自然月均有光标移动", englishGoal: "Move the pointer in 6 months"),
        JourneyRule(id: "both.3", number: 25, imageName: "Medal5", target: 3,
                    zh: "左右开弓", en: "Key & Click Duo", goal: "3 个记录日均有按键和鼠标点击", englishGoal: "Type and click on 3 days"),
        JourneyRule(id: "collection.26", number: 26, imageName: "Medal26", target: 30,
                    zh: "键鼠协奏月", en: "Thirty Duets", goal: "30 个记录日均有按键和鼠标点击", englishGoal: "Type and click on 30 days"),
        JourneyRule(id: "collection.27", number: 27, imageName: "Medal27", target: 4,
                    zh: "四周拾光", en: "Four Weeks", goal: "在任意 4 个不同北京周有记录", englishGoal: "Record activity in 4 distinct weeks"),
        JourneyRule(id: "collection.28", number: 28, imageName: "Medal28", target: 1,
                    zh: "节奏拼图", en: "Rhythm Puzzle", goal: "同一天有快捷键、点击和滚动", englishGoal: "Use a shortcut, click and scroll in one day"),
        JourneyRule(id: "collection.29", number: 29, imageName: "Medal29", target: 1,
                    zh: "回望足迹", en: "Looking Back", goal: "主动完成一次历史区间对比", englishGoal: "Compare two history periods"),
        JourneyRule(id: "collection.30", number: 30, imageName: "Medal30", target: 1,
                    zh: "三种视角", en: "Three Views", goal: "主动看过按键、点击、滚动三种统计", englishGoal: "View keyboard, click and scroll totals"),
        JourneyRule(id: "collection.31", number: 31, imageName: "Medal31", target: 1,
                    zh: "小组初见", en: "Hello Team", goal: "主动入组并完成首次基础榜同步", englishGoal: "Join a group and finish the first sync"),
        JourneyRule(id: "collection.32", number: 32, imageName: "Medal32", target: 1,
                    zh: "并肩同行", en: "Side by Side", goal: "已确认参与的团队接力首次达标", englishGoal: "Take part in a completed team relay"),
        JourneyRule(id: "collection.33", number: 33, imageName: "Medal33", target: 1,
                    zh: "拼齐一排", en: "Full Row", goal: "参与一次已达成的团队六键挑战", englishGoal: "Join a successful six-key challenge"),
        JourneyRule(id: "collection.34", number: 34, imageName: "Medal34", target: 1,
                    zh: "一起冲浪", en: "Catch the Wave", goal: "参与一次已达成的团队滚轮挑战", englishGoal: "Join a successful scroll challenge"),
        JourneyRule(id: "collection.35", number: 35, imageName: "Medal35", target: 1,
                    zh: "默契初赛", en: "First Pair Game", goal: "双人赛首次正式结算且共同有效日不少于 2 天", englishGoal: "Finish a pair game with at least 2 eligible days"),
        JourneyRule(id: "collection.36", number: 36, imageName: "Medal36", target: 1,
                    zh: "再来一局", en: "Encore", goal: "完成两场同类型、不同场次的小组活动", englishGoal: "Finish two different group events of the same kind"),
        JourneyRule(id: "collection.37", number: 37, imageName: "Medal37", target: 1,
                    zh: "初遇伙伴", en: "First Outfit", goal: "首次主动保存伙伴搭配", englishGoal: "Save your first look"),
        JourneyRule(id: "collection.38", number: 38, imageName: "Medal38", target: 1,
                    zh: "换个心情", en: "Fresh Look", goal: "为同一角色保存两种不同的配饰组合", englishGoal: "Save two different outfits for one character"),
        JourneyRule(id: "collection.39", number: 39, imageName: "Medal39", target: 1,
                    zh: "八位朋友", en: "Eight Friends", goal: "分别为首批 8 位伙伴保存过搭配", englishGoal: "Save a look for each of the first eight characters"),
        JourneyRule(id: "collection.40", number: 40, imageName: "Medal40", target: 1,
                    zh: "从头到尾", en: "Fully Dressed", goal: "同时戴上帽子、眼镜和颈饰并保存", englishGoal: "Save all three accessory slots together"),
        JourneyRule(id: "collection.41", number: 41, imageName: "Medal41", target: 1,
                    zh: "材质匠心", en: "Metalwork", goal: "首次保存铜、银、金或钻石材质", englishGoal: "Save any earned material finish"),
        JourneyRule(id: "collection.42", number: 42, imageName: "Medal42", target: 1,
                    zh: "我的名片", en: "Calling Card", goal: "主动预览已保存搭配的好友名片", englishGoal: "Preview your saved look on a friend card"),
        JourneyRule(id: "months.3", number: 43, imageName: "Medal7", target: 3,
                    zh: "三页日历", en: "Three Calendar Pages", goal: "在 3 个不同自然月留下记录", englishGoal: "Record activity in 3 months"),
        JourneyRule(id: "collection.44", number: 44, imageName: "Medal43", target: 4,
                    zh: "四季轮转", en: "Four Seasons", goal: "在 3–5、6–8、9–11、12–2 月四个时段各有记录", englishGoal: "Record activity in each of the four seasons"),
        JourneyRule(id: "collection.45", number: 45, imageName: "Medal44", target: 1,
                    zh: "首尾相接", en: "Bookends", goal: "同一自然月的首日和末日都有记录", englishGoal: "Record activity on both ends of a month"),
        JourneyRule(id: "collection.46", number: 46, imageName: "Medal45", target: 1,
                    zh: "徽章鉴赏家", en: "Connoisseur", goal: "主动查看过 5 枚不同的已获徽章详情", englishGoal: "Inspect 5 different earned badges"),
        JourneyRule(id: "collection.47", number: 47, imageName: "Medal46", target: 1,
                    zh: "长镜头", en: "Long Lens", goal: "为登山小勇士搭配小相机并保存", englishGoal: "Save Summit wearing a camera"),
        JourneyRule(id: "collection.48", number: 48, imageName: "Medal47", target: 1,
                    zh: "月下小憩", en: "Moonlit Nap", goal: "为云朵鲸保存星空限定外观", englishGoal: "Save Cirrus in Starlight"),
    ]

    static let byID: [String: JourneyRule] = Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) })
    static let validIDs: Set<String> = Set(all.map(\.id))
    static let hiddenIDs: Set<String> = Set(all.filter(\.isHidden).map(\.id))
}

private struct JourneyDaySummary: Identifiable, Equatable {
    let date: String
    let dayIndex: Int
    let hasKeyboard: Bool
    let hasClicks: Bool
    let hasScroll: Bool
    let hasPointerMove: Bool
    let hasShortcuts: Bool

    var id: String { date }
}

private struct JourneyMonthSummary: Identifiable, Equatable {
    let month: String // YYYY-MM
    let firstDate: String
    let dayCount: Int

    var id: String { month }
}

private struct JourneyRuleProgress: Equatable {
    let ruleID: String
    let current: Int
    let target: Int
    let earnedDate: String?
    let hasPartialFieldHistory: Bool

    var isEarned: Bool { earnedDate != nil }
    var fraction: Double {
        guard target > 0 else { return 0 }
        return min(1.0, Double(min(current, target)) / Double(target))
    }
}

private struct JourneySyncSignature: Equatable {
    let reliable: Bool
    let today: String
    let state: JourneyState
    let todayActive: Bool
}

private struct JourneyAnalysis: Equatable {
    static let canonicalLettersList: [String] = [
        "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M",
        "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"
    ]
    static let canonicalLettersSet: Set<String> = Set(canonicalLettersList)

    let state: JourneyState
    let today: String
    let todayValid: Bool
    let todayActive: Bool
    let daySummaries: [JourneyDaySummary]
    let firstLetterDates: [String: String]
    let bothDates: [String]
    let scrollDates: [String]
    let monthSummaries: [JourneyMonthSummary]
    let progressByRule: [String: JourneyRuleProgress]

    var xp: Int { state.dates.count * 10 }
    var currentThresholdDays: Int { JourneyState.threshold(state.level) }
    var nextThresholdDays: Int { JourneyState.threshold(state.level + 1) }
    var daysToNextLevel: Int { max(0, nextThresholdDays - state.dates.count) }
    var todayLevelsUpTomorrow: Bool {
        todayActive && (state.dates.count + 1 >= nextThresholdDays)
    }

    func signature(reliable: Bool) -> JourneySyncSignature {
        JourneySyncSignature(reliable: reliable, today: today, state: state, todayActive: todayActive)
    }

    static func isCanonicalDay(_ key: String) -> Bool {
        guard let date = RankDay.date(key) else { return false }
        return RankDay.key(date) == key
    }

    static func hasKeyPress(_ activity: DailyActivity) -> Bool {
        if activity.presses > 0 { return true }
        return activity.keys.values.contains { $0 > 0 }
    }

    private static func hasPointerMove(_ activity: DailyActivity) -> Bool {
        if activity.distance.isFinite && activity.distance > 0 { return true }
        guard let screen = activity.screenDistance else { return false }
        return (screen.meters.isFinite && screen.meters > 0) || (screen.points.isFinite && screen.points > 0)
    }

    private static func validShortcut(_ name: String, _ count: Int) -> Bool {
        count > 0 && !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    static func isRecordedDay(_ activity: DailyActivity) -> Bool {
        if hasKeyPress(activity) { return true }
        if hasPointerMove(activity) { return true }
        if activity.mouseClicks?.hasClicks == true { return true }
        if activity.scroll?.hasScroll == true { return true }
        if activity.shortcuts.contains(where: { validShortcut($0.key, $0.value) }) { return true }
        return false
    }

    static func build(days: [String: DailyActivity], today: String, actions: [String: String] = [:]) -> JourneyAnalysis {
        let validToday = isCanonicalDay(today)
        guard validToday else {
            return empty(today: today, todayValid: false)
        }

        let todayActive: Bool
        if let todayActivity = days[today] {
            todayActive = isRecordedDay(todayActivity)
        } else {
            todayActive = false
        }

        var validSettledEntries: [(key: String, activity: DailyActivity)] = []
        validSettledEntries.reserveCapacity(days.count)

        for (rawKey, activity) in days {
            guard isCanonicalDay(rawKey), rawKey < today else { continue }
            guard isRecordedDay(activity) else { continue }
            validSettledEntries.append((rawKey, activity))
        }

        validSettledEntries.sort { $0.key < $1.key }

        var dates: [String] = []
        dates.reserveCapacity(validSettledEntries.count)
        var daySummaries: [JourneyDaySummary] = []
        daySummaries.reserveCapacity(validSettledEntries.count)

        var firstLetterDates: [String: String] = [:]
        var bothDates: [String] = []
        var scrollDates: [String] = []

        var monthOrder: [String] = []
        var monthFirstDate: [String: String] = [:]
        var monthCounts: [String: Int] = [:]

        var daysMissingKeyNames = 0
        var daysMissingClicksField = 0
        var daysMissingScrollField = 0

        for (idx, entry) in validSettledEntries.enumerated() {
            let dayKey = entry.key
            let activity = entry.activity
            dates.append(dayKey)

            let hasKeys = hasKeyPress(activity)
            let hasClicks = activity.mouseClicks?.hasClicks == true
            let hasScroll = activity.scroll?.hasScroll == true
            let hasMove = hasPointerMove(activity)
            let hasShortcuts = activity.shortcuts.contains { validShortcut($0.key, $0.value) }

            daySummaries.append(
                JourneyDaySummary(
                    date: dayKey,
                    dayIndex: idx + 1,
                    hasKeyboard: hasKeys,
                    hasClicks: hasClicks,
                    hasScroll: hasScroll,
                    hasPointerMove: hasMove,
                    hasShortcuts: hasShortcuts
                )
            )

            if activity.presses > 0 && activity.keys.isEmpty {
                daysMissingKeyNames += 1
            }
            if activity.mouseClicks == nil {
                daysMissingClicksField += 1
            }
            if activity.scroll == nil {
                daysMissingScrollField += 1
            }

            if !activity.keys.isEmpty {
                for (keyName, count) in activity.keys where count > 0 && canonicalLettersSet.contains(keyName) {
                    if firstLetterDates[keyName] == nil {
                        firstLetterDates[keyName] = dayKey
                    }
                }

            }

            if hasKeys && hasClicks {
                bothDates.append(dayKey)
            }

            if hasScroll {
                scrollDates.append(dayKey)
            }

            let monthKey = String(dayKey.prefix(7))
            if monthFirstDate[monthKey] == nil {
                monthOrder.append(monthKey)
                monthFirstDate[monthKey] = dayKey
                monthCounts[monthKey] = 1

            } else {
                monthCounts[monthKey, default: 0] += 1
            }
        }

        // Walk settled local days in chronological order. Each threshold keeps its first date.
        var counts: [Int: Int] = [:]
        var earned: [String: String] = [:]
        var seen = Set<String>(), shortcuts = Set<String>(), bronze = Set<String>()
        var totals: [String: Int] = [:]
        var years = Set<String>(), weeks = Set<String>(), months = Set<String>()
        var movingMonths = Set<String>(), seasons = Set<Int>(), monthStarts = Set<String>()
        var left = false, right = false
        func update(_ number: Int, _ value: Int, _ date: String) {
            let rule = JourneyRule.all[number - 1]
            counts[number] = min(rule.target, value)
            if value >= rule.target, earned[rule.id] == nil { earned[rule.id] = date }
        }
        func add(_ number: Int, _ date: String) {
            update(number, (counts[number] ?? 0) + 1, date)
        }
        for (i, entry) in validSettledEntries.enumerated() {
            let day = entry.key, a = entry.activity, summary = daySummaries[i]
            guard let date = RankDay.date(day) else { continue }
            let month = String(day.prefix(7))
            years.insert(String(day.prefix(4)))
            months.insert(month)
            weeks.insert(HistoryTimeline.shift(day, by: -(RankDay.calendar.component(.weekday, from: date) + 5) % 7))
            seasons.insert((RankDay.calendar.component(.month, from: date) % 12) / 3)
            if day.hasSuffix("-01") { monthStarts.insert(month) }
            if monthStarts.contains(month), HistoryTimeline.shift(day, by: 1).hasSuffix("-01") { add(45, day) }
            for (rawKey, presses) in a.keys where presses > 0 {
                let key = rawKey.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !key.isEmpty && key != "其他键" else { continue }
                switch rawKey {
                case "←", "左": seen.insert("← 左")
                case "→", "右": seen.insert("→ 右")
                case "↑", "上": seen.insert("↑ 上")
                case "↓", "下": seen.insert("↓ 下")
                case "\\": seen.insert("反斜杠")
                default: seen.insert(rawKey)
                }
                totals[key] = min(1000, (totals[key] ?? 0) + min(presses, 1000))
                if totals[key] == 1000 { bronze.insert(key) }
            }
            let valid = a.shortcuts.filter { validShortcut($0.key, $0.value) }
            shortcuts.formUnion(valid.keys.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) })
            let hasLeft = (a.mouseClicks?.left ?? 0) > 0
            let hasRight = (a.mouseClicks?.right ?? 0) > 0
            left = left || hasLeft
            right = right || hasRight
            for n in 1...7 { update(n, i + 1, day) }
            update(8, years.count, day)
            update(9, seen.intersection(canonicalLettersSet).count, day)
            update(10, seen.intersection((0...9).map(String.init)).count, day)
            update(11, seen.intersection(["← 左","→ 右","↑ 上","↓ 下"]).count, day)
            update(12, seen.intersection(["空格","回车","退格","Esc","Tab"]).count, day)
            update(13, seen.intersection(["[","]","/","反斜杠"]).count, day)
            if !valid.isEmpty { add(14, day) }
            update(15, shortcuts.count, day)
            update(16, bronze.count, day)
            if summary.hasScroll { add(17, day); add(22, day) }
            if summary.hasPointerMove {
                add(18, day); add(19, day)
                movingMonths.insert(month)
                if summary.hasClicks && summary.hasScroll { add(23, day) }
            }
            update(20, (left ? 1 : 0) + (right ? 1 : 0), day)
            if hasLeft && hasRight { add(21, day) }
            update(24, movingMonths.count, day)
            if summary.hasKeyboard && summary.hasClicks { add(25, day); add(26, day) }
            update(27, weeks.count, day)
            if !valid.isEmpty && summary.hasClicks && summary.hasScroll { add(28, day) }
            update(43, months.count, day)
            update(44, seasons.count, day)
        }
        for rule in JourneyRule.all where (29...42).contains(rule.number) || rule.number >= 46 {
            if let date = actions[rule.id], isCanonicalDay(date), date <= today {
                update(rule.number, rule.target, date)
            }
        }

        let monthSummaries: [JourneyMonthSummary] = monthOrder.map { month in
            JourneyMonthSummary(
                month: month,
                firstDate: monthFirstDate[month] ?? month,
                dayCount: monthCounts[month] ?? 0
            )
        }

        let progressList = JourneyRule.all.map { rule in
            let n = rule.number
            let partial = ((9...16).contains(n) && daysMissingKeyNames > 0)
                || ([20,21,23,25,26,28].contains(n) && daysMissingClicksField > 0)
                || ([17,22,23,28].contains(n) && daysMissingScrollField > 0)
            return JourneyRuleProgress(ruleID: rule.id, current: counts[n] ?? 0, target: rule.target,
                                       earnedDate: earned[rule.id], hasPartialFieldHistory: partial)
        }

        let level = JourneyState.level(forDays: dates.count)
        let state = JourneyState(dates: dates, level: level, earned: earned)

        return JourneyAnalysis(
            state: state,
            today: today,
            todayValid: true,
            todayActive: todayActive,
            daySummaries: daySummaries,
            firstLetterDates: firstLetterDates,
            bothDates: bothDates,
            scrollDates: scrollDates,
            monthSummaries: monthSummaries,
            progressByRule: Dictionary(uniqueKeysWithValues: progressList.map { ($0.ruleID, $0) })
        )
    }

    static func empty(today: String, todayValid: Bool) -> JourneyAnalysis {
        let progressList = JourneyRule.all.map {
            JourneyRuleProgress(
                ruleID: $0.id,
                current: 0,
                target: $0.target,
                earnedDate: nil,
                hasPartialFieldHistory: false
            )
        }
        return JourneyAnalysis(
            state: JourneyState(dates: [], level: 0, earned: [:]),
            today: today,
            todayValid: todayValid,
            todayActive: false,
            daySummaries: [],
            firstLetterDates: [:],
            bothDates: [],
            scrollDates: [],
            monthSummaries: [],
            progressByRule: Dictionary(uniqueKeysWithValues: progressList.map { ($0.ruleID, $0) })
        )
    }
}

// MARK: - Versioned Local Preferences (No History/XP Persistence)

private struct JourneyPreferences: Codable, Equatable {
    static let currentVersion = 1
    static let maxPins = 3

    var version: Int = JourneyPreferences.currentVersion
    var pins: [String] = []
    var welcomeDismissed: Bool = false
    var seenLevel: Int = 0
    var seenBadges: [String] = []
    var revealedHidden: [String] = []

    init(
        version: Int = JourneyPreferences.currentVersion,
        pins: [String] = [],
        welcomeDismissed: Bool = false,
        seenLevel: Int = 0,
        seenBadges: [String] = [],
        revealedHidden: [String] = []
    ) {
        self.version = version
        self.pins = pins
        self.welcomeDismissed = welcomeDismissed
        self.seenLevel = seenLevel
        self.seenBadges = seenBadges
        self.revealedHidden = revealedHidden
    }

    private enum CodingKeys: String, CodingKey {
        case version
        case pins
        case welcomeDismissed
        case seenLevel
        case seenBadges
        case revealedHidden
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        self.version = try container.decode(Int.self, forKey: .version)
        self.pins = try container.decodeIfPresent([String].self, forKey: .pins) ?? []
        self.welcomeDismissed = try container.decodeIfPresent(Bool.self, forKey: .welcomeDismissed) ?? false
        self.seenLevel = try container.decodeIfPresent(Int.self, forKey: .seenLevel) ?? 0
        self.seenBadges = try container.decodeIfPresent([String].self, forKey: .seenBadges) ?? []
        self.revealedHidden = try container.decodeIfPresent([String].self, forKey: .revealedHidden) ?? []
    }

    func sanitized() -> JourneyPreferences {
        var cleanPins: [String] = []
        for id in pins where JourneyRule.validIDs.contains(id) && !cleanPins.contains(id) {
            cleanPins.append(id)
            if cleanPins.count == Self.maxPins { break }
        }

        var cleanSeenBadges: [String] = []
        for id in seenBadges where JourneyRule.validIDs.contains(id) && !cleanSeenBadges.contains(id) {
            cleanSeenBadges.append(id)
        }

        var cleanRevealed: [String] = []
        for id in revealedHidden where JourneyRule.hiddenIDs.contains(id) && !cleanRevealed.contains(id) {
            cleanRevealed.append(id)
        }

        return JourneyPreferences(
            version: Self.currentVersion,
            pins: cleanPins,
            welcomeDismissed: welcomeDismissed,
            seenLevel: max(0, seenLevel),
            seenBadges: cleanSeenBadges,
            revealedHidden: cleanRevealed
        )
    }
}

private enum JourneyPreferencesStore {
    static let storageKey = "journey.preferences"

    private struct VersionHeader: Decodable {
        let version: Int
    }

    static func load() -> JourneyPreferences {
        guard let data = UserDefaults.standard.data(forKey: storageKey) else {
            return JourneyPreferences()
        }
        let decoder = JSONDecoder()
        guard let header = try? decoder.decode(VersionHeader.self, from: data),
              header.version == JourneyPreferences.currentVersion,
              let decoded = try? decoder.decode(JourneyPreferences.self, from: data) else {
            return JourneyPreferences()
        }
        return decoded.sanitized()
    }

    static func save(_ preferences: JourneyPreferences) {
        let sanitized = preferences.sanitized()
        if let data = try? JSONEncoder().encode(sanitized) {
            UserDefaults.standard.set(data, forKey: storageKey)
        }
    }

    static func clear() {
        UserDefaults.standard.removeObject(forKey: storageKey)
    }
}

// MARK: - View Filters & Visual Status

private enum JourneyFilter: String, CaseIterable, Identifiable {
    case all
    case earned
    case inProgress
    case undiscovered

    var id: String { rawValue }

    var label: String {
        switch self {
        case .all:
            return L10n.t("全部", "All")
        case .earned:
            return L10n.t("已获得", "Earned")
        case .inProgress:
            return L10n.t("进行中", "In Progress")
        case .undiscovered:
            return L10n.t("未发现", "Undiscovered")
        }
    }
}

private enum JourneyBadgeVisualState: Equatable {
    case earned(date: String)
    case inProgress
    case undiscovered
}

// MARK: - Main Interactive Page

struct JourneyView: View {
    private let days: [String: DailyActivity]
    private let today: String
    private let reliable: Bool
    private let theme: AppTheme
    private let onDay: (String) -> Void
    private let onShare: ([String]) -> Void

    @State private var prefs: JourneyPreferences = JourneyPreferencesStore.load()
    @State private var lastReliableAnalysis: JourneyAnalysis?
    @State private var selectedFilter: JourneyFilter = .all
    @State private var selectedSeries = -1
    @AppStorage(MedalActions.key) private var actionData: Data?
    @State private var activeDetailRule: JourneyRule?
    @State private var pendingPinReplacement: JourneyRule?
    @State private var showingHistory: Bool = false
    @State private var staleRemovedPinIDs: [String] = []
    @State private var expandedJumpedLevels: Bool = false

    init(
        days: [String: DailyActivity],
        today: String,
        reliable: Bool,
        theme: AppTheme,
        onDay: @escaping (String) -> Void,
        onShare: @escaping ([String]) -> Void
    ) {
        self.days = days
        self.today = today
        self.reliable = reliable
        self.theme = theme
        self.onDay = onDay
        self.onShare = onShare
    }

    var body: some View {
        let liveAnalysis = JourneyAnalysis.build(days: days, today: today, actions: MedalActions.earned(in: actionData))
        let displayedAnalysis: JourneyAnalysis? = reliable ? liveAnalysis : lastReliableAnalysis
        let syncSignature = liveAnalysis.signature(reliable: reliable)

        Group {
            if let rule = activeDetailRule, let analysis = displayedAnalysis {
                JourneyBadgeDetailPage(
                    dismiss: { activeDetailRule = nil }, rule: rule,
                    analysis: analysis,
                    visualState: visualState(for: rule, analysis: analysis),
                    isPinned: validPinnedIDs(for: analysis).contains(rule.id),
                    currentPinnedIDs: validPinnedIDs(for: analysis),
                    reliable: reliable,
                    theme: theme,
                    onPin: { pinDirect(rule.id, analysis: analysis) },
                    onUnpin: { unpin(rule.id) },
                    onReplacePin: { oldID in replacePin(oldID: oldID, with: rule.id, analysis: analysis) },
                    onReveal: { revealHidden(rule.id) },
                    onShareSingle: {
                        guard reliable, analysis.state.earned[rule.id] != nil else { return }
                        onShare([rule.id])
                    },
                    onDay: onDay
                )
            } else if let incoming = pendingPinReplacement, let analysis = displayedAnalysis {
                JourneyPinReplacePage(
                    incoming: incoming,
                    currentPinnedIDs: validPinnedIDs(for: analysis),
                    analysis: analysis,
                    theme: theme,
                    onReplace: { oldID in
                        replacePin(oldID: oldID, with: incoming.id, analysis: analysis)
                        pendingPinReplacement = nil
                    },
                    onCancel: {
                        pendingPinReplacement = nil
                    }
                )
            } else if showingHistory, let analysis = displayedAnalysis {
                JourneyHistoryPage(
                    dismiss: { showingHistory = false }, analysis: analysis,
                    reliable: reliable,
                    theme: theme,
                    onDay: onDay
                )
            } else {
                ScrollView(.vertical, showsIndicators: true) {
                    VStack(alignment: .leading, spacing: 14) {
                        if !reliable {
                            JourneyPendingBanner(hasTrustedSnapshot: lastReliableAnalysis != nil, theme: theme)
                        }

                        if reliable, !staleRemovedPinIDs.isEmpty {
                            JourneyStalePinsNotice(
                                removedIDs: staleRemovedPinIDs,
                                onDismiss: { staleRemovedPinIDs = [] }
                            )
                        }

                        if let analysis = displayedAnalysis {
                            milestoneBanners(for: analysis)

                            JourneyHeroCard(
                                analysis: analysis,
                                reliable: reliable,
                                theme: theme,
                                canShare: reliable && !analysis.state.earned.isEmpty,
                                onOpenHistory: { showingHistory = true },
                                onShare: { triggerShare(for: analysis) }
                            )

                            JourneyPinnedShowcase(
                                pinnedIDs: validPinnedIDs(for: analysis),
                                analysis: analysis,
                                reliable: reliable,
                                theme: theme,
                                onSelect: { select($0, analysis: analysis) },
                                onUnpin: { unpin($0) },
                                onShare: { triggerShare(for: analysis) }
                            )

                            collectionSection(for: analysis)
                        } else {
                            JourneyUnverifiedPlaceholder(theme: theme)
                        }
                    }
                    .padding(16)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .onAppear {
            syncState(liveAnalysis: liveAnalysis)
        }
        .onChange(of: syncSignature) { _ in
            syncState(liveAnalysis: liveAnalysis)
        }
    }

    // MARK: - Section Builders

    @ViewBuilder
    private func milestoneBanners(for analysis: JourneyAnalysis) -> some View {
        if reliable {
            let earnedRules = JourneyRule.all.filter { analysis.state.earned[$0.id] != nil }
            let hasAnyAchievement = analysis.state.level > 0 || !earnedRules.isEmpty

            if !prefs.welcomeDismissed && hasAnyAchievement {
                JourneyWelcomeCard(
                    analysis: analysis,
                    earnedRules: earnedRules,
                    theme: theme,
                    onSelectRule: { activeDetailRule = $0 },
                    onDismiss: { dismissWelcome(for: analysis) }
                )
            } else if prefs.welcomeDismissed {
                let unseenRules = earnedRules.filter { !prefs.seenBadges.contains($0.id) }
                let hasNewLevel = analysis.state.level > prefs.seenLevel

                if hasNewLevel || !unseenRules.isEmpty {
                    JourneyNewMilestoneBanner(
                        analysis: analysis,
                        previousLevel: prefs.seenLevel,
                        newRules: unseenRules,
                        theme: theme,
                        expandedLevels: $expandedJumpedLevels,
                        onSelectRule: { activeDetailRule = $0 },
                        onOpenDay: onDay,
                        onDismiss: { dismissNewMilestones(for: analysis) }
                    )
                }
            }
        }
    }

    private func select(_ rule: JourneyRule, analysis: JourneyAnalysis) {
        if reliable && analysis.state.earned[rule.id] != nil {
            MedalActions.inspected(rule.id, day: today)
        }
        activeDetailRule = rule
    }

    private func collectionSection(for analysis: JourneyAnalysis) -> some View {
        let counts = filterCounts(for: analysis)
        let filteredRules = JourneyRule.all.filter { (selectedSeries == -1 || $0.series == selectedSeries) && matchesFilter($0, analysis: analysis) }

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .center, spacing: 8) {
                Text(L10n.t("成就收藏馆", "Achievement Gallery"))
                    .font(.headline)

                Text("\(analysis.state.earned.count)/\(JourneyRule.all.count)")
                    .font(.caption.monospacedDigit().weight(.medium))
                    .foregroundStyle(theme.primary)
                    .padding(.horizontal, 7)
                    .padding(.vertical, 2)
                    .background(theme.primary.opacity(0.12))
                    .clipShape(Capsule())

                Spacer()
                Picker(L10n.t("系列", "Series"), selection: $selectedSeries) {
                    Text(L10n.t("全部系列", "All series")).tag(-1)
                    ForEach(0..<7, id: \.self) { i in Text(JourneyRule.seriesNames[i]).tag(i) }
                }.fixedSize()
            }

            JourneyFilterBar(
                selected: $selectedFilter,
                counts: counts,
                theme: theme
            )

            if filteredRules.isEmpty {
                JourneyEmptyFilterCard(filter: selectedFilter)
            } else {
                JourneyCollectionGrid(
                    rules: filteredRules,
                    analysis: analysis,
                    pinnedIDs: validPinnedIDs(for: analysis),
                    reliable: reliable,
                    theme: theme,
                    visualStateProvider: { visualState(for: $0, analysis: analysis) },
                    onSelect: { select($0, analysis: analysis) },
                    onPinTap: { rule in handlePinTap(rule: rule, analysis: analysis) },
                    onReveal: { revealHidden($0.id) }
                )
            }
        }
    }

    // MARK: - State & Preference Logic

    private func syncState(liveAnalysis: JourneyAnalysis) {
        let loaded = JourneyPreferencesStore.load()
        prefs = loaded

        guard reliable else { return }

        lastReliableAnalysis = liveAnalysis

        var updated = loaded
        var didChangePrefs = false

        let stalePins = updated.pins.filter { liveAnalysis.state.earned[$0] == nil }
        if !stalePins.isEmpty {
            updated.pins.removeAll { liveAnalysis.state.earned[$0] == nil }
            staleRemovedPinIDs = stalePins
            didChangePrefs = true
        } else if liveAnalysis.state.dates.isEmpty {
            staleRemovedPinIDs = []
        }

        if updated.seenLevel > liveAnalysis.state.level {
            updated.seenLevel = liveAnalysis.state.level
            didChangePrefs = true
        }

        let validSeenBadges = updated.seenBadges.filter { liveAnalysis.state.earned[$0] != nil }
        if validSeenBadges.count != updated.seenBadges.count {
            updated.seenBadges = validSeenBadges
            didChangePrefs = true
        }

        if didChangePrefs {
            JourneyPreferencesStore.save(updated)
            prefs = updated
        }
    }

    private func validPinnedIDs(for analysis: JourneyAnalysis) -> [String] {
        prefs.pins.filter { analysis.state.earned[$0] != nil }
    }

    private func visualState(for rule: JourneyRule, analysis: JourneyAnalysis) -> JourneyBadgeVisualState {
        if let date = analysis.state.earned[rule.id] {
            return .earned(date: date)
        }
        if rule.isHidden && !prefs.revealedHidden.contains(rule.id) {
            return .undiscovered
        }
        return .inProgress
    }

    private func matchesFilter(_ rule: JourneyRule, analysis: JourneyAnalysis) -> Bool {
        switch selectedFilter {
        case .all:
            return true
        case .earned:
            if case .earned = visualState(for: rule, analysis: analysis) { return true }
            return false
        case .inProgress:
            return visualState(for: rule, analysis: analysis) == .inProgress
        case .undiscovered:
            return visualState(for: rule, analysis: analysis) == .undiscovered
        }
    }

    private func filterCounts(for analysis: JourneyAnalysis) -> (all: Int, earned: Int, inProgress: Int, undiscovered: Int) {
        var earned = 0
        var inProgress = 0
        var undiscovered = 0
        for rule in JourneyRule.all where selectedSeries < 0 || rule.series == selectedSeries {
            switch visualState(for: rule, analysis: analysis) {
            case .earned:
                earned += 1
            case .inProgress:
                inProgress += 1
            case .undiscovered:
                undiscovered += 1
            }
        }
        return (earned + inProgress + undiscovered, earned, inProgress, undiscovered)
    }

    private func handlePinTap(rule: JourneyRule, analysis: JourneyAnalysis) {
        guard reliable, analysis.state.earned[rule.id] != nil else { return }
        let currentPins = validPinnedIDs(for: analysis)
        if currentPins.contains(rule.id) {
            unpin(rule.id)
        } else if currentPins.count >= JourneyPreferences.maxPins {
            pendingPinReplacement = rule
        } else {
            pinDirect(rule.id, analysis: analysis)
        }
    }

    private func pinDirect(_ id: String, analysis: JourneyAnalysis) {
        guard reliable, analysis.state.earned[id] != nil else { return }
        var updated = prefs
        updated.pins = updated.pins.filter { analysis.state.earned[$0] != nil }
        guard !updated.pins.contains(id), updated.pins.count < JourneyPreferences.maxPins else { return }
        updated.pins.append(id)
        JourneyPreferencesStore.save(updated)
        prefs = updated
    }

    private func unpin(_ id: String) {
        guard reliable else { return }
        var updated = prefs
        updated.pins.removeAll { $0 == id }
        JourneyPreferencesStore.save(updated)
        prefs = updated
    }

    private func replacePin(oldID: String, with newID: String, analysis: JourneyAnalysis) {
        guard reliable, analysis.state.earned[newID] != nil else { return }
        var updated = prefs
        updated.pins = updated.pins.filter { analysis.state.earned[$0] != nil }
        guard !updated.pins.contains(newID), let idx = updated.pins.firstIndex(of: oldID) else { return }
        updated.pins[idx] = newID
        JourneyPreferencesStore.save(updated)
        prefs = updated
    }

    private func revealHidden(_ id: String) {
        guard reliable, JourneyRule.hiddenIDs.contains(id) else { return }
        var updated = prefs
        if !updated.revealedHidden.contains(id) {
            updated.revealedHidden.append(id)
            JourneyPreferencesStore.save(updated)
            prefs = updated
        }
    }

    private func dismissWelcome(for analysis: JourneyAnalysis) {
        guard reliable else { return }
        var updated = prefs
        updated.welcomeDismissed = true
        updated.seenLevel = analysis.state.level
        updated.seenBadges = JourneyRule.all.map(\.id).filter { analysis.state.earned[$0] != nil }
        JourneyPreferencesStore.save(updated)
        prefs = updated
    }

    private func dismissNewMilestones(for analysis: JourneyAnalysis) {
        guard reliable else { return }
        var updated = prefs
        updated.welcomeDismissed = true
        updated.seenLevel = max(updated.seenLevel, analysis.state.level)
        let allEarned = JourneyRule.all.map(\.id).filter { analysis.state.earned[$0] != nil }
        for id in allEarned where !updated.seenBadges.contains(id) {
            updated.seenBadges.append(id)
        }
        JourneyPreferencesStore.save(updated)
        prefs = updated
        expandedJumpedLevels = false
    }

    private func triggerShare(for analysis: JourneyAnalysis) {
        guard reliable else { return }
        let pinned = validPinnedIDs(for: analysis)
        if !pinned.isEmpty {
            onShare(Array(pinned.prefix(3)))
            return
        }
        let earnedOrdered = JourneyRule.all.map(\.id).filter { analysis.state.earned[$0] != nil }
        guard !earnedOrdered.isEmpty else { return }
        onShare(Array(earnedOrdered.prefix(3)))
    }
}

// MARK: - Status & Milestone Banners

private struct JourneyPendingBanner: View {
    let hasTrustedSnapshot: Bool
    let theme: AppTheme

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: "clock.badge.exclamationmark")
                .font(.title3)
                .foregroundStyle(Color.orange)

            VStack(alignment: .leading, spacing: 3) {
                Text(L10n.t("本地历史待核对", "Local History Pending Verification"))
                    .font(.subheadline.weight(.semibold))
                Text(
                    hasTrustedSnapshot
                        ? L10n.t(
                            "部分本地归档暂不可读，当前保留上次可信结果，暂不发放新奖励、不修改置顶或偏好，也暂不支持分享。",
                            "Some local archives are temporarily unreadable. Keeping the last trusted result with no new awards, preference changes, or sharing."
                        )
                        : L10n.t(
                            "当前本地历史暂不可信，等待归档恢复后再重新计算等级与藏品，暂不发放奖励、不保存偏好或分享。",
                            "Local history is currently unreadable. Levels and badges will recalculate once archives are restored; awards, preference changes, and sharing are paused."
                        )
                )
                .font(.caption)
                .foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(12)
        .background(Color.orange.opacity(0.10))
        .overlay(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .strokeBorder(Color.orange.opacity(0.28), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }
}

private struct JourneyUnverifiedPlaceholder: View {
    let theme: AppTheme

    var body: some View {
        VStack(spacing: 10) {
            Image(systemName: "externaldrive.badge.timemachine")
                .font(.system(size: 32))
                .foregroundStyle(theme.secondary)
            Text(L10n.t("等待历史归档恢复", "Waiting for Local Archives"))
                .font(.headline)
            Text(L10n.t(
                "历史归档恢复可读后，将按本机记录和已确认的操作更新等级与 48 枚徽章的进度。",
                "When local history is readable again, your level and progress across all 48 medals will update from records and confirmed actions."
            ))
            .font(.caption)
            .foregroundStyle(.secondary)
            .multilineTextAlignment(.center)
            .frame(maxWidth: 380)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 36)
        .padding(.horizontal, 16)
        .background(Color.primary.opacity(0.035))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.08), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }
}

private struct JourneyStalePinsNotice: View {
    let removedIDs: [String]
    let onDismiss: () -> Void

    private var removedNames: String {
        removedIDs
            .compactMap { JourneyRule.byID[$0]?.title }
            .joined(separator: L10n.t("、", ", "))
    }

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: "pin.slash")
                .font(.body)
                .foregroundStyle(.secondary)
                .padding(.top, 1)

            VStack(alignment: .leading, spacing: 2) {
                Text(L10n.t("已自动移出失去依据的置顶藏品", "Removed Unsupported Pinned Items"))
                    .font(.caption.weight(.semibold))
                Text(L10n.t(
                    "恢复或重算后，当前本机历史已不再满足「\(removedNames)」的达成条件，已将其从置顶移出。",
                    "After recalculating local history, \"\(removedNames)\" is no longer supported by existing records and was unpinned."
                ))
                .font(.caption)
                .foregroundStyle(.secondary)
            }

            Spacer(minLength: 8)

            Button(L10n.t("知道了", "Dismiss"), action: onDismiss)
                .buttonStyle(.bordered)
                .controlSize(.small)
        }
        .padding(10)
        .background(Color.primary.opacity(0.045))
        .overlay(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.10), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }
}

private struct JourneyWelcomeCard: View {
    let analysis: JourneyAnalysis
    let earnedRules: [JourneyRule]
    let theme: AppTheme
    let onSelectRule: (JourneyRule) -> Void
    let onDismiss: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 3) {
                    Text(L10n.t("欢迎来到个人成长与收藏馆", "Welcome to Your Journey & Gallery"))
                        .font(.subheadline.weight(.semibold))
                    Text(L10n.t(
                        "根据本机历史已自动汇总：当前 Lv.\(analysis.state.level)「\(JourneyState.title(analysis.state.level))」，累计 \(analysis.state.dates.count) 个记录日，已获得 \(earnedRules.count) 枚胸针。",
                        "Summarized from local history: Lv.\(analysis.state.level) \(JourneyState.title(analysis.state.level)) across \(analysis.state.dates.count) recorded \(analysis.state.dates.count == 1 ? "day" : "days"), with \(earnedRules.count) \(earnedRules.count == 1 ? "pin" : "pins") earned."
                    ))
                    .font(.caption)
                    .foregroundStyle(.secondary)
                }

                Spacer(minLength: 8)

                Button(L10n.t("收起", "Got it"), action: onDismiss)
                    .buttonStyle(.borderedProminent)
                    .tint(theme.primary)
                    .controlSize(.small)
            }

            if !earnedRules.isEmpty {
                HStack(spacing: 8) {
                    ForEach(earnedRules) { rule in
                        Button {
                            onSelectRule(rule)
                        } label: {
                            JourneyMedalArtwork(rule: rule, visualState: .earned(date: ""), size: 32, theme: theme)
                        }
                        .buttonStyle(.plain)
                        .help(rule.title)
                    }
                    Spacer()
                }
            }
        }
        .padding(12)
        .background(
            LinearGradient(
                colors: [theme.primary.opacity(0.12), theme.secondary.opacity(0.08)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        )
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(theme.primary.opacity(0.25), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }
}

private struct JourneyNewMilestoneBanner: View {
    let analysis: JourneyAnalysis
    let previousLevel: Int
    let newRules: [JourneyRule]
    let theme: AppTheme
    @Binding var expandedLevels: Bool
    let onSelectRule: (JourneyRule) -> Void
    let onOpenDay: (String) -> Void
    let onDismiss: () -> Void

    private var jumpedLevels: [Int] {
        guard analysis.state.level > previousLevel else { return [] }
        return Array((previousLevel + 1)...analysis.state.level)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top, spacing: 10) {
                Image(systemName: "sparkles")
                    .font(.title3)
                    .foregroundStyle(theme.primary)

                VStack(alignment: .leading, spacing: 3) {
                    if analysis.state.level > previousLevel {
                        Text(L10n.t(
                            "升至 Lv.\(analysis.state.level) · \(JourneyState.title(analysis.state.level))",
                            "Reached Lv.\(analysis.state.level) · \(JourneyState.title(analysis.state.level))"
                        ))
                        .font(.subheadline.weight(.semibold))
                    } else {
                        Text(L10n.t("新获得 \(newRules.count) 枚收藏胸针", "Earned \(newRules.count) New \(newRules.count == 1 ? "Pin" : "Pins")"))
                            .font(.subheadline.weight(.semibold))
                    }

                    if jumpedLevels.count > 1 {
                        Button {
                            expandedLevels.toggle()
                        } label: {
                            Text(
                                expandedLevels
                                    ? L10n.t("收起本次跨越的 \(jumpedLevels.count) 个等级", "Hide \(jumpedLevels.count) levels reached")
                                    : L10n.t("本次跨越 \(jumpedLevels.count) 级，查看其他达成记录", "Crossed \(jumpedLevels.count) levels — view all milestones")
                            )
                            .font(.caption.weight(.medium))
                            .foregroundStyle(theme.primary)
                        }
                        .buttonStyle(.plain)
                    }
                }

                Spacer(minLength: 8)

                Button(L10n.t("知道了", "Dismiss"), action: onDismiss)
                    .buttonStyle(.bordered)
                    .controlSize(.small)
            }

            if expandedLevels && jumpedLevels.count > 1 {
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(Array(jumpedLevels.reversed()), id: \.self) { lvl in
                        let reqDays = JourneyState.threshold(lvl)
                        let unlockDate = reqDays > 0 && reqDays <= analysis.state.dates.count
                            ? analysis.state.dates[reqDays - 1]
                            : nil
                        HStack(spacing: 8) {
                            Text("Lv.\(lvl) · \(JourneyState.title(lvl))")
                                .font(.caption.weight(.medium))
                            Spacer()
                            if let date = unlockDate {
                                Button(date) { onOpenDay(date) }
                                    .buttonStyle(.link)
                                    .font(.caption.monospacedDigit())
                            }
                        }
                    }
                }
                .padding(8)
                .background(Color.primary.opacity(0.04))
                .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
            }

            if !newRules.isEmpty {
                HStack(spacing: 8) {
                    ForEach(newRules) { rule in
                        Button {
                            onSelectRule(rule)
                        } label: {
                            HStack(spacing: 6) {
                                JourneyMedalArtwork(rule: rule, visualState: .earned(date: ""), size: 24, theme: theme)
                                Text(rule.title)
                                    .font(.caption.weight(.medium))
                                    .foregroundStyle(.primary)
                            }
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(Color.primary.opacity(0.05))
                            .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)
                    }
                    Spacer()
                }
            }
        }
        .padding(12)
        .background(theme.primary.opacity(0.09))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(theme.primary.opacity(0.24), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }
}

// MARK: - Hero Level & Progress Card

private struct JourneyHeroCard: View {
    let analysis: JourneyAnalysis
    let reliable: Bool
    let theme: AppTheme
    let canShare: Bool
    let onOpenHistory: () -> Void
    let onShare: () -> Void

    private var segmentProgress: Double {
        let span = max(1, analysis.nextThresholdDays - analysis.currentThresholdDays)
        let done = max(0, analysis.state.dates.count - analysis.currentThresholdDays)
        return min(1.0, Double(done) / Double(span))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                levelEmblem

                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 6) {
                        Text("Lv.\(analysis.state.level)")
                            .font(.title2.weight(.bold).monospacedDigit())
                        Text(JourneyState.title(analysis.state.level))
                            .font(.headline)
                            .foregroundStyle(theme.primary)
                        if !reliable {
                            Text(L10n.t("待核对", "Pending"))
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(Color.orange)
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(Color.orange.opacity(0.14))
                                .clipShape(Capsule())
                        }
                    }

                    Text(
                        analysis.state.dates.isEmpty
                            ? L10n.t("暂无记录 · 距离 Lv.1 还差 1 天", "No records yet · 1 day to Lv.1")
                            : L10n.t(
                                "已记录 \(analysis.state.dates.count) 天 · 距离 Lv.\(analysis.state.level + 1) 还差 \(analysis.daysToNextLevel) 天",
                                "\(analysis.state.dates.count) \(analysis.state.dates.count == 1 ? "day" : "days") recorded · \(analysis.daysToNextLevel) \(analysis.daysToNextLevel == 1 ? "day" : "days") to Lv.\(analysis.state.level + 1)"
                            )
                    )
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                }

                Spacer(minLength: 8)

                VStack(alignment: .trailing, spacing: 2) {
                    Text("\(analysis.xp) XP")
                        .font(.title3.weight(.semibold).monospacedDigit())
                    Text(L10n.t("每日 10 XP · 上限 1 次", "10 XP / recorded day"))
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }

            // Progress Bar
            VStack(alignment: .leading, spacing: 4) {
                GeometryReader { proxy in
                    ZStack(alignment: .leading) {
                        Capsule()
                            .fill(Color.primary.opacity(0.08))
                        Capsule()
                            .fill(
                                LinearGradient(
                                    colors: [theme.primary, theme.secondary],
                                    startPoint: .leading,
                                    endPoint: .trailing
                                )
                            )
                            .frame(width: max(proxy.size.width * segmentProgress, analysis.state.dates.isEmpty ? 0 : 6))
                    }
                }
                .frame(height: 7)

                HStack {
                    Text("Lv.\(analysis.state.level) (\(analysis.currentThresholdDays * 10) XP)")
                        .font(.caption2.monospacedDigit())
                        .foregroundStyle(.secondary)
                    Spacer()
                    Text("\(analysis.xp) / \(analysis.nextThresholdDays * 10) XP")
                        .font(.caption2.monospacedDigit().weight(.medium))
                        .foregroundStyle(.secondary)
                    Spacer()
                    Text("Lv.\(analysis.state.level + 1) (\(analysis.nextThresholdDays * 10) XP)")
                        .font(.caption2.monospacedDigit())
                        .foregroundStyle(.secondary)
                }
            }

            // Today Live Preview Strip (Separated from settled XP)
            todayPreviewStrip

            // Footer Actions
            HStack(spacing: 10) {
                Button(action: onOpenHistory) {
                    Label(
                        L10n.t(
                            "等级历程与 \(analysis.state.dates.count) 个记录日",
                            "Level History & \(analysis.state.dates.count) \(analysis.state.dates.count == 1 ? "Day" : "Days")"
                        ),
                        systemImage: "calendar.badge.clock"
                    )
                    .font(.caption.weight(.medium))
                }
                .buttonStyle(.bordered)
                .controlSize(.small)

                Spacer()

                Button(action: onShare) {
                    Label(L10n.t("分享收藏", "Share Collection"), systemImage: "square.and.arrow.up")
                        .font(.caption.weight(.medium))
                }
                .buttonStyle(.borderedProminent)
                .tint(theme.primary)
                .controlSize(.small)
                .disabled(!canShare)
            }
        }
        .padding(14)
        .background(Color.primary.opacity(0.04))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.09), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    private var levelEmblem: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [theme.primary.opacity(0.20), theme.secondary.opacity(0.14)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .strokeBorder(theme.primary.opacity(0.32), lineWidth: 1)
                )
            VStack(spacing: 0) {
                Text("LV")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundStyle(theme.primary)
                Text("\(analysis.state.level)")
                    .font(.system(size: 18, weight: .bold).monospacedDigit())
                    .foregroundStyle(.primary)
            }
        }
        .frame(width: 44, height: 44)
    }

    private var todayPreviewStrip: some View {
        HStack(spacing: 8) {
            Circle()
                .fill(analysis.todayActive ? theme.primary : Color.secondary.opacity(0.4))
                .frame(width: 7, height: 7)

            if analysis.todayActive {
                if analysis.todayLevelsUpTomorrow {
                    Text(L10n.t(
                        "今天已计入实时预览（预计 +10 XP），过北京零点可升至 Lv.\(analysis.state.level + 1)，无需继续增加输入量。",
                        "Today counted in live preview (+10 XP projected) — reaches Lv.\(analysis.state.level + 1) after Beijing midnight, no extra input needed."
                    ))
                    .font(.caption)
                    .foregroundStyle(.primary)
                } else {
                    Text(L10n.t(
                        "今天已计入实时预览（预计 +10 XP），过北京零点后结算。",
                        "Today counted in live preview (+10 XP projected), settling after Beijing midnight."
                    ))
                    .font(.caption)
                    .foregroundStyle(.primary)
                }
            } else {
                Text(L10n.t(
                    "今天暂无记录（实时预览与已结算经验分开显示）。",
                    "No records today yet (live preview stays separate from settled XP)."
                ))
                .font(.caption)
                .foregroundStyle(.secondary)
            }

            Spacer(minLength: 0)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .background(analysis.todayActive ? theme.primary.opacity(0.08) : Color.primary.opacity(0.03))
        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
    }
}

// MARK: - Pinned Showcase (Max 3)

private struct JourneyPinnedShowcase: View {
    let pinnedIDs: [String]
    let analysis: JourneyAnalysis
    let reliable: Bool
    let theme: AppTheme
    let onSelect: (JourneyRule) -> Void
    let onUnpin: (String) -> Void
    let onShare: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Label(
                    L10n.t("置顶陈列（\(pinnedIDs.count)/3）", "Pinned Showcase (\(pinnedIDs.count)/3)"),
                    systemImage: "pin.fill"
                )
                .font(.subheadline.weight(.semibold))

                Spacer()

                if !pinnedIDs.isEmpty {
                    Button(action: onShare) {
                        Text(L10n.t("用置顶生成纪念卡", "Share Pinned"))
                            .font(.caption.weight(.medium))
                    }
                    .buttonStyle(.link)
                    .disabled(!reliable)
                }
            }

            HStack(spacing: 10) {
                ForEach(0..<JourneyPreferences.maxPins, id: \.self) { slot in
                    if slot < pinnedIDs.count, let rule = JourneyRule.byID[pinnedIDs[slot]] {
                        pinnedSlotCard(rule: rule)
                    } else {
                        emptySlotCard(slotIndex: slot)
                    }
                }
            }
        }
        .padding(12)
        .background(Color.primary.opacity(0.035))
        .overlay(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.08), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    private func pinnedSlotCard(rule: JourneyRule) -> some View {
        let date = analysis.state.earned[rule.id] ?? ""
        return HStack(spacing: 8) {
            Button {
                onSelect(rule)
            } label: {
                HStack(spacing: 8) {
                    JourneyMedalArtwork(rule: rule, visualState: .earned(date: date), size: 36, theme: theme)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(rule.title)
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(.primary)
                            .lineLimit(1)
                        Text(date)
                            .font(.caption2.monospacedDigit())
                            .foregroundStyle(.secondary)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)

            Button {
                onUnpin(rule.id)
            } label: {
                Label(L10n.t("取消置顶", "Unpin"), systemImage: "pin.slash")
                    .labelStyle(.iconOnly)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .buttonStyle(.plain)
            .disabled(!reliable)
            .help(L10n.t("取消置顶", "Unpin"))
        }
        .padding(8)
        .frame(maxWidth: .infinity)
        .background(theme.primary.opacity(0.07))
        .overlay(
            RoundedRectangle(cornerRadius: 9, style: .continuous)
                .strokeBorder(theme.primary.opacity(0.22), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 9, style: .continuous))
    }

    private func emptySlotCard(slotIndex: Int) -> some View {
        HStack(spacing: 6) {
            Image(systemName: "pin")
                .font(.caption2)
                .foregroundStyle(.tertiary)
            Text(L10n.t("置顶位 \(slotIndex + 1)", "Pin Slot \(slotIndex + 1)"))
                .font(.caption2)
                .foregroundStyle(.tertiary)
        }
        .frame(maxWidth: .infinity, minHeight: 52)
        .overlay(
            RoundedRectangle(cornerRadius: 9, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.12), style: StrokeStyle(lineWidth: 1, dash: [4, 3]))
        )
    }
}

// MARK: - Filter Bar & Collection Grid

private struct JourneyFilterBar: View {
    @Binding var selected: JourneyFilter
    let counts: (all: Int, earned: Int, inProgress: Int, undiscovered: Int)
    let theme: AppTheme

    private func count(for filter: JourneyFilter) -> Int {
        switch filter {
        case .all: return counts.all
        case .earned: return counts.earned
        case .inProgress: return counts.inProgress
        case .undiscovered: return counts.undiscovered
        }
    }

    var body: some View {
        HStack(spacing: 6) {
            ForEach(JourneyFilter.allCases) { filter in
                let isSelected = selected == filter
                Button {
                    selected = filter
                } label: {
                    HStack(spacing: 4) {
                        Text(filter.label)
                            .font(.caption.weight(isSelected ? .semibold : .regular))
                        Text("\(count(for: filter))")
                            .font(.caption2.monospacedDigit())
                            .foregroundStyle(isSelected ? theme.primary : Color.secondary)
                    }
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(isSelected ? theme.primary.opacity(0.14) : Color.primary.opacity(0.04))
                    .foregroundStyle(isSelected ? theme.primary : Color.primary)
                    .overlay(
                        Capsule()
                            .strokeBorder(isSelected ? theme.primary.opacity(0.35) : Color.primary.opacity(0.08), lineWidth: 1)
                    )
                    .clipShape(Capsule())
                }
                .buttonStyle(.plain)
            }
            Spacer()
        }
    }
}

private struct JourneyEmptyFilterCard: View {
    let filter: JourneyFilter

    var body: some View {
        Text(emptyMessage)
            .font(.caption)
            .foregroundStyle(.secondary)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 24)
            .background(Color.primary.opacity(0.025))
            .overlay(
                RoundedRectangle(cornerRadius: 10, style: .continuous)
                    .strokeBorder(Color.primary.opacity(0.07), lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private var emptyMessage: String {
        switch filter {
        case .earned:
            return L10n.t("尚未获得胸针，完成首个本机记录日即可点亮第一枚。", "No pins earned yet. Complete your first local recorded day to unlock one.")
        case .inProgress:
            return L10n.t("当前没有进行中的藏品。", "No pins currently in progress.")
        case .undiscovered:
            return L10n.t("所有隐藏藏品均已揭示或获得。", "All hidden pins have been revealed or earned.")
        case .all:
            return L10n.t("暂无藏品。", "No pins available.")
        }
    }
}

private struct JourneyCollectionGrid: View {
    let rules: [JourneyRule]
    let analysis: JourneyAnalysis
    let pinnedIDs: [String]
    let reliable: Bool
    let theme: AppTheme
    let visualStateProvider: (JourneyRule) -> JourneyBadgeVisualState
    let onSelect: (JourneyRule) -> Void
    let onPinTap: (JourneyRule) -> Void
    let onReveal: (JourneyRule) -> Void

    private let columns: [GridItem] = [
        GridItem(.adaptive(minimum: 185, maximum: 260), spacing: 12)
    ]

    var body: some View {
        LazyVGrid(columns: columns, spacing: 12) {
            ForEach(rules) { rule in
                let progress = analysis.progressByRule[rule.id]
                    ?? JourneyRuleProgress(ruleID: rule.id, current: 0, target: rule.target, earnedDate: nil, hasPartialFieldHistory: false)
                JourneyBadgeCard(
                    rule: rule,
                    progress: progress,
                    visualState: visualStateProvider(rule),
                    isPinned: pinnedIDs.contains(rule.id),
                    reliable: reliable,
                    theme: theme,
                    onSelect: { onSelect(rule) },
                    onPinTap: { onPinTap(rule) },
                    onReveal: { onReveal(rule) }
                )
            }
        }
    }
}

private struct JourneyBadgeCard: View {
    let rule: JourneyRule
    let progress: JourneyRuleProgress
    let visualState: JourneyBadgeVisualState
    let isPinned: Bool
    let reliable: Bool
    let theme: AppTheme
    let onSelect: () -> Void
    let onPinTap: () -> Void
    let onReveal: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top, spacing: 10) {
                JourneyMedalArtwork(rule: rule, visualState: visualState, size: 52, theme: theme)

                VStack(alignment: .leading, spacing: 3) {
                    Text(displayTitle)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.primary)
                        .lineLimit(1)

                    statusSubtitle
                }

                Spacer(minLength: 0)
            }

            if case .inProgress = visualState {
                GeometryReader { proxy in
                    ZStack(alignment: .leading) {
                        Capsule().fill(Color.primary.opacity(0.08))
                        Capsule()
                            .fill(theme.secondary.opacity(0.75))
                            .frame(width: proxy.size.width * progress.fraction)
                    }
                }
                .frame(height: 5)
            }

            HStack(spacing: 6) {
                switch visualState {
                case .earned:
                    Button(action: onPinTap) {
                        Label(
                            isPinned ? L10n.t("已置顶", "Pinned") : L10n.t("置顶", "Pin"),
                            systemImage: isPinned ? "pin.fill" : "pin"
                        )
                        .font(.caption2.weight(.medium))
                    }
                    .buttonStyle(.bordered)
                    .tint(isPinned ? theme.primary : Color.secondary)
                    .controlSize(.mini)
                    .disabled(!reliable)

                    Spacer()

                    Button(L10n.t("查看依据", "Evidence"), action: onSelect)
                        .buttonStyle(.link)
                        .font(.caption2)

                case .inProgress:
                    Text("\(progress.current)/\(progress.target)")
                        .font(.caption2.monospacedDigit().weight(.medium))
                        .foregroundStyle(.secondary)
                    Spacer()
                    Button(L10n.t("详情", "Details"), action: onSelect)
                        .buttonStyle(.link)
                        .font(.caption2)

                case .undiscovered:
                    Button(L10n.t("查看条件", "Reveal"), action: onReveal)
                        .buttonStyle(.bordered)
                        .controlSize(.mini)
                        .disabled(!reliable)
                    Spacer()
                    Button(L10n.t("打开", "Open"), action: onSelect)
                        .buttonStyle(.link)
                        .font(.caption2)
                }
            }
        }
        .padding(11)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardBackground)
        .overlay(
            RoundedRectangle(cornerRadius: 11, style: .continuous)
                .strokeBorder(cardBorder, lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
        .contentShape(Rectangle())
        .onTapGesture(perform: onSelect)
    }

    private var displayTitle: String {
        if visualState == .undiscovered {
            return L10n.t("未发现的藏品", "Undiscovered Pin")
        }
        return rule.title
    }

    @ViewBuilder
    private var statusSubtitle: some View {
        switch visualState {
        case .earned(let date):
            Text(L10n.t("达成于 \(date)", "Earned \(date)"))
                .font(.caption2.monospacedDigit())
                .foregroundStyle(theme.primary)
            Text(rule.conditionText)
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(2)

        case .inProgress:
            Text(rule.conditionText)
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(2)

        case .undiscovered:
            Text(rule.hiddenHint)
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(2)
        }
    }

    private var cardBackground: Color {
        switch visualState {
        case .earned:
            return isPinned ? theme.primary.opacity(0.08) : Color.primary.opacity(0.04)
        case .inProgress, .undiscovered:
            return Color.primary.opacity(0.025)
        }
    }

    private var cardBorder: Color {
        if isPinned {
            return theme.primary.opacity(0.35)
        }
        switch visualState {
        case .earned:
            return Color.primary.opacity(0.11)
        case .inProgress, .undiscovered:
            return Color.primary.opacity(0.07)
        }
    }
}

// MARK: - Reusable Pin Artwork

private struct JourneyMedalArtwork: View {
    let rule: JourneyRule
    let visualState: JourneyBadgeVisualState
    let size: CGFloat
    let theme: AppTheme

    // The shared illustrations are standalone PNGs in the app bundle.
    private var artwork: Image {
        if let image = NSImage(named: NSImage.Name(rule.imageName)) {
            return Image(nsImage: image)
        }
        return Image(systemName: "medal")
    }

    var body: some View {
        ZStack {
            switch visualState {
            case .earned:
                RoundedRectangle(cornerRadius: size * 0.22, style: .continuous)
                    .fill(
                        RadialGradient(
                            colors: [theme.primary.opacity(0.18), Color.primary.opacity(0.03)],
                            center: .center,
                            startRadius: 2,
                            endRadius: size * 0.6
                        )
                    )
                artwork
                    .resizable()
                    .scaledToFit()
                    .padding(size * 0.08)

            case .inProgress:
                RoundedRectangle(cornerRadius: size * 0.22, style: .continuous)
                    .fill(Color.primary.opacity(0.05))
                artwork
                    .resizable()
                    .scaledToFit()
                    .padding(size * 0.08)
                    .saturation(0)
                    .contrast(1.06)
                    .opacity(0.70)

            case .undiscovered:
                RoundedRectangle(cornerRadius: size * 0.22, style: .continuous)
                    .fill(Color.primary.opacity(0.06))
                    .overlay(
                        RoundedRectangle(cornerRadius: size * 0.22, style: .continuous)
                            .strokeBorder(Color.primary.opacity(0.16), style: StrokeStyle(lineWidth: 1, dash: [4, 3]))
                    )
                VStack(spacing: 2) {
                    Image(systemName: "shippingbox")
                        .font(.system(size: max(12, size * 0.28), weight: .medium))
                        .foregroundStyle(.secondary)
                    Text("?")
                        .font(.system(size: max(11, size * 0.26), weight: .bold))
                        .foregroundStyle(.secondary)
                }
            }
        }
        .frame(width: size, height: size)
    }
}

// MARK: - Pin Replacement (Max 3)

private struct JourneyPinReplacePage: View {
    let incoming: JourneyRule
    let currentPinnedIDs: [String]
    let analysis: JourneyAnalysis
    let theme: AppTheme
    let onReplace: (String) -> Void
    let onCancel: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 10) {
                JourneyMedalArtwork(rule: incoming, visualState: .earned(date: ""), size: 44, theme: theme)
                VStack(alignment: .leading, spacing: 2) {
                    Text(L10n.t("替换一件置顶藏品", "Replace a Pinned Item"))
                        .font(.headline)
                    Text(L10n.t(
                        "最多置顶 3 件。选择要被「\(incoming.title)」替换的项，或取消以保留原顺序。",
                        "You can pin up to 3 items. Choose one to replace with \"\(incoming.title)\", or cancel to keep the current order."
                    ))
                    .font(.caption)
                    .foregroundStyle(.secondary)
                }
            }

            VStack(spacing: 8) {
                ForEach(currentPinnedIDs, id: \.self) { pinnedID in
                    if let existing = JourneyRule.byID[pinnedID] {
                        Button {
                            onReplace(pinnedID)
                        } label: {
                            HStack(spacing: 10) {
                                JourneyMedalArtwork(rule: existing, visualState: .earned(date: ""), size: 36, theme: theme)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(existing.title)
                                        .font(.subheadline.weight(.medium))
                                        .foregroundStyle(.primary)
                                    if let date = analysis.state.earned[pinnedID] {
                                        Text(L10n.t("达成于 \(date)", "Earned \(date)"))
                                            .font(.caption2.monospacedDigit())
                                            .foregroundStyle(.secondary)
                                    }
                                }
                                Spacer()
                                Text(L10n.t("替换此项", "Replace"))
                                    .font(.caption.weight(.medium))
                                    .foregroundStyle(theme.primary)
                            }
                            .padding(10)
                            .background(Color.primary.opacity(0.04))
                            .overlay(
                                RoundedRectangle(cornerRadius: 9, style: .continuous)
                                    .strokeBorder(Color.primary.opacity(0.10), lineWidth: 1)
                            )
                            .clipShape(RoundedRectangle(cornerRadius: 9, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }
                }
            }

            HStack {
                Spacer()
                Button(L10n.t("取消", "Cancel"), action: onCancel)
                    .keyboardShortcut(.cancelAction)
            }
        }
        .padding(18)
        .frame(width: 400)
    }
}

// MARK: - Large Art Detail & Evidence

private struct JourneyBadgeDetailPage: View {
    let dismiss: () -> Void

    let rule: JourneyRule
    let analysis: JourneyAnalysis
    let visualState: JourneyBadgeVisualState
    let isPinned: Bool
    let currentPinnedIDs: [String]
    let reliable: Bool
    let theme: AppTheme
    let onPin: () -> Void
    let onUnpin: () -> Void
    let onReplacePin: (String) -> Void
    let onReveal: () -> Void
    let onShareSingle: () -> Void
    let onDay: (String) -> Void

    @State private var showingInlineReplace: Bool = false

    private var progress: JourneyRuleProgress {
        analysis.progressByRule[rule.id]
            ?? JourneyRuleProgress(ruleID: rule.id, current: 0, target: rule.target, earnedDate: nil, hasPartialFieldHistory: false)
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text(visualState == .undiscovered ? L10n.t("隐藏藏品", "Hidden Pin") : rule.title)
                    .font(.headline)
                Spacer()
                Button {
                    if showingInlineReplace { showingInlineReplace = false } else { dismiss() }
                } label: { Label(L10n.t("返回", "Back"), systemImage: "chevron.backward") }
                    .keyboardShortcut(.cancelAction)
            }
            .padding(.horizontal, 18)
            .padding(.vertical, 12)

            Divider()

            ScrollView(.vertical, showsIndicators: true) {
                VStack(alignment: .leading, spacing: 14) {
                    artworkHeader

                    if visualState == .undiscovered {
                        undiscoveredDetailBox
                    } else {
                        detailActionBar
                        if showingInlineReplace {
                            inlineReplacePanel
                        }
                        evidenceSection
                    }
                }
                .padding(18)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var artworkHeader: some View {
        VStack(spacing: 10) {
            JourneyMedalArtwork(rule: rule, visualState: visualState, size: 152, theme: theme)

            Text(visualState == .undiscovered ? L10n.t("未发现的藏品", "Undiscovered Pin") : rule.title)
                .font(.title3.weight(.bold))

            switch visualState {
            case .earned(let date):
                Text(L10n.t("首次达成于 \(date)", "First earned on \(date)"))
                    .font(.caption.monospacedDigit().weight(.medium))
                    .foregroundStyle(theme.primary)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 3)
                    .background(theme.primary.opacity(0.12))
                    .clipShape(Capsule())

            case .inProgress:
                Text(L10n.t("进行中 · \(progress.current) / \(progress.target)", "In Progress · \(progress.current) / \(progress.target)"))
                    .font(.caption.monospacedDigit().weight(.medium))
                    .foregroundStyle(.secondary)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 3)
                    .background(Color.primary.opacity(0.06))
                    .clipShape(Capsule())

            case .undiscovered:
                Text(L10n.t("未发现", "Undiscovered"))
                    .font(.caption.weight(.medium))
                    .foregroundStyle(.secondary)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 3)
                    .background(Color.primary.opacity(0.06))
                    .clipShape(Capsule())
            }

            if visualState != .undiscovered {
                Text(rule.conditionText)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(14)
        .background(Color.primary.opacity(0.03))
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    private var undiscoveredDetailBox: some View {
        VStack(spacing: 10) {
            Text(L10n.t("线索提示：\(rule.hiddenHint)", "Hint: \(rule.hiddenHint)"))
                .font(.subheadline.weight(.medium))
            Text(L10n.t(
                "主动查看完整条件后，将揭示银色胸针图案与当前进度。",
                "Reveal the full condition to view the silver pin artwork and your current progress."
            ))
            .font(.caption)
            .foregroundStyle(.secondary)
            .multilineTextAlignment(.center)

            Button(L10n.t("查看完整条件", "Reveal Full Condition"), action: onReveal)
                .buttonStyle(.borderedProminent)
                .tint(theme.primary)
                .disabled(!reliable)
        }
        .frame(maxWidth: .infinity)
        .padding(16)
        .background(Color.primary.opacity(0.035))
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    @ViewBuilder
    private var detailActionBar: some View {
        if case .earned = visualState {
            HStack(spacing: 10) {
                if isPinned {
                    Button {
                        showingInlineReplace = false
                        onUnpin()
                    } label: {
                        Label(L10n.t("取消置顶", "Unpin"), systemImage: "pin.slash")
                    }
                    .buttonStyle(.bordered)
                    .disabled(!reliable)
                } else if currentPinnedIDs.count >= JourneyPreferences.maxPins {
                    Button {
                        showingInlineReplace.toggle()
                    } label: {
                        Label(L10n.t("替换置顶（已满 3 件）", "Replace a Pin (3/3)"), systemImage: "pin")
                    }
                    .buttonStyle(.bordered)
                    .disabled(!reliable)
                } else {
                    Button {
                        onPin()
                    } label: {
                        Label(L10n.t("置顶展示", "Pin to Showcase"), systemImage: "pin")
                    }
                    .buttonStyle(.bordered)
                    .disabled(!reliable)
                }

                Spacer()

                Button(action: onShareSingle) {
                    Label(L10n.t("分享此纪念章", "Share Pin"), systemImage: "square.and.arrow.up")
                }
                .buttonStyle(.borderedProminent)
                .tint(theme.primary)
                .disabled(!reliable)
            }
        }
    }

    private var inlineReplacePanel: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(L10n.t("选择要替换的置顶藏品（取消保留原顺序）", "Choose a pin to replace (Cancel keeps order)"))
                    .font(.caption.weight(.semibold))
                Spacer()
                Button(L10n.t("取消", "Cancel")) { showingInlineReplace = false }
                    .buttonStyle(.link)
                    .font(.caption)
            }
            ForEach(currentPinnedIDs, id: \.self) { existingID in
                if let existing = JourneyRule.byID[existingID] {
                    Button {
                        onReplacePin(existingID)
                        showingInlineReplace = false
                    } label: {
                        HStack(spacing: 8) {
                            JourneyMedalArtwork(rule: existing, visualState: .earned(date: ""), size: 28, theme: theme)
                            Text(existing.title)
                                .font(.caption.weight(.medium))
                                .foregroundStyle(.primary)
                            Spacer()
                            Text(L10n.t("替换", "Replace"))
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(theme.primary)
                        }
                        .padding(8)
                        .background(Color.primary.opacity(0.04))
                        .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .padding(10)
        .background(theme.primary.opacity(0.06))
        .overlay(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .strokeBorder(theme.primary.opacity(0.22), lineWidth: 1)
        )
        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private var evidenceSection: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(rule.evidenceTitle)
                    .font(.subheadline.weight(.semibold))
                Spacer()
                if progress.hasPartialFieldHistory {
                    Text(L10n.t("仅根据已有记录", "Based on available records only"))
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(Color.primary.opacity(0.05))
                        .clipShape(Capsule())
                }
            }

            switch rule.id {
            case "days.1":
                dayMilestoneEvidence(target: 1)
            case "days.7":
                dayMilestoneEvidence(target: 7)
            case "days.30":
                dayMilestoneEvidence(target: 30)
            case "days.100":
                dayMilestoneEvidence(target: 100)
            case "letters.26":
                lettersEvidence
            case "both.3":
                dateListEvidence(
                    dates: analysis.bothDates,
                    target: 3,
                    emptyText: L10n.t("尚无同时包含按键与鼠标点击的已结算记录日。", "No settled days with both key presses and mouse clicks yet.")
                )
            case "scroll.5":
                dateListEvidence(
                    dates: analysis.scrollDates,
                    target: 5,
                    emptyText: L10n.t("尚无包含滚轮活动的已结算记录日。", "No settled days with scroll activity yet.")
                )
            case "months.3":
                monthsEvidence
            default:
                if let date = progress.earnedDate {
                    if reliable && analysis.state.dates.contains(date) {
                        evidenceRow(label: L10n.t("首次达成", "First earned"), date: date)
                    } else {
                        Text(L10n.t("首次达成", "First earned") + " · " + date).foregroundStyle(.secondary)
                    }
                } else {
                    Text(rule.conditionText).foregroundStyle(.secondary)
                }
            }
        }
    }

    @ViewBuilder
    private func dayMilestoneEvidence(target: Int) -> some View {
        if analysis.state.dates.isEmpty {
            Text(L10n.t("暂无已结算记录日。", "No settled recorded days yet."))
                .font(.caption)
                .foregroundStyle(.secondary)
        } else {
            let dates = analysis.state.dates
            VStack(alignment: .leading, spacing: 6) {
                evidenceRow(
                    label: L10n.t("首个记录日（第 1 天）", "First recorded day (#1)"),
                    date: dates[0]
                )
                if target > 1 && dates.count >= target {
                    evidenceRow(
                        label: L10n.t("达成里程碑日（第 \(target) 天）", "Milestone day (#\(target))"),
                        date: dates[target - 1]
                    )
                } else if target > 1 {
                    HStack {
                        Text(L10n.t("当前累计进度", "Current progress"))
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        Spacer()
                        Text("\(dates.count) / \(target)")
                            .font(.caption.monospacedDigit().weight(.medium))
                    }
                    .padding(.vertical, 4)
                }
                if dates.count > 1 {
                    evidenceRow(
                        label: L10n.t("最近一次已结算记录日（第 \(dates.count) 天）", "Latest settled day (#\(dates.count))"),
                        date: dates[dates.count - 1]
                    )
                }
            }
        }
    }

    private var lettersEvidence: some View {
        let columns = Array(repeating: GridItem(.flexible(), spacing: 5), count: 7)
        return VStack(alignment: .leading, spacing: 8) {
            Text(L10n.t(
                "已点亮 \(analysis.firstLetterDates.count) / 26 个大写英文字母键（点击已点亮字母查看首次记录日）。",
                "Collected \(analysis.firstLetterDates.count) / 26 canonical uppercase letters A–Z (click a collected letter to open its first day)."
            ))
            .font(.caption)
            .foregroundStyle(.secondary)

            LazyVGrid(columns: columns, spacing: 5) {
                ForEach(JourneyAnalysis.canonicalLettersList, id: \.self) { letter in
                    let firstDate = analysis.firstLetterDates[letter]
                    Button {
                        if let date = firstDate { onDay(date) }
                    } label: {
                        VStack(spacing: 1) {
                            Text(letter)
                                .font(.caption.weight(.bold).monospaced())
                                .foregroundStyle(firstDate != nil ? theme.primary : Color.secondary)
                            Text(firstDate.map { String($0.suffix(5)) } ?? "—")
                                .font(.system(size: 8).monospacedDigit())
                                .foregroundStyle(.secondary)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 5)
                        .background(firstDate != nil ? theme.primary.opacity(0.11) : Color.primary.opacity(0.03))
                        .overlay(
                            RoundedRectangle(cornerRadius: 6, style: .continuous)
                                .strokeBorder(firstDate != nil ? theme.primary.opacity(0.28) : Color.primary.opacity(0.08), lineWidth: 1)
                        )
                        .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
                    }
                    .buttonStyle(.plain)
                    .disabled(firstDate == nil)
                    .help(firstDate.map { L10n.t("\(letter) 首次出现于 \($0)", "\(letter) first seen on \($0)") } ?? L10n.t("尚未记录 \(letter)", "\(letter) not yet recorded"))
                }
            }
        }
    }

    @ViewBuilder
    private func dateListEvidence(dates: [String], target: Int, emptyText: String) -> some View {
        if dates.isEmpty {
            Text(emptyText)
                .font(.caption)
                .foregroundStyle(.secondary)
        } else {
            VStack(alignment: .leading, spacing: 6) {
                Text(L10n.t(
                    "共 \(dates.count) 个达标记录日（达标门槛 \(target) 天）。",
                    "\(dates.count) qualifying \(dates.count == 1 ? "day" : "days") recorded (requires \(target))."
                ))
                .font(.caption)
                .foregroundStyle(.secondary)

                ForEach(Array(dates.prefix(12).enumerated()), id: \.element) { idx, date in
                    let badgeLabel = idx + 1 == target
                        ? L10n.t("第 \(idx + 1) 天 · 达成日", "Day #\(idx + 1) · Unlocked")
                        : L10n.t("第 \(idx + 1) 天", "Day #\(idx + 1)")
                    evidenceRow(label: badgeLabel, date: date)
                }

                if dates.count > 12 {
                    Text(L10n.t("另有 \(dates.count - 12) 个后续达标日。", "\(dates.count - 12) more qualifying days."))
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
        }
    }

    @ViewBuilder
    private var monthsEvidence: some View {
        if analysis.monthSummaries.isEmpty {
            Text(L10n.t("尚无已结算月份记录。", "No settled monthly records yet."))
                .font(.caption)
                .foregroundStyle(.secondary)
        } else {
            VStack(alignment: .leading, spacing: 6) {
                Text(L10n.t(
                    "已覆盖 \(analysis.monthSummaries.count) 个北京自然月（跨年有效）。",
                    "Covered \(analysis.monthSummaries.count) Beijing calendar \(analysis.monthSummaries.count == 1 ? "month" : "months") (cross-year valid)."
                ))
                .font(.caption)
                .foregroundStyle(.secondary)

                ForEach(Array(analysis.monthSummaries.enumerated()), id: \.element.id) { idx, summary in
                    HStack(spacing: 8) {
                        Text(summary.month)
                            .font(.caption.monospacedDigit().weight(.semibold))
                        Text(L10n.t("\(summary.dayCount) 个记录日", "\(summary.dayCount) \(summary.dayCount == 1 ? "day" : "days")"))
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                        if idx == 2 {
                            Text(L10n.t("达成月", "Unlocked"))
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(theme.primary)
                                .padding(.horizontal, 5)
                                .padding(.vertical, 1)
                                .background(theme.primary.opacity(0.12))
                                .clipShape(Capsule())
                        }
                        Spacer()
                        Button(summary.firstDate) { onDay(summary.firstDate) }
                            .buttonStyle(.link)
                            .font(.caption.monospacedDigit())
                    }
                    .padding(.horizontal, 9)
                    .padding(.vertical, 6)
                    .background(Color.primary.opacity(0.035))
                    .clipShape(RoundedRectangle(cornerRadius: 7, style: .continuous))
                }
            }
        }
    }

    private func evidenceRow(label: String, date: String) -> some View {
        HStack {
            Text(label)
                .font(.caption)
                .foregroundStyle(.secondary)
            Spacer()
            Button {
                onDay(date)
            } label: {
                HStack(spacing: 3) {
                    Text(date)
                        .font(.caption.monospacedDigit().weight(.medium))
                    Image(systemName: "chevron.right")
                        .font(.caption2)
                }
            }
            .buttonStyle(.link)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 6)
        .background(Color.primary.opacity(0.035))
        .clipShape(RoundedRectangle(cornerRadius: 7, style: .continuous))
    }
}

// MARK: - Level History & Daily Links

private struct JourneyHistoryPage: View {
    let dismiss: () -> Void

    private enum Tab: String, CaseIterable, Identifiable {
        case levels
        case days

        var id: String { rawValue }
    }

    let analysis: JourneyAnalysis
    let reliable: Bool
    let theme: AppTheme
    let onDay: (String) -> Void

    @State private var selectedTab: Tab = .levels

    private var displayedLevels: [Int] {
        let upper = max(10, analysis.state.level + 1)
        return Array(1...upper)
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text(L10n.t("等级历程与经验明细", "Level History & Daily XP"))
                    .font(.headline)
                Spacer()
                Button { dismiss() } label: { Label(L10n.t("返回", "Back"), systemImage: "chevron.backward") }
                    .keyboardShortcut(.cancelAction)
            }
            .padding(.horizontal, 18)
            .padding(.vertical, 12)

            Picker("", selection: $selectedTab) {
                Text(L10n.t("等级历程", "Level History")).tag(Tab.levels)
                Text(L10n.t("记录日明细 (\(analysis.state.dates.count))", "Recorded Days (\(analysis.state.dates.count))")).tag(Tab.days)
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, 18)
            .padding(.bottom, 10)

            Divider()

            ScrollView(.vertical, showsIndicators: true) {
                LazyVStack(alignment: .leading, spacing: 8) {
                    if selectedTab == .levels {
                        levelsList
                    } else {
                        daysList
                    }
                }
                .padding(16)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var levelsList: some View {
        ForEach(displayedLevels, id: \.self) { lvl in
            let reqDays = JourneyState.threshold(lvl)
            let reached = analysis.state.dates.count >= reqDays
            let unlockDate = reached ? analysis.state.dates[reqDays - 1] : nil
            let isCurrent = analysis.state.level == lvl

            HStack(spacing: 10) {
                Text("Lv.\(lvl)")
                    .font(.caption.bold().monospacedDigit())
                    .foregroundStyle(reached ? theme.primary : Color.secondary)
                    .frame(width: 42, alignment: .leading)

                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 6) {
                        Text(JourneyState.title(lvl))
                            .font(.subheadline.weight(isCurrent ? .semibold : .regular))
                        if isCurrent {
                            Text(L10n.t("当前", "Current"))
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(theme.primary)
                                .padding(.horizontal, 5)
                                .padding(.vertical, 1)
                                .background(theme.primary.opacity(0.12))
                                .clipShape(Capsule())
                        }
                    }
                    Text(L10n.t("累计 \(reqDays) 天 · \(reqDays * 10) XP", "\(reqDays) \(reqDays == 1 ? "day" : "days") · \(reqDays * 10) XP"))
                        .font(.caption2.monospacedDigit())
                        .foregroundStyle(.secondary)
                }

                Spacer()

                if let date = unlockDate {
                    Button {
                        onDay(date)
                    } label: {
                        HStack(spacing: 3) {
                            Text(date)
                                .font(.caption.monospacedDigit())
                            Image(systemName: "chevron.right")
                                .font(.caption2)
                        }
                    }
                    .buttonStyle(.link)
                } else {
                    let remaining = max(0, reqDays - analysis.state.dates.count)
                    Text(L10n.t("还差 \(remaining) 天", "\(remaining)d left"))
                        .font(.caption2.monospacedDigit())
                        .foregroundStyle(.tertiary)
                }
            }
            .padding(10)
            .background(isCurrent ? theme.primary.opacity(0.08) : Color.primary.opacity(0.03))
            .overlay(
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .strokeBorder(isCurrent ? theme.primary.opacity(0.28) : Color.primary.opacity(0.07), lineWidth: 1)
            )
            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
        }
    }

    @ViewBuilder
    private var daysList: some View {
        if analysis.todayValid && analysis.todayActive {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(analysis.today) · \(L10n.t("今天实时预览", "Today Live Preview"))")
                        .font(.caption.monospacedDigit().weight(.semibold))
                    Text(L10n.t("预计 +10 XP，过北京零点后计入正式历史", "Projected +10 XP, settles after Beijing midnight"))
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Text(L10n.t("待结算", "Pending"))
                    .font(.caption2.weight(.medium))
                    .foregroundStyle(theme.primary)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 2)
                    .background(theme.primary.opacity(0.12))
                    .clipShape(Capsule())
            }
            .padding(10)
            .background(theme.primary.opacity(0.07))
            .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
        }

        if analysis.daySummaries.isEmpty {
            Text(L10n.t("暂无已结算记录日。", "No settled recorded days yet."))
                .font(.caption)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 28)
        } else {
            ForEach(Array(analysis.daySummaries.reversed())) { summary in
                Button {
                    onDay(summary.date)
                } label: {
                    HStack(spacing: 10) {
                        Text("#\(summary.dayIndex)")
                            .font(.caption2.monospacedDigit())
                            .foregroundStyle(.secondary)
                            .frame(width: 34, alignment: .leading)

                        Text(summary.date)
                            .font(.caption.monospacedDigit().weight(.medium))
                            .foregroundStyle(.primary)

                        activityTags(for: summary)

                        Spacer()

                        Text("+10 XP")
                            .font(.caption.monospacedDigit().weight(.semibold))
                            .foregroundStyle(theme.primary)

                        Image(systemName: "chevron.right")
                            .font(.caption2)
                            .foregroundStyle(.tertiary)
                    }
                    .padding(.horizontal, 10)
                    .padding(.vertical, 7)
                    .background(Color.primary.opacity(0.03))
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func activityTags(for summary: JourneyDaySummary) -> some View {
        HStack(spacing: 4) {
            if summary.hasKeyboard {
                Image(systemName: "keyboard")
            }
            if summary.hasClicks {
                Image(systemName: "cursorarrow.click")
            }
            if summary.hasScroll {
                Image(systemName: "arrow.up.arrow.down")
            }
            if summary.hasShortcuts {
                Image(systemName: "command")
            }
        }
        .font(.caption2)
        .foregroundStyle(.secondary)
    }
}

// Only confirmed first dates and bounded, non-timestamped sets. Nothing is synced to a group.
enum MedalActions {
    static let key = "journey.actions.v1"
    private struct Progress: Codable {
        var dates = [String: String]()
        var views = Set<String>()
        var details = Set<String>()
        var looks = [String: String]()
        mutating func mark(_ number: Int, _ day: String) {
            let id = "collection.\(number)"
            if dates[id] == nil && HistorySafety.validDay(day) { dates[id] = day }
        }
    }
    private static var progress: Progress {
        guard let data = UserDefaults.standard.data(forKey: key),
              let value = try? JSONDecoder().decode(Progress.self, from: data) else { return Progress() }
        return value
    }
    private static func change(_ body: (inout Progress) -> Void) {
        var value = progress
        body(&value)
        if let data = try? JSONEncoder().encode(value) { UserDefaults.standard.set(data, forKey: key) }
    }
    static func earned(in data: Data?) -> [String: String] {
        guard let data else { return [:] }
        return (try? JSONDecoder().decode(Progress.self, from: data))?.dates ?? [:]
    }
    static var earned: [String: String] { progress.dates }
    // Explicit, dated local actions only. Never infer a date from the current
    // gallery or recompute achievements from a combined device history.
    static func journalTitles(on day: String, dates: [String:String]) -> [String] {
        [29,30,37,38,39,40,41,46,47,48].compactMap { number in
            let id = "collection.\(number)"
            return dates[id] == day ? JourneyRule.byID[id]?.title : nil
        }
    }
    static func clear() { UserDefaults.standard.removeObject(forKey: key) }
    static func mark(_ number: Int, day: String) {
        if earned["collection.\(number)"] == nil { change { $0.mark(number, day) } }
    }
    static func inspected(_ id: String, day: String) {
        guard JourneyRule.validIDs.contains(id), progress.details.count < 5 else { return }
        change { state in
            state.details.insert(id)
            if state.details.count == 5 { state.mark(46, day) }
        }
    }
    static func view(_ name: String, day: String) {
        guard ["keys","clicks","scroll"].contains(name), !progress.views.contains(name) else { return }
        change { state in
            state.views.insert(name)
            if state.views.count == 3 { state.mark(30, day) }
        }
    }
    static func outfit(_ gear: [String: Any], day: String) {
        guard let id = gear["id"] as? String, !id.isEmpty, id.utf8.count < 50,
              let hat = gear["hat"] as? String, let neck = gear["neck"] as? String,
              let eyes = gear["eyes"] as? String, let finish = gear["finish"] as? Int else { return }
        let pieces = [hat, neck, eyes], look = pieces.joined(separator: "|")
        change { state in
            state.mark(37, day)
            if let first = state.looks[id], first != look { state.mark(38, day) }
            if state.looks.count < 102 { state.looks[id] = look }
            if ["A","B","C","S","Comma","Period","Space","Command"].allSatisfy({ state.looks[$0] != nil }) { state.mark(39, day) }
            if !pieces.contains("none") { state.mark(40, day) }
            if (1...4).contains(finish) { state.mark(41, day) }
            if id == "A" && neck == "camera" { state.mark(47, day) }
            if id == "Space" && finish == 5 { state.mark(48, day) }
        }
    }
    static func team(_ challenge: GroupChallenge, day: String) {
        guard challenge.participating, challenge.snapshotDay == day else { return }
        if challenge.marathonComplete && (challenge.ownMeters ?? 0) > 0 { mark(32, day: day) }
        if challenge.keys.count >= 6 && challenge.ownKeyParticipation == true { mark(33, day: day) }
        if challenge.scrollComplete == true && (challenge.ownScrollMeters ?? 0) > 0 { mark(34, day: day) }
    }
}

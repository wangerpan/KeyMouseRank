import Carbon.HIToolbox
import CoreGraphics
import Foundation

enum TagTheme: String, CaseIterable, Identifiable {
    case general = "通用"
    case writing = "内容写作、翻译"
    case editing = "编辑、校对"
    case development = "研发、测试"
    case dataEntry = "数据分析、财务、录入"
    case design = "平面设计、排版"
    case media = "视频剪辑、音频制作"
    case project = "产品、项目管理"
    case support = "客服、销售支持"
    case commerce = "运营、电商"
    case administration = "行政、法务、档案"
    case research = "研究、教学、调研"
    case engineering = "工程制图、三维建模"
    case games = "游戏、休闲"

    var id: Self { self }

    var displayName: String {
        switch self {
        case .general: return L10n.t("通用", "General")
        case .writing: return L10n.t("内容写作、翻译", "Writing & Translation")
        case .editing: return L10n.t("编辑、校对", "Editing & Proofreading")
        case .development: return L10n.t("研发、测试", "Engineering & QA")
        case .dataEntry: return L10n.t("数据分析、财务、录入", "Data, Finance & Entry")
        case .design: return L10n.t("平面设计、排版", "Design & Layout")
        case .media: return L10n.t("视频剪辑、音频制作", "Video & Audio")
        case .project: return L10n.t("产品、项目管理", "Product & PM")
        case .support: return L10n.t("客服、销售支持", "Support & Sales")
        case .commerce: return L10n.t("运营、电商", "Operations & Commerce")
        case .administration: return L10n.t("行政、法务、档案", "Admin & Legal")
        case .research: return L10n.t("研究、教学、调研", "Research & Teaching")
        case .engineering: return L10n.t("工程制图、三维建模", "CAD & 3D Modeling")
        case .games: return L10n.t("游戏、休闲", "Gaming & Leisure")
        }
    }

    private var preferred: [DayTag] {
        switch self {
        case .general: return []
        case .writing: return [.keyboardOutput, .punctuation, .inputSource, .save]
        case .editing: return [.deletion, .undo, .selection]
        case .development: return [.symbols, .find, .refresh, .save]
        case .dataEntry: return [.digits, .arrows, .confirm]
        case .design: return [.pointer, .format, .alignment]
        case .media: return [.timeline, .spaces, .horizontal]
        case .project: return [.appSwitch, .tile, .tabs]
        case .support: return [.copyPaste, .returnKey, .shortcutUse]
        case .commerce: return [.files, .screenshot, .newTab]
        case .administration: return [.files, .saveAs, .print]
        case .research: return [.pointer, .find, .screenshot]
        case .engineering: return [.bothActive, .coordinates, .arrows]
        case .games: return [.wasd, .arrows, .repetition]
        }
    }

    func prefers(_ tag: DayTag) -> Bool { preferred.contains(tag) }

    func title(for tag: DayTag) -> String {
        switch (self, tag) {
        case (.design, .pointer): return L10n.t("画布巡游者", "Canvas Navigator")
        case (.dataEntry, .arrows): return L10n.t("方向键巡表员", "Sheet Arrow Walker")
        case (.engineering, .arrows): return L10n.t("方向微调派", "Precision Nudger")
        case (.media, .spaces): return L10n.t("空格节拍手", "Spacebar Playback")
        case (.commerce, .files): return L10n.t("素材整理员", "Asset Organizer")
        case (.research, .find): return L10n.t("关键词猎手", "Keyword Hunter")
        case (.research, .screenshot): return L10n.t("资料快照派", "Snapshot Collector")
        default: return tag.displayTitle
        }
    }
}

enum DayTag: String, Identifiable {
    case pointer = "光标漫游者"
    case keyboardOutput = "键盘输出派"
    case bothActive = "键鼠双开"
    case wasd = "WASD 战士"
    case arrows = "方向键选手"
    case repetition = "连击选手"
    case digits = "数字录入派"
    case coordinates = "坐标录入派"
    case spaces = "空格常客"
    case returnKey = "回车利落派"
    case deletion = "退格修订派"
    case punctuation = "标点讲究派"
    case symbols = "符号密集派"
    case timeline = "时间轴穿梭者"
    case horizontal = "逐格细调派"
    case confirm = "确认接力员"
    case copyPaste = "复制粘贴搭档"
    case undo = "撤销常客"
    case save = "随手保存"
    case find = "查找达人"
    case appSwitch = "应用穿梭者"
    case tile = "窗口调度员"
    case screenshot = "截图收藏家"
    case files = "文件整理员"
    case format = "排版讲究派"
    case selection = "选区掌控者"
    case inputSource = "输入法切换派"
    case shortcutUse = "快捷键派"
    case refresh = "刷新巡检派"
    case alignment = "对齐控"
    case tabs = "标签页来回派"
    case newTab = "新页开拓者"
    case saveAs = "版本留存派"
    case print = "文稿输出派"

    var id: Self { self }

    var displayTitle: String {
        switch self {
        case .pointer: return L10n.t("光标漫游者", "Cursor Explorer")
        case .keyboardOutput: return L10n.t("键盘输出派", "Keyboard Powerhouse")
        case .bothActive: return L10n.t("键鼠双开", "Dual Input Pro")
        case .wasd: return L10n.t("WASD 战士", "WASD Warrior")
        case .arrows: return L10n.t("方向键选手", "Arrow Navigator")
        case .repetition: return L10n.t("连击选手", "Combo Striker")
        case .digits: return L10n.t("数字录入派", "Number Cruncher")
        case .coordinates: return L10n.t("坐标录入派", "Coordinate Typist")
        case .spaces: return L10n.t("空格常客", "Spacebar Regular")
        case .returnKey: return L10n.t("回车利落派", "Crisp Returner")
        case .deletion: return L10n.t("退格修订派", "Revision Editor")
        case .punctuation: return L10n.t("标点讲究派", "Punctuation Crafter")
        case .symbols: return L10n.t("符号密集派", "Symbol Coder")
        case .timeline: return L10n.t("时间轴穿梭者", "Timeline Scrubbing")
        case .horizontal: return L10n.t("逐格细调派", "Frame Nudger")
        case .confirm: return L10n.t("确认接力员", "Tab & Confirm")
        case .copyPaste: return L10n.t("复制粘贴搭档", "Copy-Paste Duo")
        case .undo: return L10n.t("撤销常客", "Undo Explorer")
        case .save: return L10n.t("随手保存", "Quick Saver")
        case .find: return L10n.t("查找达人", "Search Finder")
        case .appSwitch: return L10n.t("应用穿梭者", "App Switcher")
        case .tile: return L10n.t("窗口调度员", "Window Tiler")
        case .screenshot: return L10n.t("截图收藏家", "Screenshot Saver")
        case .files: return L10n.t("文件整理员", "File Organizer")
        case .format: return L10n.t("排版讲究派", "Style Formatter")
        case .selection: return L10n.t("选区掌控者", "Selection Master")
        case .inputSource: return L10n.t("输入法切换派", "Input Switcher")
        case .shortcutUse: return L10n.t("快捷键派", "Shortcut Virtuoso")
        case .refresh: return L10n.t("刷新巡检派", "Live Refresher")
        case .alignment: return L10n.t("对齐控", "Alignment Keeper")
        case .tabs: return L10n.t("标签页来回派", "Tab Juggler")
        case .newTab: return L10n.t("新页开拓者", "New Tab Opener")
        case .saveAs: return L10n.t("版本留存派", "Version Archiver")
        case .print: return L10n.t("文稿输出派", "Document Printer")
        }
    }
}

struct DayTagMatch: Identifiable {
    let id: DayTag
    let title: String
    let reason: String
    let reference: String?
    let observation: String?

    var confirmed: Bool { observation == nil }
}

struct LongTermHabit: Identifiable {
    let id: DayTag
    let title: String
    let detail: String
}

struct DailyDiscovery {
    let title: String
    let detail: String
    let referenceDays: [String]

    var referenceText: String {
        let sep = L10n.isEnglish ? ", " : "、"
        let recent = referenceDays.sorted().suffix(5).map(RankDay.label).joined(separator: sep)
        return L10n.t("参考 \(referenceDays.count) 个可比记录日 · 最近参考日 \(recent)",
                      "Compared across \(referenceDays.count) similar days · Latest \(recent)")
    }
}

struct DayTagReport {
    var matches: [DayTagMatch] = []
    var habits: [LongTermHabit] = []
    var emptyReason = L10n.t("暂无键鼠记录", "No key or mouse activity yet")
    var rhythm: DayRhythmComparison?

    var confirmed: [DayTagMatch] { matches.filter(\.confirmed) }
}

struct TagDay {
    let date: String
    let presses: Int
    let distance: Double
    let observedSeconds: Double?
    let keys: [String: Int]
    let shortcuts: [Shortcut.ID: Int]
    let keyTotal: Int
    let shortcutTotal: Int
    let shortcutKeyTotal: Int
    let mostUsedKeys: [Int]
    let rhythm: RhythmDay

    init(date: String, activity: DailyActivity) {
        self.date = date
        presses = activity.presses
        distance = activity.distance
        observedSeconds = activity.observedSeconds
        keys = activity.keys.filter { $0.value > 0 && !KeyboardKey.nonPrimaryNames.contains($0.key) }
        shortcuts = activity.shortcuts.filter { $0.value > 0 && ShortcutCatalog.lookup($0.key) != nil }
        keyTotal = keys.values.reduce(0, +)
        shortcutTotal = shortcuts.values.reduce(0, +)
        shortcutKeyTotal = activity.shortcutKeysObserved ?? (shortcutTotal > 0 ? keyTotal : 0)
        mostUsedKeys = Array(keys.values.sorted(by: >).prefix(3))
        rhythm = RhythmDay(activity.rhythm)
    }

    var hasActivity: Bool { presses > 0 || distance > 0 }
}

enum DayTagEngine {
    private static let minimumShortcutInputShare = 0.02
    private static let minimumHistoryDays = 5
    private static let dailyShareIncrease = 0.02
    private static let coverageRatio = 0.70

    private enum Family: Int { case keyboard, shortcut, activity }

    private struct Ratio {
        let count: Int
        let total: Int

        var value: Double { total > 0 ? Double(count) / Double(total) : 0 }

        // Use a conservative interval so isolated events do not decide a label.
        private var band: (lower: Double, width: Double) {
            let z2 = 3.8416
            let n = Double(max(total, 1))
            let factor = 1 + z2 / n
            let half = sqrt(z2 * (value * (1 - value) / n + z2 / (4 * n * n))) / factor
            let center = (value + z2 / (2 * n)) / factor
            return (max(0, center - half), 2 * half)
        }

        var hasSignal: Bool { total > 0 && band.width <= 0.48 }
        func confirms(_ threshold: Double) -> Bool { hasSignal && band.lower >= threshold }
    }

    private enum Balance {
        case memberShare(Int, Double)
        case shortcutSubgroup([Shortcut.ID], Double)
        case distributedShortcuts
    }

    private enum Measure {
        case keys([String])
        case topKeys
        case shortcuts([Shortcut.ID])
        case shortcutUse

        var family: Family {
            switch self {
            case .keys, .topKeys: return .keyboard
            case .shortcuts, .shortcutUse: return .shortcut
            }
        }

        func components(in day: TagDay) -> [Int] {
            switch self {
            case .keys(let keys): return keys.map { day.keys[$0, default: 0] }
            case .topKeys: return day.mostUsedKeys
            case .shortcuts(let ids): return ids.map { day.shortcuts[$0, default: 0] }
            case .shortcutUse: return [day.shortcutTotal]
            }
        }

        func ratio(in day: TagDay) -> Ratio {
            let denominator: Int
            switch self {
            case .shortcuts: denominator = day.shortcutTotal
            case .shortcutUse: denominator = day.shortcutKeyTotal
            default: denominator = day.keyTotal
            }
            return Ratio(count: min(components(in: day).reduce(0, +), denominator), total: denominator)
        }

        func shortcutInputShare(in day: TagDay) -> Ratio? {
            guard case .shortcuts = self else { return nil }
            let count = components(in: day).reduce(0, +)
            return Ratio(count: min(count, day.shortcutKeyTotal), total: day.shortcutKeyTotal)
        }
    }

    private struct Rule {
        let tag: DayTag
        let description: String
        let measure: Measure
        let threshold: Double
        let balance: Balance?
        let broad: Bool

        init(_ tag: DayTag, _ description: String, _ measure: Measure, _ threshold: Double,
             balance: Balance? = nil, broad: Bool = false) {
            self.tag = tag
            self.description = description
            self.measure = measure
            self.threshold = threshold
            self.balance = balance
            self.broad = broad
        }

        func support(in day: TagDay) -> (Ratio, Double)? {
            switch balance {
            case .memberShare(let position, let minimum):
                let counts = measure.components(in: day).sorted(by: >)
                let count = counts.indices.contains(position - 1) ? counts[position - 1] : 0
                return (Ratio(count: count, total: counts.reduce(0, +)), minimum)
            case .shortcutSubgroup(let keys, let minimum):
                let total = measure.components(in: day).reduce(0, +)
                let group = keys.reduce(0) { $0 + day.shortcuts[$1, default: 0] }
                return (Ratio(count: min(group, total - group), total: total), minimum)
            case .distributedShortcuts:
                let other = day.shortcutTotal - (day.shortcuts.values.max() ?? 0)
                return (Ratio(count: other, total: day.shortcutTotal), 0.60)
            case nil:
                return nil
            }
        }

        func reason(for ratio: Ratio, inputShare: Ratio?, support: Ratio?) -> String {
            let desc = localizedDescription
            if let inputShare {
                return L10n.t(
                    "\(desc)占快捷键统计开启期间非修饰键输入的 \(share(inputShare))，占已记录快捷键的 \(share(ratio))" + balanceReason,
                    "\(desc) made up \(share(inputShare)) of non-modifier input while shortcuts were enabled, and \(share(ratio)) of shortcuts" + balanceReason
                )
            }
            if case .shortcutUse = measure, let support {
                return L10n.t(
                    "全部快捷键占统计开启期间非修饰键输入的 \(share(ratio))。除最常用组合外，其余组合占已记录快捷键的 \(share(support))",
                    "All shortcuts made up \(share(ratio)) of non-modifier input; combos outside the top pair made up \(share(support))"
                )
            }
            return L10n.t("\(desc)占当天非修饰键的 \(share(ratio))" + balanceReason,
                          "\(desc) made up \(share(ratio)) of non-modifier presses today" + balanceReason)
        }

        private func share(_ ratio: Ratio) -> String {
            let value = ratio.value.formatted(.percent.precision(.fractionLength(0...2)))
            return L10n.t("\(value)（\(ratio.count.formatted())/\(ratio.total.formatted())）",
                          "\(value) (\(ratio.count.formatted())/\(ratio.total.formatted()))")
        }

        func historyReason(for ratio: Double) -> String {
            let value = DayTagEngine.precisePercent(ratio)
            switch measure {
            case .shortcuts, .shortcutUse:
                return L10n.t("历史占同期非修饰键的中位数约为 \(value)", "Historical median share of input: ~\(value)")
            default:
                return L10n.t("历史通常约占 \(value)", "Historical typical share: ~\(value)")
            }
        }

        func evidence(in day: TagDay) -> (ratio: Ratio, inputShare: Ratio?, support: (Ratio, Double)?)? {
            let inputShare = measure.shortcutInputShare(in: day)
            if let inputShare, inputShare.value < DayTagEngine.minimumShortcutInputShare { return nil }
            let ratio = measure.ratio(in: day)
            guard ratio.value >= threshold else { return nil }
            let support = support(in: day)
            if let support, support.0.value < support.1 { return nil }
            return (ratio, inputShare, support)
        }

        func comparisonShare(in day: TagDay) -> Ratio {
            measure.shortcutInputShare(in: day) ?? measure.ratio(in: day)
        }

        func observation(ratio: Ratio, inputShare: Ratio?, support: (Ratio, Double)?) -> String? {
            if let inputShare, !inputShare.confirms(DayTagEngine.minimumShortcutInputShare) {
                return L10n.t("整体输入占比虽达到 2%，保守估计仍低于 2%。",
                              "Overall input share reached 2%, though lower bound is still below 2%.")
            }
            if !ratio.confirms(threshold) {
                let category: String
                switch measure {
                case .shortcuts: category = L10n.t("快捷键内部占比", "Share within shortcuts")
                case .shortcutUse: category = L10n.t("整体输入占比", "Overall input share")
                default: category = L10n.t("按键占比", "Key share")
                }
                return L10n.t("\(category)尚未稳定达到 \(DayTagEngine.precisePercent(threshold))。",
                              "\(category) has not yet reliably cleared \(DayTagEngine.precisePercent(threshold)).")
            }
            if let (balance, minimum) = support, !balance.confirms(minimum) {
                if tag == .copyPaste {
                    return L10n.t("复制加粘贴中，较少使用的一项占 \(DayTagEngine.precisePercent(balance.value))，保守估计仍低于 25%。",
                                  "The smaller half of Copy+Paste is at \(DayTagEngine.precisePercent(balance.value)), still under 25% lower bound.")
                }
                let label = tag == .shortcutUse
                    ? L10n.t("排除最多用组合后的占比", "Share excluding top shortcut")
                    : L10n.t("组内用量分布", "In-group distribution")
                return L10n.t("\(label)尚未稳定达到 \(DayTagEngine.precisePercent(minimum)) 的要求。",
                              "\(label) has not yet reliably cleared \(DayTagEngine.precisePercent(minimum)).")
            }
            return nil
        }

        var localizedDescription: String {
            switch tag {
            case .wasd: return "W/A/S/D"
            case .arrows: return L10n.t("四个方向键", "4 Arrow keys")
            case .repetition: return L10n.t("最常用的三个键", "Top 3 keys")
            case .digits: return L10n.t("数字键", "Digit keys")
            case .coordinates: return L10n.t("数字和小数点键", "Digits & decimal")
            case .spaces: return L10n.t("空格", "Spacebar")
            case .returnKey: return L10n.t("回车", "Return")
            case .deletion: return L10n.t("退格和向前删除", "Delete & Forward Delete")
            case .punctuation: return L10n.t("标点键", "Punctuation keys")
            case .symbols: return L10n.t("方括号、斜杠、等号等键位", "Brackets, slashes & operators")
            case .timeline: return "J/K/L"
            case .horizontal: return L10n.t("左右方向键", "Left/Right arrows")
            case .confirm: return L10n.t("回车和 Tab", "Return & Tab")
            case .copyPaste: return L10n.t("复制和粘贴", "Copy & Paste")
            case .undo: return L10n.t("撤销和重做", "Undo & Redo")
            case .save: return L10n.t("保存", "Save")
            case .find: return L10n.t("查找类组合", "Find shortcuts")
            case .appSwitch: return L10n.t("切换 App", "App Switcher")
            case .tile: return L10n.t("窗口排列类组合", "Window tiling shortcuts")
            case .screenshot: return L10n.t("截图与录屏类组合", "Screenshot shortcuts")
            case .files: return L10n.t("文件夹、边栏和废纸篓类组合", "File & folder shortcuts")
            case .format: return L10n.t("粗体、下划线和样式类组合", "Formatting shortcuts")
            case .selection: return L10n.t("按字、词或段扩选", "Text selection shortcuts")
            case .inputSource: return L10n.t("输入源切换组合", "Input source switch")
            case .shortcutUse: return L10n.t("快捷键触发量", "Shortcut trigger rate")
            case .refresh: return "⌘R"
            case .alignment: return L10n.t("左对齐、右对齐和居中", "Alignment shortcuts")
            case .tabs: return L10n.t("新建和关闭标签页或窗口", "New/Close tab shortcuts")
            case .newTab: return L10n.t("新建标签页或窗口", "New tab/window shortcuts")
            case .saveAs: return L10n.t("另存或复制文稿", "Save As / Duplicate")
            case .print: return L10n.t("打印组合", "Print shortcut")
            default: return description
            }
        }

        var balanceReason: String {
            switch tag {
            case .wasd: return L10n.t("，至少三个键各占这组用量的 10%", ", with at least 3 keys ≥10% each")
            case .copyPaste: return L10n.t("，复制和粘贴各占这组用量的至少 25%", ", with Copy & Paste ≥25% each")
            case .repetition: return L10n.t("，第二常用键占这组用量的至少 20%", ", with 2nd top key ≥20%")
            case .arrows, .horizontal: return L10n.t("，用量分布在多个方向", ", distributed across directions")
            case .timeline: return L10n.t("，用量分布在多个键上", ", distributed across keys")
            case .tabs: return L10n.t("，新建和关闭的操作都比较常见", ", with both open & close active")
            default: return ""
            }
        }
    }

    private struct Candidate {
        let tag: DayTag
        let family: Family
        let reason: String
        let observation: String?
        let strength: Double
        var broad = false
        var reference: String?

        var confirmed: Bool { observation == nil }
    }

    private struct Baseline {
        let days: [TagDay]
        let recentCutoff: String

        func samples(_ value: (TagDay) -> Double?) -> [(value: Double, weight: Double)] {
            let valid = days.compactMap { day -> (Double, Bool)? in
                value(day).map { ($0, day.date >= recentCutoff) }
            }
            guard !valid.isEmpty else { return [] }
            let recentCount = valid.filter(\.1).count
            let lifetimeWeight = recentCount == 0 ? 1 : 0.4
            return valid.map { value, recent in
                (value, lifetimeWeight / Double(valid.count) + (recent ? 0.6 / Double(recentCount) : 0))
            }
        }

        func median(minimum: Int = 1, _ value: (TagDay) -> Double?) -> Double? {
            let values = samples(value).sorted { $0.value < $1.value }
            guard values.count >= minimum else { return nil }
            var accumulated = 0.0
            for entry in values {
                accumulated += entry.weight
                if accumulated >= 0.5 { return entry.value }
            }
            return values.last?.value
        }

        func percentile(_ target: Double, _ value: (TagDay) -> Double?) -> (rank: Double, stable: Bool)? {
            let values = samples(value)
            guard !values.isEmpty else { return nil }
            let rank = values.reduce(0.0) { result, entry in
                result + (entry.value < target ? entry.weight : (entry.value == target ? entry.weight * 0.5 : 0))
            }
            // Effective sample size accounts for recent days receiving more weight.
            let effectiveSize = 1 / values.reduce(0.0) { $0 + $1.weight * $1.weight }
            let stable = 1 / sqrt(effectiveSize + 1) <= 0.4
            return (min(rank, 1), stable)
        }
    }

    private static func comparableHistory(for day: TagDay, history: [TagDay])
        -> (baseline: Baseline, minimumCoverage: Double?) {
        let baseline = Baseline(days: history.filter { $0.date < day.date && $0.hasActivity },
                                recentCutoff: RankDay.referenceCutoff(for: day.date))
        let coverage = baseline.median(minimum: 3) { $0.observedSeconds.flatMap { $0 > 0 ? $0 : nil } }
        let minimumCoverage = coverage.map { $0 * coverageRatio }
        let comparable = Baseline(days: baseline.days.filter { sample in
            if let minimumCoverage { return (sample.observedSeconds ?? 0) >= minimumCoverage }
            return (sample.observedSeconds ?? 0) > 0
        }, recentCutoff: baseline.recentCutoff)
        return (comparable, minimumCoverage)
    }

    static func settledKeyDiscovery(in history: [TagDay], relativeTo today: String) -> DailyDiscovery? {
        guard let date = RankDay.date(today), let previous = RankDay.calendar.date(byAdding: .day, value: -1, to: date),
              let day = history.first(where: { $0.date == RankDay.key(previous) }),
              let seconds = day.observedSeconds, seconds > 0 else { return nil }
        let (baseline, minimumCoverage) = comparableHistory(for: day, history: history)
        guard seconds >= (minimumCoverage ?? 0) else { return nil }
        let comparable = baseline.days.filter { Ratio(count: $0.keyTotal / 2, total: $0.keyTotal).hasSignal }
        guard comparable.count >= minimumHistoryDays else { return nil }
        let samples = Baseline(days: comparable, recentCutoff: baseline.recentCutoff)
        let candidate = day.keys.compactMap { key, count -> (key: String, share: Ratio, usual: Double)? in
            let share = Ratio(count: count, total: day.keyTotal)
            guard let usual = samples.median({ sample in
                Ratio(count: sample.keys[key, default: 0], total: sample.keyTotal).value
            }), share.confirms(usual + dailyShareIncrease) else { return nil }
            return (key, share, usual)
        }.sorted { first, second in
            let firstChange = first.share.value - first.usual
            let secondChange = second.share.value - second.usual
            return firstChange == secondChange ? first.key < second.key : firstChange > secondChange
        }.first
        guard let candidate else { return nil }
        let displayKey = LocalizedKeyName.display(candidate.key)
        return DailyDiscovery(
            title: L10n.t("用键新面孔 · \(displayKey)", "Key Spotlight · \(displayKey)"),
            detail: L10n.t(
                "\(RankDay.label(day.date))按下 \(candidate.share.count.formatted()) 次，占非修饰键 \(precisePercent(candidate.share.value))，历史通常为 \(precisePercent(candidate.usual))。",
                "Pressed \(candidate.share.count.formatted()) times on \(RankDay.label(day.date)) (\(precisePercent(candidate.share.value)) of non-modifiers vs \(precisePercent(candidate.usual)) usual)."
            ),
            referenceDays: comparable.map(\.date)
        )
    }

    // A single-day reading can support absolute shares, never a claim about
    // today's habits, goals or a comparison against another device.
    static func journalTags(_ day: TagDay, theme: TagTheme) -> [DayTagMatch] {
        let candidates = rules.compactMap { rule -> Candidate? in
            guard let (ratio, inputShare, support) = rule.evidence(in:day),
                  rule.observation(ratio:ratio,inputShare:inputShare,support:support) == nil else { return nil }
            return Candidate(tag:rule.tag, family:rule.measure.family,
                             reason:rule.reason(for:ratio,inputShare:inputShare,support:support?.0),
                             observation:nil, strength:ratio.value / rule.threshold, broad:rule.broad, reference:nil)
        }
        return orderedWinners(candidates, theme:theme).prefix(2).map {
            DayTagMatch(id:$0.tag, title:theme.title(for:$0.tag), reason:$0.reason, reference:nil, observation:nil)
        }
    }

    static func evaluate(_ day: TagDay, history: [TagDay], theme: TagTheme, live: Bool,
                         now: Date = .now) -> DayTagReport {
        let (comparable, minimumCoverage) = comparableHistory(for: day, history: history)
        let coverageNote: String?
        if let minimumCoverage, let seconds = day.observedSeconds, seconds < minimumCoverage {
            coverageNote = L10n.t("只记录了 \(Int(seconds / 60)) 分钟，全天表现待观察。",
                                  "Only \(Int(seconds / 60)) min observed; full-day pattern pending.")
        } else if day.observedSeconds == nil {
            coverageNote = L10n.t("这天缺少统计时长，全天表现待观察。",
                                  "Observed duration missing; full-day pattern pending.")
        } else {
            coverageNote = nil
        }
        let endSlot = live ? RhythmDay.slot(at: now) : RhythmDay.slotsPerDay
        let rhythm = rhythmReport(day, baseline: comparable, endSlot: endSlot,
                                  coverageNote: live ? nil : coverageNote)
        let candidates = rules.compactMap { candidate(for: $0, day: day, baseline: comparable, coverageNote: coverageNote) }
            + rhythm.candidates
        let matches = orderedWinners(candidates, theme: theme).map { match in
            DayTagMatch(id: match.tag, title: theme.title(for: match.tag), reason: match.reason,
                        reference: match.reference, observation: match.observation)
        }
        let habits = orderedWinners(rules.compactMap { habit(for: $0, baseline: comparable) }, theme: theme)
            .map { LongTermHabit(id: $0.tag, title: theme.title(for: $0.tag), detail: $0.reason) }
        let emptyReason: String
        if !day.hasActivity {
            emptyReason = L10n.t("暂无键鼠记录", "No key or mouse activity yet")
        } else if let coverageNote {
            emptyReason = coverageNote
        } else if comparable.days.count < minimumHistoryDays {
            emptyReason = L10n.t("观察中 · 至少需要 \(minimumHistoryDays) 天可比记录来判断今日特色",
                                 "Observing · At least \(minimumHistoryDays) comparable days needed")
        } else {
            emptyReason = L10n.t("当天暂无明显偏离平时的按键或活跃量",
                                 "No notable deviation from your usual pattern")
        }
        return DayTagReport(matches: matches, habits: habits, emptyReason: emptyReason, rhythm: rhythm.comparison)
    }

    private static func orderedWinners(_ candidates: [Candidate], theme: TagTheme) -> [Candidate] {
        func preferred(_ first: Candidate, _ second: Candidate, acrossFamilies: Bool) -> Bool {
            if first.confirmed != second.confirmed { return first.confirmed }
            if first.broad != second.broad { return !first.broad }
            let firstPreferred = theme.prefers(first.tag)
            let secondPreferred = theme.prefers(second.tag)
            if firstPreferred != secondPreferred { return firstPreferred }
            if acrossFamilies { return first.family.rawValue < second.family.rawValue }
            if first.strength != second.strength { return first.strength > second.strength }
            return first.tag.rawValue < second.tag.rawValue
        }
        let winners = Dictionary(grouping: candidates, by: \.family).values.compactMap { group in
            group.sorted { preferred($0, $1, acrossFamilies: false) }.first
        }
        return winners.sorted { preferred($0, $1, acrossFamilies: true) }
    }

    private static func typical(for rule: Rule, baseline: Baseline) -> Double? {
        baseline.median(minimum: minimumHistoryDays) { sample in
            let share = rule.comparisonShare(in: sample)
            return share.hasSignal ? share.value : nil
        }
    }

    private static func candidate(for rule: Rule, day: TagDay, baseline: Baseline, coverageNote: String?) -> Candidate? {
        guard let (ratio, inputShare, support) = rule.evidence(in: day) else { return nil }
        let usual = typical(for: rule, baseline: baseline)
        if let usual, (inputShare ?? ratio).value < usual + dailyShareIncrease { return nil }
        let reasons = [
            coverageNote,
            rule.observation(ratio: ratio, inputShare: inputShare, support: support),
            usual == nil ? L10n.t("可比历史记录不足 \(minimumHistoryDays) 天，暂无法确认是否比平时更突出。",
                                  "Under \(minimumHistoryDays) comparable days; prominence unconfirmed.") : nil
        ].compactMap { $0 }
        return Candidate(tag: rule.tag, family: rule.measure.family,
                         reason: rule.reason(for: ratio, inputShare: inputShare, support: support?.0),
                         observation: reasons.isEmpty ? nil : reasons.joined(separator: " "),
                         strength: ratio.value / rule.threshold, broad: rule.broad,
                         reference: usual.map {
                             rule.historyReason(for: $0) + L10n.t(" · 今日特色要求高出至少 2 个百分点",
                                                                   " · Today must exceed baseline by ≥2pp")
                         })
    }

    private static func habit(for rule: Rule, baseline: Baseline) -> Candidate? {
        guard let usual = typical(for: rule, baseline: baseline) else { return nil }
        let frequency = baseline.median(minimum: minimumHistoryDays) { sample -> Double? in
            guard rule.comparisonShare(in: sample).hasSignal else { return nil }
            return rule.evidence(in: sample) == nil ? 0 : 1
        }
        guard frequency == 1 else { return nil }
        return Candidate(tag: rule.tag, family: rule.measure.family,
                         reason: rule.historyReason(for: usual), observation: nil,
                         strength: usual / rule.threshold, broad: rule.broad)
    }

    private static func rhythmReport(_ day: TagDay, baseline: Baseline, endSlot: Int,
                                     coverageNote: String?) -> (candidates: [Candidate], comparison: DayRhythmComparison?) {
        let total = day.rhythm.total(before: endSlot)
        let windows = Dictionary(uniqueKeysWithValues: baseline.days.map {
            ($0.date, $0.rhythm.total(before: endSlot))
        })
        let samples = Baseline(days: baseline.days.filter { (windows[$0.date]?.activeMinutes ?? 0) >= 30 },
                               recentCutoff: baseline.recentCutoff)
        guard samples.days.count >= minimumHistoryDays,
              let usualMinutes = samples.median({ windows[$0.date].map { Double($0.activeMinutes) } }) else {
            return ([], nil)
        }
        let rates: DayRhythmComparison?
        if total.activeMinutes >= 30, coverageNote == nil,
           let usualPresses = samples.median({ windows[$0.date].map { Double($0.presses) / Double($0.activeMinutes) } }),
           let usualMeters = samples.median({ windows[$0.date].map { $0.meters / Double($0.activeMinutes) } }) {
            rates = DayRhythmComparison(endSlot: endSlot, activeMinutes: total.activeMinutes, referenceDays: samples.days.map(\.date),
                                        pressesPerMinute: Double(total.presses) / Double(total.activeMinutes),
                                        metersPerMinute: total.meters / Double(total.activeMinutes),
                                        usualPresses: usualPresses, usualMeters: usualMeters)
        } else {
            rates = nil
        }
        guard total.activeMinutes > 0,
              let movement = samples.percentile(total.meters, { windows[$0.date]?.meters }),
              let typing = samples.percentile(Double(total.presses), { windows[$0.date].map { Double($0.presses) } }) else {
            return ([], rates)
        }
        let observation = coverageNote
            ?? (Double(total.activeMinutes) < usualMinutes * coverageRatio
                ? L10n.t("同期有输入的分钟偏少，累计量仍需观察。", "Fewer active minutes so far; volume still pending.") : nil)
            ?? (!movement.stable || !typing.stable
                ? L10n.t("近期可比样本仍偏少，历史分位暂不稳定。", "Too few comparable samples; percentile unstable.") : nil)
        let period = endSlot == RhythmDay.slotsPerDay
            ? L10n.t("全天", "Full day")
            : L10n.t("截至 \(RhythmDay.timeLabel(endSlot))", "As of \(RhythmDay.timeLabel(endSlot))")
        var detail = L10n.t(
            "\(period)累计按键量在同期历史中的位置约为 \(percent(typing.rank))，光标移动量约为 \(percent(movement.rank))。",
            "\(period) keystrokes rank ~\(percent(typing.rank)) vs history; cursor movement ~\(percent(movement.rank))."
        )
        let tag: DayTag
        let strength: Double
        if movement.rank >= 0.75, typing.rank <= 0.25, total.meters > 0 {
            tag = .pointer
            strength = movement.rank - typing.rank
        } else if typing.rank >= 0.75, movement.rank <= 0.25 {
            let letters = Ratio(count: typingKeys.reduce(0) { $0 + day.keys[$1, default: 0] }, total: day.keyTotal)
            guard letters.confirms(0.5) else { return ([], rates) }
            tag = .keyboardOutput
            strength = typing.rank - movement.rank
            detail += L10n.t("当天已记录的非修饰键中，字母和空格占 \(precisePercent(letters.value))。",
                             " Letters & Spacebar made up \(precisePercent(letters.value)) of non-modifiers.")
        } else if typing.rank >= 0.75, movement.rank >= 0.75, total.presses > 0, total.meters > 0 {
            tag = .bothActive
            strength = min(typing.rank, movement.rank)
        } else {
            return ([], rates)
        }
        return ([Candidate(tag: tag, family: .activity, reason: detail, observation: observation, strength: strength)], rates)
    }

    private static func percent(_ ratio: Double) -> String { "\(Int((ratio * 100).rounded()))%" }
    private static func precisePercent(_ ratio: Double) -> String {
        ratio.formatted(.percent.precision(.fractionLength(0...2)))
    }

    private static let arrows = ["← 左", "→ 右", "↑ 上", "↓ 下"]
    private static let digits = (0...9).flatMap { ["\($0)", "小键盘 \($0)"] }
    private static let typingKeys = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ").map { String($0) } + ["空格"]
    private static let command = CGEventFlags.maskCommand
    private static let option = CGEventFlags.maskAlternate
    private static let control = CGEventFlags.maskControl
    private static let shift = CGEventFlags.maskShift
    private static let fn = CGEventFlags.maskSecondaryFn

    private static func combos(_ keys: [Int], _ flags: CGEventFlags = command) -> [Shortcut.ID] {
        keys.map { ShortcutCatalog.id($0, flags) }
    }

    private static let arrowCodes = [kVK_LeftArrow, kVK_RightArrow, kVK_UpArrow, kVK_DownArrow]

    private static let rules: [Rule] = [
        Rule(.wasd, "W/A/S/D", .keys(["W", "A", "S", "D"]), 0.25, balance: .memberShare(3, 0.10)),
        Rule(.arrows, "四个方向键", .keys(arrows), 0.25, balance: .memberShare(2, 0.10)),
        Rule(.repetition, "最常用的三个键", .topKeys, 0.45, balance: .memberShare(2, 0.20), broad: true),
        Rule(.digits, "数字键", .keys(digits), 0.30),
        Rule(.coordinates, "数字和小数点键", .keys(digits + [".", "小键盘 ."]), 0.30),
        Rule(.spaces, "空格", .keys(["空格"]), 0.20),
        Rule(.returnKey, "回车", .keys(["回车", "小键盘回车"]), 0.12),
        Rule(.deletion, "退格和向前删除", .keys(["退格", "向前删除"]), 0.12),
        Rule(.punctuation, "标点键", .keys([",", ".", ";", "'"]), 0.10),
        Rule(.symbols, "方括号、斜杠、等号等键位", .keys(["[", "]", "/", "反斜杠", "=", "-"]), 0.15),
        Rule(.timeline, "J/K/L", .keys(["J", "K", "L"]), 0.30, balance: .memberShare(2, 0.10)),
        Rule(.horizontal, "左右方向键", .keys(Array(arrows.prefix(2))), 0.25, balance: .memberShare(2, 0.10)),
        Rule(.confirm, "回车和 Tab", .keys(["回车", "小键盘回车", "Tab"]), 0.25),
        Rule(.copyPaste, "复制和粘贴", .shortcuts([ShortcutCatalog.copyID, ShortcutCatalog.pasteID]), 0.35,
             balance: .memberShare(2, 0.25)),
        Rule(.undo, "撤销和重做", .shortcuts([ShortcutCatalog.undoID, ShortcutCatalog.redoID]), 0.30),
        Rule(.save, "保存", .shortcuts([ShortcutCatalog.saveID]), 0.25),
        Rule(.find, "查找类组合", .shortcuts(combos([kVK_ANSI_F, kVK_ANSI_G])), 0.25),
        Rule(.appSwitch, "切换 App", .shortcuts(combos([kVK_Tab])), 0.30),
        Rule(.tile, "窗口排列类组合", .shortcuts(
            combos([kVK_ANSI_F, kVK_ANSI_C, kVK_ANSI_R] + arrowCodes, [fn, control]) +
            combos(arrowCodes, [fn, control, shift]) + combos(arrowCodes, [fn, control, option, shift])), 0.25),
        Rule(.screenshot, "截图与录屏类组合", .shortcuts(combos([kVK_ANSI_3, kVK_ANSI_4, kVK_ANSI_5], [shift, command])), 0.25),
        Rule(.files, "文件夹、边栏和废纸篓类组合", .shortcuts(
            combos([kVK_ANSI_N], [shift, command]) + combos([kVK_ANSI_N, kVK_ANSI_T], [control, command]) +
            combos([kVK_Delete])), 0.25),
        Rule(.format, "粗体、下划线和样式类组合", .shortcuts(
            combos([kVK_ANSI_B, kVK_ANSI_U]) + combos([kVK_ANSI_C], [option, command]) +
            combos([kVK_ANSI_V], [option, shift, command])), 0.25),
        Rule(.selection, "按字、词或段扩选", .shortcuts(
            combos(arrowCodes, shift) + combos(arrowCodes, [option, shift]) + combos(arrowCodes, [shift, command])), 0.30),
        Rule(.inputSource, "输入源切换组合", .shortcuts(combos([kVK_Space], control) + combos([kVK_Space], [control, option])), 0.25),
        Rule(.shortcutUse, "快捷键触发量", .shortcutUse, 0.20, balance: .distributedShortcuts, broad: true),
        Rule(.refresh, "⌘R", .shortcuts(combos([kVK_ANSI_R])), 0.25),
        Rule(.alignment, "左对齐、右对齐和居中", .shortcuts(
            combos([kVK_ANSI_LeftBracket, kVK_ANSI_RightBracket, kVK_ANSI_Backslash], [shift, command])), 0.25),
        Rule(.tabs, "新建和关闭标签页或窗口", .shortcuts(combos([kVK_ANSI_T, kVK_ANSI_N, kVK_ANSI_W])), 0.30,
             balance: .shortcutSubgroup(combos([kVK_ANSI_W]), 0.20)),
        Rule(.newTab, "新建标签页或窗口", .shortcuts(combos([kVK_ANSI_T, kVK_ANSI_N])), 0.30),
        Rule(.saveAs, "另存或复制文稿", .shortcuts(combos([kVK_ANSI_S], [shift, command])), 0.25),
        Rule(.print, "打印组合", .shortcuts(combos([kVK_ANSI_P])), 0.25)
    ]
}

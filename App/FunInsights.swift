import SwiftUI

struct FunMetrics {
    struct PeakBurst {
        let slot: Int
        let presses: Int
        let meters: Double
        let activeMinutes: Int

        var intervalLabel: String { RhythmDay.intervalLabel(slot) }
        var pressesPerMinute: Int {
            let minutes = max(1, activeMinutes)
            return Int((Double(presses) / Double(minutes)).rounded())
        }
        var summary: String {
            "\(intervalLabel) · \(presses.formatted()) 键（约 \(pressesPerMinute) 键/分）"
        }
    }

    struct DarkHorseKey {
        let name: String
        let count: Int
    }

    let presses: Int
    let meters: Double
    let backspaceCount: Int
    let copyCount: Int
    let pasteCount: Int
    let leftClicks: Int?
    let rightClicks: Int?
    let middleClicks: Int?
    let scrollMeters: Double
    let scrollNotches: Int
    let peakBurst: PeakBurst?
    let darkHorseKey: DarkHorseKey?

    static let commonExcludedKeys: Set<String> = KeyboardKey.nonPrimaryNames.union(["退格", "空格"])

    init(activity: DailyActivity, estimatedMetersPerPoint: Double) {
        presses = activity.presses
        meters = activity.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint)
        backspaceCount = activity.keys["退格", default: 0]
        copyCount = activity.shortcuts[ShortcutCatalog.copyID, default: 0]
        pasteCount = activity.shortcuts[ShortcutCatalog.pasteID, default: 0]
        leftClicks = activity.mouseClicks?.left
        rightClicks = activity.mouseClicks?.right
        middleClicks = activity.mouseClicks.map(\.middleCount)
        scrollMeters = activity.scroll?.totalMeters ?? 0
        scrollNotches = activity.scroll?.notches ?? 0
        peakBurst = Self.findPeakBurst(in: activity.rhythm)
        darkHorseKey = Self.findDarkHorseKey(in: activity.keys)
    }

    init(days: [DailyActivity], estimatedMetersPerPoint: Double) {
        presses = days.reduce(0) { $0 + $1.presses }
        meters = days.reduce(0.0) { $0 + $1.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint) }
        backspaceCount = days.reduce(0) { $0 + $1.keys["退格", default: 0] }
        copyCount = days.reduce(0) { $0 + $1.shortcuts[ShortcutCatalog.copyID, default: 0] }
        pasteCount = days.reduce(0) { $0 + $1.shortcuts[ShortcutCatalog.pasteID, default: 0] }
        let clickDays = days.compactMap(\.mouseClicks)
        leftClicks = clickDays.isEmpty ? nil : clickDays.reduce(0) { $0 + $1.left }
        rightClicks = clickDays.isEmpty ? nil : clickDays.reduce(0) { $0 + $1.right }
        middleClicks = clickDays.isEmpty ? nil : clickDays.reduce(0) { $0 + $1.middleCount }
        scrollMeters = days.reduce(0.0) { $0 + ($1.scroll?.totalMeters ?? 0) }
        scrollNotches = days.reduce(0) { $0 + ($1.scroll?.notches ?? 0) }
        peakBurst = days.compactMap { Self.findPeakBurst(in: $0.rhythm) }.max { $0.presses < $1.presses }
        var combinedKeys: [String: Int] = [:]
        for day in days {
            for (k, v) in day.keys { combinedKeys[k, default: 0] += v }
        }
        darkHorseKey = Self.findDarkHorseKey(in: combinedKeys)
    }

    private static func findPeakBurst(in rhythm: [Int: RhythmBucket]?) -> PeakBurst? {
        guard let rhythm else { return nil }
        guard let best = rhythm.filter({ $0.value.presses > 0 }).max(by: { lhs, rhs in
            lhs.value.presses == rhs.value.presses ? lhs.key > rhs.key : lhs.value.presses < rhs.value.presses
        }) else { return nil }
        return PeakBurst(slot: best.key, presses: best.value.presses, meters: best.value.meters,
                         activeMinutes: best.value.activeMinutes)
    }

    static func findDarkHorseKey(in keys: [String: Int]) -> DarkHorseKey? {
        guard let best = keys
            .filter({ $0.value > 0 && !commonExcludedKeys.contains($0.key) })
            .max(by: { lhs, rhs in
                lhs.value == rhs.value ? lhs.key > rhs.key : lhs.value < rhs.value
            }) else { return nil }
        return DarkHorseKey(name: best.key, count: best.value)
    }

    // MARK: - Physical Conversions

    var trackLapsText: String? {
        guard meters >= 40 else { return nil }
        let laps = meters / 400.0
        if laps < 1 {
            return "约 \(Int((laps * 100).rounded()))% 圈标准操场"
        }
        return "约 \(laps.formatted(.number.precision(.fractionLength(1)))) 圈标准 400 米操场"
    }

    var fingerWeightText: String? {
        guard presses >= 100 else { return nil }
        let kg = Double(presses) * 0.05 // ~50g actuation force per keystroke
        if kg >= 1_000 {
            let tons = kg / 1_000.0
            return "手指累计按动约 \(tons.formatted(.number.precision(.fractionLength(1)))) 吨"
        }
        return "手指累计按动约 \(kg.formatted(.number.precision(.fractionLength(0)))) 公斤"
    }

    // MARK: - Contrast Metrics

    var backspaceRate: Double? {
        guard presses >= 100, backspaceCount > 0 else { return nil }
        return Double(backspaceCount) / Double(presses)
    }

    var backspaceSummary: String? {
        guard let rate = backspaceRate else { return nil }
        let pct = rate.formatted(.percent.precision(.fractionLength(1)))
        let comment: String
        if rate < 0.05 { comment = "落键无悔" }
        else if rate < 0.10 { comment = "精雕细琢" }
        else { comment = "写了又改" }
        return "退格悔改率 \(pct) · \(comment)"
    }

    var copyPasteRatio: Double? {
        guard copyCount + pasteCount >= 10, pasteCount > 0 else { return nil }
        return Double(copyCount) / Double(pasteCount)
    }

    var copyPasteSummary: String? {
        guard let ratio = copyPasteRatio else { return nil }
        let formatted = ratio.formatted(.number.precision(.fractionLength(1)))
        if ratio >= 1.5 {
            return "⌘C : ⌘V = \(formatted) : 1 · 不少复制没等到粘贴"
        }
        if ratio <= 0.7 {
            return "⌘C : ⌘V = \(formatted) : 1 · 一份内容反复粘贴"
        }
        return "⌘C : ⌘V = \(formatted) : 1 · 复制粘贴很均衡"
    }

    var clickRatioSummary: String? {
        guard let left = leftClicks, let right = rightClicks, left + right >= 50 else { return nil }
        if right == 0 {
            return "左键 \(left.formatted()) 次 · 右键 0 次（左键劳模）"
        }
        let ratio = Double(left) / Double(right)
        let formatted = ratio.formatted(.number.precision(.fractionLength(ratio >= 10 ? 0 : 1)))
        return "左右键比 \(formatted) : 1" + (ratio >= 25 ? " · 右键几乎闲置" : "")
    }

    var scrollHeightText: String? {
        guard scrollMeters >= 0.5 else { return nil }
        let formatted = CursorDistance.formatted(meters: scrollMeters)
        let floors = scrollMeters / 3.0
        if floors >= 1 {
            return "滚轮估算累计 \(formatted)（约爬了 \(floors.formatted(.number.precision(.fractionLength(1)))) 层楼）"
        }
        return "滚轮估算累计 \(formatted)"
    }

    var inputBalanceLabel: String? {
        let clicks = (leftClicks ?? 0) + (rightClicks ?? 0) + (middleClicks ?? 0)
        guard presses >= 100 || clicks >= 50 || scrollMeters >= 5 else { return nil }
        if scrollMeters >= 30 && scrollMeters > Double(presses) * 0.025 && scrollMeters > meters * 0.35 {
            return "滚轮浏览达人"
        }
        if presses >= max(300, clicks * 5) {
            return "键盘输出派"
        }
        if clicks >= 100 && Double(clicks) * 2.5 >= Double(max(1, presses)) {
            return "鼠标操作派"
        }
        return "键鼠均衡派"
    }

    var hasAnyHighlight: Bool {
        darkHorseKey != nil || backspaceSummary != nil || copyPasteSummary != nil ||
            clickRatioSummary != nil || peakBurst != nil || trackLapsText != nil ||
            fingerWeightText != nil || scrollHeightText != nil || inputBalanceLabel != nil
    }
}

struct FunInsightsDisclosure: View {
    let metrics: FunMetrics
    @State private var expanded = false
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        if metrics.hasAnyHighlight {
            VStack(spacing: 0) {
                Button { expanded.toggle() } label: {
                    HStack(spacing: 8) {
                        Label("今日趣味", systemImage: "sparkles")
                            .font(.subheadline.weight(.semibold))
                        Spacer(minLength: 4)
                        if let headline {
                            Text(headline)
                                .font(.caption.monospacedDigit())
                                .foregroundStyle(.secondary)
                                .lineLimit(1).minimumScaleFactor(0.75)
                        }
                        Image(systemName: expanded ? "chevron.up" : "chevron.down")
                            .font(.caption2.weight(.semibold))
                            .accessibilityHidden(true)
                    }
                    .padding(.horizontal, 10).frame(minHeight: 36)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(expanded ? .isSelected : [])
                if expanded {
                    VStack(alignment: .leading, spacing: 6) {
                        if let horse = metrics.darkHorseKey {
                            row("黑马键（除退格/空格）", value: "\(horse.name) · \(horse.count.formatted()) 次")
                        }
                        if let burst = metrics.peakBurst {
                            row("最忙 15 分钟", value: burst.summary)
                        }
                        if let backspace = metrics.backspaceSummary {
                            row("反悔指数", value: backspace)
                        }
                        if let cp = metrics.copyPasteSummary {
                            row("剪贴板", value: cp)
                        }
                        if let clickRatio = metrics.clickRatioSummary {
                            row("点击比例", value: clickRatio)
                        }
                        if let laps = metrics.trackLapsText {
                            row("光标换算", value: laps)
                        }
                        if let weight = metrics.fingerWeightText {
                            row("按压做功", value: weight)
                        }
                        if let scroll = metrics.scrollHeightText {
                            row("滚轮换算", value: scroll)
                        }
                        if let balance = metrics.inputBalanceLabel {
                            row("键鼠倾向", value: balance)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 10).padding(.bottom, 10)
                }
            }
            .background(Color.primary.opacity(0.055), in: RoundedRectangle(cornerRadius: 9))
            .overlay {
                RoundedRectangle(cornerRadius: 9)
                    .strokeBorder(expanded ? Color.accentColor : .primary.opacity(0.10))
                    .allowsHitTesting(false)
            }
        }
    }

    private var headline: String? {
        if let horse = metrics.darkHorseKey {
            return "黑马键 \(horse.name) · \(horse.count.formatted()) 次"
        }
        return metrics.trackLapsText ?? metrics.fingerWeightText
    }

    private func row(_ title: String, value: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            Text(title).font(.caption).foregroundStyle(.secondary).fixedSize()
            Spacer(minLength: 4)
            Text(value).font(.caption.monospacedDigit()).multilineTextAlignment(.trailing)
        }
    }
}

// MARK: - MacBook ANSI Compact Keyboard Heatmap

enum KeycapWearTier: String {
    case fresh = "全新哑光"
    case glossy = "初现光泽"
    case shiny = "明显打油"
    case patina = "彻底包浆"

    static func forCount(_ count: Int) -> KeycapWearTier {
        if count >= 10_000 { return .patina }
        if count >= 5_000 { return .shiny }
        if count >= 1_000 { return .glossy }
        return .fresh
    }
}

struct KeyboardHeatmapView: View {
    struct KeySpec: Identifiable {
        let id: String
        let label: String
        let keyName: String
        let width: CGFloat
    }

    enum LayoutMode: String, CaseIterable, Identifiable {
        case compact60 = "60%"
        case macbook = "MacBook"
        case ansi75 = "75%"
        case tkl87 = "TKL 87"
        case full104 = "全尺寸 104"

        var id: Self { self }

        var title: String {
            switch self {
            case .compact60: return "60%"
            case .macbook: return "MacBook"
            case .ansi75: return "75%"
            case .tkl87: return "TKL 87"
            case .full104: return L10n.t("全尺寸 104", "Full 104")
            }
        }
    }

    let keys: [String: Int]
    var compact = false
    var showCounts = true
    var theme: AppTheme = .ocean
    var onDistribution: ((String,String) -> Void)?
    var returnWorkspace: MainWorkspaceModel?
    var localLayout: Binding<String>?
    @State private var hoveredKey: KeySpec?
    @AppStorage("keyboardLayoutMode") private var layoutModeRaw = LayoutMode.macbook.rawValue

    private var layoutMode: LayoutMode {
        LayoutMode(rawValue: localLayout?.wrappedValue ?? layoutModeRaw) ?? .macbook
    }

    static let macLayoutRows: [[KeySpec]] = [
        [
            KeySpec(id: "esc", label: "esc", keyName: "Esc", width: 1.5),
            KeySpec(id: "f1", label: "F1", keyName: "F1", width: 1),
            KeySpec(id: "f2", label: "F2", keyName: "F2", width: 1),
            KeySpec(id: "f3", label: "F3", keyName: "F3", width: 1),
            KeySpec(id: "f4", label: "F4", keyName: "F4", width: 1),
            KeySpec(id: "f5", label: "F5", keyName: "F5", width: 1),
            KeySpec(id: "f6", label: "F6", keyName: "F6", width: 1),
            KeySpec(id: "f7", label: "F7", keyName: "F7", width: 1),
            KeySpec(id: "f8", label: "F8", keyName: "F8", width: 1),
            KeySpec(id: "f9", label: "F9", keyName: "F9", width: 1),
            KeySpec(id: "f10", label: "F10", keyName: "F10", width: 1),
            KeySpec(id: "f11", label: "F11", keyName: "F11", width: 1),
            KeySpec(id: "f12", label: "F12", keyName: "F12", width: 1),
            KeySpec(id: "fwd", label: "⌦", keyName: "向前删除", width: 1.0)
        ],
        [
            KeySpec(id: "grave", label: "`", keyName: "反引号", width: 1),
            KeySpec(id: "1", label: "1", keyName: "1", width: 1),
            KeySpec(id: "2", label: "2", keyName: "2", width: 1),
            KeySpec(id: "3", label: "3", keyName: "3", width: 1),
            KeySpec(id: "4", label: "4", keyName: "4", width: 1),
            KeySpec(id: "5", label: "5", keyName: "5", width: 1),
            KeySpec(id: "6", label: "6", keyName: "6", width: 1),
            KeySpec(id: "7", label: "7", keyName: "7", width: 1),
            KeySpec(id: "8", label: "8", keyName: "8", width: 1),
            KeySpec(id: "9", label: "9", keyName: "9", width: 1),
            KeySpec(id: "0", label: "0", keyName: "0", width: 1),
            KeySpec(id: "minus", label: "-", keyName: "-", width: 1),
            KeySpec(id: "eq", label: "=", keyName: "=", width: 1),
            KeySpec(id: "del", label: "⌫", keyName: "退格", width: 1.5)
        ],
        [
            KeySpec(id: "tab", label: "⇥", keyName: "Tab", width: 1.5),
            KeySpec(id: "Q", label: "Q", keyName: "Q", width: 1),
            KeySpec(id: "W", label: "W", keyName: "W", width: 1),
            KeySpec(id: "E", label: "E", keyName: "E", width: 1),
            KeySpec(id: "R", label: "R", keyName: "R", width: 1),
            KeySpec(id: "T", label: "T", keyName: "T", width: 1),
            KeySpec(id: "Y", label: "Y", keyName: "Y", width: 1),
            KeySpec(id: "U", label: "U", keyName: "U", width: 1),
            KeySpec(id: "I", label: "I", keyName: "I", width: 1),
            KeySpec(id: "O", label: "O", keyName: "O", width: 1),
            KeySpec(id: "P", label: "P", keyName: "P", width: 1),
            KeySpec(id: "lb", label: "[", keyName: "[", width: 1),
            KeySpec(id: "rb", label: "]", keyName: "]", width: 1),
            KeySpec(id: "bs", label: "\\", keyName: "反斜杠", width: 1)
        ],
        [
            KeySpec(id: "caps", label: "⇪", keyName: "Caps Lock", width: 1.75),
            KeySpec(id: "A", label: "A", keyName: "A", width: 1),
            KeySpec(id: "S", label: "S", keyName: "S", width: 1),
            KeySpec(id: "D", label: "D", keyName: "D", width: 1),
            KeySpec(id: "F", label: "F", keyName: "F", width: 1),
            KeySpec(id: "G", label: "G", keyName: "G", width: 1),
            KeySpec(id: "H", label: "H", keyName: "H", width: 1),
            KeySpec(id: "J", label: "J", keyName: "J", width: 1),
            KeySpec(id: "K", label: "K", keyName: "K", width: 1),
            KeySpec(id: "L", label: "L", keyName: "L", width: 1),
            KeySpec(id: "semi", label: ";", keyName: ";", width: 1),
            KeySpec(id: "quote", label: "'", keyName: "'", width: 1),
            KeySpec(id: "ret", label: "⏎", keyName: "回车", width: 1.75)
        ],
        [
            KeySpec(id: "lshift", label: "⇧", keyName: "⇧ Shift", width: 2.25),
            KeySpec(id: "Z", label: "Z", keyName: "Z", width: 1),
            KeySpec(id: "X", label: "X", keyName: "X", width: 1),
            KeySpec(id: "C", label: "C", keyName: "C", width: 1),
            KeySpec(id: "V", label: "V", keyName: "V", width: 1),
            KeySpec(id: "B", label: "B", keyName: "B", width: 1),
            KeySpec(id: "N", label: "N", keyName: "N", width: 1),
            KeySpec(id: "M", label: "M", keyName: "M", width: 1),
            KeySpec(id: "comma", label: ",", keyName: ",", width: 1),
            KeySpec(id: "dot", label: ".", keyName: ".", width: 1),
            KeySpec(id: "slash", label: "/", keyName: "/", width: 1),
            KeySpec(id: "rshift", label: "⇧", keyName: "⇧ Shift", width: 2.25)
        ],
        [
            KeySpec(id: "fn", label: "Fn", keyName: "Fn", width: 1.0),
            KeySpec(id: "ctrl", label: "⌃", keyName: "⌃ Control", width: 1.0),
            KeySpec(id: "lopt", label: "⌥", keyName: "⌥ Option", width: 1.1),
            KeySpec(id: "lcmd", label: "⌘", keyName: "⌘ Command", width: 1.3),
            KeySpec(id: "space", label: "空格", keyName: "空格", width: 4.9),
            KeySpec(id: "rcmd", label: "⌘", keyName: "⌘ Command", width: 1.3),
            KeySpec(id: "ropt", label: "⌥", keyName: "⌥ Option", width: 1.1),
            KeySpec(id: "left", label: "←", keyName: "← 左", width: 0.7),
            KeySpec(id: "up", label: "↑", keyName: "↑ 上", width: 0.7),
            KeySpec(id: "down", label: "↓", keyName: "↓ 下", width: 0.7),
            KeySpec(id: "right", label: "→", keyName: "→ 右", width: 0.7)
        ]
    ]

    static let ansi75NavColumn: [KeySpec] = [
        KeySpec(id: "nav75-del", label: "⌦", keyName: "向前删除", width: 1),
        KeySpec(id: "nav75-home", label: "Hm", keyName: "Home", width: 1),
        KeySpec(id: "nav75-pgup", label: "PU", keyName: "Page Up", width: 1),
        KeySpec(id: "nav75-pgdn", label: "PD", keyName: "Page Down", width: 1),
        KeySpec(id: "nav75-end", label: "End", keyName: "End", width: 1),
        KeySpec(id: "nav75-right", label: "→", keyName: "→ 右", width: 1)
    ]

    static let tklNavRows: [[KeySpec?]] = [
        [KeySpec(id: "tkl-f13", label: "Prt", keyName: "F13", width: 1),
         KeySpec(id: "tkl-f14", label: "Scr", keyName: "F14", width: 1),
         KeySpec(id: "tkl-f15", label: "Pau", keyName: "F15", width: 1)],
        [KeySpec(id: "tkl-ins", label: "Ins", keyName: "Clear", width: 1),
         KeySpec(id: "tkl-hm", label: "Hm", keyName: "Home", width: 1),
         KeySpec(id: "tkl-pu", label: "PU", keyName: "Page Up", width: 1)],
        [KeySpec(id: "tkl-del", label: "Del", keyName: "向前删除", width: 1),
         KeySpec(id: "tkl-end", label: "End", keyName: "End", width: 1),
         KeySpec(id: "tkl-pd", label: "PD", keyName: "Page Down", width: 1)],
        [nil, nil, nil],
        [nil, KeySpec(id: "tkl-up", label: "↑", keyName: "↑ 上", width: 1), nil],
        [KeySpec(id: "tkl-left", label: "←", keyName: "← 左", width: 1),
         KeySpec(id: "tkl-down", label: "↓", keyName: "↓ 下", width: 1),
         KeySpec(id: "tkl-right", label: "→", keyName: "→ 右", width: 1)]
    ]

    static let numpadRows: [[KeySpec]] = [
        [],
        [
            KeySpec(id: "np-clear", label: "⌧", keyName: "Clear", width: 1),
            KeySpec(id: "np-eq", label: "=", keyName: "小键盘 =", width: 1),
            KeySpec(id: "np-div", label: "/", keyName: "小键盘 /", width: 1),
            KeySpec(id: "np-mul", label: "*", keyName: "小键盘 *", width: 1)
        ],
        [
            KeySpec(id: "np-7", label: "7", keyName: "小键盘 7", width: 1),
            KeySpec(id: "np-8", label: "8", keyName: "小键盘 8", width: 1),
            KeySpec(id: "np-9", label: "9", keyName: "小键盘 9", width: 1),
            KeySpec(id: "np-sub", label: "-", keyName: "小键盘 -", width: 1)
        ],
        [
            KeySpec(id: "np-4", label: "4", keyName: "小键盘 4", width: 1),
            KeySpec(id: "np-5", label: "5", keyName: "小键盘 5", width: 1),
            KeySpec(id: "np-6", label: "6", keyName: "小键盘 6", width: 1),
            KeySpec(id: "np-add", label: "+", keyName: "小键盘 +", width: 1)
        ],
        [
            KeySpec(id: "np-1", label: "1", keyName: "小键盘 1", width: 1),
            KeySpec(id: "np-2", label: "2", keyName: "小键盘 2", width: 1),
            KeySpec(id: "np-3", label: "3", keyName: "小键盘 3", width: 1),
            KeySpec(id: "np-enter", label: "⌤", keyName: "小键盘回车", width: 1)
        ],
        [
            KeySpec(id: "np-0", label: "0", keyName: "小键盘 0", width: 2),
            KeySpec(id: "np-dot", label: ".", keyName: "小键盘 .", width: 1)
        ]
    ]

    private var totalPresses: Int {
        keys.values.reduce(0, +)
    }

    private var logMax: Double {
        let maxCount = keys.values.max() ?? 0
        return log1p(Double(max(1, maxCount)))
    }

    var body: some View {
        let spacing: CGFloat = compact ? 3 : 4
        let keyHeight: CGFloat = compact ? 22 : 30
        let activeLayout = compact ? .macbook : layoutMode
        let hasFKeys = activeLayout != .compact60
        let boardHeight = hasFKeys ? (keyHeight * 5.76 + spacing * 5) : (keyHeight * 5 + spacing * 4)

        VStack(alignment: .leading, spacing: compact ? 6 : 8) {
            if !compact {
                HStack {
                    Picker(L10n.t("键盘布局", "Keyboard Layout"), selection: localLayout ?? $layoutModeRaw) {
                        ForEach(LayoutMode.allCases) { Text($0.title).tag($0.rawValue) }
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()
                    .frame(maxWidth: 420)
                    Spacer()
                }
            }

            GeometryReader { geometry in
                let gap: CGFloat = 8
                let totalUnits: CGFloat = {
                    switch activeLayout {
                    case .compact60, .macbook: return 14.5
                    case .ansi75: return 15.8
                    case .tkl87: return 18.0
                    case .full104: return 22.4
                    }
                }()
                let extraGaps: CGFloat = {
                    switch activeLayout {
                    case .compact60, .macbook: return 0
                    case .ansi75, .tkl87: return gap
                    case .full104: return gap * 2
                    }
                }()
                let usable = max(1, geometry.size.width - extraGaps)
                let mainWidth = usable * (14.5 / totalUnits)
                let nav75Width = usable * (1.0 / totalUnits)
                let tklWidth = usable * (3.1 / totalUnits)
                let numpadWidth = usable * (4.1 / totalUnits)
                HStack(alignment: .top, spacing: gap) {
                    mainKeyboard(rows: hasFKeys ? Self.macLayoutRows : Array(Self.macLayoutRows.dropFirst()),
                                 width: mainWidth, spacing: spacing, keyHeight: keyHeight, hasFKeys: hasFKeys)
                        .frame(width: mainWidth, height: boardHeight)
                    if activeLayout == .ansi75 {
                        ansi75NavColumnView(width: nav75Width, spacing: spacing, keyHeight: keyHeight)
                            .frame(width: nav75Width, height: boardHeight)
                    } else if activeLayout == .tkl87 || activeLayout == .full104 {
                        tklNavClusterView(width: tklWidth, spacing: spacing, keyHeight: keyHeight)
                            .frame(width: tklWidth, height: boardHeight)
                    }
                    if activeLayout == .full104 {
                        numpadKeyboard(width: numpadWidth, spacing: spacing, keyHeight: keyHeight)
                            .frame(width: numpadWidth, height: boardHeight)
                    }
                }
            }
            .frame(height: boardHeight)

            if !compact {
                HStack {
                    if let hovered = hoveredKey {
                        let count = keys[hovered.keyName, default: 0]
                        let share = totalPresses > 0
                            ? (Double(count) / Double(totalPresses)).formatted(.percent.precision(.fractionLength(1)))
                            : "0%"
                        let wear = KeycapWearTier.forCount(count).rawValue
                        let displayName = LocalizedKeyName.display(hovered.keyName)
                        Text(L10n.t("\(displayName) · \(count.formatted()) 次（\(share)）· 磨损：\(wear)",
                                    "\(displayName) · \(count.formatted()) (\(share)) · Wear: \(wear)"))
                            .font(.caption.monospacedDigit())
                    } else {
                        Text(L10n.t("悬停任意键帽查看按压次数与磨损程度", "Hover any keycap to inspect count and wear"))
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    Spacer()
                    legend
                }
            }
        }
    }

    private func mainKeyboard(rows: [[KeySpec]], width: CGFloat, spacing: CGFloat, keyHeight: CGFloat, hasFKeys: Bool) -> some View {
        VStack(spacing: spacing) {
            ForEach(Array(rows.enumerated()), id: \.offset) { rowIndex, row in
                let height = (hasFKeys && rowIndex == 0) ? keyHeight * 0.76 : keyHeight
                let totalUnits = row.reduce(CGFloat(0)) { $0 + $1.width }
                let available = max(1, width - spacing * CGFloat(max(0, row.count - 1)))
                let unit = available / max(1, totalUnits)
                HStack(spacing: spacing) {
                    ForEach(row) { spec in
                        keycapCell(spec, width: unit * spec.width, height: height)
                    }
                }
                .frame(height: height)
            }
        }
    }

    private func ansi75NavColumnView(width: CGFloat, spacing: CGFloat, keyHeight: CGFloat) -> some View {
        VStack(spacing: spacing) {
            ForEach(Array(Self.ansi75NavColumn.enumerated()), id: \.offset) { index, spec in
                let height = index == 0 ? keyHeight * 0.76 : keyHeight
                keycapCell(spec, width: width, height: height)
            }
        }
    }

    private func tklNavClusterView(width: CGFloat, spacing: CGFloat, keyHeight: CGFloat) -> some View {
        let unit = max(1, (width - spacing * 2) / 3.0)
        return VStack(spacing: spacing) {
            ForEach(Array(Self.tklNavRows.enumerated()), id: \.offset) { index, row in
                let height = index == 0 ? keyHeight * 0.76 : keyHeight
                HStack(spacing: spacing) {
                    ForEach(0..<3, id: \.self) { col in
                        if let spec = row[col] {
                            keycapCell(spec, width: unit, height: height)
                        } else {
                            Color.clear.frame(width: unit, height: height)
                        }
                    }
                }
                .frame(height: height)
            }
        }
    }

    private func numpadKeyboard(width: CGFloat, spacing: CGFloat, keyHeight: CGFloat) -> some View {
        let available = max(1, width - spacing * 3)
        let unit = available / 4.0
        let enterSpec = Self.numpadRows[4][3]
        return VStack(alignment: .leading, spacing: spacing) {
            Color.clear.frame(height: keyHeight * 0.76)
            ForEach(1...3, id: \.self) { rowIndex in
                let row = Self.numpadRows[rowIndex]
                HStack(spacing: spacing) {
                    ForEach(row) { spec in
                        keycapCell(spec, width: unit * spec.width, height: keyHeight)
                    }
                }
                .frame(height: keyHeight)
            }
            HStack(alignment: .top, spacing: spacing) {
                VStack(spacing: spacing) {
                    HStack(spacing: spacing) {
                        ForEach(Self.numpadRows[4].prefix(3)) { spec in
                            keycapCell(spec, width: unit, height: keyHeight)
                        }
                    }
                    .frame(height: keyHeight)
                    HStack(spacing: spacing) {
                        let zeroSpec = Self.numpadRows[5][0]
                        let dotSpec = Self.numpadRows[5][1]
                        keycapCell(zeroSpec, width: unit * 2 + spacing, height: keyHeight)
                        keycapCell(dotSpec, width: unit, height: keyHeight)
                    }
                    .frame(height: keyHeight)
                }
                keycapCell(enterSpec, width: unit, height: keyHeight * 2 + spacing)
            }
        }
    }

    @ViewBuilder
    private func keycapCell(_ spec: KeySpec, width: CGFloat, height: CGFloat) -> some View {
        let count = keys[spec.keyName, default: 0]
        let intensity = count > 0 ? log1p(Double(count)) / logMax : 0
        let cap = keycap(spec, count: count, intensity: intensity, width: width, height: height)
        if let onDistribution {
            Button { onDistribution(spec.keyName,"key:"+spec.id) } label: { cap }
                .modifier(ToolReturnFocus(workspace:returnWorkspace,id:"key:"+spec.id))
                .buttonStyle(.plain)
                .accessibilityLabel(LocalizedKeyName.display(spec.keyName) + L10n.t("，查看按键分布", ", view distribution"))
        } else { cap }
    }

    private func keycap(_ spec: KeySpec, count: Int, intensity: Double, width: CGFloat, height: CGFloat) -> some View {
        let fill = theme.heatColor(intensity: intensity)
        let darkText = intensity < 0.55
        return VStack(spacing: 1) {
            Text(spec.label)
                .font(.system(size: compact ? 8.5 : 10.5, weight: intensity >= 0.6 ? .bold : .medium))
                .lineLimit(1)
                .minimumScaleFactor(0.6)
            if showCounts && !compact && count > 0 && height >= 28 {
                Text(shortCount(count))
                    .font(.system(size: 7.5).monospacedDigit())
                    .opacity(0.85)
                    .lineLimit(1)
            }
        }
        .foregroundStyle(darkText ? Color.primary : Color.white)
        .frame(width: width, height: height)
        .background(fill, in: RoundedRectangle(cornerRadius: compact ? 3.5 : 5))
        .overlay {
            RoundedRectangle(cornerRadius: compact ? 3.5 : 5)
                .strokeBorder(hoveredKey?.id == spec.id ? Color.primary : Color.primary.opacity(0.12),
                              lineWidth: hoveredKey?.id == spec.id ? 1.5 : 0.75)
        }
        .onHover { hovering in
            if hovering { hoveredKey = spec }
            else if hoveredKey?.id == spec.id { hoveredKey = nil }
        }
        .help("\(spec.keyName)：\(count.formatted()) 次")
    }

    private var legend: some View {
        HStack(spacing: 4) {
            Text("冷").font(.caption2).foregroundStyle(.secondary)
            ForEach([0.0, 0.25, 0.5, 0.75, 1.0], id: \.self) { level in
                RoundedRectangle(cornerRadius: 2)
                    .fill(theme.heatColor(intensity: level))
                    .frame(width: 11, height: 11)
            }
            Text("热").font(.caption2).foregroundStyle(.secondary)
        }
    }

    private func shortCount(_ count: Int) -> String {
        if count >= 10_000 { return "\(Double(count) / 10_000.0 >= 10 ? "\(count / 10_000)w" : (Double(count) / 10_000.0).formatted(.number.precision(.fractionLength(1))) + "w")" }
        if count >= 1_000 { return "\((Double(count) / 1_000.0).formatted(.number.precision(.fractionLength(1))))k" }
        return "\(count)"
    }
}

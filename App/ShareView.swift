import AppKit
import SwiftUI
import UniformTypeIdentifiers

struct ShareView: View {
    private enum Style: String, CaseIterable, Identifiable {
        case classic = "经典海报"
        case receipt = "收工小票"
        case heatmap = "键盘热力图"
        var id: Self { self }
        var displayName: String {
            switch self {
            case .classic: return L10n.t("经典海报", "Classic Poster")
            case .receipt: return L10n.t("收工小票", "Daily Receipt")
            case .heatmap: return L10n.t("键盘热力图", "Key Heatmap")
            }
        }
    }

    let day: String
    let stats: DailyActivity
    let nickname: String?
    let rank: Int?
    let onClose: (() -> Void)?
    private let report: ShortcutReport
    private let tags: [DayTagMatch]
    private let distanceMeters: Double
    private let rhythmInsight: RhythmInsight?
    private let fun: FunMetrics

    @State private var style = Style.classic
    @State private var selectedTheme: AppTheme
    @State private var selectedKey = ""
    @State private var selectedTagIDs: Set<DayTag> = []
    @State private var showKey = true
    @State private var showDarkHorse = false
    @State private var showTagReasons = false
    @State private var showShortcut = false
    @State private var showNickname = false
    @State private var showPresses = false
    @State private var showDistance = false
    @State private var showLeftClicks = false
    @State private var showRightClicks = false
    @State private var showMiddleClicks = false
    @State private var showScroll = false
    @State private var showRank = false
    @State private var showRhythm = false
    @State private var showRhythmDetail = false
    @State private var showBackspaceRate = false
    @State private var showCopyPaste = false
    @State private var showPeakBurst = false
    @State private var showHeatmapTotals = true
    @State private var feedback = ""

    init(day: String, stats: DailyActivity, nickname: String?, rank: Int?, tags: [DayTagMatch],
         estimatedMetersPerPoint: Double, theme: AppTheme = .ocean, onClose: (() -> Void)? = nil) {
        self.day = day
        self.stats = stats
        self.nickname = nickname
        self.rank = rank
        self.onClose = onClose
        _selectedTheme = State(initialValue: theme)
        report = ShortcutReport(stats.shortcuts)
        self.tags = tags.filter(\.confirmed)
        distanceMeters = stats.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint)
        rhythmInsight = RhythmDay(stats.rhythm).insight
        fun = FunMetrics(activity: stats, estimatedMetersPerPoint: estimatedMetersPerPoint)
    }

    private var key: String { selectedKey.isEmpty ? (stats.favoriteKeys.first ?? "") : selectedKey }
    private var selectedTags: [DayTagMatch] { tags.filter { selectedTagIDs.contains($0.id) } }
    private var includesKey: Bool { showKey && !key.isEmpty }
    private var includesDarkHorse: Bool { showDarkHorse && fun.darkHorseKey != nil }
    private var includesRhythm: Bool { showRhythm && rhythmInsight != nil }
    private var includesClicks: Bool {
        stats.mouseClicks != nil && (showLeftClicks || showRightClicks || (showMiddleClicks && (stats.mouseClicks?.middleCount ?? 0) > 0))
    }
    private var includesScroll: Bool {
        showScroll && stats.scroll?.hasScroll == true
    }
    private var includesFunExtra: Bool {
        (showBackspaceRate && fun.backspaceSummary != nil) ||
            (showCopyPaste && fun.copyPasteSummary != nil) ||
            (showPeakBurst && fun.peakBurst != nil)
    }
    private var includesHero: Bool {
        switch style {
        case .classic:
            return includesKey || includesDarkHorse || !selectedTags.isEmpty ||
                (showShortcut && !report.uses.isEmpty) || includesRhythm || includesClicks || includesScroll || includesFunExtra
        case .receipt:
            return stats.presses > 0 || distanceMeters > 0 || includesClicks || includesScroll
        case .heatmap:
            return !stats.keys.isEmpty
        }
    }

    private var details: [String] {
        var items: [String] = []
        if showNickname, let nickname { items.append(nickname) }
        if showPresses { items.append(L10n.t("总按键 \(stats.presses.formatted()) 次", "\(stats.presses.formatted()) keys")) }
        if showDistance { items.append(L10n.t("光标移动 \(CursorDistance.formatted(meters: distanceMeters))", "Cursor \(CursorDistance.formatted(meters: distanceMeters))")) }
        if let scroll = stats.scroll, includesScroll {
            items.append(L10n.t("滚轮 \(CursorDistance.formatted(meters: scroll.totalMeters))", "Scroll \(CursorDistance.formatted(meters: scroll.totalMeters))"))
        }
        if let clicks = stats.mouseClicks {
            if showLeftClicks { items.append(L10n.t("左键 \(clicks.left.formatted()) 次", "Left \(clicks.left.formatted())")) }
            if showRightClicks { items.append(L10n.t("右键 \(clicks.right.formatted()) 次", "Right \(clicks.right.formatted())")) }
            if showMiddleClicks, clicks.middleCount > 0 { items.append(L10n.t("中键 \(clicks.middleCount.formatted()) 次", "Middle \(clicks.middleCount.formatted())")) }
        }
        if showRank, let rank { items.append(L10n.t("按键榜第 \(rank) 名", "Rank #\(rank)")) }
        return items
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 10) {
                    Picker(L10n.t("卡片风格", "Card Style"), selection: $style) {
                        ForEach(Style.allCases) { Text($0.displayName).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()

                    Menu {
                        ForEach(AppTheme.allCases) { item in
                            Button {
                                selectedTheme = item
                            } label: {
                                if selectedTheme == item {
                                    Label(item.displayName, systemImage: "checkmark")
                                } else {
                                    Text(item.displayName)
                                }
                            }
                        }
                    } label: {
                        Label(selectedTheme.displayName, systemImage: "paintpalette.fill")
                            .font(.caption)
                    }
                    .fixedSize()
                }

                if style == .classic, includesKey, stats.favoriteKeys.count > 1 {
                    Picker(L10n.t("选择并列按键", "Tied Top Key"), selection: Binding(get: { key }, set: { selectedKey = $0 })) {
                        ForEach(stats.favoriteKeys, id: \.self) { Text(LocalizedKeyName.display($0)).tag($0) }
                    }
                }

                activeCard
                    .frame(maxWidth: .infinity)

                controls

                Divider()
                HStack {
                    if let onClose {
                        Button(L10n.t("关闭", "Close"), action: onClose).keyboardShortcut(.cancelAction)
                    }
                    Text(feedback).font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button(L10n.t("保存图片", "Save PNG"), action: save)
                        .disabled(!includesHero)
                    Button(L10n.t("复制图片", "Copy Image"), action: copy).buttonStyle(.borderedProminent)
                        .disabled(!includesHero)
                }
            }
            .padding(20)
        }
        .frame(width: 520, height: 620)
        .tint(selectedTheme.primary)
    }

    @ViewBuilder
    private var activeCard: some View {
        switch style {
        case .classic: classicCard
        case .receipt: receiptCard
        case .heatmap: heatmapCard
        }
    }

    @ViewBuilder
    private var controls: some View {
        VStack(alignment: .leading, spacing: 10) {
            if style == .heatmap {
                HStack(spacing: 16) {
                    Toggle(L10n.t("显示总量汇总", "Show Totals"), isOn: $showHeatmapTotals)
                    Toggle(L10n.t("黑马键（除退格/空格）", "Dark Horse Key"), isOn: $showDarkHorse).disabled(fun.darkHorseKey == nil)
                    Toggle(L10n.t("昵称", "Nickname"), isOn: $showNickname).disabled(nickname == nil)
                }
                .toggleStyle(.checkbox)
            } else {
                HStack(spacing: 16) {
                    Toggle(L10n.t("单键与次数", "Top Key & Count"), isOn: $showKey).disabled(key.isEmpty)
                    Toggle(L10n.t("黑马键", "Dark Horse Key"), isOn: $showDarkHorse).disabled(fun.darkHorseKey == nil)
                    Toggle(L10n.t("快捷键与次数", "Top Shortcut"), isOn: $showShortcut).disabled(report.uses.isEmpty)
                }
                .toggleStyle(.checkbox)

                HStack(spacing: 16) {
                    Toggle(L10n.t("退格悔改率", "Backspace Rate"), isOn: $showBackspaceRate).disabled(fun.backspaceSummary == nil)
                    Toggle(L10n.t("复制粘贴比", "Copy/Paste Ratio"), isOn: $showCopyPaste).disabled(fun.copyPasteSummary == nil)
                    Toggle(L10n.t("最忙 15 分钟", "Peak 15m Burst"), isOn: $showPeakBurst).disabled(fun.peakBurst == nil)
                }
                .toggleStyle(.checkbox)

                if !tags.isEmpty { tagOptions }
                if style == .classic, rhythmInsight != nil {
                    HStack(spacing: 16) {
                        Toggle(L10n.t("节奏发现", "Rhythm Insight"), isOn: $showRhythm)
                        Toggle(L10n.t("附上具体时段与说明", "Include Details"), isOn: $showRhythmDetail).disabled(!showRhythm)
                    }
                    .toggleStyle(.checkbox)
                }
                HStack(spacing: 16) {
                    Toggle(L10n.t("昵称", "Nickname"), isOn: $showNickname).disabled(nickname == nil)
                    if style == .classic {
                        Toggle(L10n.t("按键总次数", "Total Presses"), isOn: $showPresses)
                        Toggle(L10n.t("光标移动", "Cursor Distance"), isOn: $showDistance)
                    }
                    Toggle(L10n.t("群排名", "Group Rank"), isOn: $showRank).disabled(rank == nil)
                }
                .toggleStyle(.checkbox)
                HStack(spacing: 16) {
                    Toggle(L10n.t("左键次数", "Left Clicks"), isOn: $showLeftClicks).disabled(stats.mouseClicks == nil)
                    Toggle(L10n.t("右键次数", "Right Clicks"), isOn: $showRightClicks).disabled(stats.mouseClicks == nil)
                    Toggle(L10n.t("中键次数", "Middle Clicks"), isOn: $showMiddleClicks).disabled((stats.mouseClicks?.middleCount ?? 0) == 0)
                    Toggle(L10n.t("滚轮距离", "Scroll Distance"), isOn: $showScroll).disabled(stats.scroll?.hasScroll != true)
                }
                .toggleStyle(.checkbox)
            }
        }
    }

    private var tagOptions: some View {
        VStack(alignment: .leading, spacing: 7) {
            HStack {
                Text(L10n.t("今日标签", "Today's Tags")).font(.subheadline.weight(.semibold))
                Spacer()
                if style == .classic {
                    Toggle(L10n.t("附上触发原因", "Include Reason"), isOn: $showTagReasons).disabled(selectedTagIDs.isEmpty)
                }
            }
            HStack(spacing: 12) {
                ForEach(tags) { tag in
                    Toggle(tag.title, isOn: Binding(get: {
                        selectedTagIDs.contains(tag.id)
                    }, set: { selected in
                        if selected { selectedTagIDs.insert(tag.id) } else { selectedTagIDs.remove(tag.id) }
                    }))
                }
            }
        }
        .toggleStyle(.checkbox)
    }

    // MARK: - Classic Card

    private var classicCard: some View {
        VStack(spacing: 10) {
            if includesHero {
                let displayTopKey = LocalizedKeyName.display(key)
                Text(cardTitle).font(.title2.weight(.bold))
                if includesKey {
                    keyHighlight(displayTopKey)
                    Text(L10n.t("\(stats.keys[key, default: 0].formatted()) 次", "\(stats.keys[key, default: 0].formatted()) hits"))
                        .font(.largeTitle.bold()).monospacedDigit()
                }
                if includesDarkHorse, let horse = fun.darkHorseKey {
                    let horseName = LocalizedKeyName.display(horse.name)
                    if !includesKey {
                        keyHighlight(horseName)
                        Text(L10n.t("\(horse.count.formatted()) 次", "\(horse.count.formatted()) hits"))
                            .font(.largeTitle.bold()).monospacedDigit()
                    } else {
                        Label(L10n.t("今日黑马键：\(horseName)（\(horse.count.formatted()) 次）",
                                     "Dark Horse: \(horseName) (\(horse.count.formatted()))"), systemImage: "sparkles")
                            .font(.callout.weight(.semibold))
                            .padding(.horizontal, 12).padding(.vertical, 5)
                            .background(selectedTheme.primary.opacity(0.14), in: Capsule())
                            .foregroundStyle(selectedTheme.primary)
                    }
                }
                ForEach(selectedTags) { tag in
                    Label(tag.title, systemImage: "tag.fill")
                        .font(includesKey ? .headline : .title2.bold())
                        .padding(.horizontal, 12).padding(.vertical, 6)
                        .background(.white.opacity(0.65), in: Capsule())
                    if showTagReasons {
                        Text(tag.reason).font(.caption).multilineTextAlignment(.center)
                    }
                }
                if showShortcut, let first = report.uses.first {
                    Text(L10n.t("\(first.shortcut.keys)  \(first.shortcut.title) · \(first.count.formatted()) 次",
                                "\(first.shortcut.keys)  \(first.shortcut.title) · \(first.count.formatted())×"))
                        .font(includesKey || !selectedTags.isEmpty ? .callout.weight(.medium) : .title2.bold())
                        .multilineTextAlignment(.center)
                }
                if showBackspaceRate, let text = fun.backspaceSummary {
                    Text(text).font(.caption.weight(.medium))
                }
                if showCopyPaste, let text = fun.copyPasteSummary {
                    Text(text).font(.caption.weight(.medium))
                }
                if showPeakBurst, let burst = fun.peakBurst {
                    Text(L10n.t("最忙 15 分钟 · \(burst.summary)", "Peak 15m · \(burst.summary)")).font(.caption.weight(.medium)).monospacedDigit()
                }
                if includesRhythm, let insight = rhythmInsight {
                    VStack(spacing: 4) {
                        Label(insight.title, systemImage: "waveform")
                            .font(.callout.weight(.semibold))
                        if showRhythmDetail {
                            Text(insight.detail).font(.caption)
                        }
                    }
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 12).padding(.vertical, 7)
                    .background(.white.opacity(0.65), in: RoundedRectangle(cornerRadius: 8))
                }
                Text(RankDay.label(day)).font(.subheadline)
                Text(cardPrompt).font(.callout)
                if !details.isEmpty {
                    Text(details.joined(separator: "  ·  ")).font(.caption).multilineTextAlignment(.center)
                }
            } else {
                Text(L10n.t("请选择要放进卡片的内容。", "Select items to include on the card.")).font(.subheadline)
            }
        }
        .foregroundStyle(Color(red: 0.08, green: 0.16, blue: 0.3))
        .padding(22)
        .frame(width: 440)
        .background(
            LinearGradient(colors: [selectedTheme.lightPosterBackground, .white],
                           startPoint: .topLeading, endPoint: .bottomTrailing),
            in: RoundedRectangle(cornerRadius: 13)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 13)
                .strokeBorder(selectedTheme.primary.opacity(0.28), lineWidth: 1.5)
        }
    }

    // MARK: - Receipt Card (收工小票)

    private var receiptCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            VStack(spacing: 4) {
                Text("KEYMOUSERANK")
                    .font(.system(size: 10, weight: .bold, design: .monospaced))
                    .tracking(2)
                    .foregroundStyle(.white)
                    .padding(.horizontal, 9).padding(.vertical, 3)
                    .background(selectedTheme.primary, in: RoundedRectangle(cornerRadius: 4))
                Text(L10n.t("今日收工小票", "DAILY RECEIPT"))
                    .font(.title3.bold())
                Text(RankDay.label(day) + (showNickname && nickname != nil ? " · \(nickname!)" : ""))
                    .font(.caption.monospaced())
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity)

            receiptDivider

            receiptLine(L10n.t("总按键次数", "TOTAL KEYS"), L10n.t("\(stats.presses.formatted()) 次", "\(stats.presses.formatted())"))
            receiptLine(L10n.t("光标移动里程", "CURSOR DIST"), CursorDistance.formatted(meters: distanceMeters))
            if let laps = fun.trackLapsText {
                receiptLine(L10n.t("操场换算", "TRACK LAPS"), laps)
            }
            if let weight = fun.fingerWeightText {
                receiptLine(L10n.t("按压做功", "FINGER WORK"), weight)
            }
            if let scroll = stats.scroll, includesScroll {
                receiptLine(L10n.t("滚轮刷屏", "SCROLL DIST"), CursorDistance.formatted(meters: scroll.totalMeters))
            }
            if let clicks = stats.mouseClicks, includesClicks {
                if showLeftClicks { receiptLine(L10n.t("左键点击", "LEFT CLICKS"), L10n.t("\(clicks.left.formatted()) 次", "\(clicks.left.formatted())")) }
                if showRightClicks { receiptLine(L10n.t("右键点击", "RIGHT CLICKS"), L10n.t("\(clicks.right.formatted()) 次", "\(clicks.right.formatted())")) }
                if showMiddleClicks, clicks.middleCount > 0 { receiptLine(L10n.t("中键点击", "MID CLICKS"), L10n.t("\(clicks.middleCount.formatted()) 次", "\(clicks.middleCount.formatted())")) }
            }

            if includesKey || includesDarkHorse || (showShortcut && !report.uses.isEmpty) || includesFunExtra || !selectedTags.isEmpty {
                receiptDivider
                if includesKey {
                    receiptLine(L10n.t("最忙单键", "TOP KEY"), "\(LocalizedKeyName.display(key)) × \(stats.keys[key, default: 0].formatted())")
                }
                if includesDarkHorse, let horse = fun.darkHorseKey {
                    receiptLine(L10n.t("今日黑马键", "DARK HORSE"), "\(LocalizedKeyName.display(horse.name)) × \(horse.count.formatted())")
                }
                if showShortcut, let first = report.uses.first {
                    receiptLine(L10n.t("最常用快捷键", "TOP SHORTCUT"), "\(first.shortcut.keys) × \(first.count.formatted())")
                }
                if showBackspaceRate, let text = fun.backspaceSummary {
                    receiptLine(L10n.t("反悔指数", "UNDO INDEX"), text)
                }
                if showCopyPaste, let text = fun.copyPasteSummary {
                    receiptLine(L10n.t("剪贴板", "CLIPBOARD"), text)
                }
                if showPeakBurst, let burst = fun.peakBurst {
                    receiptLine(L10n.t("最忙 15 分钟", "PEAK 15M"), burst.summary)
                }
                if !selectedTags.isEmpty {
                    receiptLine(L10n.t("今日标签", "TAGS"), selectedTags.map(\.title).joined(separator: " / "))
                }
            }

            if showRank, let rank {
                receiptDivider
                receiptLine(L10n.t("好友榜排名", "GROUP RANK"), L10n.t("第 \(rank) 名", "#\(rank)"))
            }

            receiptDivider
            HStack {
                Text("THANK YOU FOR TYPING")
                Spacer()
                Text("NO. \(day.replacingOccurrences(of: "-", with: ""))")
            }
            .font(.system(size: 9.5, design: .monospaced))
            .foregroundStyle(.secondary)
        }
        .foregroundStyle(Color(red: 0.14, green: 0.15, blue: 0.18))
        .padding(20)
        .frame(width: 400)
        .background(Color(red: 0.985, green: 0.975, blue: 0.945), in: RoundedRectangle(cornerRadius: 6))
        .overlay {
            RoundedRectangle(cornerRadius: 6)
                .strokeBorder(Color.black.opacity(0.12), style: StrokeStyle(lineWidth: 1, dash: [4, 3]))
        }
    }

    private var receiptDivider: some View {
        Rectangle()
            .fill(Color.clear)
            .frame(height: 1)
            .overlay {
                Path { path in
                    path.move(to: .zero)
                    path.addLine(to: CGPoint(x: 360, y: 0))
                }
                .stroke(Color.black.opacity(0.22), style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
            }
    }

    private func receiptLine(_ left: String, _ right: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            Text(left).font(.caption).foregroundStyle(.secondary).fixedSize()
            Spacer(minLength: 4)
            Text(right).font(.caption.monospacedDigit().weight(.medium)).multilineTextAlignment(.trailing)
        }
    }

    // MARK: - Heatmap Card

    private var heatmapCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(L10n.t("今日键盘热力图", "Today's Keyboard Heatmap")).font(.title3.bold())
                    Text(RankDay.label(day) + (showNickname && nickname != nil ? " · \(nickname!)" : ""))
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                if showHeatmapTotals {
                    VStack(alignment: .trailing, spacing: 2) {
                        Text(L10n.t("\(stats.presses.formatted()) 键", "\(stats.presses.formatted()) keys")).font(.headline.monospacedDigit())
                        Text(CursorDistance.formatted(meters: distanceMeters))
                            .font(.caption.monospacedDigit()).foregroundStyle(.secondary)
                    }
                }
            }
            KeyboardHeatmapView(keys: stats.keys, compact: true, showCounts: false, theme: selectedTheme)
            if includesDarkHorse, let horse = fun.darkHorseKey {
                Label(L10n.t("黑马键（除退格/空格）：\(LocalizedKeyName.display(horse.name)) · \(horse.count.formatted()) 次",
                             "Dark Horse: \(LocalizedKeyName.display(horse.name)) · \(horse.count.formatted())"), systemImage: "sparkles")
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(.secondary)
            }
        }
        .padding(18)
        .frame(width: 440)
        .background(selectedTheme.darkCardBackground, in: RoundedRectangle(cornerRadius: 12))
        .environment(\.colorScheme, .dark)
    }

    private var cardTitle: String {
        if includesKey { return L10n.t("今日最忙的键", "Busiest Key Today") }
        if includesDarkHorse { return L10n.t("今日黑马键", "Dark Horse Key") }
        if !selectedTags.isEmpty { return L10n.t("今日标签", "Today's Tag") }
        if showShortcut && !report.uses.isEmpty { return L10n.t("今日快捷键", "Top Shortcut Today") }
        return includesRhythm ? L10n.t("今日节奏", "Today's Rhythm") : L10n.t("今日键鼠亮点", "Daily Highlights")
    }

    private var cardPrompt: String {
        if !includesKey && includesDarkHorse { return L10n.t("除了退格和空格，这颗键今天最拼。", "Outside Delete & Space, this key worked hardest.") }
        if !includesKey && !selectedTags.isEmpty { return L10n.t("你今天是什么标签？", "What is your workstyle tag today?") }
        if !includesKey {
            if showShortcut && !report.uses.isEmpty { return L10n.t("你今天最常用哪个快捷键？", "Which shortcut saved you the most time?") }
            return includesRhythm ? L10n.t("你的活动高峰在什么时候？", "When did your focus peak today?") : L10n.t("你今天敲了多少次？", "How many keys did you press today?")
        }
        return key == "退格" ? L10n.t("今天改了又改。你的呢？", "Lots of revisions today. What about you?") : L10n.t("你今天最常按的是哪颗键？", "What was your most pressed key today?")
    }

    private func keyHighlight(_ text: String) -> some View {
        HStack(alignment: .center, spacing: 20) {
            Image(systemName: "sparkle").font(.title2).foregroundStyle(selectedTheme.primary.opacity(0.65))
                .accessibilityHidden(true)
            Text(text).font(.system(size: 33, weight: .bold))
                .lineLimit(1).minimumScaleFactor(0.55)
                .padding(.horizontal, 22).padding(.vertical, 8)
                .background(.white, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(selectedTheme.primary.opacity(0.32), lineWidth: 2) }
                .shadow(color: selectedTheme.primary.opacity(0.22), radius: 0, x: 0, y: 3)
            Image(systemName: "sparkle").font(.title3).foregroundStyle(selectedTheme.primary.opacity(0.65))
                .accessibilityHidden(true)
        }
    }

    private func png() -> Data? {
        guard includesHero else { return nil }
        switch style {
        case .classic: return CardImage.png(classicCard.environment(\.colorScheme, .light))
        case .receipt: return CardImage.png(receiptCard.environment(\.colorScheme, .light))
        case .heatmap: return CardImage.png(heatmapCard.environment(\.colorScheme, .dark))
        }
    }

    private func copy() {
        guard let png = png() else { feedback = L10n.t("无法生成图片", "Failed to render image"); return }
        feedback = CardImage.copy(png)
    }

    private func save() {
        guard let png = png() else { feedback = L10n.t("无法生成图片", "Failed to render image"); return }
        let prefix = style == .receipt ? L10n.t("收工小票", "Receipt") : style == .heatmap ? L10n.t("键盘热力图", "Heatmap") : cardTitle
        if let result = CardImage.save(png, filename: "\(prefix)-\(day).png") { feedback = result }
    }
}

@MainActor
enum CardImage {
    static func png<Content: View>(_ content: Content) -> Data? {
        let renderer = ImageRenderer(content: content)
        renderer.scale = 3
        guard let image = renderer.cgImage else { return nil }
        return NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])
    }

    static func copy(_ png: Data) -> String {
        let pasteboard = NSPasteboard.general
        let item = NSPasteboardItem()
        item.setData(png, forType: .png)
        pasteboard.clearContents()
        return pasteboard.writeObjects([item]) ? L10n.t("已复制图片", "Image copied") : L10n.t("复制失败，请重试", "Copy failed, please retry")
    }

    static func save(_ png: Data, filename: String) -> String? {
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.png]
        panel.nameFieldStringValue = filename
        guard panel.runModal() == .OK, let url = panel.url else { return nil }
        do {
            try png.write(to: url, options: .atomic)
            return L10n.t("已保存图片", "Image saved")
        } catch {
            return L10n.t("无法保存，请换一个位置重试", "Could not save, try another folder")
        }
    }
}

import AppKit
import SwiftUI
import UniformTypeIdentifiers

struct ShareView: View {
    private enum Style: String, CaseIterable, Identifiable {
        case classic = "经典海报"
        case receipt = "收工小票"
        case heatmap = "键盘热力图"
        var id: Self { self }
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
        if showPresses { items.append("总按键 \(stats.presses.formatted()) 次") }
        if showDistance { items.append("光标移动 \(CursorDistance.formatted(meters: distanceMeters))") }
        if let scroll = stats.scroll, includesScroll {
            items.append("滚轮 \(CursorDistance.formatted(meters: scroll.totalMeters))")
        }
        if let clicks = stats.mouseClicks {
            if showLeftClicks { items.append("左键 \(clicks.left.formatted()) 次") }
            if showRightClicks { items.append("右键 \(clicks.right.formatted()) 次") }
            if showMiddleClicks, clicks.middleCount > 0 { items.append("中键 \(clicks.middleCount.formatted()) 次") }
        }
        if showRank, let rank { items.append("按键榜第 \(rank) 名") }
        return items
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 10) {
                    Picker("卡片风格", selection: $style) {
                        ForEach(Style.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()

                    Menu {
                        ForEach(AppTheme.allCases) { item in
                            Button {
                                selectedTheme = item
                            } label: {
                                if selectedTheme == item {
                                    Label(item.rawValue, systemImage: "checkmark")
                                } else {
                                    Text(item.rawValue)
                                }
                            }
                        }
                    } label: {
                        Label(selectedTheme.rawValue, systemImage: "paintpalette.fill")
                            .font(.caption)
                    }
                    .fixedSize()
                }

                if style == .classic, includesKey, stats.favoriteKeys.count > 1 {
                    Picker("选择并列按键", selection: Binding(get: { key }, set: { selectedKey = $0 })) {
                        ForEach(stats.favoriteKeys, id: \.self) { Text($0).tag($0) }
                    }
                }

                activeCard
                    .frame(maxWidth: .infinity)

                controls

                Divider()
                HStack {
                    if let onClose {
                        Button("关闭", action: onClose).keyboardShortcut(.cancelAction)
                    }
                    Text(feedback).font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button("保存图片", action: save)
                        .disabled(!includesHero)
                    Button("复制图片", action: copy).buttonStyle(.borderedProminent)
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
                    Toggle("显示总量汇总", isOn: $showHeatmapTotals)
                    Toggle("黑马键（除退格/空格）", isOn: $showDarkHorse).disabled(fun.darkHorseKey == nil)
                    Toggle("昵称", isOn: $showNickname).disabled(nickname == nil)
                }
                .toggleStyle(.checkbox)
            } else {
                HStack(spacing: 16) {
                    Toggle("单键与次数", isOn: $showKey).disabled(key.isEmpty)
                    Toggle("黑马键", isOn: $showDarkHorse).disabled(fun.darkHorseKey == nil)
                    Toggle("快捷键与次数", isOn: $showShortcut).disabled(report.uses.isEmpty)
                }
                .toggleStyle(.checkbox)

                HStack(spacing: 16) {
                    Toggle("退格悔改率", isOn: $showBackspaceRate).disabled(fun.backspaceSummary == nil)
                    Toggle("复制粘贴比", isOn: $showCopyPaste).disabled(fun.copyPasteSummary == nil)
                    Toggle("最忙 15 分钟", isOn: $showPeakBurst).disabled(fun.peakBurst == nil)
                }
                .toggleStyle(.checkbox)

                if !tags.isEmpty { tagOptions }
                if style == .classic, rhythmInsight != nil {
                    HStack(spacing: 16) {
                        Toggle("节奏发现", isOn: $showRhythm)
                        Toggle("附上具体时段与说明", isOn: $showRhythmDetail).disabled(!showRhythm)
                    }
                    .toggleStyle(.checkbox)
                }
                HStack(spacing: 16) {
                    Toggle("昵称", isOn: $showNickname).disabled(nickname == nil)
                    if style == .classic {
                        Toggle("按键总次数", isOn: $showPresses)
                        Toggle("光标移动", isOn: $showDistance)
                    }
                    Toggle("群排名", isOn: $showRank).disabled(rank == nil)
                }
                .toggleStyle(.checkbox)
                HStack(spacing: 16) {
                    Toggle("左键次数", isOn: $showLeftClicks).disabled(stats.mouseClicks == nil)
                    Toggle("右键次数", isOn: $showRightClicks).disabled(stats.mouseClicks == nil)
                    Toggle("中键次数", isOn: $showMiddleClicks).disabled((stats.mouseClicks?.middleCount ?? 0) == 0)
                    Toggle("滚轮距离", isOn: $showScroll).disabled(stats.scroll?.hasScroll != true)
                }
                .toggleStyle(.checkbox)
            }
        }
    }

    private var tagOptions: some View {
        VStack(alignment: .leading, spacing: 7) {
            HStack {
                Text("今日标签").font(.subheadline.weight(.semibold))
                Spacer()
                if style == .classic {
                    Toggle("附上触发原因", isOn: $showTagReasons).disabled(selectedTagIDs.isEmpty)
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
                Text(cardTitle).font(.title2.weight(.bold))
                if includesKey {
                    keyHighlight(key)
                    Text("\(stats.keys[key, default: 0].formatted()) 次").font(.largeTitle.bold()).monospacedDigit()
                }
                if includesDarkHorse, let horse = fun.darkHorseKey {
                    if !includesKey {
                        keyHighlight(horse.name)
                        Text("\(horse.count.formatted()) 次").font(.largeTitle.bold()).monospacedDigit()
                    } else {
                        Label("今日黑马键：\(horse.name)（\(horse.count.formatted()) 次）", systemImage: "sparkles")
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
                    Text("\(first.shortcut.keys)  \(first.shortcut.title) · \(first.count.formatted()) 次")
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
                    Text("最忙 15 分钟 · \(burst.summary)").font(.caption.weight(.medium)).monospacedDigit()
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
                Text("请选择要放进卡片的内容。").font(.subheadline)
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
                Text("今日收工小票")
                    .font(.title3.bold())
                Text(RankDay.label(day) + (showNickname && nickname != nil ? " · \(nickname!)" : ""))
                    .font(.caption.monospaced())
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity)

            receiptDivider

            receiptLine("总按键次数", "\(stats.presses.formatted()) 次")
            receiptLine("光标移动里程", CursorDistance.formatted(meters: distanceMeters))
            if let laps = fun.trackLapsText {
                receiptLine("操场换算", laps)
            }
            if let weight = fun.fingerWeightText {
                receiptLine("按压做功", weight)
            }
            if let scroll = stats.scroll, includesScroll {
                receiptLine("滚轮刷屏", CursorDistance.formatted(meters: scroll.totalMeters))
            }
            if let clicks = stats.mouseClicks, includesClicks {
                if showLeftClicks { receiptLine("左键点击", "\(clicks.left.formatted()) 次") }
                if showRightClicks { receiptLine("右键点击", "\(clicks.right.formatted()) 次") }
                if showMiddleClicks, clicks.middleCount > 0 { receiptLine("中键点击", "\(clicks.middleCount.formatted()) 次") }
            }

            if includesKey || includesDarkHorse || (showShortcut && !report.uses.isEmpty) || includesFunExtra || !selectedTags.isEmpty {
                receiptDivider
                if includesKey {
                    receiptLine("最忙单键", "\(key) × \(stats.keys[key, default: 0].formatted())")
                }
                if includesDarkHorse, let horse = fun.darkHorseKey {
                    receiptLine("今日黑马键", "\(horse.name) × \(horse.count.formatted())")
                }
                if showShortcut, let first = report.uses.first {
                    receiptLine("最常用快捷键", "\(first.shortcut.keys) × \(first.count.formatted())")
                }
                if showBackspaceRate, let text = fun.backspaceSummary {
                    receiptLine("反悔指数", text)
                }
                if showCopyPaste, let text = fun.copyPasteSummary {
                    receiptLine("剪贴板", text)
                }
                if showPeakBurst, let burst = fun.peakBurst {
                    receiptLine("最忙 15 分钟", burst.summary)
                }
                if !selectedTags.isEmpty {
                    receiptLine("今日标签", selectedTags.map(\.title).joined(separator: " / "))
                }
            }

            if showRank, let rank {
                receiptDivider
                receiptLine("好友榜排名", "第 \(rank) 名")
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
                    Text("今日键盘热力图").font(.title3.bold())
                    Text(RankDay.label(day) + (showNickname && nickname != nil ? " · \(nickname!)" : ""))
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                if showHeatmapTotals {
                    VStack(alignment: .trailing, spacing: 2) {
                        Text("\(stats.presses.formatted()) 键").font(.headline.monospacedDigit())
                        Text(CursorDistance.formatted(meters: distanceMeters))
                            .font(.caption.monospacedDigit()).foregroundStyle(.secondary)
                    }
                }
            }
            KeyboardHeatmapView(keys: stats.keys, compact: true, showCounts: false, theme: selectedTheme)
            if includesDarkHorse, let horse = fun.darkHorseKey {
                Label("黑马键（除退格/空格）：\(horse.name) · \(horse.count.formatted()) 次", systemImage: "sparkles")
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
        if includesKey { return "今日最忙的键" }
        if includesDarkHorse { return "今日黑马键" }
        if !selectedTags.isEmpty { return "今日标签" }
        if showShortcut && !report.uses.isEmpty { return "今日快捷键" }
        return includesRhythm ? "今日节奏" : "今日键鼠亮点"
    }

    private var cardPrompt: String {
        if !includesKey && includesDarkHorse { return "除了退格和空格，这颗键今天最拼。" }
        if !includesKey && !selectedTags.isEmpty { return "你今天是什么标签？" }
        if !includesKey {
            if showShortcut && !report.uses.isEmpty { return "你今天最常用哪个快捷键？" }
            return includesRhythm ? "你的活动高峰在什么时候？" : "你今天敲了多少次？"
        }
        return key == "退格" ? "今天改了又改。你的呢？" : "你今天最常按的是哪颗键？"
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
        guard let png = png() else { feedback = "无法生成图片"; return }
        feedback = CardImage.copy(png)
    }

    private func save() {
        guard let png = png() else { feedback = "无法生成图片"; return }
        let prefix = style == .receipt ? "收工小票" : style == .heatmap ? "键盘热力图" : cardTitle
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
        return pasteboard.writeObjects([item]) ? "已复制图片" : "复制失败，请重试"
    }

    static func save(_ png: Data, filename: String) -> String? {
        let panel = NSSavePanel()
        panel.allowedContentTypes = [.png]
        panel.nameFieldStringValue = filename
        guard panel.runModal() == .OK, let url = panel.url else { return nil }
        do {
            try png.write(to: url, options: .atomic)
            return "已保存图片"
        } catch {
            return "无法保存，请换一个位置重试"
        }
    }
}

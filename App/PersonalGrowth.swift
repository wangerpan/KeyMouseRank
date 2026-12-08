import SwiftUI
import UserNotifications

// MARK: - P1-1: Contribution Calendar & Workday Streak

struct WorkdayStreakStats {
    let currentStreak: Int
    let longestStreak: Int
    let weekendBonusDays: Int
    let bestPressDay: (day: String, presses: Int)?
    let bestDistanceDay: (day: String, meters: Double)?

    static func compute(days: [String: DailyActivity], today: String, estimatedMetersPerPoint: Double) -> WorkdayStreakStats {
        let qualifying: Set<String> = Set(days.compactMap { key, record in
            let activeMin = record.rhythm.map { RhythmDay($0).total.activeMinutes } ?? 0
            return (record.presses >= 500 || activeMin >= 30) ? key : nil
        })

        let calendar = RankDay.calendar
        let sortedAll = days.keys.filter { $0 <= today }.sorted()
        var longest = 0
        var run = 0
        if let firstStr = sortedAll.first, let start = RankDay.date(firstStr), let end = RankDay.date(today) {
            var cursor = start
            while cursor <= end {
                let key = RankDay.key(cursor)
                let weekday = calendar.component(.weekday, from: cursor) // 1=Sun, 7=Sat
                let isWeekend = weekday == 1 || weekday == 7
                if qualifying.contains(key) {
                    run += 1
                    longest = max(longest, run)
                } else if !isWeekend && key < today {
                    run = 0
                }
                guard let next = calendar.date(byAdding: .day, value: 1, to: cursor) else { break }
                cursor = next
            }
        }

        // Compute current streak backwards from today (skipping weekends if unrecorded, and not breaking on today if still early)
        var current = 0
        if let end = RankDay.date(today) {
            var cursor = end
            for _ in 0..<400 {
                let key = RankDay.key(cursor)
                let weekday = calendar.component(.weekday, from: cursor)
                let isWeekend = weekday == 1 || weekday == 7
                if qualifying.contains(key) {
                    current += 1
                } else if key == today || isWeekend {
                    // Today hasn't ended yet, or weekend is exempt
                } else {
                    break
                }
                guard let prev = calendar.date(byAdding: .day, value: -1, to: cursor) else { break }
                cursor = prev
            }
        }

        let weekendBonus = qualifying.filter { key in
            guard let date = RankDay.date(key) else { return false }
            let wd = calendar.component(.weekday, from: date)
            return wd == 1 || wd == 7
        }.count

        let bestPress = days.filter { $0.key <= today && $0.value.presses > 0 }
            .max { $0.value.presses < $1.value.presses }
            .map { ($0.key, $0.value.presses) }
        let bestDist = days.filter { $0.key <= today }
            .map { ($0.key, $0.value.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint)) }
            .filter { $0.1 > 0 }
            .max { $0.1 < $1.1 }

        return WorkdayStreakStats(
            currentStreak: current,
            longestStreak: max(longest, current),
            weekendBonusDays: weekendBonus,
            bestPressDay: bestPress,
            bestDistanceDay: bestDist
        )
    }
}

struct ContributionCalendarView: View {
    let days: [String: DailyActivity]
    let today: String
    let estimatedMetersPerPoint: Double
    @Binding var selectedDay: String
    var weeksCount = 16
    var theme: AppTheme = .ocean

    private var gridWeeks: [[String]] {
        let todayDate = RankDay.date(today) ?? .now
        return (-(weeksCount - 1)...0).map { offset in
            RhythmDay.week(containing: todayDate, offset: offset)
        }
    }

    var body: some View {
        let streak = WorkdayStreakStats.compute(days: days, today: today, estimatedMetersPerPoint: estimatedMetersPerPoint)
        let weeks = gridWeeks
        let maxPresses = max(1, weeks.flatMap { $0 }.compactMap { days[$0]?.presses }.max() ?? 1)
        let weekdayLabels = ["一", "", "三", "", "五", "", "日"]
        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Text("活跃贡献图 · 近 \(weeksCount) 周").font(.subheadline.weight(.semibold))
                Spacer()
                HStack(spacing: 12) {
                    Label("工作日连胜 \(streak.currentStreak) 天", systemImage: "flame.fill")
                        .foregroundStyle(streak.currentStreak > 0 ? theme.highlight : Color.secondary)
                    Text("最长 \(streak.longestStreak) 天")
                        .foregroundStyle(.secondary)
                    if streak.weekendBonusDays > 0 {
                        Text("周末加练 \(streak.weekendBonusDays) 天")
                            .foregroundStyle(.secondary)
                    }
                }
                .font(.caption.monospacedDigit())
            }

            HStack(alignment: .top, spacing: 4) {
                VStack(spacing: 3) {
                    ForEach(0..<7, id: \.self) { row in
                        Text(weekdayLabels[row])
                            .font(.system(size: 9))
                            .foregroundStyle(.secondary)
                            .frame(width: 14, height: 12)
                    }
                }
                HStack(spacing: 3) {
                    ForEach(Array(weeks.enumerated()), id: \.offset) { _, week in
                        VStack(spacing: 3) {
                            ForEach(week, id: \.self) { dayKey in
                                cell(dayKey: dayKey, maxPresses: maxPresses)
                            }
                        }
                    }
                }
                Spacer(minLength: 8)
                VStack(alignment: .leading, spacing: 5) {
                    Text("个人纪录").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    if let best = streak.bestPressDay {
                        Text("最高按键：\(best.presses.formatted()) 次（\(RankDay.label(best.day))）")
                    }
                    if let dist = streak.bestDistanceDay {
                        Text("最远光标：\(CursorDistance.formatted(meters: dist.meters))（\(RankDay.label(dist.day))）")
                    }
                    Text("周六日未记录不中断连胜。")
                        .foregroundStyle(.secondary)
                }
                .font(.caption.monospacedDigit())
                .padding(8)
                .background(Color.primary.opacity(0.045), in: RoundedRectangle(cornerRadius: 7))
            }
        }
    }

    private func cell(dayKey: String, maxPresses: Int) -> some View {
        let isFuture = dayKey > today
        let presses = days[dayKey]?.presses ?? 0
        let level: Double = isFuture || presses == 0 ? 0 : min(1, max(0.18, Double(presses) / Double(maxPresses)))
        let isSelected = dayKey == selectedDay
        return Button {
            if !isFuture { selectedDay = dayKey }
        } label: {
            RoundedRectangle(cornerRadius: 2.5)
                .fill(isFuture ? Color.clear
                      : presses == 0 ? Color.primary.opacity(0.07)
                      : theme.primary.opacity(0.20 + 0.80 * level))
                .overlay {
                    if isSelected {
                        RoundedRectangle(cornerRadius: 2.5).strokeBorder(Color.primary, lineWidth: 1.5)
                    }
                }
                .frame(width: 12, height: 12)
        }
        .buttonStyle(.plain)
        .disabled(isFuture)
        .help(isFuture ? "" : "\(RankDay.label(dayKey)) · \(presses.formatted()) 次按键")
    }
}

// MARK: - P1-2 & P1-4: Shortcut Atlas & Personal Keycap Milestones

enum KeycapMilestoneTier: Int, CaseIterable {
    case none = 0
    case copper = 1_000
    case silver = 5_000
    case gold = 20_000
    case diamond = 50_000

    var title: String {
        switch self {
        case .none: return "未达标"
        case .copper: return "铜质键帽"
        case .silver: return "银质键帽"
        case .gold: return "黄金键帽"
        case .diamond: return "钻石键帽"
        }
    }

    var color: Color {
        switch self {
        case .none: return .secondary
        case .copper: return Color(red: 0.76, green: 0.48, blue: 0.28)
        case .silver: return Color(red: 0.58, green: 0.64, blue: 0.72)
        case .gold: return Color(red: 0.88, green: 0.68, blue: 0.16)
        case .diamond: return Color(red: 0.24, green: 0.74, blue: 0.92)
        }
    }

    static func forCount(_ count: Int) -> KeycapMilestoneTier {
        if count >= 50_000 { return .diamond }
        if count >= 20_000 { return .gold }
        if count >= 5_000 { return .silver }
        if count >= 1_000 { return .copper }
        return .none
    }

    var nextThreshold: Int? {
        switch self {
        case .none: return 1_000
        case .copper: return 5_000
        case .silver: return 20_000
        case .gold: return 50_000
        case .diamond: return nil
        }
    }
}

struct AtlasView: View {
    private enum Tab: String, CaseIterable, Identifiable {
        case shortcuts = "快捷键图鉴"
        case keycaps = "个人键帽馆"
        var id: Self { self }
    }

    private enum StatusFilter: String, CaseIterable, Identifiable {
        case all = "全部"
        case locked = "未点亮 · 学新技能"
        case unlocked = "已点亮"
        var id: Self { self }
    }

    @ObservedObject var activity: ActivityStore
    var theme: AppTheme = .ocean
    @State private var tab = Tab.shortcuts
    @State private var selectedCategoryID = "all"
    @State private var statusFilter = StatusFilter.all
    @State private var searchText = ""
    @State private var selectedShortcutID: Shortcut.ID?
    @State private var filterKey: String?
    @State private var selectedKeycap: String?
    @Environment(\.colorScheme) private var colorScheme

    private var lifetimeShortcutCounts: [Shortcut.ID: Int] {
        var totals: [Shortcut.ID: Int] = [:]
        for record in activity.days.values {
            for (id, count) in record.shortcuts { totals[id, default: 0] += count }
        }
        return totals
    }

    private var lifetimeKeyCounts: [String: Int] {
        var totals: [String: Int] = [:]
        for record in activity.days.values {
            for (key, count) in record.keys { totals[key, default: 0] += count }
        }
        return totals
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Picker("图鉴分类", selection: $tab) {
                ForEach(Tab.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .frame(maxWidth: 320)

            ScrollView {
                if tab == .shortcuts {
                    shortcutAtlas
                } else {
                    keycapMilestones
                }
            }
        }
        .padding(20)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private var shortcutAtlas: some View {
        let counts = lifetimeShortcutCounts
        let unlockedSet = Set(counts.filter { $0.value > 0 }.keys).union(activity.unlockedShortcuts.keys)
        let categories = ShortcutCatalog.categorized
        let recommended = activity.weeklyRecommendedShortcut(unlocked: unlockedSet)
        let allItems: [(shortcut: Shortcut, categoryTitle: String)] = categories.flatMap { cat in
            cat.shortcuts.map { ($0, cat.title) }
        }
        let categoryPool: [(shortcut: Shortcut, categoryTitle: String)] = selectedCategoryID == "all"
            ? allItems
            : (categories.first { $0.id == selectedCategoryID }?.shortcuts.map { ($0, categories.first { $0.id == selectedCategoryID }?.title ?? "") } ?? [])
        let query = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let filtered = categoryPool.filter { entry in
            let unlocked = unlockedSet.contains(entry.shortcut.id)
            if statusFilter == .locked && unlocked { return false }
            if statusFilter == .unlocked && !unlocked { return false }
            if let filterKey, !entry.shortcut.keyParts.contains(filterKey) { return false }
            if !query.isEmpty {
                let hit = entry.shortcut.title.lowercased().contains(query)
                    || entry.shortcut.keys.lowercased().contains(query)
                    || entry.categoryTitle.lowercased().contains(query)
                if !hit { return false }
            }
            return true
        }
        let activeShortcut = (selectedShortcutID.flatMap { ShortcutCatalog.lookup($0) })
            ?? recommended
            ?? filtered.first?.shortcut
            ?? ShortcutCatalog.allShortcuts.first

        let unlockedRatio = Double(unlockedSet.count) / Double(max(1, ShortcutCatalog.count))
        let totalInPool = categoryPool.count
        let lockedInPool = categoryPool.filter { !unlockedSet.contains($0.shortcut.id) }.count
        let unlockedInPool = totalInPool - lockedInPool

        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 12) {
                HStack(spacing: 14) {
                    ZStack {
                        Circle().stroke(theme.primary.opacity(0.18), lineWidth: 5)
                        Circle()
                            .trim(from: 0, to: unlockedRatio)
                            .stroke(theme.primary, style: StrokeStyle(lineWidth: 5, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                        Text("\(Int((unlockedRatio * 100).rounded()))%")
                            .font(.caption.bold().monospacedDigit())
                    }
                    .frame(width: 52, height: 52)

                    VStack(alignment: .leading, spacing: 3) {
                        Text("Apple 官方快捷键探索度").font(.subheadline.weight(.semibold))
                        Text("已点亮 \(unlockedSet.count) / \(ShortcutCatalog.count) 个组合")
                            .font(.caption.monospacedDigit())
                        Text("点选组合看指法，点键盘反查未知组合")
                            .font(.caption2).foregroundStyle(.secondary)
                    }
                }
                .padding(14)
                .frame(width: 320, height: 84, alignment: .leading)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                if let recommended {
                    Button {
                        selectedShortcutID = recommended.id
                    } label: {
                        HStack(spacing: 12) {
                            Image(systemName: "lightbulb.fill")
                                .font(.title2)
                                .foregroundStyle(theme.highlight)
                                .frame(width: 38, height: 38)
                                .background(theme.highlight.opacity(0.16), in: RoundedRectangle(cornerRadius: 9))
                            VStack(alignment: .leading, spacing: 4) {
                                Text("本周推荐学习的新快捷键（点击高亮指法）")
                                    .font(.caption.weight(.semibold))
                                    .foregroundStyle(theme.highlight)
                                HStack(spacing: 8) {
                                    Text(recommended.keys)
                                        .font(.callout.bold().monospaced())
                                        .padding(.horizontal, 7).padding(.vertical, 3)
                                        .background(theme.primary.opacity(0.16), in: RoundedRectangle(cornerRadius: 5))
                                        .foregroundStyle(theme.primary)
                                    Text(recommended.title).font(.callout.weight(.semibold)).foregroundStyle(.primary)
                                }
                            }
                            Spacer()
                            Text("按下即点亮")
                                .font(.caption2.weight(.medium))
                                .padding(.horizontal, 8).padding(.vertical, 4)
                                .background(theme.highlight.opacity(0.16), in: Capsule())
                                .foregroundStyle(theme.highlight)
                        }
                        .padding(14)
                        .frame(maxWidth: .infinity, minHeight: 84, maxHeight: 84, alignment: .leading)
                        .background(theme.cardGradient(accent: theme.highlight, colorScheme: colorScheme),
                                    in: RoundedRectangle(cornerRadius: 12))
                        .overlay {
                            RoundedRectangle(cornerRadius: 12)
                                .strokeBorder(theme.highlight.opacity(0.28))
                                .allowsHitTesting(false)
                        }
                    }
                    .buttonStyle(.plain)
                } else {
                    HStack(spacing: 12) {
                        Image(systemName: "crown.fill").font(.title2).foregroundStyle(theme.primary)
                        VStack(alignment: .leading, spacing: 3) {
                            Text("全图鉴解锁达成！").font(.headline)
                            Text("你已点亮全部 \(ShortcutCatalog.count) 个收录的 Apple 官方快捷键。")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                    }
                    .padding(14)
                    .frame(maxWidth: .infinity, minHeight: 84, maxHeight: 84, alignment: .leading)
                    .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                    .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
                }
            }

            ShortcutAtlasKeyboardView(
                activeShortcut: activeShortcut,
                filterKey: $filterKey,
                theme: theme
            )

            HStack(spacing: 10) {
                HStack(spacing: 6) {
                    statusPill(.all, count: totalInPool)
                    statusPill(.locked, count: lockedInPool)
                    statusPill(.unlocked, count: unlockedInPool)
                }

                Picker("分类", selection: $selectedCategoryID) {
                    Text("全部分类").tag("all")
                    ForEach(categories) { cat in
                        Text(cat.title).tag(cat.id)
                    }
                }
                .labelsHidden()
                .frame(width: 120)

                Spacer()

                TextField("搜索用途或按键…", text: $searchText)
                    .textFieldStyle(.roundedBorder)
                    .frame(width: 220)
            }

            if filtered.isEmpty {
                VStack(spacing: 6) {
                    Text("当前筛选条件下暂无匹配的快捷键")
                        .font(.callout).foregroundStyle(.secondary)
                    if filterKey != nil || !searchText.isEmpty || statusFilter != .all || selectedCategoryID != "all" {
                        Button("重置筛选条件") {
                            filterKey = nil
                            searchText = ""
                            statusFilter = .all
                            selectedCategoryID = "all"
                        }
                        .font(.caption)
                    }
                }
                .frame(maxWidth: .infinity, minHeight: 110)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 11))
            } else {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 220), spacing: 10)], spacing: 10) {
                    ForEach(filtered, id: \.shortcut.id) { entry in
                        let shortcut = entry.shortcut
                        let count = counts[shortcut.id, default: 0]
                        let unlocked = unlockedSet.contains(shortcut.id)
                        let firstDay = activity.unlockedShortcuts[shortcut.id]
                        let isSelected = activeShortcut?.id == shortcut.id

                        Button {
                            selectedShortcutID = shortcut.id
                        } label: {
                            HStack(spacing: 10) {
                                Text(shortcut.keys)
                                    .font(.caption.bold().monospaced())
                                    .padding(.horizontal, 7).padding(.vertical, 5)
                                    .background(unlocked ? theme.primary.opacity(0.18) : Color.primary.opacity(0.08),
                                                in: RoundedRectangle(cornerRadius: 6))
                                    .foregroundStyle(unlocked ? theme.primary : Color.primary)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(shortcut.title)
                                        .font(.caption.weight(.semibold))
                                        .foregroundStyle(unlocked ? Color.primary : Color.secondary)
                                        .lineLimit(1)
                                    if unlocked {
                                        Text(count > 0 ? "累计 \(count.formatted()) 次" + (firstDay.map { " · \($0)" } ?? "")
                                             : (firstDay.map { "\($0) 点亮" } ?? "已点亮"))
                                            .font(.caption2.monospacedDigit()).foregroundStyle(.secondary)
                                    } else {
                                        Text("\(entry.categoryTitle) · 未点亮")
                                            .font(.caption2).foregroundStyle(.tertiary)
                                    }
                                }
                                Spacer(minLength: 2)
                                Image(systemName: unlocked ? "checkmark.seal.fill" : "lock.fill")
                                    .font(.caption)
                                    .foregroundStyle(unlocked ? theme.primary : Color.secondary.opacity(0.5))
                            }
                            .padding(10)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(isSelected ? theme.primary.opacity(0.12) : cardSurface,
                                        in: RoundedRectangle(cornerRadius: 10))
                            .overlay {
                                RoundedRectangle(cornerRadius: 10)
                                    .strokeBorder(isSelected ? theme.primary : Color.primary.opacity(0.08),
                                                  lineWidth: isSelected ? 1.5 : 1)
                            }
                        }
                        .buttonStyle(.plain)
                        .onHover { hovering in
                            if hovering { selectedShortcutID = shortcut.id }
                        }
                    }
                }
            }
        }
    }

    private func statusPill(_ filter: StatusFilter, count: Int) -> some View {
        let active = statusFilter == filter
        return Button {
            statusFilter = filter
        } label: {
            Text("\(filter.rawValue) (\(count))")
                .font(.caption.weight(active ? .semibold : .regular))
                .padding(.horizontal, 10).padding(.vertical, 5)
                .background(active ? theme.primary.opacity(0.16) : cardSurface, in: RoundedRectangle(cornerRadius: 7))
                .overlay {
                    RoundedRectangle(cornerRadius: 7)
                        .strokeBorder(active ? theme.primary : Color.primary.opacity(0.10))
                }
                .foregroundStyle(active ? theme.primary : .secondary)
        }
        .buttonStyle(.plain)
    }

    private var keycapMilestones: some View {
        let counts = lifetimeKeyCounts
        let letters = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ").map { String($0) }
        let litLetters = letters.filter { counts[$0, default: 0] > 0 }.count
        let ranked = counts
            .filter { $0.value > 0 && $0.key != KeyboardKey.unknown }
            .sorted { $0.value == $1.value ? $0.key < $1.key : $0.value > $1.value }
        let unlockedCaps = ranked.filter { KeycapMilestoneTier.forCount($0.value) != .none }
        let activeKey = selectedKeycap ?? ranked.first?.key ?? "空格"

        return VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top, spacing: 14) {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("个人键帽材质图鉴键盘（历史累计）").font(.headline)
                            Text("26 字母已点亮 \(litLetters) / 26 · 已获 \(unlockedCaps.count) 枚材质键帽 · 点击键帽看详情")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                        HStack(spacing: 8) {
                            tierLegend(.copper, "铜 1k")
                            tierLegend(.silver, "银 5k")
                            tierLegend(.gold, "金 20k")
                            tierLegend(.diamond, "钻 50k")
                        }
                    }

                    KeycapMilestoneKeyboardView(
                        counts: counts,
                        selectedKey: Binding(get: { activeKey }, set: { selectedKeycap = $0 }),
                        theme: theme
                    )
                }
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                KeycapSpotlightCard(keyName: activeKey, count: counts[activeKey, default: 0], theme: theme)
                    .frame(width: 280)
            }

            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text("键帽陈列柜").font(.headline)
                    Spacer()
                    Text("点击任意卡片可在键盘定位 · 展示累计前 16 颗键")
                        .font(.caption).foregroundStyle(.secondary)
                }
                if ranked.isEmpty {
                    Text("开始敲击键盘后，这里会自动累计你的专属键帽等级。")
                        .font(.callout).foregroundStyle(.secondary)
                        .padding(.vertical, 12)
                } else {
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 180), spacing: 10)], spacing: 10) {
                        ForEach(Array(ranked.prefix(16)), id: \.key) { key, count in
                            let tier = KeycapMilestoneTier.forCount(count)
                            let accent = tier == .none ? theme.primary : tier.color
                            let isSelected = activeKey == key
                            Button {
                                selectedKeycap = key
                            } label: {
                                VStack(alignment: .leading, spacing: 5) {
                                    HStack {
                                        Text(key)
                                            .font(.callout.bold())
                                            .padding(.horizontal, 7).padding(.vertical, 3)
                                            .background(accent.opacity(0.22), in: RoundedRectangle(cornerRadius: 5))
                                        Spacer()
                                        Text(tier == .none ? "未达铜阶" : tier.title)
                                            .font(.caption2.weight(.semibold))
                                            .foregroundStyle(accent)
                                    }
                                    Text("\(count.formatted()) 次 · \(KeycapWearTier.forCount(count).rawValue)")
                                        .font(.caption.monospacedDigit())
                                        .foregroundStyle(.primary)
                                    if let next = tier.nextThreshold {
                                        ProgressView(value: Double(count), total: Double(next))
                                            .tint(accent)
                                        Text("距下一级还差 \(max(0, next - count).formatted()) 次")
                                            .font(.caption2).foregroundStyle(.secondary)
                                    } else {
                                        Text("已达最高钻石等级").font(.caption2).foregroundStyle(accent)
                                    }
                                }
                                .padding(10)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(isSelected ? accent.opacity(0.12) : Color.primary.opacity(0.04),
                                            in: RoundedRectangle(cornerRadius: 9))
                                .overlay {
                                    RoundedRectangle(cornerRadius: 9)
                                        .strokeBorder(isSelected ? accent : Color.primary.opacity(0.08),
                                                      lineWidth: isSelected ? 1.5 : 1)
                                }
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
        }
    }

    private func tierLegend(_ tier: KeycapMilestoneTier, _ label: String) -> some View {
        HStack(spacing: 4) {
            RoundedRectangle(cornerRadius: 2).fill(tier.color).frame(width: 10, height: 10)
            Text(label).font(.caption2).foregroundStyle(.secondary)
        }
    }

    private var cardSurface: Color {
        Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72)
    }
}

private struct ShortcutAtlasKeyboardView: View {
    let activeShortcut: Shortcut?
    @Binding var filterKey: String?
    let theme: AppTheme
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        let litKeys = activeShortcut?.keyParts ?? []
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                Label("交互式指法演示键盘", systemImage: "keyboard").font(.headline)
                if let filterKey {
                    Text("已按键盘筛选：包含「\(filterKey)」的组合")
                        .font(.caption.weight(.medium))
                        .padding(.horizontal, 8).padding(.vertical, 3)
                        .background(theme.secondary.opacity(0.18), in: Capsule())
                        .foregroundStyle(theme.secondary)
                } else if let activeShortcut {
                    Text("当前演示：\(activeShortcut.keys) · \(activeShortcut.title)")
                        .font(.caption.weight(.medium))
                        .padding(.horizontal, 8).padding(.vertical, 3)
                        .background(theme.primary.opacity(0.14), in: Capsule())
                        .foregroundStyle(theme.primary)
                }
                Spacer()
                if filterKey != nil {
                    Button("清除键盘筛选 ×") { filterKey = nil }
                        .font(.caption)
                }
            }

            VStack(spacing: 4) {
                ForEach(Array(KeyboardHeatmapView.macLayoutRows.enumerated()), id: \.offset) { rowIndex, row in
                    let height: CGFloat = rowIndex == 0 ? 23 : 31
                    GeometryReader { geometry in
                        let totalUnits = row.reduce(CGFloat(0)) { $0 + $1.width }
                        let available = max(1, geometry.size.width - 4 * CGFloat(row.count - 1))
                        let unit = available / totalUnits
                        HStack(spacing: 4) {
                            ForEach(row) { spec in
                                let isLit = litKeys.contains(spec.keyName)
                                let isFiltered = filterKey == spec.keyName
                                Button {
                                    filterKey = (filterKey == spec.keyName) ? nil : spec.keyName
                                } label: {
                                    Text(spec.label)
                                        .font(.system(size: 10.5, weight: isLit || isFiltered ? .bold : .medium))
                                        .lineLimit(1)
                                        .minimumScaleFactor(0.6)
                                        .foregroundStyle(isLit ? Color.white : isFiltered ? theme.secondary : Color.primary)
                                        .frame(width: unit * spec.width, height: height)
                                        .background(
                                            isLit ? theme.primary
                                                : isFiltered ? theme.secondary.opacity(0.24)
                                                : Color.primary.opacity(0.065),
                                            in: RoundedRectangle(cornerRadius: 5)
                                        )
                                        .overlay {
                                            RoundedRectangle(cornerRadius: 5)
                                                .strokeBorder(isLit ? theme.primary : isFiltered ? theme.secondary : Color.primary.opacity(0.12),
                                                              lineWidth: isLit || isFiltered ? 1.5 : 0.75)
                                        }
                                        .shadow(color: isLit ? theme.primary.opacity(0.45) : .clear, radius: 5, x: 0, y: 1)
                                }
                                .buttonStyle(.plain)
                                .help("点击筛选包含「\(spec.keyName)」的快捷键")
                            }
                        }
                    }
                    .frame(height: height)
                }
            }
        }
        .padding(14)
        .background(Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72),
                    in: RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .strokeBorder(Color.primary.opacity(0.08))
                .allowsHitTesting(false)
        }
    }
}

private struct KeycapMilestoneKeyboardView: View {
    let counts: [String: Int]
    @Binding var selectedKey: String
    let theme: AppTheme

    var body: some View {
        VStack(spacing: 4) {
            ForEach(Array(KeyboardHeatmapView.macLayoutRows.enumerated()), id: \.offset) { rowIndex, row in
                let height: CGFloat = rowIndex == 0 ? 22 : 30
                GeometryReader { geometry in
                    let totalUnits = row.reduce(CGFloat(0)) { $0 + $1.width }
                    let available = max(1, geometry.size.width - 4 * CGFloat(row.count - 1))
                    let unit = available / totalUnits
                    HStack(spacing: 4) {
                        ForEach(row) { spec in
                            let count = counts[spec.keyName, default: 0]
                            let tier = KeycapMilestoneTier.forCount(count)
                            let isSelected = selectedKey == spec.keyName
                            let fill: Color = {
                                if tier != .none { return isSelected ? tier.color : tier.color.opacity(0.32) }
                                if count > 0 { return theme.primary.opacity(isSelected ? 0.36 : 0.16) }
                                return Color.primary.opacity(0.05)
                            }()
                            let border: Color = isSelected ? .primary
                                : tier != .none ? tier.color
                                : Color.primary.opacity(0.12)

                            Button {
                                selectedKey = spec.keyName
                            } label: {
                                Text(spec.label)
                                    .font(.system(size: 10.5, weight: tier != .none || isSelected ? .bold : .medium))
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.6)
                                    .foregroundStyle(tier != .none && isSelected ? Color.white : count > 0 ? Color.primary : Color.secondary)
                                    .frame(width: unit * spec.width, height: height)
                                    .background(fill, in: RoundedRectangle(cornerRadius: 5))
                                    .overlay {
                                        RoundedRectangle(cornerRadius: 5)
                                            .strokeBorder(border, lineWidth: isSelected ? 1.8 : 0.8)
                                    }
                            }
                            .buttonStyle(.plain)
                            .help("\(spec.keyName)：\(count.formatted()) 次（\(tier.title)）")
                        }
                    }
                }
                .frame(height: height)
            }
        }
    }
}

private struct KeycapSpotlightCard: View {
    let keyName: String
    let count: Int
    let theme: AppTheme
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        let tier = KeycapMilestoneTier.forCount(count)
        let accent = tier == .none ? theme.primary : tier.color
        let next = tier.nextThreshold
        let progress = next.map { min(1.0, Double(count) / Double($0)) } ?? 1.0

        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("选中键帽勋章").font(.caption).foregroundStyle(.secondary)
                Spacer()
                Text(tier == .none ? "未达铜阶" : tier.title)
                    .font(.caption2.weight(.semibold))
                    .padding(.horizontal, 8).padding(.vertical, 3)
                    .background(accent.opacity(0.20), in: Capsule())
                    .foregroundStyle(accent)
            }

            HStack(spacing: 12) {
                Text(keyName)
                    .font(.title3.bold())
                    .lineLimit(1)
                    .minimumScaleFactor(0.55)
                    .padding(.horizontal, 8)
                    .frame(width: 68, height: 64)
                    .background(accent.opacity(0.24), in: RoundedRectangle(cornerRadius: 12))
                    .overlay {
                        RoundedRectangle(cornerRadius: 12)
                            .strokeBorder(accent, lineWidth: 2)
                    }

                VStack(alignment: .leading, spacing: 4) {
                    Text("\(count.formatted()) 次")
                        .font(.title2.bold().monospacedDigit())
                    Text("键帽磨损：\(KeycapWearTier.forCount(count).rawValue)")
                        .font(.caption).foregroundStyle(.secondary)
                }
            }

            VStack(alignment: .leading, spacing: 5) {
                HStack {
                    Text(next.map { "距下一级（\($0 / 1_000)k）" } ?? "已达最高阶")
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Text(progress.formatted(.percent.precision(.fractionLength(0))))
                        .font(.caption.bold().monospacedDigit())
                }
                ProgressView(value: progress)
                    .tint(accent)
                if let next {
                    Text("还差 \(max(0, next - count).formatted()) 次即可升级")
                        .font(.caption2).foregroundStyle(.secondary)
                } else {
                    Text("这颗键已炼成最高钻石级键帽！")
                        .font(.caption2).foregroundStyle(accent)
                }
            }

            Spacer(minLength: 0)
            Divider()
            Text("点击左侧键盘任意按键即可查看该键帽历史累计次数与升级进度。")
                .font(.caption2)
                .foregroundStyle(.secondary)
        }
        .padding(14)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background(Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72),
                    in: RoundedRectangle(cornerRadius: 12))
        .overlay {
            RoundedRectangle(cornerRadius: 12)
                .strokeBorder(Color.primary.opacity(0.08))
                .allowsHitTesting(false)
        }
    }
}

// MARK: - P1-3: Weekly & Monthly Personal Report + Digital Biological Clock

struct BiologicalClockProfile {
    let hourlyPresses: [Int]
    let hourlyActive: [Int]
    let personaTags: [String]
    let summary: String

    static func analyze(days: [DailyActivity]) -> BiologicalClockProfile {
        var presses = Array(repeating: 0, count: 24)
        var active = Array(repeating: 0, count: 24)
        for day in days {
            let hourly = RhythmDay(day.rhythm).hourly
            for hr in 0..<24 {
                presses[hr] += hourly[hr].presses
                active[hr] += hourly[hr].activeMinutes
            }
        }
        let totalPresses = presses.reduce(0, +)
        let peakHour = presses.enumerated().max { $0.element < $1.element }?.offset ?? 10
        let morningPresses = presses[8...11].reduce(0, +)
        let lunchActive = active[12] + active[13]
        let eveningPresses = presses[19...21].reduce(0, +)
        let nightPresses = presses[22...23].reduce(0, +) + presses[0...5].reduce(0, +)

        var tags: [String] = []
        if totalPresses > 0 {
            if lunchActive <= max(5, days.count * 2) && active.reduce(0, +) >= 60 {
                tags.append("规律午休派")
            }
            if Double(morningPresses) / Double(totalPresses) >= 0.35 {
                tags.append("上午火力全开")
            }
            if Double(eveningPresses) / Double(totalPresses) >= 0.14 {
                tags.append("晚间返场战士")
            }
            if Double(nightPresses) / Double(totalPresses) >= 0.08 {
                tags.append("深夜灵感党")
            }
            if tags.isEmpty {
                tags.append(peakHour < 12 ? "晨型节奏" : "午后发力型")
            }
        }
        let summary = totalPresses > 0
            ? "全天最密集输出时段在 \(String(format: "%02d:00–%02d:00", peakHour, (peakHour + 1) % 24))。"
            : "暂无足够分时记录生成生物钟画像。"
        return BiologicalClockProfile(hourlyPresses: presses, hourlyActive: active, personaTags: tags, summary: summary)
    }
}

struct AnnualReportMetrics {
    let year: Int
    let activeDays: Int
    let presses: Int
    let cursorMeters: Double
    let scrollMeters: Double
    let unlockedCount: Int
    let topKeys: [(name: String, count: Int)]
    let monthlyPresses: [Int]

    static func compute(year: Int, days: [String: DailyActivity], today: String,
                        unlockedShortcuts: [Shortcut.ID: String], estimatedMetersPerPoint: Double) -> AnnualReportMetrics {
        let prefix = "\(year)-"
        let entries = days.filter { $0.key.hasPrefix(prefix) && $0.key <= today }
        let activeEntries = entries.filter {
            $0.value.presses > 0 || $0.value.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint) > 0
        }
        let acts = activeEntries.map(\.value)
        let presses = acts.reduce(0) { $0 + $1.presses }
        let cursorMeters = acts.reduce(0.0) { $0 + $1.cursorMeters(estimatedMetersPerPoint: estimatedMetersPerPoint) }
        let scrollMeters = acts.reduce(0.0) { $0 + ($1.scroll?.totalMeters ?? 0) }
        let unlockedCount = unlockedShortcuts.values.filter { $0.hasPrefix(prefix) }.count
        var combinedKeys: [String: Int] = [:]
        var monthly = Array(repeating: 0, count: 12)
        for (day, rec) in entries {
            for (k, v) in rec.keys { combinedKeys[k, default: 0] += v }
            if let month = Int(day.dropFirst(5).prefix(2)), (1...12).contains(month) {
                monthly[month - 1] += rec.presses
            }
        }
        let ranked = combinedKeys.filter { $0.value > 0 && $0.key != KeyboardKey.unknown }
            .sorted { $0.value == $1.value ? $0.key < $1.key : $0.value > $1.value }
            .prefix(5)
            .map { ($0.key, $0.value) }
        return AnnualReportMetrics(year: year, activeDays: activeEntries.count, presses: presses,
                                   cursorMeters: cursorMeters, scrollMeters: scrollMeters,
                                   unlockedCount: unlockedCount, topKeys: ranked, monthlyPresses: monthly)
    }
}

struct PersonalReportView: View {
    private enum Period: String, CaseIterable, Identifiable {
        case week = "周报"
        case month = "月报"
        case year = "年度报告"
        var id: Self { self }
    }

    private struct SummaryData {
        struct DailyEntry: Identifiable {
            let day: String
            let label: String
            let presses: Int
            var id: String { day }
        }

        let title: String
        let recordCount: Int
        let fun: FunMetrics
        let prevPresses: Int
        let totalActiveMin: Int
        let activeRatio: Double?
        let clock: BiologicalClockProfile
        let combinedKeys: [String: Int]
        let busiest: (String, DailyActivity)?
        let lightest: (String, DailyActivity)?
        let newlyUnlocked: [Shortcut]
        let dailyEntries: [DailyEntry]
    }

    @ObservedObject var activity: ActivityStore
    var theme: AppTheme = .ocean
    @State private var period = Period.week
    @State private var offset = 0
    @State private var includeClock = false
    @State private var includePeakDates = false
    @State private var feedback = ""
    @Environment(\.colorScheme) private var colorScheme

    private var periodRange: (title: String, keys: [String], previousKeys: [String]) {
        let todayDate = RankDay.date(activity.today) ?? .now
        let cal = RankDay.calendar
        switch period {
        case .week:
            let current = RhythmDay.week(containing: todayDate, offset: offset)
            let prev = RhythmDay.week(containing: todayDate, offset: offset - 1)
            let title = "\(RankDay.label(current.first ?? activity.today))–\(RankDay.label(current.last ?? activity.today))"
            return (title, current, prev)
        case .month:
            let anchor = cal.date(byAdding: .month, value: offset, to: todayDate) ?? todayDate
            let prevAnchor = cal.date(byAdding: .month, value: offset - 1, to: todayDate) ?? todayDate
            let current = monthKeys(for: anchor)
            let prev = monthKeys(for: prevAnchor)
            let comps = cal.dateComponents([.year, .month], from: anchor)
            let title = "\(comps.year ?? 2026)年\(comps.month ?? 1)月"
            return (title, current, prev)
        case .year:
            let currentYear = cal.component(.year, from: todayDate) + offset
            let current = yearKeys(for: currentYear)
            let prev = yearKeys(for: currentYear - 1)
            return ("\(currentYear)年", current, prev)
        }
    }

    private func monthKeys(for date: Date) -> [String] {
        let cal = RankDay.calendar
        guard let range = cal.range(of: .day, in: .month, for: date),
              let first = cal.date(from: cal.dateComponents([.year, .month], from: date)) else { return [] }
        return range.compactMap { day -> String? in
            cal.date(byAdding: .day, value: day - 1, to: first).map { RankDay.key($0) }
        }
    }

    private func yearKeys(for year: Int) -> [String] {
        let cal = RankDay.calendar
        guard let first = cal.date(from: DateComponents(year: year, month: 1, day: 1)),
              let dayRange = cal.range(of: .day, in: .year, for: first) else { return [] }
        return dayRange.compactMap { dayIndex -> String? in
            cal.date(byAdding: .day, value: dayIndex - 1, to: first).map { RankDay.key($0) }
        }
    }

    private func buildSummary(title: String, rangeKeys: [String], records: [(String, DailyActivity)], prevRecords: [DailyActivity]) -> SummaryData {
        let acts = records.map(\.1)
        let fun = FunMetrics(days: acts, estimatedMetersPerPoint: activity.estimatedMetersPerPoint)
        let prevPresses = prevRecords.reduce(0) { $0 + $1.presses }
        let totalActiveMin = acts.reduce(0) { $0 + ($1.rhythm.map { RhythmDay($0).total.activeMinutes } ?? 0) }
        let totalObsSec = acts.reduce(0.0) { $0 + ($1.observedSeconds ?? 0) }
        let activeRatio = totalObsSec > 60 ? min(1, Double(totalActiveMin * 60) / totalObsSec) : nil
        let clock = BiologicalClockProfile.analyze(days: acts)
        var combinedKeys: [String: Int] = [:]
        for act in acts { for (k, v) in act.keys { combinedKeys[k, default: 0] += v } }
        let busiest = records.max { $0.1.presses < $1.1.presses }
        let lightest = records.filter { $0.1.presses > 0 }.min { $0.1.presses < $1.1.presses }
        let keySet = Set(records.map(\.0))
        let newlyUnlocked = activity.unlockedShortcuts.filter { keySet.contains($0.value) }.compactMap { ShortcutCatalog.lookup($0.key) }

        let dailyEntries: [SummaryData.DailyEntry]
        if period == .year {
            var monthly = Array(repeating: 0, count: 12)
            let yearPrefix = rangeKeys.first.map { String($0.prefix(4)) } ?? String(activity.today.prefix(4))
            for (day, rec) in records {
                if let month = Int(day.dropFirst(5).prefix(2)), (1...12).contains(month) {
                    monthly[month - 1] += rec.presses
                }
            }
            dailyEntries = (1...12).map { m in
                SummaryData.DailyEntry(day: String(format: "%@-%02d-01", yearPrefix, m),
                                       label: "\(m)月",
                                       presses: monthly[m - 1])
            }
        } else {
            let pressesByDay = Dictionary(records.map { ($0.0, $0.1.presses) }, uniquingKeysWith: +)
            let weekdaySymbols = ["日", "一", "二", "三", "四", "五", "六"]
            dailyEntries = rangeKeys.map { day in
                let label: String
                if let date = RankDay.date(day) {
                    if period == .week {
                        let wd = RankDay.calendar.component(.weekday, from: date)
                        label = weekdaySymbols[(wd - 1 + 7) % 7]
                    } else {
                        label = "\(RankDay.calendar.component(.day, from: date))"
                    }
                } else {
                    label = String(day.suffix(2))
                }
                return SummaryData.DailyEntry(day: day, label: label, presses: pressesByDay[day] ?? 0)
            }
        }

        return SummaryData(
            title: title, recordCount: records.count, fun: fun, prevPresses: prevPresses,
            totalActiveMin: totalActiveMin, activeRatio: activeRatio, clock: clock,
            combinedKeys: combinedKeys, busiest: busiest, lightest: lightest, newlyUnlocked: newlyUnlocked,
            dailyEntries: dailyEntries
        )
    }

    var body: some View {
        let range = periodRange
        let records = range.keys.compactMap { key -> (String, DailyActivity)? in
            guard key <= activity.today, let r = activity.days[key] else { return nil }
            return (key, r)
        }
        let prevRecords = range.previousKeys.compactMap { activity.days[$0] }
        let summary = buildSummary(title: range.title, rangeKeys: range.keys, records: records, prevRecords: prevRecords)

        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 12) {
                Picker("周期", selection: $period) {
                    ForEach(Period.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)
                .labelsHidden()
                .frame(width: 220)
                .onChange(of: period) { _ in offset = 0; feedback = "" }

                HStack(spacing: 6) {
                    Button { offset -= 1; feedback = "" } label: { Image(systemName: "chevron.left") }
                        .accessibilityLabel("上一期")
                    Text(range.title).font(.headline.monospacedDigit()).frame(minWidth: 110)
                    Button { offset += 1; feedback = "" } label: { Image(systemName: "chevron.right") }
                        .disabled(offset >= 0)
                        .accessibilityLabel("下一期")
                }

                Spacer()

                Toggle("长图附生物钟", isOn: $includeClock).toggleStyle(.checkbox)
                Toggle("长图附具体日期", isOn: $includePeakDates).toggleStyle(.checkbox)
                if !feedback.isEmpty {
                    Text(feedback).font(.caption).foregroundStyle(.secondary)
                }
                Button("保存长图") {
                    let card = exportCard(summary)
                    guard let png = CardImage.png(card.environment(\.colorScheme, .dark)) else {
                        feedback = "无法生成图片"; return
                    }
                    if let result = CardImage.save(png, filename: "个人\(period.rawValue)-\(range.keys.first ?? activity.today).png") {
                        feedback = result
                    }
                }
                .disabled(records.isEmpty)
                Button("复制长图") {
                    let card = exportCard(summary)
                    guard let png = CardImage.png(card.environment(\.colorScheme, .dark)) else {
                        feedback = "无法生成图片"; return
                    }
                    feedback = CardImage.copy(png)
                }
                .buttonStyle(.borderedProminent)
                .disabled(records.isEmpty)
            }

            ScrollView {
                if records.isEmpty {
                    VStack(spacing: 8) {
                        Image(systemName: "doc.text.magnifyingglass").font(.largeTitle).foregroundStyle(.secondary)
                        Text("该周期暂无本机统计记录").font(.headline)
                        Text("切换上一期或持续记录几天后即可生成个人周报与月报。")
                            .font(.callout).foregroundStyle(.secondary)
                    }
                    .frame(maxWidth: .infinity, minHeight: 320)
                    .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                } else {
                    wideWorkspace(summary)
                }
            }
        }
        .padding(20)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func wideWorkspace(_ summary: SummaryData) -> some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 12) {
                    workspaceKPI("总按键", value: "\(summary.fun.presses.formatted()) 次",
                                 sub: deltaText(current: summary.fun.presses, previous: summary.prevPresses) ?? "\(summary.recordCount) 天有记录",
                                 accent: theme.primary)
                    workspaceKPI("光标里程", value: CursorDistance.formatted(meters: summary.fun.meters),
                                 sub: summary.fun.trackLapsText ?? "物理尺寸换算",
                                 accent: theme.secondary)
                    workspaceKPI("活跃时长", value: "\((Double(summary.totalActiveMin) / 60).formatted(.number.precision(.fractionLength(1)))) 小时",
                                 sub: summary.activeRatio.map { "有效活跃率 \($0.formatted(.percent.precision(.fractionLength(0))))" } ?? "每分钟有输入计入",
                                 accent: theme.tertiary)
                }

                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Label("数字生物钟画像", systemImage: "clock.badge.checkmark").font(.headline)
                        Spacer()
                        HStack(spacing: 6) {
                            ForEach(summary.clock.personaTags, id: \.self) { tag in
                                Text(tag).font(.caption2.weight(.semibold))
                                    .padding(.horizontal, 8).padding(.vertical, 3)
                                    .background(theme.secondary.opacity(0.22), in: Capsule())
                                    .foregroundStyle(theme.secondary)
                            }
                        }
                    }
                    clockBars(summary.clock.hourlyPresses, emptyColor: Color.primary.opacity(0.08))
                    Text(summary.clock.summary).font(.caption).foregroundStyle(.secondary)
                }
                .padding(14)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Label("周期键盘热力图汇总", systemImage: "keyboard").font(.headline)
                        Spacer()
                        Text("累计 \(summary.fun.presses.formatted()) 键").font(.caption.monospacedDigit()).foregroundStyle(.secondary)
                    }
                    KeyboardHeatmapView(keys: summary.combinedKeys, compact: true, showCounts: false, theme: theme)
                }
                .padding(14)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                if period == .year {
                    ContributionCalendarView(
                        days: activity.days,
                        today: activity.today,
                        estimatedMetersPerPoint: activity.estimatedMetersPerPoint,
                        selectedDay: .constant(activity.today),
                        weeksCount: 52,
                        theme: theme
                    )
                    .padding(14)
                    .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                    .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
                }
            }
            .frame(maxWidth: .infinity)

            VStack(alignment: .leading, spacing: 14) {
                VStack(alignment: .leading, spacing: 10) {
                    Label("本期高光与趣味洞察", systemImage: "sparkles").font(.headline)
                    if let busiest = summary.busiest {
                        highlightRow("最拼的一天", value: "\(RankDay.label(busiest.0)) · \(busiest.1.presses.formatted()) 键", icon: "flame.fill", color: theme.highlight)
                    }
                    if let lightest = summary.lightest, lightest.0 != summary.busiest?.0 {
                        highlightRow("最轻松的一天", value: "\(RankDay.label(lightest.0)) · \(lightest.1.presses.formatted()) 键", icon: "leaf.fill", color: theme.secondary)
                    }
                    if let weight = summary.fun.fingerWeightText {
                        highlightRow("累计按压做功", value: weight, icon: "hand.tap.fill", color: theme.primary)
                    }
                    if let scroll = summary.fun.scrollHeightText {
                        highlightRow("滚轮累计换算", value: scroll, icon: "arrow.up.and.down", color: theme.secondary)
                    }
                    if let backspace = summary.fun.backspaceSummary {
                        highlightRow("反悔指数", value: backspace, icon: "arrow.uturn.backward.circle.fill", color: theme.highlight)
                    }
                    if let cp = summary.fun.copyPasteSummary {
                        highlightRow("剪贴板比例", value: cp, icon: "doc.on.doc.fill", color: theme.primary)
                    }
                    if let clicks = summary.fun.clickRatioSummary {
                        highlightRow("鼠标点击比", value: clicks, icon: "computermouse.fill", color: theme.tertiary)
                    }
                }
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                VStack(alignment: .leading, spacing: 10) {
                    Label("本期新点亮快捷键", systemImage: "command").font(.headline)
                    if summary.newlyUnlocked.isEmpty {
                        Text("本期暂无新解锁的快捷键组合，可在「图鉴成就」探索未点亮组合。")
                            .font(.caption).foregroundStyle(.secondary)
                    } else {
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 120), spacing: 6)], spacing: 6) {
                            ForEach(summary.newlyUnlocked.prefix(8)) { sc in
                                HStack(spacing: 4) {
                                    Text(sc.keys).font(.caption2.bold().monospaced())
                                    Text(sc.title).font(.caption2).lineLimit(1)
                                }
                                .padding(.horizontal, 7).padding(.vertical, 4)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(theme.primary.opacity(0.14), in: RoundedRectangle(cornerRadius: 6))
                                .foregroundStyle(theme.primary)
                            }
                        }
                    }
                }
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                dailyTrendCard(summary)

                topKeysCard(summary)
            }
            .frame(width: 320)
        }
    }

    private func dailyTrendCard(_ summary: SummaryData) -> some View {
        let entries = summary.dailyEntries
        let maxPresses = max(1, entries.map(\.presses).max() ?? 0)
        let peakEntry = entries.filter { $0.presses > 0 }.max(by: { $0.presses < $1.presses })
        let dailyAverage = summary.recordCount > 0 ? summary.fun.presses / summary.recordCount : 0

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Label(period == .year ? "年度月度趋势" : "本期每日趋势", systemImage: "chart.bar.fill").font(.headline)
                Spacer()
                if let peak = peakEntry {
                    Text(period == .year ? "峰值 \(peak.label)" : "峰值 \(RankDay.label(peak.day))")
                        .font(.caption.monospacedDigit())
                        .foregroundStyle(theme.primary)
                }
            }

            if entries.isEmpty || summary.fun.presses == 0 {
                Text("暂无每日按键分布记录")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .padding(.vertical, 10)
            } else {
                VStack(spacing: 5) {
                    HStack(alignment: .bottom, spacing: period == .week ? 8 : 2) {
                        ForEach(entries) { entry in
                            let isPeak = entry.day == peakEntry?.day
                            let isToday = entry.day == activity.today
                            let barHeight: CGFloat = entry.presses > 0
                                ? max(5, 58 * CGFloat(entry.presses) / CGFloat(maxPresses))
                                : 4
                            let fillColor: Color = if isPeak {
                                theme.primary
                            } else if isToday {
                                theme.highlight
                            } else if entry.presses > 0 {
                                theme.secondary.opacity(0.75)
                            } else {
                                Color.primary.opacity(0.08)
                            }

                            RoundedRectangle(cornerRadius: period == .week ? 4 : 2)
                                .fill(fillColor)
                                .frame(maxWidth: .infinity)
                                .frame(height: barHeight)
                                .help("\(RankDay.label(entry.day)) · \(entry.presses.formatted()) 键")
                        }
                    }
                    .frame(height: 60, alignment: .bottom)

                    if period == .week || period == .year {
                        HStack(spacing: period == .week ? 8 : 3) {
                            ForEach(entries) { entry in
                                let emphasized = entry.day == peakEntry?.day || entry.day == activity.today
                                Text(entry.label)
                                    .font(.caption2.monospacedDigit())
                                    .fontWeight(emphasized ? .semibold : .regular)
                                    .foregroundStyle(entry.day == peakEntry?.day ? theme.primary : .secondary)
                                    .frame(maxWidth: .infinity)
                            }
                        }
                    } else {
                        HStack {
                            Text("1日")
                            Spacer()
                            Text("15日")
                            Spacer()
                            Text("\(entries.count)日")
                        }
                        .font(.caption2.monospacedDigit())
                        .foregroundStyle(.secondary)
                    }
                }

                Text("记录 \(summary.recordCount) 天 · 日均 \(dailyAverage.formatted()) 键")
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(.secondary)
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private func topKeysCard(_ summary: SummaryData) -> some View {
        let topKeys = summary.combinedKeys
            .filter { $0.value > 0 }
            .sorted {
                if $0.value != $1.value { return $0.value > $1.value }
                return $0.key < $1.key
            }
            .prefix(5)
        let maximum = max(1, topKeys.first?.value ?? 1)
        let total = max(1, summary.fun.presses)

        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Label("本期常用键 Top 5", systemImage: "keyboard").font(.headline)
                Spacer()
                if summary.fun.presses > 0 {
                    Text("\(summary.fun.presses.formatted()) 键")
                        .font(.caption.monospacedDigit())
                        .foregroundStyle(.secondary)
                }
            }

            if topKeys.isEmpty {
                Text("本期暂无按键分布统计")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else {
                VStack(spacing: 6) {
                    ForEach(Array(topKeys.enumerated()), id: \.element.key) { index, item in
                        let share = (Double(item.value) / Double(total)).formatted(.percent.precision(.fractionLength(1)))
                        let fraction = CGFloat(item.value) / CGFloat(maximum)
                        HStack(spacing: 8) {
                            Text("\(index + 1)")
                                .font(.caption2.bold().monospacedDigit())
                                .foregroundStyle(index == 0 ? .white : .secondary)
                                .frame(width: 18, height: 18)
                                .background(index == 0 ? theme.primary : Color.primary.opacity(0.08), in: Circle())

                            Text(item.key)
                                .font(.caption.weight(index == 0 ? .semibold : .regular))
                                .lineLimit(1)
                                .minimumScaleFactor(0.75)
                                .padding(.horizontal, 5)
                                .padding(.vertical, 2)
                                .background(Color.primary.opacity(0.07), in: RoundedRectangle(cornerRadius: 4))
                                .frame(width: 58, alignment: .leading)

                            GeometryReader { proxy in
                                ZStack(alignment: .leading) {
                                    Capsule().fill(theme.primary.opacity(0.14))
                                    Capsule()
                                        .fill(index == 0 ? theme.primary : theme.secondary.opacity(0.75))
                                        .frame(width: proxy.size.width * fraction)
                                }
                            }
                            .frame(height: 5)

                            Text("\(item.value.formatted()) · \(share)")
                                .font(.caption2.monospacedDigit())
                                .foregroundStyle(.secondary)
                                .fixedSize()
                        }
                    }
                }
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private func workspaceKPI(_ title: String, value: String, sub: String, accent: Color) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.caption).foregroundStyle(.secondary)
            Text(value).font(.title3.bold().monospacedDigit()).lineLimit(1).minimumScaleFactor(0.7)
            Text(sub).font(.caption2).foregroundStyle(.secondary).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(theme.cardGradient(accent: accent, colorScheme: colorScheme), in: RoundedRectangle(cornerRadius: 11))
        .overlay {
            RoundedRectangle(cornerRadius: 11)
                .strokeBorder(accent.opacity(colorScheme == .dark ? 0.25 : 0.18))
                .allowsHitTesting(false)
        }
    }

    private func highlightRow(_ title: String, value: String, icon: String, color: Color) -> some View {
        HStack(spacing: 8) {
            Image(systemName: icon).font(.caption).foregroundStyle(color).frame(width: 16)
            Text(title).font(.caption).foregroundStyle(.secondary)
            Spacer(minLength: 4)
            Text(value).font(.caption.weight(.medium).monospacedDigit()).multilineTextAlignment(.trailing)
        }
        .padding(8)
        .background(Color.primary.opacity(0.045), in: RoundedRectangle(cornerRadius: 8))
    }

    private var cardSurface: Color {
        Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72)
    }

    private func exportCard(_ summary: SummaryData) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 3) {
                    Text("键鼠趣味榜 · 个人\(period.rawValue)").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                    Text(summary.title).font(.title2.bold())
                }
                Spacer()
                Text("\(summary.recordCount) 天有记录").font(.caption).padding(.horizontal, 9).padding(.vertical, 4)
                    .background(.white.opacity(0.12), in: Capsule())
            }

            HStack(spacing: 10) {
                statBox("总按键", value: "\(summary.fun.presses.formatted()) 次",
                        delta: deltaText(current: summary.fun.presses, previous: summary.prevPresses))
                statBox("光标里程", value: CursorDistance.formatted(meters: summary.fun.meters),
                        delta: summary.fun.trackLapsText)
                statBox("活跃时长", value: "\((Double(summary.totalActiveMin) / 60).formatted(.number.precision(.fractionLength(1)))) 小时",
                        delta: summary.activeRatio.map { "有效活跃 \($0.formatted(.percent.precision(.fractionLength(0))))" })
            }

            if let weight = summary.fun.fingerWeightText {
                Label(weight, systemImage: "hand.tap").font(.caption).foregroundStyle(.secondary)
            }
            if let scroll = summary.fun.scrollHeightText {
                Label(scroll, systemImage: "arrow.up.and.down").font(.caption).foregroundStyle(.secondary)
            }

            if includeClock {
                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        Label("数字生物钟", systemImage: "clock.badge.checkmark").font(.subheadline.weight(.semibold))
                        Spacer()
                        HStack(spacing: 5) {
                            ForEach(summary.clock.personaTags, id: \.self) { tag in
                                Text(tag).font(.caption2.weight(.semibold))
                                    .padding(.horizontal, 7).padding(.vertical, 3)
                                    .background(theme.secondary.opacity(0.28), in: Capsule())
                            }
                        }
                    }
                    clockBars(summary.clock.hourlyPresses, emptyColor: Color.white.opacity(0.10))
                    Text(summary.clock.summary).font(.caption).foregroundStyle(.secondary)
                }
                .padding(11)
                .background(.white.opacity(0.06), in: RoundedRectangle(cornerRadius: 9))
            }

            VStack(alignment: .leading, spacing: 6) {
                Text("周期键盘热力图").font(.subheadline.weight(.semibold))
                KeyboardHeatmapView(keys: summary.combinedKeys, compact: true, showCounts: false, theme: theme)
            }
            .padding(11)
            .background(.white.opacity(0.06), in: RoundedRectangle(cornerRadius: 9))

            VStack(alignment: .leading, spacing: 5) {
                if includePeakDates, let busiest = summary.busiest {
                    Text("最拼的一天：\(RankDay.label(busiest.0)) · \(busiest.1.presses.formatted()) 次按键")
                }
                if includePeakDates, let lightest = summary.lightest, lightest.0 != summary.busiest?.0 {
                    Text("最轻松的一天：\(RankDay.label(lightest.0)) · \(lightest.1.presses.formatted()) 次按键")
                }
                if let backspace = summary.fun.backspaceSummary { Text(backspace) }
                if let cp = summary.fun.copyPasteSummary { Text(cp) }
                if !summary.newlyUnlocked.isEmpty {
                    Text("本期新点亮快捷键：\(summary.newlyUnlocked.prefix(4).map(\.keys).joined(separator: "、"))")
                }
            }
            .font(.caption.monospacedDigit())
            .foregroundStyle(.secondary)
        }
        .padding(18)
        .frame(width: 500, alignment: .leading)
        .background(theme.darkCardBackground, in: RoundedRectangle(cornerRadius: 12))
        .environment(\.colorScheme, .dark)
    }

    private func statBox(_ title: String, value: String, delta: String?) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(title).font(.caption).foregroundStyle(.secondary)
            Text(value).font(.headline.monospacedDigit()).lineLimit(1).minimumScaleFactor(0.7)
            Text(delta ?? " ").font(.caption2).foregroundStyle(.secondary).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(.white.opacity(0.07), in: RoundedRectangle(cornerRadius: 8))
    }

    private func deltaText(current: Int, previous: Int) -> String? {
        guard previous > 0 else { return nil }
        let ratio = Double(current - previous) / Double(previous)
        let sign = ratio >= 0 ? "+" : ""
        return "环比 \(sign)\(ratio.formatted(.percent.precision(.fractionLength(0))))"
    }

    private func clockBars(_ hourly: [Int], emptyColor: Color) -> some View {
        let peak = max(1, hourly.max() ?? 1)
        let peakHour = hourly.enumerated().max { $0.element < $1.element }?.offset
        return VStack(spacing: 4) {
            HStack(alignment: .bottom, spacing: 3) {
                ForEach(0..<24, id: \.self) { hr in
                    let h = max(3, CGFloat(hourly[hr]) / CGFloat(peak) * 48)
                    let fill: Color = hourly[hr] == 0 ? emptyColor
                        : (hr == peakHour ? theme.primary : theme.secondary.opacity(0.85))
                    RoundedRectangle(cornerRadius: 2)
                        .fill(fill)
                        .frame(maxWidth: .infinity)
                        .frame(height: h)
                }
            }
            .frame(height: 50, alignment: .bottom)
            HStack {
                Text("00:00"); Spacer(); Text("06:00"); Spacer(); Text("12:00"); Spacer(); Text("18:00"); Spacer(); Text("24:00")
            }
            .font(.caption2.monospacedDigit()).foregroundStyle(.secondary)
        }
    }
}

// MARK: - P1-5: Optional Health & Late-Night Reminder Controller

@MainActor
final class HealthReminderController: ObservableObject {
    @Published var restReminderEnabled = UserDefaults.standard.bool(forKey: "healthRestEnabled") {
        didSet {
            UserDefaults.standard.set(restReminderEnabled, forKey: "healthRestEnabled")
            if restReminderEnabled { requestNotificationPermission() }
        }
    }
    @Published var restThresholdMinutes = max(30, UserDefaults.standard.integer(forKey: "healthRestMinutes") == 0
                                              ? 60 : UserDefaults.standard.integer(forKey: "healthRestMinutes")) {
        didSet { UserDefaults.standard.set(restThresholdMinutes, forKey: "healthRestMinutes") }
    }
    @Published var lateNightEnabled = UserDefaults.standard.bool(forKey: "healthLateNightEnabled") {
        didSet {
            UserDefaults.standard.set(lateNightEnabled, forKey: "healthLateNightEnabled")
            if lateNightEnabled { requestNotificationPermission() }
        }
    }
    @Published var lateNightHour = UserDefaults.standard.object(forKey: "healthLateNightHour") as? Int ?? 22 {
        didSet { UserDefaults.standard.set(lateNightHour, forKey: "healthLateNightHour") }
    }
    @Published private(set) var activeBanner: String?

    private var lastActiveMinuteStamp: Int?
    private var continuousMinutes = 0
    private var lastRestNotifiedAt: Date?
    private var lastLateNightDay: String?

    func resetStreak() {
        continuousMinutes = 0
        lastActiveMinuteStamp = nil
    }

    func dismissBanner() {
        activeBanner = nil
    }

    func recordActivity(at now: Date, day: String) {
        let stamp = RhythmDay.minuteStamp(now)
        if let last = lastActiveMinuteStamp {
            if stamp == last { return }
            if stamp - last <= 2 {
                continuousMinutes += (stamp - last)
            } else {
                continuousMinutes = 1
            }
        } else {
            continuousMinutes = 1
        }
        lastActiveMinuteStamp = stamp

        if restReminderEnabled, continuousMinutes >= restThresholdMinutes {
            let cooldownPassed = lastRestNotifiedAt.map { now.timeIntervalSince($0) >= Double(restThresholdMinutes * 60) } ?? true
            if cooldownPassed {
                lastRestNotifiedAt = now
                continuousMinutes = 0
                let message = "已连续输入约 \(restThresholdMinutes) 分钟，建议起身活动下手腕。"
                activeBanner = message
                sendNotification(title: "护手轻提醒", body: message)
            }
        }

        if lateNightEnabled, lastLateNightDay != day {
            let hour = RankDay.calendar.component(.hour, from: now)
            if hour >= lateNightHour || hour < 5 {
                lastLateNightDay = day
                let message = "夜深了，记得早点收工休息。"
                activeBanner = message
                sendNotification(title: "晚间收工提醒", body: message)
            }
        }
    }

    private func requestNotificationPermission() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
    }

    private func sendNotification(title: String, body: String) {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        let request = UNNotificationRequest(identifier: "kmr.health.\(UUID().uuidString)", content: content, trigger: nil)
        UNUserNotificationCenter.current().add(request)
    }
}

import SwiftUI

struct PracticeBook: Codable {
    var version = 1
    var platform = "macos"
    var favorites: Set<String> = []
    var weeks: [String: [String: Int]] = [:]
    static let key = "practice.macos.v1"
    static func load() -> Self {
        guard let data = UserDefaults.standard.data(forKey: key),
            let value = try? JSONDecoder().decode(Self.self, from: data), value.version == 1,
            value.platform == "macos"
        else { return Self() }
        return value
    }
    func save() {
        var copy = self
        for old in weeks.keys.sorted().dropLast(12) { copy.weeks.removeValue(forKey: old) }
        if let data = try? JSONEncoder().encode(copy) { UserDefaults.standard.set(data, forKey: Self.key) }
    }
    static func resetHistory(today: String) {
        var book = load()
        let monday = RhythmDay.week(containing: RankDay.date(today) ?? .now)[0]
        book.weeks = [monday: book.weeks[monday] ?? [:]]
        book.save()
        UserDefaults.standard.removeObject(forKey: "records.read.v1")
    }

    static func progress(_ id: String, days: [String: DailyActivity], week: [String]) -> (Int, Int) {
        let counts = week.compactMap { days[$0]?.shortcuts[id] }.filter { $0 > 0 }
        return (counts.count, counts.reduce(0, +))
    }
}

struct PracticeView: View {
    @ObservedObject var store: ActivityStore
    @State private var book = PracticeBook.load()
    @State private var search = ""
    @State private var clearing = false
    var body: some View {
        let today = RankDay.date(store.today) ?? .now
        let week = RhythmDay.week(containing: today)
        let last = RhythmDay.week(containing: today, offset: -1)
        let earlier = RhythmDay.week(containing: today, offset: -2)
        let days = store.localPersonalDays().filter { $0.key <= store.today }
        let plan = book.weeks[week[0]] ?? [:]
        let previous = book.weeks[last[0]] ?? [:]
        let canEdit = store.countsShortcuts
        let met = { (id: String, dates: [String]) -> Bool in
            guard let goal = book.weeks[dates[0]]?[id] else { return false }
            return PracticeBook.progress(id, days: days, week: dates).0 >= goal
        }
        VStack(alignment: .leading, spacing: 14) {
            Text(L10n.t("本机 · 包含本周已记录的天数", "Local · Includes earlier days this week") + "  \(week[0]) – \(week[6])")
            if !canEdit || store.status != .active {
                Text(L10n.t("已停止新增进度。可在设置中检查统计授权和快捷键开关。", "Progress paused. Check tracking and shortcut settings."))
                    .foregroundStyle(.orange)
            }
            if !previous.isEmpty {
                HStack {
                    Text(L10n.t("上周完成", "Last week") + " \(previous.keys.filter { met($0,last) }.count)/\(previous.count)")
                    if book.weeks[week[0]] == nil {
                        Button(L10n.t("沿用上周", "Reuse plan")) {
                            book.weeks[week[0]] = previous.filter { ShortcutCatalog.lookup($0.key) != nil }
                            book.save()
                        }.disabled(!canEdit)
                    }
                }
            }
            Text(L10n.t("本周计划", "Weekly plan") + " · \(plan.count)/3").font(.headline)
            ForEach(plan.keys.sorted(), id: \.self) { id in
                let item = ShortcutCatalog.lookup(id)
                let goal = plan[id] ?? 5
                let progress = PracticeBook.progress(id, days: days, week: week)
                HStack {
                    VStack(alignment: .leading) {
                        Text((item?.keys ?? "—") + "  " + (item?.title ?? L10n.t("历史项目", "Legacy shortcut"))).bold()
                        Text(
                            "\(progress.0) / \(goal) " + L10n.t("天", "days") + " · \(progress.1) " + L10n.t("次", "uses")
                                + " · \(min(100,100*progress.0/max(goal,1)))%")
                        ProgressView(value: Double(min(progress.0, goal)), total: Double(max(1, goal)))
                    }
                    if progress.0 >= goal { Text(L10n.t("本周完成", "Goal met")).foregroundStyle(.green) }
                    if met(id, last) && met(id, earlier) { Text(L10n.t("已掌握", "Mastered")).bold() }
                    Stepper(
                        "\(goal) " + L10n.t("天", "days"),
                        value: Binding(
                            get: { goal },
                            set: {
                                book.weeks[week[0]]?[id] = $0
                                book.save()
                            }), in: 1...7
                    ).fixedSize().disabled(!canEdit)
                    Button(L10n.t("移出", "Remove")) {
                        book.weeks[week[0]]?[id] = nil
                        book.save()
                    }.disabled(!canEdit)
                }.padding(12).background(.quaternary, in: RoundedRectangle(cornerRadius: 12))
            }
            if plan.isEmpty { Text(L10n.t("从图鉴选择最多三项，移出后保留使用记录。", "Choose up to three shortcuts. Removal keeps history.")) }
            if plan.count == 3 {
                Text(L10n.t("已选满 3 项，移出后可更换。", "Remove a shortcut to free up a slot.")).foregroundStyle(.secondary)
            }
            Divider()
            HStack {
                TextField(L10n.t("搜索图鉴", "Search shortcuts"), text: $search)
                Button(L10n.t("清空收藏", "Clear favorites"), role: .destructive) { clearing = true }.disabled(
                    book.favorites.isEmpty)
            }
            LazyVStack {
                ForEach(
                    ShortcutCatalog.allShortcuts.filter {
                        search.isEmpty || ($0.title + $0.keys).localizedCaseInsensitiveContains(search)
                    }
                    .sorted { book.favorites.contains($0.id) && !book.favorites.contains($1.id) }
                ) { item in
                    HStack {
                        Button {
                            if !book.favorites.insert(item.id).inserted { book.favorites.remove(item.id) }
                            book.save()
                        } label: {
                            Image(systemName: book.favorites.contains(item.id) ? "star.fill" : "star")
                        }.accessibilityLabel(L10n.t("收藏", "Favorite") + " " + item.title)
                        Text(item.title)
                        Spacer()
                        Text(item.keys).monospaced()
                        Button(plan[item.id] == nil ? L10n.t("加入本周", "Add to plan") : L10n.t("已加入", "Added")) {
                            book.weeks[week[0], default: [:]][item.id] = 5
                            book.save()
                        }.disabled(!canEdit || plan.count >= 3 || plan[item.id] != nil)
                    }.padding(.vertical, 4)
                }
            }
        }.alert(L10n.t("清空收藏？练习进度将保留。", "Clear favorites? Progress will be kept."), isPresented: $clearing) {
            Button(L10n.t("取消", "Cancel"), role: .cancel) {}
            Button(L10n.t("清空", "Clear"), role: .destructive) {
                book.favorites.removeAll()
                book.save()
            }
        }
    }
}

// This is the only model handed to the image renderer. Every detail starts unchecked.
enum GrowthIllustration {
    case profile, record, wear, year
    case devices(Double)
}

struct GrowthCard: Identifiable {
    let id = UUID()
    let title: String
    let summary: String
    var illustration: GrowthIllustration = .record
    var scores: [Int?] = []
    var details: [(String, String)] = []
    func poster(_ allowed: Set<Int>, theme: AppTheme) -> some View {
        GrowthPoster(
            title: title, summary: summary, illustration: illustration, scores: scores, lines: selected(allowed),
            theme: theme)
    }
    func selected(_ allowed: Set<Int>) -> [String] {
        details.indices.filter { allowed.contains($0) }.map { details[$0].1 }
    }
}

struct GrowthShareView: View {
    let card: GrowthCard
    let theme: AppTheme
    @Environment(\.dismiss) var dismiss
    @State private var allowed = Set<Int>()
    @State private var notice = ""
    var body: some View {
        let image = card.poster(allowed, theme: theme)
        HStack(spacing: 22) {
            image.shadow(radius: 4)
            VStack(alignment: .leading, spacing: 14) {
                Text(L10n.t("可选分享字段", "Optional details")).font(.headline)
                ForEach(card.details.indices, id: \.self) { i in
                    Toggle(
                        card.details[i].0,
                        isOn: Binding(
                            get: { allowed.contains(i) },
                            set: { enabled in
                                if enabled { allowed.insert(i) } else { allowed.remove(i) }
                            }))
                }
                Text(L10n.t("仅保存在本机 · 1080 × 1440", "Local PNG · 1080 × 1440")).foregroundStyle(.secondary)
                Button(L10n.t("保存 3× PNG", "Save 3× PNG")) {
                    if let bytes = CardImage.png(image) {
                        notice = CardImage.save(bytes, filename: "KeyMouseRank.png") ?? ""
                    } else {
                        notice = L10n.t("生成失败", "Export failed")
                    }
                }.buttonStyle(.borderedProminent)
                Button(L10n.t("关闭", "Close")) { dismiss() }.keyboardShortcut(.cancelAction)
                Text(notice)
            }.frame(width: 220)
        }.padding(24)
    }
}

private struct GrowthPoster: View {
    let title: String, summary: String
    let illustration: GrowthIllustration
    let scores: [Int?], lines: [String], theme: AppTheme

    @ViewBuilder var art: some View {
        switch illustration {
        case .profile: ProfileRadar(scores: scores, previous: [], color: theme.primary)
        case .devices(let share):
            HStack(spacing: 18) {
                ForEach([0, 1], id: \.self) { i in
                    ZStack {
                        Circle().stroke(.gray.opacity(0.12), lineWidth: 10)
                        Circle().trim(from: 0, to: i == 0 ? share : 1 - share)
                            .stroke(
                                i == 0 ? theme.primary : theme.secondary, style: StrokeStyle(lineWidth: 10, lineCap: .round)
                            )
                            .rotationEffect(.degrees(-90))
                        Text(i == 0 ? "A" : "B").font(.largeTitle.bold())
                    }.frame(width: 94, height: 94)
                }
            }
        case .record, .year, .wear:
            ZStack {
                Circle().fill(theme.primary.opacity(0.08))
                Circle().stroke(theme.primary.opacity(0.35), style: StrokeStyle(lineWidth: 2, dash: [2, 5])).padding(8)
                Image(systemName: icon).font(.system(size: 54, weight: .medium))
                    .symbolRenderingMode(.hierarchical).foregroundStyle(theme.primary)
            }.padding(6)
        }
    }

    var icon: String {
        switch illustration {
        case .year: return "calendar"
        case .wear: return "keyboard"
        default: return "trophy.fill"
        }
    }
    var body: some View {
        VStack(spacing: 14) {
            HStack {
                Image(systemName: "keyboard").foregroundStyle(theme.primary)
                Text("KeyMouseRank").bold().foregroundStyle(theme.primary)
            }
            Spacer()
            Text(title).font(.title.bold()).lineLimit(2).minimumScaleFactor(0.65)
            Text(summary).font(.headline)
            art.frame(height: 156)
            ForEach(lines.indices, id: \.self) { i in Text(lines[i]).font(.callout).lineLimit(2).minimumScaleFactor(0.65) }
            Spacer()
            HStack {
                ForEach([theme.primary, theme.secondary, theme.highlight], id: \.self) { color in
                    Capsule().fill(color).frame(width: 20, height: 4)
                }
            }
        }.multilineTextAlignment(.center).padding(22).frame(width: 360, height: 480)
            .background(.white).foregroundStyle(Color.black).environment(\.colorScheme, .light)
    }
}

struct ProfileRadar: View {
    let scores: [Int?], previous: [Int?], color: Color
    var body: some View {
        Canvas { ctx, size in
            func vertex(_ i: Int, _ value: Int) -> CGPoint {
                let a = Double(i) * .pi * 0.4
                let r = min(size.width, size.height) * 0.37 * Double(value) / 100
                return CGPoint(x: size.width / 2 + sin(a) * r, y: size.height / 2 - cos(a) * r)
            }
            func draw(_ values: [Int?], _ tint: Color, _ dashed: Bool = false) {
                guard values.count == 5 else { return }
                var path = Path()
                for i in 0..<5 {
                    let j = (i + 1) % 5
                    guard let v = values[i] else { continue }
                    let p = vertex(i, v)
                    ctx.fill(Path(ellipseIn: CGRect(x: p.x - 2, y: p.y - 2, width: 4, height: 4)), with: .color(tint))
                    if let next = values[j] {
                        path.move(to: p)
                        path.addLine(to: vertex(j, next))
                    }
                }
                if !values.contains(nil) {
                    var fill = Path()
                    for i in 0..<5 {
                        let p = vertex(i, values[i]!)
                        if i == 0 { fill.move(to: p) } else { fill.addLine(to: p) }
                    }
                    fill.closeSubpath()
                    ctx.fill(fill, with: .color(tint.opacity(0.09)))
                }
                ctx.stroke(path, with: .color(tint), style: StrokeStyle(lineWidth: 1.7, dash: dashed ? [4, 3] : []))
            }
            for radius in stride(from: 20, through: 100, by: 20) {
                draw(Array(repeating: radius, count: 5), .gray.opacity(0.18))
            }
            draw(previous, .secondary, true)
            draw(scores, color)
            for i in 0..<5 {
                ctx.draw(Text(["K", "P", "S", "R", "D"][i]).font(.caption.bold()), at: vertex(i, 121))
            }
        }
    }
}

struct RestorePreview: View {
    @ObservedObject var store: ActivityStore
    let backup: LocalHistoryBackup
    let submit: (BackupImportMode) -> Void
    @Environment(\.dismiss) var dismiss
    @State private var mode = BackupImportMode.merge
    @State private var confirm = false
    var body: some View {
        let count = store.restoreSummary(backup, mode: mode)
        VStack(alignment: .leading, spacing: 16) {
            Text(L10n.t("预览恢复", "Restore preview")).font(.title2.bold())
            Text("Backup v\(backup.version) · " + (backup.deviceLabel ?? L10n.t("历史备份", "History backup")))
            Text((backup.days.keys.min() ?? "—") + " – " + (backup.days.keys.max() ?? "—"))
            Picker(L10n.t("导入方式", "Method"), selection: $mode) {
                Text(L10n.t("本机合并", "Merge locally")).tag(BackupImportMode.merge)
                Text(L10n.t("覆盖本机", "Replace")).tag(BackupImportMode.replace)
                if backup.deviceId != store.deviceID {
                    Text(L10n.t("其他设备合账", "External device")).tag(BackupImportMode.externalDevice)
                }
            }.pickerStyle(.segmented)
            Text(
                L10n.t(
                    "新增 \(count.added) · 替换 \(count.replaced) · 冲突 \(count.conflicts) · 跳过 \(count.skipped)",
                    "New \(count.added) · Replace \(count.replaced) · Conflicts \(count.conflicts) · Skip \(count.skipped)"))
            Text(
                mode == .replace
                    ? L10n.t(
                        "将移除备份以外的本机日期。先建立可读回滚副本。", "Removes days outside the backup after creating a verified rollback copy."
                    )
                    : mode == .merge
                        ? L10n.t("同日无法确认完整性的记录保留本机版本。", "Local versions retained for conflicting days.")
                        : L10n.t("整份替换该外部设备快照，不计入本机。", "Replaces the external snapshot only."))
            Text(L10n.t("不会变更好友榜身份、授权或累计。", "Group identity, permissions and scores stay unchanged.")).foregroundStyle(
                .secondary)
            HStack {
                Spacer()
                Button(L10n.t("取消", "Cancel")) { dismiss() }.keyboardShortcut(.cancelAction)
                Button(L10n.t("导入", "Import")) {
                    if mode == .replace {
                        confirm = true
                    } else {
                        submit(mode)
                        dismiss()
                    }
                }.buttonStyle(.borderedProminent)
            }
        }.padding(22).frame(width: 510)
            .alert(L10n.t("确认覆盖本机历史？", "Replace all local history?"), isPresented: $confirm) {
                Button(L10n.t("取消", "Cancel"), role: .cancel) {}
                Button(L10n.t("覆盖", "Replace"), role: .destructive) {
                    submit(.replace)
                    dismiss()
                }
            }
    }
}

struct InputCheck: View {
    @ObservedObject var store: ActivityStore
    let open: () -> Void
    @State private var baseline: (Int, Double)?
    var body: some View {
        let current = store.localToday
        let days = store.localPersonalDays().filter { $0.value.hasRecordedInput }
        VStack(alignment: .leading, spacing: 8) {
            Text(L10n.t("本机计数自检", "Local counter check")).bold()
            if let (keys, distance) = baseline, store.status == .active {
                let pressed = current.presses - keys
                let moved = max(0, current.cursorMeters(estimatedMetersPerPoint: store.estimatedMetersPerPoint) - distance)
                Text(
                    pressed > 0 || moved > 0
                        ? L10n.t("已收到本机输入", "Local input received") : L10n.t("请按键或移动鼠标", "Press a key or move your mouse"))
                Text(
                    "+\(max(0,pressed)) " + L10n.t("键", "keys")
                        + "  ·  +\(moved.formatted(.number.precision(.fractionLength(2)))) m")
            }
            HStack {
                Button(baseline == nil ? L10n.t("开始自检", "Start check") : L10n.t("结束自检", "End check")) {
                    baseline =
                        baseline == nil
                        ? (current.presses, current.cursorMeters(estimatedMetersPerPoint: store.estimatedMetersPerPoint))
                        : nil
                }.disabled(store.status != .active)
                if days.count >= 3 { Button(L10n.t("查看最近 7 天", "Last 7 days"), action: open) }
            }
            if days.count >= 3 {
                let caps = Set(days.values.flatMap { $0.keys.filter { $0.value > 0 }.keys })
                Text(
                    L10n.t(
                        "已有 \(days.count) 个记录日，点亮 \(caps.count) 个键帽。",
                        "\(days.count) recorded days and \(caps.count) keycaps.")
                ).font(.caption)
            }
        }.onChange(of: store.historyRevision) { _ in baseline = nil }
            .onChange(of: store.status) { _ in baseline = nil }
    }
}

// Onboarding uses only the local date index. Received input is verified separately by InputCheck.
struct FirstWeekNotice: View {
    @ObservedObject var store: ActivityStore
    let open: (Int) -> Void
    @AppStorage("firstWeek.seen.v1") private var seen = 0
    @AppStorage("firstWeek.later.v1") private var later = ""

    var body: some View {
        if seen < 7 && later != store.today {
            let local = store.localPersonalDays().filter { $0.key <= store.today && $0.value.hasRecordedInput }
            let first = local.keys.min()
            let week = first.map { HistoryTimeline.shift($0, by: 7) <= store.today } ?? false
            let step = week ? 7 : local.count >= 3 ? 3 : 1
            if step > seen {
                VStack(alignment: .leading, spacing: 8) {
                    if step == 1 {
                        Text(L10n.t("只统计本机汇总，可在菜单栏暂停。", "Local totals only. Pause from the menu bar."))
                        InputCheck(store: store) { open(7) }
                    } else {
                        let dates = InsightPeriod.recent(7, today: store.today)
                        let usable = dates.compactMap { local[$0] }.filter {
                            InsightDay([$0], factor: store.estimatedMetersPerPoint).comparable
                        }.count
                        let caps = Set(local.values.flatMap { $0.keys.filter { $0.value > 0 }.keys })
                        Text(
                            L10n.t(
                                "已有 \(local.count) 个记录日，点亮 \(caps.count) 个键帽。",
                                "\(local.count) recorded days · \(caps.count) keycaps.")
                        ).bold()
                        if step == 7 {
                            Text(
                                usable >= 5
                                    ? L10n.t("最近 7 天的个人档案已生成。", "Your 7-day profile is ready.")
                                    : L10n.t(
                                        "最近 7 天还需 \(5-usable) 个可比日才能形成档案。",
                                        "The last 7 days need \(5-usable) more comparable days for a profile."))
                        }
                    }
                    HStack {
                        if step >= 3 {
                            Button(L10n.t("查看最近 7 天", "Last 7 days")) {
                                seen = step
                                open(7)
                            }
                        }
                        Button(L10n.t("今天暂时关闭", "Hide today")) { later = store.today }
                        Button(L10n.t("知道了", "Dismiss")) { seen = step }
                    }.buttonStyle(.link)
                }.padding(12).frame(maxWidth: .infinity, alignment: .leading)
                    .background(.quaternary, in: RoundedRectangle(cornerRadius: 10))
            }
        }
    }
}

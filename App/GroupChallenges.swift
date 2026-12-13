import AppKit
import SwiftUI

extension GroupChallenge {
    private var needsTeammate: Bool { !marathonComplete && contributors == 1 }
    private var needsLastKeycap: Bool { keys.count == 5 }

    var invitationPrompt: String? {
        if needsTeammate && (meters >= 1_000 || !needsLastKeycap) {
            return "还差一位接力队友，来接一段"
        }
        if needsLastKeycap { return "还差一种键帽，看看你的常用键能不能补齐" }
        if !marathonComplete {
            return contributors == 0 ? "加入小组，走出第一段接力里程" : "加入小组，一起跑完 1 公里"
        }
        if keys.count < 6 { return "加入小组，用你的常用键帮大家收集键帽" }
        return nil
    }

    var nextMarathonGoal: Double {
        if meters < 1_000 { return 1_000 }
        if meters < 2_000 { return 2_000 }
        if meters < 5_000 { return 5_000 }
        return 10_000
    }

    var marathonTierLabel: String? {
        guard contributors >= 2 else { return nil }
        if meters >= 10_000 { return "黄金 10 km" }
        if meters >= 5_000 { return "白银 5 km" }
        if meters >= 2_000 { return "青铜 2 km" }
        if meters >= 1_000 { return "基础 1 km" }
        return nil
    }

    func contributionPrompt(qualifyingKey: String?, qualifyingAltKey: String? = nil) -> String? {
        if needsTeammate, let ownMeters, ownMeters == 0, meters >= 1_000 {
            return "同步你的第一段里程，成为第二位贡献者。"
        }
        if keys.count < 6 {
            if let qualifyingKey, !keys.contains(qualifyingKey) {
                return "你的「\(qualifyingKey)」有望补上第 \(keys.count + 1) 颗键帽，零点结算。"
            }
            if let qualifyingAltKey, !keys.contains(qualifyingAltKey) {
                return "你的备选键「\(qualifyingAltKey)」有望替补为第 \(keys.count + 1) 颗键帽，零点结算。"
            }
        }
        if needsTeammate, let ownMeters {
            return ownMeters > 0 ? "你已贡献接力里程，还需要一位队友。"
                : "移动光标并同步，成为小组第二位接力队友。"
        }
        if !marathonComplete { return "移动光标并同步，把你的里程计入小组接力。" }
        if meters < 10_000 {
            let next = Int(nextMarathonGoal)
            return "已达成基础完赛，继续冲刺 \(next.formatted()) 米进阶奖章。"
        }
        if keys.count < 6 { return "当天的常用键达到收集条件后，有机会为小组补一颗键帽。" }
        return nil
    }
}

struct GroupChallengeCards: View {
    let challenge: GroupChallenge
    let qualifyingKey: String?
    var qualifyingAltKey: String? = nil
    let personalAward: PersonalMarathonAward?
    var theme: AppTheme = .ocean

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text(L10n.t("本周键帽收集", "Keycap Collector")).font(.headline)
                    Spacer()
                    Text("\(challenge.keys.count) / 6").monospacedDigit().foregroundStyle(.secondary)
                }
                Text(challenge.weekLabel).font(.caption).foregroundStyle(.secondary)
                ChallengeKeycaps(keys: challenge.keys)
                if challenge.keys.count == 6 {
                    Text(L10n.t("已集齐 · 奖章已解锁", "All 6 collected · Badge unlocked")).font(.caption).foregroundStyle(.secondary)
                } else if let qualifyingKey {
                    let displayQKey = LocalizedKeyName.display(qualifyingKey)
                    if !challenge.keys.contains(qualifyingKey) {
                        Text(L10n.t("你的「\(displayQKey)」有望成为第 \(challenge.keys.count + 1) 颗 · 零点结算",
                                    "Your \"\(displayQKey)\" may unlock #\(challenge.keys.count + 1) at midnight"))
                            .font(.caption).foregroundStyle(.secondary)
                    } else if let alt = qualifyingAltKey, !challenge.keys.contains(alt) {
                        let displayAlt = LocalizedKeyName.display(alt)
                        Text(L10n.t("「\(displayQKey)」已收录 · 备选键「\(displayAlt)」有望补上第 \(challenge.keys.count + 1) 颗",
                                    "\"\(displayQKey)\" in · alt \"\(displayAlt)\" may unlock #\(challenge.keys.count + 1)"))
                            .font(.caption).foregroundStyle(.secondary)
                    } else {
                        Text(L10n.t("你的「\(displayQKey)」本周已收录", "\"\(displayQKey)\" collected this week"))
                            .font(.caption).foregroundStyle(.secondary)
                    }
                } else {
                    Text(L10n.t("每天结算一次，集齐 6 种键帽解锁奖章。", "Settled daily; collect 6 keycaps to unlock badge."))
                        .font(.caption).foregroundStyle(.secondary)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 125, alignment: .topLeading)
            .padding(13)
            .background(theme.primary.opacity(0.15), in: RoundedRectangle(cornerRadius: 11))

            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text(L10n.t("光标迷你马拉松", "Cursor Marathon")).font(.headline)
                    Spacer()
                    Text(marathonProgress(challenge.meters, goal: challenge.nextMarathonGoal)).monospacedDigit().foregroundStyle(.secondary)
                }
                Text(challenge.weekLabel).font(.caption).foregroundStyle(.secondary)
                MarathonTrack(meters: challenge.meters, goal: challenge.nextMarathonGoal, milestones: true, accent: theme.secondary)
                Text(marathonStatus(challenge)).font(.caption).foregroundStyle(.secondary)
                if let personalAward {
                    Label(L10n.t("已获得个人 \(personalAward.tierLabel) 阶段章", "Personal \(personalAward.tierLabel) milestone"),
                          systemImage: "medal.fill")
                        .font(.caption.weight(.semibold))
                }
            }
            .frame(maxWidth: .infinity, minHeight: 125, alignment: .topLeading)
            .padding(13)
            .background(theme.secondary.opacity(0.15), in: RoundedRectangle(cornerRadius: 11))

            if let scrollMeters = challenge.scrollMeters {
                let scrollGoal = challenge.scrollGoal ?? 100.0
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Text(L10n.t("滚轮冲浪手", "Scroll Surfer")).font(.headline)
                        Spacer()
                        Text("\(String(format: "%.1f", min(scrollGoal, scrollMeters))) / \(Int(scrollGoal)) m")
                            .monospacedDigit().foregroundStyle(.secondary)
                    }
                    Text(challenge.weekLabel).font(.caption).foregroundStyle(.secondary)
                    MarathonTrack(meters: scrollMeters, goal: scrollGoal, milestones: false, accent: theme.highlight)
                    if challenge.scrollComplete == true {
                        Text(L10n.t("已达成 \(Int(scrollGoal)) 米 · 奖章已解锁", "\(Int(scrollGoal)) m reached · Badge unlocked"))
                            .font(.caption).foregroundStyle(.secondary)
                    } else {
                        let remain = max(0, scrollGoal - scrollMeters)
                        Text(L10n.t("距本周目标还差 \(String(format: "%.1f", remain)) 米",
                                    "\(String(format: "%.1f", remain)) m left to goal"))
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    if let ownScroll = challenge.ownScrollMeters, ownScroll > 0 {
                        Label(L10n.t("我的滚轮贡献 \(String(format: "%.1f", ownScroll)) 米",
                                     "My scroll: \(String(format: "%.1f", ownScroll)) m"),
                              systemImage: "arrow.up.and.down.circle.fill")
                            .font(.caption.weight(.semibold))
                    }
                }
                .frame(maxWidth: .infinity, minHeight: 125, alignment: .topLeading)
                .padding(13)
                .background(theme.highlight.opacity(0.15), in: RoundedRectangle(cornerRadius: 11))
            }
        }
    }
}

private func marathonProgress(_ meters: Double, goal: Double = 1_000) -> String {
    let completed = Int(min(goal, meters).rounded(.down))
    return "\(completed.formatted()) / \(Int(goal).formatted()) 米"
}

private func marathonStatus(_ challenge: GroupChallenge) -> String {
    if challenge.marathonComplete {
        if let tier = challenge.marathonTierLabel, challenge.meters < 10_000 {
            let remaining = Int((challenge.nextMarathonGoal - challenge.meters).rounded(.up))
            return "已解锁 \(tier) · 距下一档还差 \(remaining.formatted()) 米"
        }
        return "已达成黄金 10 km · 全档奖章已解锁"
    }
    if challenge.meters >= 1_000 {
        return "已达 1 公里 · 还需 \(max(0, 2 - challenge.contributors)) 位成员贡献"
    }
    let remaining = Int((1_000 - challenge.meters).rounded(.up))
    return "\(challenge.contributors) 位成员已贡献 · 还差 \(remaining.formatted()) 米"
}

private struct ChallengeKeycaps: View {
    let keys: [String]

    var body: some View {
        HStack(spacing: 7) {
            ForEach(0..<6) { index in
                if keys.indices.contains(index) {
                    Text(LocalizedKeyName.display(keys[index]))
                        .font(.callout.weight(.semibold))
                        .lineLimit(1).minimumScaleFactor(0.65)
                        .foregroundStyle(Color(red: 0.14, green: 0.17, blue: 0.26))
                        .frame(maxWidth: .infinity, minHeight: 28)
                        .background(Color(red: 0.84, green: 0.86, blue: 0.94), in: RoundedRectangle(cornerRadius: 5))
                        .shadow(color: .black.opacity(0.25), radius: 0, x: 0, y: 2)
                } else {
                    Text("?").foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity, minHeight: 28)
                        .overlay {
                            RoundedRectangle(cornerRadius: 5).strokeBorder(Color.secondary.opacity(0.40),
                                                                           style: StrokeStyle(dash: [3, 2]))
                        }
                        .accessibilityLabel("待收集")
                }
            }
        }
    }
}

private struct MarathonTrack: View {
    let meters: Double
    var goal: Double = 1_000
    let milestones: Bool
    var accent: Color = .teal

    var body: some View {
        let ratio = min(1, max(0, meters / max(1, goal)))
        let marks = [0.25, 0.5, 0.75, 1.0].map { Int((goal * $0).rounded()) }
        VStack(spacing: 3) {
            GeometryReader { geometry in
                let width = max(0, geometry.size.width - 10)
                ZStack(alignment: .leading) {
                    Capsule().fill(accent.opacity(0.22)).frame(width: width, height: 5)
                    Capsule().fill(accent).frame(width: width * ratio, height: 5)
                    if milestones {
                        ForEach(marks, id: \.self) { mark in
                            Circle()
                                .fill(meters >= Double(mark) ? accent : Color(nsColor: .windowBackgroundColor))
                                .overlay { Circle().strokeBorder(accent, lineWidth: 1.25) }
                                .frame(width: 10, height: 10)
                                .offset(x: width * Double(mark) / max(1, goal) - 5)
                        }
                    }
                }
                .frame(height: 11)
                .padding(.leading, 5)
            }
            .frame(height: 11)
            if milestones {
                HStack(spacing: 0) {
                    ForEach(marks, id: \.self) { mark in
                        Text(mark.formatted()).frame(maxWidth: .infinity, alignment: .trailing)
                    }
                }
                .font(.caption2.monospacedDigit())
                .foregroundStyle(.secondary)
            }
        }
        .accessibilityHidden(true)
    }
}

struct GroupAwardsView: View {
    let title: String
    let awards: [GroupAward]
    let personalAwards: [PersonalMarathonAward]
    var theme: AppTheme = .ocean
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(title).font(.title2.bold())
            Text("小组奖章").font(.headline).foregroundStyle(.secondary)
            if awards.isEmpty && personalAwards.isEmpty {
                Text("完成本周挑战后，奖章会收藏在这里。")
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, minHeight: 150)
            } else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        if !awards.isEmpty {
                            LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible())], spacing: 12) {
                                ForEach(awards) { award in AwardCard(award: award) }
                            }
                        }
                        if !personalAwards.isEmpty {
                            Text("我的阶段章").font(.headline)
                            ForEach(personalAwards) { award in
                                HStack {
                                    Label("个人 \(award.tierLabel) 阶段章", systemImage: "medal.fill").foregroundStyle(theme.secondary)
                                    Spacer()
                                    Text("\(RankDay.label(award.weekStart))当周 · \(RankDay.label(award.completed))达成")
                                        .font(.caption).foregroundStyle(.secondary)
                                }
                                .padding(10)
                                .background(theme.secondary.opacity(0.14), in: RoundedRectangle(cornerRadius: 8))
                            }
                        }
                    }
                }
            }
            HStack {
                Spacer()
                Button("完成") { dismiss() }.buttonStyle(.borderedProminent)
            }
        }
        .padding(22)
        .frame(width: 700, height: 468)
    }
}

private struct AwardCard: View {
    let award: GroupAward

    private var accent: Color {
        let offset = Double(Int(award.id.suffix(2), radix: 16) ?? 0) / 2550
        return Color(hue: (award.kind == .keys ? 0.64 : 0.42) + offset, saturation: 0.64, brightness: 0.82)
    }

    var body: some View {
        let shape = AwardOutline(octagonal: award.kind == .keys)
        VStack(spacing: 8) {
            ZStack {
                shape.fill(LinearGradient(colors: [accent.opacity(0.65), accent.opacity(0.21), accent],
                                          startPoint: .topLeading, endPoint: .bottomTrailing))
                shape.stroke(AngularGradient(colors: [accent, .white.opacity(0.7), accent, .white.opacity(0.6), accent],
                                             center: .center), lineWidth: 5)
                    .padding(4)
                shape.stroke(.white.opacity(0.25), lineWidth: 1).padding(10)
                if award.kind == .keys {
                    VStack(spacing: 6) {
                        ForEach([Array(award.keys.prefix(3)), Array(award.keys.dropFirst(3).prefix(3))], id: \.self) { row in
                            HStack(spacing: 5) {
                                ForEach(row, id: \.self) { key in
                                    Text(key).font(.caption2.bold()).lineLimit(1).minimumScaleFactor(0.55)
                                        .foregroundStyle(.black.opacity(0.8))
                                        .frame(width: 30, height: 24)
                                        .background(.white.opacity(0.83), in: RoundedRectangle(cornerRadius: 4))
                                        .shadow(color: .black.opacity(0.35), radius: 1, x: 0, y: 2)
                                }
                            }
                        }
                    }
                } else {
                    VStack(spacing: 7) {
                        medalRoute
                        Text(award.kind.badgeLabel).font(.title2.bold().monospacedDigit())
                    }
                    .foregroundStyle(.white)
                }
            }
            .frame(width: 138, height: 138)
            .accessibilityHidden(true)
            Text(award.kind.title)
                .font(.headline)
            Text("\(RankDay.label(award.completed)) · \(award.kind.goalDescription)")
                .font(.caption).foregroundStyle(.secondary)
            Text(award.id).font(.caption2.monospaced()).textSelection(.enabled)
        }
        .frame(maxWidth: .infinity)
        .padding(14)
        .background(accent.opacity(0.16), in: RoundedRectangle(cornerRadius: 11))
        .accessibilityElement(children: .contain)
    }

    private var medalRoute: some View {
        Canvas { context, size in
            let variation = CGFloat(Int(award.id.suffix(1), radix: 16) ?? 0) / 120
            let points = [(0.07, 0.85), (0.30, 0.37 + variation), (0.57, 0.64 - variation), (0.86, 0.14)]
                .map { CGPoint(x: $0.0 * size.width, y: $0.1 * size.height) }
            var route = Path()
            route.addLines(points)
            context.stroke(route, with: .color(.white.opacity(0.85)), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
            for point in points {
                let marker = Path(ellipseIn: CGRect(x: point.x - 3.5, y: point.y - 3.5, width: 7, height: 7))
                context.fill(marker, with: .color(.white))
            }
        }
        .frame(width: 80, height: 36)
        .overlay(alignment: .topTrailing) { Image(systemName: "flag.checkered").font(.caption2).offset(x: 7, y: -5) }
    }
}

private struct AwardOutline: Shape {
    let octagonal: Bool

    func path(in rect: CGRect) -> Path {
        guard octagonal else { return Path(ellipseIn: rect) }
        let center = CGPoint(x: rect.midX, y: rect.midY)
        let radius = min(rect.width, rect.height) / 2
        return Path { path in
            for vertex in 0..<8 {
                let angle = CGFloat(vertex) * .pi / 4 + .pi / 8
                let point = CGPoint(x: center.x + cos(angle) * radius, y: center.y + sin(angle) * radius)
                if vertex == 0 { path.move(to: point) } else { path.addLine(to: point) }
            }
            path.closeSubpath()
        }
    }
}

struct GroupInvitationView: View {
    let title: String
    let invitation: GroupInvitation
    let challenge: GroupChallenge
    let match: GroupKeyMatch?
    var theme: AppTheme = .ocean
    @State private var feedback = ""
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("邀请预览").font(.title2.bold())
            card
            if invitation.endpoint?.host == "127.0.0.1" || invitation.endpoint?.host == "localhost" {
                Text("当前邀请使用本机服务，仅能在这台 Mac 上打开。").font(.caption).foregroundStyle(.secondary)
            }
            HStack {
                Button("返回") { dismiss() }.keyboardShortcut(.cancelAction)
                Text(feedback).font(.caption).foregroundStyle(.secondary)
                Spacer()
                Button("保存邀请卡") {
                    guard let png = CardImage.png(card) else { feedback = "无法生成图片"; return }
                    if let result = CardImage.save(png, filename: "小组邀请-\(challenge.weekStart).png") { feedback = result }
                }
                Button("复制邀请链接") {
                    guard let url = invitation.link else { feedback = "无法生成邀请链接"; return }
                    NSPasteboard.general.clearContents()
                    feedback = NSPasteboard.general.setString(url.absoluteString, forType: .string) ? "已复制链接" : "复制失败"
                }
                .buttonStyle(.borderedProminent)
            }
        }
        .padding(20)
        .frame(width: 516)
    }

    private var card: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 5) {
                Text("小组邀请").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                Text(title).font(.largeTitle.bold()).lineLimit(2)
                Text(challenge.weekLabel).font(.callout).foregroundStyle(.secondary)
            }
            VStack(alignment: .leading, spacing: 8) {
                inviteHeading("本周键帽收集", value: "\(challenge.keys.count) / 6", icon: "keyboard")
                ChallengeKeycaps(keys: challenge.keys)
                Text(challenge.keys.count == 6 ? "已集齐 6 种键帽" : "还差 \(6 - challenge.keys.count) 种键帽，你的常用键会是哪颗？")
                    .font(.caption).foregroundStyle(.secondary)
            }
            .padding(12)
            .background(theme.primary.opacity(0.16), in: RoundedRectangle(cornerRadius: 8))
            VStack(alignment: .leading, spacing: 8) {
                inviteHeading("光标迷你马拉松", value: marathonProgress(challenge.meters), icon: "cursorarrow")
                MarathonTrack(meters: challenge.meters, milestones: false, accent: theme.secondary)
                Text(marathonStatus(challenge)).font(.caption).foregroundStyle(.secondary)
            }
            .padding(12)
            .background(theme.secondary.opacity(0.16), in: RoundedRectangle(cornerRadius: 8))
            if let match {
                Label("今日默契键 · \(match.description())", systemImage: "person.2")
                    .font(.callout)
            }
            if let prompt = challenge.invitationPrompt {
                Label(prompt, systemImage: "person.badge.plus")
                    .font(.callout.weight(.semibold))
                    .fixedSize(horizontal: false, vertical: true)
            }
            Divider()
            HStack(spacing: 8) {
                Text("邀请码").font(.callout).foregroundStyle(.secondary)
                Text(invitation.code).font(.headline.monospaced())
            }
        }
        .padding(18)
        .frame(width: 476)
        .background(theme.darkCardBackground, in: RoundedRectangle(cornerRadius: 12))
        .environment(\.colorScheme, .dark)
    }

    private func inviteHeading(_ text: String, value: String, icon: String) -> some View {
        HStack {
            Label(text, systemImage: icon).font(.headline)
            Spacer()
            Text(value).monospacedDigit()
        }
    }
}

struct GroupRecapView: View {
    let title: String
    let memberID: String
    let recaps: [GroupWeeklyRecap]
    let awards: [GroupAward]
    @ObservedObject var activity: ActivityStore
    let includesPersonalActivity: Bool
    var theme: AppTheme = .ocean

    @Environment(\.dismiss) private var dismiss
    @State private var selectedWeek: String?
    @State private var personalWeek: String?
    @State private var feedback = ""

    private var selectedRecap: GroupWeeklyRecap? {
        recaps.first { $0.id == selectedWeek } ?? recaps.first
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("每周小组回顾").font(.title2.bold())
                Spacer()
                Picker("周次", selection: Binding(
                    get: { selectedRecap?.id },
                    set: { selectedWeek = $0; personalWeek = nil; feedback = "" }
                )) {
                    ForEach(recaps) { recap in Text(recap.weekLabel).tag(Optional(recap.id)) }
                }
                .labelsHidden()
                .fixedSize()
            }
            if let recap = selectedRecap {
                let ownMeters = includesPersonalActivity
                    ? activity.challengeMeters(for: memberID, from: recap.weekStart, through: recap.weekEnd) : 0
                let image = card(recap, ownMeters: personalWeek == recap.id && ownMeters > 0 ? ownMeters : nil)
                image
                Toggle("附上我的接力里程", isOn: Binding(
                    get: { personalWeek == recap.id },
                    set: { personalWeek = $0 ? recap.id : nil }
                ))
                .toggleStyle(.checkbox)
                .disabled(ownMeters <= 0)
                HStack {
                    Button("返回") { dismiss() }.keyboardShortcut(.cancelAction)
                    Text(feedback).font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button("保存图片") {
                        guard let png = CardImage.png(image) else { feedback = "无法生成图片"; return }
                        if let result = CardImage.save(png, filename: "小组每周回顾-\(recap.weekStart).png") {
                            feedback = result
                        }
                    }
                    Button("复制图片") {
                        guard let png = CardImage.png(image) else { feedback = "无法生成图片"; return }
                        feedback = CardImage.copy(png)
                    }
                    .buttonStyle(.borderedProminent)
                }
            }
        }
        .padding(20)
        .frame(width: 516)
    }

    private func card(_ recap: GroupWeeklyRecap, ownMeters: Double?) -> some View {
        let earned = awards.filter { $0.weekStart == recap.weekStart }
        return VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.largeTitle.bold()).lineLimit(2)
                Text("每周小组回顾 · \(recap.weekLabel)").font(.callout).foregroundStyle(.secondary)
            }
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Label("键帽收集", systemImage: "keyboard").font(.headline)
                    Spacer()
                    Text("\(recap.keys.count) / 6").monospacedDigit()
                }
                ChallengeKeycaps(keys: recap.keys)
            }
            .padding(12)
            .background(theme.primary.opacity(0.16), in: RoundedRectangle(cornerRadius: 8))
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Label("小组接力", systemImage: "cursorarrow").font(.headline)
                    Spacer()
                    Text(CursorDistance.formatted(meters: recap.meters)).monospacedDigit()
                }
                MarathonTrack(meters: recap.meters, milestones: false, accent: theme.secondary)
                if let ownMeters {
                    Text("我的接力里程 · \(CursorDistance.formatted(meters: ownMeters))")
                        .font(.caption).foregroundStyle(.secondary)
                }
            }
            .padding(12)
            .background(theme.secondary.opacity(0.16), in: RoundedRectangle(cornerRadius: 8))
            if let match = recap.match {
                Label("本周默契键 · \(match.description(weekly: true))", systemImage: "person.2")
                    .font(.callout)
            }
            if let funAwards = recap.funAwards, !funAwards.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Label("本周小组趣榜", systemImage: "sparkles").font(.subheadline.weight(.semibold))
                    ForEach(funAwards) { item in
                        HStack {
                            Text(item.title).font(.caption.weight(.semibold))
                                .padding(.horizontal, 6).padding(.vertical, 2)
                                .background(.white.opacity(0.14), in: Capsule())
                            Text(item.nickname).font(.caption.weight(.medium))
                            Spacer()
                            Text(item.detail).font(.caption.monospacedDigit()).foregroundStyle(.secondary)
                        }
                    }
                }
                .padding(10)
                .background(.white.opacity(0.06), in: RoundedRectangle(cornerRadius: 8))
            }
            if earned.isEmpty {
                Label("本周暂无奖章", systemImage: "medal").font(.callout).foregroundStyle(.secondary)
            } else {
                ForEach(earned) { award in
                    Label("获得\(award.kind.title)",
                          systemImage: "medal.fill")
                        .font(.callout)
                }
            }
        }
        .padding(18)
        .frame(width: 476, alignment: .leading)
        .background(theme.darkCardBackground, in: RoundedRectangle(cornerRadius: 12))
        .environment(\.colorScheme, .dark)
    }
}

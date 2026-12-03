import SwiftUI

struct FriendsView: View {
    private enum Column: String, CaseIterable {
        case rank = "按键名次"
        case nickname = "昵称"
        case topKey = "最常用键"
        case presses = "按键总次数"
        case distance = "光标移动"
        case left = "左键点击"
        case right = "右键点击"

        var width: CGFloat {
            switch self {
            case .rank: return 73
            case .nickname, .topKey: return 126
            case .presses: return 105
            case .distance: return 123
            case .left, .right: return 92
            }
        }

        var alignment: Alignment { self == .rank || self == .nickname || self == .topKey ? .leading : .trailing }

        func score(_ row: FriendRow, rank: Int?) -> Double? {
            switch self {
            case .rank: return rank.map(Double.init)
            case .nickname: return nil
            case .topKey: return row.topKeyCount.map(Double.init)
            case .presses: return row.presses.map(Double.init)
            case .distance: return row.distance
            case .left: return row.leftClicks.map(Double.init)
            case .right: return row.rightClicks.map(Double.init)
            }
        }
    }

    private enum Sheet: String, Identifiable {
        case management, awards, invitation, recap
        var id: Self { self }
    }

    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    let controller: AppController
    var theme: AppTheme = .ocean
    var appearance: AppAppearance = .system
    @Environment(\.colorScheme) private var colorScheme

    @State private var day = RankDay.key()
    @State private var sort = Column.presses
    @State private var ascending = false
    @State private var create = false
    @State private var confirm = false
    @State private var nickname = ""
    @State private var invite = ""
    @State private var title = ""
    @State private var joiningTitle = ""
    @State private var showEndpoint = false
    @State private var sheet: Sheet?
    @State private var confirmingParticipation = false
    @State private var removing: FriendRow?
    @State private var inviteFeedback = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 15) {
            if let membership = friends.membership {
                board(membership)
            } else if confirm {
                consent
            } else {
                joinForm
            }
            if let notice = friends.notice, !friends.offline || friends.membership == nil {
                Text(notice).font(.callout).foregroundStyle(.orange)
            }
        }
        .padding(21)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .onAppear {
            applyInvitation(friends.incomingInvitation)
            Task { await friends.refresh(day: day) }
        }
        .onChange(of: friends.incomingInvitation, perform: applyInvitation)
        .onChange(of: day) { value in Task { await friends.refresh(day: value) } }
        .onChange(of: activity.today) { previous in
            if day == previous || !RankDay.recent().contains(day) { day = activity.today }
        }
        .onChange(of: friends.membership?.id) { id in
            if id != nil { confirm = false; sheet = nil; inviteFeedback = "" }
        }
        .sheet(item: $sheet) { item in
            Group {
                switch item {
                case .management: management
                case .awards:
                    GroupAwardsView(title: friends.membership?.title ?? "", awards: friends.challenge?.awards ?? [],
                                    personalAwards: friends.challengeSharing ? friends.challenge?.personalAwards ?? [] : [],
                                    theme: theme)
                case .invitation:
                    if let invitation = friends.invitation, let membership = friends.membership, let challenge = friends.challenge {
                        GroupInvitationView(title: membership.title, invitation: invitation, challenge: challenge,
                                            match: challenge.keyMatch(on: activity.today), theme: theme)
                    }
                case .recap:
                    if let membership = friends.membership, let challenge = friends.challenge, let recaps = challenge.recaps {
                        GroupRecapView(title: membership.title, recaps: recaps, awards: challenge.awards,
                                       activity: activity, includesPersonalActivity: friends.challengeSharing,
                                       theme: theme)
                    }
                }
            }
            .tint(theme.primary)
            .preferredColorScheme(appearance.colorScheme)
        }
        .alert("参加小组挑战？", isPresented: $confirmingParticipation) {
            Button("取消", role: .cancel) {}
            Button("同意并参加") { Task { await friends.changeChallengeSharing(true) } }
        } message: {
            Text("开启后，组员可查看你每天的最常用键及次数、左右键点击总数。每日光标米数、有效按键总数及备选常用键（除退格/空格）用于结算挑战与本周趣榜。停止共享会撤回个人统计与阶段章，已颁发的小组奖章会保留。")
        }
    }

    private func applyInvitation(_ invitation: GroupInvitation?) {
        guard let invitation else { return }
        create = false
        confirm = false
        invite = invitation.code
        showEndpoint = true
    }

    private var cardSurface: Color {
        Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72)
    }

    private var joinForm: some View {
        HStack(alignment: .top, spacing: 18) {
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(create ? "创建好友小组" : "加入好友小组").font(.title2.bold())
                    Text("与同事或好友组队，每日轻松比拼键鼠活跃度。")
                        .font(.caption).foregroundStyle(.secondary)
                }
                VStack(alignment: .leading, spacing: 10) {
                    if create { TextField("小组名称", text: $title) }
                    else { TextField("8 位小组邀请码", text: $invite) }
                    TextField("组内昵称", text: $nickname)
                    if showEndpoint || friends.endpoint.isEmpty {
                        TextField("好友榜服务地址", text: $friends.endpoint)
                            .help("远程服务使用 HTTPS。本地联调用 http://127.0.0.1:8765。")
                    } else {
                        Button("更改服务地址（当前：\(friends.endpoint)）") { showEndpoint = true }
                            .buttonStyle(.link)
                            .font(.caption)
                    }
                }
                Spacer(minLength: 0)
                Divider()
                HStack {
                    Button(create ? "切换为加入小组" : "切换为创建小组") { create.toggle() }
                    Spacer()
                    Button("继续") {
                        if create {
                            confirm = true
                        } else {
                            Task {
                                if let name = await friends.groupTitle(invite: invite) {
                                    joiningTitle = name
                                    confirm = true
                                }
                            }
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(friends.busy || nickname.isEmpty || friends.endpoint.isEmpty ||
                              (create ? title.isEmpty : invite.isEmpty))
                }
            }
            .textFieldStyle(.roundedBorder)
            .disabled(friends.busy)
            .padding(18)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

            friendsGuideCard
        }
    }

    private var consent: some View {
        HStack(alignment: .top, spacing: 18) {
            VStack(alignment: .leading, spacing: 14) {
                Text("确认榜单共享").font(.title2.bold())
                Text(create ? "创建「\(title)」" : "加入「\(joiningTitle)」").font(.headline)
                Text("小组成员可看到以下内容").font(.callout).foregroundStyle(.secondary)
                VStack(alignment: .leading, spacing: 8) {
                    Label("组内昵称", systemImage: "person.fill")
                    Divider()
                    Label("每日按键总次数", systemImage: "keyboard")
                    Divider()
                    Label("每日光标移动距离", systemImage: "cursorarrow")
                }
                .font(.callout)
                .padding(12)
                .background(Color.primary.opacity(0.05), in: RoundedRectangle(cornerRadius: 9))
                Text("逐键和快捷键次数仅保存在本机。榜单从开启共享后开始累计。")
                    .font(.caption).foregroundStyle(.secondary)
                if !create {
                    Text("加入后，可在好友榜查看挑战进度，再选择「参加挑战」。")
                        .font(.caption).foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
                Divider()
                HStack {
                    Spacer()
                    Button("返回") { confirm = false }.disabled(friends.busy)
                    Button(create ? "同意并创建" : "同意并加入") {
                        Task { await friends.join(invite: invite, title: title, nickname: nickname, create: create) }
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(friends.busy)
                }
            }
            .padding(18)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

            friendsGuideCard
        }
    }

    private var friendsGuideCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("好友榜怎么玩？").font(.headline)
            guideRow(icon: "trophy.fill", color: theme.primary,
                     title: "每日总量排行榜",
                     detail: "默认仅同步日期、每日按键总次数与光标距离，支持多列排序。")
            guideRow(icon: "puzzlepiece.fill", color: theme.secondary,
                     title: "每周键帽收集（支持黑马替补）",
                     detail: "全组每周收集 6 种不同常用键；主用键撞车时自动由备选黑马键替补。")
            guideRow(icon: "figure.run", color: theme.tertiary,
                     title: "光标马拉松阶梯奖牌 & 本周趣榜",
                     detail: "至少 2 人接力冲刺 1k / 2k 青铜 / 5k 白银 / 10k 黄金，周末生成小组趣味颁奖。")
            guideRow(icon: "lock.shield.fill", color: .green,
                     title: "隐私可控，随时撤回",
                     detail: "逐键明细、快捷键与输入内容永不上传；关闭共享立即撤回服务端个人记录。")
            Spacer(minLength: 0)
        }
        .padding(18)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }
    }

    private func guideRow(icon: String, color: Color, title: String, detail: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: icon)
                .font(.callout)
                .foregroundStyle(color)
                .frame(width: 28, height: 28)
                .background(color.opacity(0.14), in: RoundedRectangle(cornerRadius: 7))
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.callout.weight(.semibold))
                Text(detail).font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(10)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.primary.opacity(0.04), in: RoundedRectangle(cornerRadius: 9))
    }

    private func board(_ membership: FriendMembership) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(membership.title).font(.title2.bold()).lineLimit(1)
                if membership.owner {
                    Button("管理") { sheet = .management }.disabled(friends.pending == .leave)
                }
                Spacer()
                Picker("日期", selection: $day) {
                    ForEach(RankDay.recent(), id: \.self) { date in
                        Text(date == activity.today ? "今天 · \(RankDay.label(date))" : RankDay.label(date)).tag(date)
                    }
                }.labelsHidden().frame(width: 144)
                Button { sheet = .awards } label: { Label("小组奖章", systemImage: "medal") }
                    .disabled(friends.challenge == nil)
                if friends.invitation != nil {
                    Button { sheet = .invitation } label: { Label("邀请好友", systemImage: "person.badge.plus") }
                        .buttonStyle(.borderedProminent)
                        .disabled((friends.challenge.map { $0.weekEnd < activity.today } ?? true) || friends.pending != nil)
                }
            }
            if let challenge = friends.challenge {
                let participating = friends.challengeSharing && challenge.weekStart <= activity.today && activity.today <= challenge.weekEnd
                GroupChallengeCards(
                    challenge: challenge,
                    qualifyingKey: participating ? activity.todayQualifyingKey : nil,
                    qualifyingAltKey: participating ? activity.todayQualifyingAltKey : nil,
                    personalAward: participating ? challenge.personalAwards?
                        .filter { $0.weekStart == challenge.weekStart }
                        .max(by: { $0.resolvedTier < $1.resolvedTier }) : nil,
                    theme: theme
                )
                HStack {
                    Text(participating
                         ? challenge.contributionPrompt(qualifyingKey: activity.todayQualifyingKey,
                                                        qualifyingAltKey: activity.todayQualifyingAltKey) ?? "本周挑战进度很棒，继续保持！"
                         : friends.challengeSharing ? "正在等待本周挑战进度更新。"
                         : "参加挑战后，你的常用键和光标里程可以为小组贡献进度。")
                        .font(.caption).foregroundStyle(.secondary)
                    Spacer()
                    Button(friends.challengeSharing ? "停止挑战共享" : "参加挑战") {
                        if friends.challengeSharing {
                            Task { await friends.changeChallengeSharing(false) }
                        } else {
                            confirmingParticipation = true
                        }
                    }
                    .disabled(!friends.sharing || friends.pending != nil || friends.busy)
                }
                if challenge.snapshotDay == activity.today {
                    HStack(spacing: 8) {
                        Label("今日默契键", systemImage: "person.2").font(.callout.weight(.semibold))
                        Text(challenge.todayMatch?.description() ?? "等两位成员的最常用键相遇")
                            .font(.callout).foregroundStyle(.secondary)
                        Spacer()
                    }
                    .padding(.horizontal, 11).padding(.vertical, 7)
                    .background(theme.primary.opacity(0.10), in: RoundedRectangle(cornerRadius: 7))
                }
            } else if friends.board(day) != nil && !friends.offline && !friends.busy {
                Text("更新好友榜服务后可查看小组挑战。").font(.caption).foregroundStyle(.secondary)
            }
            if friends.challengeSharing { challengeSyncStatus }
            if friends.pending != nil || friends.offline || !friends.sharing {
                Text(friends.pending != nil ? "待同步移除 · 恢复连接后会自动重试" :
                        friends.offline ? "当前离线 · 恢复连接后自动补传" : "你已关闭榜单共享")
                    .font(.caption)
                    .frame(maxWidth: .infinity)
                    .padding(6)
                    .background(theme.primary.opacity(0.10), in: RoundedRectangle(cornerRadius: 6))
            }
            HStack(spacing: 10) {
                ForEach(Column.allCases, id: \.self) { column in sortableHeader(column) }
                Spacer()
            }
            .padding(.horizontal, 8)
            Divider()
            if friends.board(day) == nil {
                Text(friends.busy ? "正在加载…" : "该日期暂无已同步的榜单")
                    .foregroundStyle(.secondary).frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                ScrollView {
                    VStack(spacing: 0) {
                        ForEach(sortedRows, id: \.row.id) { entry in
                            row(entry.row, rank: entry.rank, own: entry.row.id == membership.id)
                            Divider()
                        }
                    }
                }
            }
            Divider()
            HStack {
                if let data = friends.board(day) {
                    let refreshed = data.refreshed.formatted(.dateTime.hour().minute())
                    Text("上次更新 \(refreshed)").font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                Button("每周回顾") { sheet = .recap }.disabled(friends.challenge?.recaps?.isEmpty != false)
                Button(friends.offline && !friends.challengeSharing ? "重试" : "刷新") {
                    Task { await friends.refresh(day: day) }
                }
                .disabled(friends.busy)
                Button("晒我的") { controller.open(.share) }
                    .buttonStyle(.borderedProminent)
                    .disabled(!activity.canShareToday)
            }
        }
    }

    private var challengeSyncStatus: some View {
        let week = RhythmDay.week(containing: RankDay.date(activity.today) ?? .now)
        let first = week.first ?? activity.today
        let localMeters = activity.challengeMeters(from: first, through: activity.today)
        let receipt = friends.challengeReceipt
        let synced = receipt.flatMap { $0.weekStart == first ? $0.meters : nil }
        return HStack(alignment: .firstTextBaseline, spacing: 10) {
            VStack(alignment: .leading, spacing: 3) {
                if let synced {
                    Text("我的贡献 · 已计入小组 \(CursorDistance.formatted(meters: synced)) · 待同步 \(CursorDistance.formatted(meters: max(0, localMeters - synced)))")
                } else if friends.challenge != nil, friends.challenge?.ownMeters == nil {
                    Text("更新好友榜服务后可核对已同步的接力里程")
                } else {
                    Text("我的贡献 · 本周记录 \(CursorDistance.formatted(meters: localMeters)) · 等待服务确认")
                }
                if let receipt {
                    let clock = receipt.syncedAt.formatted(Date.FormatStyle(date: .omitted, time: .shortened, timeZone: RankDay.zone))
                    Text("今日记录 \(CursorDistance.formatted(meters: activity.todayChallengeMeters)) · 上次同步 \(RankDay.key(receipt.syncedAt)) \(clock)")
                        .foregroundStyle(.secondary)
                } else {
                    Text("今日记录 \(CursorDistance.formatted(meters: activity.todayChallengeMeters)) · 尚无已确认的同步时间")
                        .foregroundStyle(.secondary)
                }
            }
            .font(.caption.monospacedDigit())
            Spacer()
            if friends.offline || friends.notice != nil {
                Button("重试") { Task { await friends.refresh(day: day) } }.disabled(friends.busy)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 9).padding(.vertical, 5)
        .background(theme.secondary.opacity(0.10), in: RoundedRectangle(cornerRadius: 7))
    }

    private var sortedRows: [(row: FriendRow, rank: Int?)] {
        friends.ranked(day).sorted { lhs, rhs in
            if sort == .nickname {
                let result = lhs.row.nickname.localizedStandardCompare(rhs.row.nickname)
                if result != .orderedSame { return result == (ascending ? .orderedAscending : .orderedDescending) }
            } else {
                let left = sort.score(lhs.row, rank: lhs.rank)
                let right = sort.score(rhs.row, rank: rhs.rank)
                switch (left, right) {
                case let (left?, right?) where left != right: return ascending ? left < right : left > right
                case (nil, _?): return false
                case (_?, nil): return true
                default: break
                }
            }
            return false
        }
    }

    private func sortableHeader(_ column: Column) -> some View {
        let selected = sort == column
        return Button {
            if selected {
                ascending.toggle()
            } else {
                sort = column
                ascending = column == .rank || column == .nickname
            }
        } label: {
            HStack(spacing: 5) {
                Text(column.rawValue)
                Image(systemName: selected ? (ascending ? "chevron.up" : "chevron.down") : "chevron.up.chevron.down")
                    .font(.system(size: 8, weight: .semibold))
                    .accessibilityHidden(true)
            }
            .font(.callout.weight(.semibold))
            .foregroundStyle(selected ? Color.accentColor : Color.secondary)
            .frame(width: column.width, height: 28, alignment: column.alignment)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityValue(selected ? (ascending ? "升序" : "降序") : "")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func row(_ member: FriendRow, rank: Int?, own: Bool) -> some View {
        HStack(spacing: 10) {
            value(rank?.formatted(), column: .rank)
            value(own ? "我 · \(member.nickname)" : member.nickname, column: .nickname)
            Group {
                if let key = member.topKey, let count = member.topKeyCount {
                    HStack(spacing: 5) {
                        Text(key)
                            .lineLimit(1).truncationMode(.tail)
                            .padding(.horizontal, 6).padding(.vertical, 3)
                            .background(Color.primary.opacity(0.1), in: RoundedRectangle(cornerRadius: 5))
                        Text("\(count.formatted()) 次").foregroundStyle(.secondary).fixedSize()
                    }
                    .help("\(key) · \(count.formatted()) 次")
                } else {
                    Text("—").foregroundStyle(.secondary)
                }
            }
            .frame(width: Column.topKey.width, alignment: .leading)
            value(member.presses?.formatted(), column: .presses)
            value(member.distance.map { CursorDistance.formatted(meters: $0 * CursorDistance.referenceMetersPerPoint) },
                  column: .distance)
                .help("好友榜光标距离按统一比例折合")
            value(member.leftClicks?.formatted(), column: .left)
            value(member.rightClicks?.formatted(), column: .right)
            Spacer()
        }
        .fontWeight(own ? .semibold : .regular)
        .monospacedDigit()
        .padding(.horizontal, 8).padding(.vertical, 9)
        .background(own ? theme.primary.opacity(0.12) : .clear, in: RoundedRectangle(cornerRadius: 6))
    }

    private func value(_ text: String?, column: Column) -> some View {
        Text(text ?? "—")
            .lineLimit(1)
            .foregroundStyle(text == nil ? .secondary : .primary)
            .frame(width: column.width, alignment: column.alignment)
    }

    private var management: some View {
        VStack(alignment: .leading, spacing: 13) {
            Text("小组管理").font(.title2.bold())
            if let membership = friends.membership, let invite = membership.invite {
                HStack {
                    Text("邀请码").foregroundStyle(.secondary)
                    Text(invite).monospaced().textSelection(.enabled)
                    Spacer()
                    Button("复制") {
                        NSPasteboard.general.clearContents()
                        NSPasteboard.general.setString(invite, forType: .string)
                        inviteFeedback = "邀请码已复制"
                    }
                    Button("更换邀请码") {
                        inviteFeedback = ""
                        Task { await friends.rotateInvite() }
                    }.disabled(friends.busy || friends.pending != nil)
                }
                if !inviteFeedback.isEmpty { Text(inviteFeedback).font(.caption).foregroundStyle(.secondary) }
                Divider()
                ScrollView {
                    ForEach(friends.managedMembers.filter { $0.id != membership.id }) { member in
                        HStack {
                            Text(member.nickname)
                            Spacer()
                            Button("移除…", role: .destructive) { removing = member }
                                .disabled(friends.busy || friends.pending != nil)
                        }.padding(.vertical, 4)
                    }
                }.frame(maxHeight: 100)
            }
            if let notice = friends.notice { Text(notice).font(.caption).foregroundStyle(.orange) }
            HStack {
                Spacer()
                Button("完成") { sheet = nil }.buttonStyle(.borderedProminent)
            }
        }
        .padding(20)
        .frame(width: 440)
        .task { await friends.loadMembers() }
        .alert("移除小组成员？", isPresented: Binding(
            get: { removing != nil }, set: { if !$0 { removing = nil } }
        ), presenting: removing) { member in
            Button("取消", role: .cancel) { removing = nil }
            Button("移除", role: .destructive) {
                removing = nil
                Task { await friends.remove(member.id) }
            }
        } message: { member in
            Text("\(member.nickname) 将失去查看小组榜单的权限，个人本机历史会保留。")
        }
    }
}

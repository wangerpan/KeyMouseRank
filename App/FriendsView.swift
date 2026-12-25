import AppKit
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
        case kudos = "点赞"

        var width: CGFloat {
            switch self {
            case .rank: return 62
            case .nickname: return 116
            case .topKey: return 100
            case .presses: return 88
            case .distance: return 94
            case .left, .right: return 66
            case .kudos: return 48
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
            case .kudos: return row.kudosToday.map(Double.init)
            }
        }
    }

    private enum BoardPeriod: String, CaseIterable, Identifiable {
        case daily
        case weekly
        case monthly
        var id: Self { self }
        var label: String {
            switch self {
            case .daily: return L10n.t("今日", "Today")
            case .weekly: return L10n.t("本周", "Week")
            case .monthly: return L10n.t("本月", "Month")
            }
        }
    }

    private enum JoinMode: String, CaseIterable, Identifiable {
        case join = "加入小组"
        case create = "创建小组"
        case recover = "找回身份"
        var id: Self { self }
    }

    private enum Sheet: String, Identifiable {
        case nickname, recovery
        var id: Self { self }
    }

    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    let controller: AppController
    var theme: AppTheme = .ocean
    var appearance: AppAppearance = .system
    @Environment(\.colorScheme) private var colorScheme

    @State private var day = RankDay.key()
    @State private var boardPeriod = BoardPeriod.daily
    @State private var sort = Column.presses
    @State private var ascending = false
    @State private var joinMode = JoinMode.join
    @State private var addingGroup = false
    @State private var confirm = false
    @State private var nickname = ""
    @State private var invite = ""
    @State private var title = ""
    @State private var recoveryInput = ""
    @State private var joiningTitle = ""
    @State private var proposedServer: URL?
    @State private var reviewed: [String] = []
    @State private var endpointDraft: String?
    @State private var recoveryRequest = UUID()
    private var customAddress: Binding<String> {
        Binding(get: { endpointDraft ?? friends.endpoint }, set: { endpointDraft = $0; diagnostic = nil })
    }
    private var serverText: String {
        if joinMode == .join, let proposedServer { return proposedServer.absoluteString }
        return friends.serviceMode == .custom ? customAddress.wrappedValue : friends.activeEndpointText
    }
    private var joinDetails: [String] { [joinMode.rawValue, serverText, invite, nickname, title] }
    private var code: String { invite.trimmingCharacters(in: .whitespacesAndNewlines).uppercased() }
    private var validCode: Bool { code.range(of: "^[A-Z2-9]{8}$", options: .regularExpression) != nil }

    @State private var showCustomEndpoint = false
    @State private var diagnostic: ConnectionDiagnostic?
    @State private var testingConnection = false
    private enum Detail { case management, awards }
    @State private var detail: Detail?
    @State private var sheet: Sheet?
    @State private var confirmingParticipation: String?
    @State private var withdrawingChallenge: String?
    @State private var confirmingRotation = false
    @State private var removing: FriendRow?
    private struct TransferReview {
        let member: FriendRow
        let group: String
        let title: String
        let role: FriendsStore.RemotePrivacy
    }
    @State private var transferring: TransferReview?
    @State private var inviteFeedback = ""
    @State private var editingNickname = ""
    @State private var generatedRecovery: RecoveryCodeReply?
    @State private var recoveryFeedback = ""

    private func clearJoinDraft() {
        confirm = false
        reviewed = []
        nickname = ""
        title = ""
        invite = ""
        joiningTitle = ""
        recoveryInput = ""
        endpointDraft = nil
        proposedServer = nil
        diagnostic = nil
        friends.clearIncomingInvitation()
    }

    private var canManageGroup: Bool {
        guard let group = friends.activeSession else { return false }
        return group.privacy.identityVerified && group.privacy.remote?.owner == true && !group.privacy.staleLeave &&
            !group.privacy.pending.contains { $0.kind == "leave" }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 15) {
            if let detail {
                Button { self.detail = nil } label: {
                    Label(L10n.t("返回好友榜", "Back to friends"), systemImage: "chevron.backward")
                }.keyboardShortcut(.cancelAction)
                switch detail {
                case .management:
                    if canManageGroup { management }
                    else { Text(L10n.t("请先核对小组身份", "Verify membership first")) }
                case .awards:
                    GroupAwardsView(title: friends.membership?.title ?? "", awards: friends.challenge?.awards ?? [],
                                    personalAwards: friends.challengeSharing ? friends.challenge?.personalAwards ?? [] : [],
                                    theme: theme)
                }
            } else if let session = friends.activeSession, !addingGroup {
                board(session)
            } else {
                Group {
                    if confirm { consent } else { joinForm }
                }
                .onAppear { activity.beginSensitive() }
                .onDisappear {
                    recoveryInput = ""
                    activity.endSensitive()
                }
            }
            if let notice = friends.notice, !friends.offline || friends.membership == nil || addingGroup {
                Text(notice).font(.callout).foregroundStyle(.orange)
            }
        }
        .padding(21)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .onAppear {
            applyInvitation(friends.incomingInvitation)
            Task { await friends.refresh(day: day) }
        }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didResignActiveNotification)) { _ in
            if addingGroup || friends.activeSession == nil { clearJoinDraft() }
            recoveryRequest = UUID()
            generatedRecovery = nil
            editingNickname = ""
            sheet = nil
        }
        .onChange(of: friends.incomingInvitation, perform: applyInvitation)
        .onChange(of: joinDetails) { value in if value != reviewed { confirm = false } }
        .onChange(of: day) { value in Task { await friends.refresh(day: value) } }
        .onChange(of: activity.today) { previous in
            if day == previous || !RankDay.recent().contains(day) { day = activity.today }
        }
        .onChange(of: friends.activeGroupID) { _ in
            confirm = false
            detail = nil
            sheet = nil
            inviteFeedback = ""
            if friends.activeSession != nil && friends.incomingInvitation == nil {
                clearJoinDraft()
                addingGroup = false
            }
        }
        .onChange(of: addingGroup) { isAdding in
            if !isAdding { clearJoinDraft() }
            if !isAdding && friends.activeSession != nil {
                Task { await friends.silentRefresh(day: day) }
            }
        }
        .task(id: autoRefreshKey) {
            guard autoRefreshKey != "inactive" else { return }
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 10_000_000_000)
                if Task.isCancelled { break }
                if NSApp.isActive {
                    await friends.silentRefresh(day: day)
                }
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: NSApplication.didBecomeActiveNotification)) { _ in
            guard autoRefreshKey != "inactive",
                  Date.now.timeIntervalSince(friends.lastForegroundRefreshAt) >= 5 else { return }
            Task { await friends.silentRefresh(day: day) }
        }
        .sheet(item: $sheet) { item in
            Group {
                switch item {
                case .nickname:
                    nicknameSheet
                case .recovery:
                    recoverySheet
                }
            }
            .tint(theme.primary)
            .preferredColorScheme(appearance.colorScheme)
            .onAppear { activity.beginSensitive() }
            .onDisappear {
                recoveryRequest = UUID()
                generatedRecovery = nil
                editingNickname = ""
                activity.endSensitive()
            }
        }
        .alert("停止本组挑战共享？", isPresented: Binding(
            get: { withdrawingChallenge != nil },
            set: { if !$0 { withdrawingChallenge = nil } }
        ), presenting: withdrawingChallenge) { id in
            Button("取消", role: .cancel) {}
            Button("停止并请求撤回", role: .destructive) { Task { await friends.changeChallengeSharing(false, for: id) } }
        } message: { id in
            Text("将从「\(friends.session(for: id)?.membership.title ?? "")」撤回挑战成绩、自定义挑战参与、个人里程碑和阶段章，并清理关联双人赛，可能影响对方。基础成绩、平台、点赞和小组奖章保留。离线时先停发，等待服务确认。")
        }
        .alert("参加小组挑战？", isPresented: Binding(
            get: { confirmingParticipation != nil },
            set: { if !$0 { confirmingParticipation = nil } }
        ), presenting: confirmingParticipation) { id in
            Button("取消", role: .cancel) {}
            Button("同意并参加") { Task { await friends.changeChallengeSharing(true, for: id) } }
        } message: { id in
            Text("从同意后开始累计。开启后，「\(friends.session(for: id)?.membership.title ?? "")」的组员可查看你每天的最常用键及次数、左右键点击总数。每日光标米数、滚轮米数与格数、有效按键总数及备选常用键和次数（除退格/空格）用于结算挑战与本周趣榜。停止共享会撤回个人统计与阶段章，已颁发的小组奖章会保留。")
        }
    }

    private func shareInvitation() {
        ShareWindow.present(InvitationStudio(activity: activity, friends: friends, theme: theme))
    }

    private var autoRefreshKey: String {
        guard let id = friends.activeGroupID, friends.activeSession != nil,
              !addingGroup, !confirm, sheet == nil else {
            return "inactive"
        }
        return "\(id):\(day)"
    }

    private func applyInvitation(_ invitation: GroupInvitation?) {
        guard let invitation else { return }
        addingGroup = true
        joinMode = .join
        confirm = false
        proposedServer = invitation.endpoint
        invite = invitation.code
        showCustomEndpoint = friends.serviceMode == .custom
        diagnostic = nil
    }

    private var cardSurface: Color {
        Color(nsColor: .controlBackgroundColor).opacity(colorScheme == .dark ? 0.58 : 0.72)
    }

    private var canProceedJoinForm: Bool {
        guard !friends.busy, !serverText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            return false
        }
        switch joinMode {
        case .join: return !nickname.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
            validCode
        case .create: return !nickname.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
            !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        case .recover: return !recoveryInput.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        }
    }

    private var currentServiceLabel: String {
        if let url = URL(string: serverText.trimmingCharacters(in: .whitespacesAndNewlines)), let host = url.host {
            let address = host + (url.port.map { ":\($0)" } ?? "")
            let official = url.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/")) ==
                FriendsServiceConfig.officialEndpoint.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            return (official ? L10n.t("官方服务", "Official") : L10n.t("自建服务", "Custom")) + " · " + address
        }
        return "自定义 / 自建服务"
    }

    private var joinForm: some View {
        ScrollView {
            HStack(alignment: .top, spacing: 18) {
                VStack(alignment: .leading, spacing: 14) {
                    HStack {
                        VStack(alignment: .leading, spacing: 3) {
                            Text(joinMode == .create ? "创建好友小组" : joinMode == .recover ? "恢复小组身份" : "加入好友小组")
                                .font(.title2.bold())
                            Text(joinMode == .recover
                                 ? "恢复后旧凭证失效。仅恢复身份，本机保持停发。其他设备的离线撤回意图未知。"
                                 : "与同事或好友组队，每日轻松比拼键鼠活跃度。")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                        Spacer()
                        if addingGroup && !friends.groups.isEmpty {
                            Button("返回小组") {
                                addingGroup = false
                                clearJoinDraft()
                            }
                        }
                    }

                    Picker("模式", selection: $joinMode) {
                        ForEach(JoinMode.allCases) { mode in
                            Text(mode.rawValue).tag(mode)
                        }
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()
                    .onChange(of: joinMode) { _ in confirm = false; recoveryInput = ""; reviewed = [] }

                    VStack(alignment: .leading, spacing: 10) {
                        switch joinMode {
                        case .join:
                            TextField("8 位小组邀请码", text: $invite)
                            TextField("组内昵称", text: $nickname)
                        case .create:
                            TextField("小组名称", text: $title)
                            TextField("组内昵称", text: $nickname)
                        case .recover:
                            SecureField("恢复口令", text: $recoveryInput)
                                .monospaced()
                        }

                        if joinMode == .join, proposedServer != nil {
                            Button(L10n.t("改用其他服务", "Change service")) { proposedServer = nil }
                        } else {
                            endpointConfigurator
                        }
                        if joinMode == .join {
                            if !invite.isEmpty && !validCode {
                                Text(L10n.t("请输入 8 位邀请码，使用 A–Z 或 2–9。", "Enter 8 characters using A–Z or 2–9.")).foregroundStyle(.orange)
                            }
                            Text(L10n.t("先核对主机。查询只发送邀请码，确认后才加入。", "Verify this host. Only the invite code is sent for lookup."))
                                .font(.caption).foregroundStyle(.secondary)
                        }
                    }

                    Divider().padding(.top, 4)
                    HStack {
                        Text("将连接至：\(currentServiceLabel)")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        Spacer()
                        if joinMode == .recover {
                            Button("找回并恢复身份") {
                                Task {
                                    if await friends.recoverMembership(recoveryCode: recoveryInput, server: serverText) {
                                        addingGroup = false
                                        recoveryInput = ""
                                    }
                                }
                            }
                            .buttonStyle(.borderedProminent)
                            .disabled(!canProceedJoinForm)
                        } else {
                            Button(joinMode == .create ? "创建小组" : "确认服务并查询") {
                                let requested = joinDetails
                                reviewed = requested
                                if joinMode == .create {
                                    confirm = true
                                } else {
                                    Task {
                                        if let url = URL(string: serverText), friends.openExisting(invite: code, endpoint: url) {
                                            addingGroup = false
                                            return
                                        }
                                        if let name = await friends.groupTitle(invite: code, server: serverText),
                                           requested == joinDetails, addingGroup || friends.activeSession == nil {
                                            joiningTitle = name
                                            confirm = true
                                        }
                                    }
                                }
                            }
                            .buttonStyle(.borderedProminent)
                            .disabled(!canProceedJoinForm)
                        }
                    }
                }
                .textFieldStyle(.roundedBorder)
                .disabled(friends.busy)
                .padding(18)
                .frame(maxWidth: .infinity, alignment: .topLeading)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                friendsGuideCard
            }
        }
    }

    @ViewBuilder
    private var endpointConfigurator: some View {
        VStack(alignment: .leading, spacing: 6) {
            if FriendsServiceConfig.hasOfficialEndpoint {
                HStack {
                    Picker("服务", selection: $friends.serviceMode) {
                        ForEach(FriendsServiceMode.allCases) { mode in
                            Text(mode.rawValue).tag(mode)
                        }
                    }
                    .pickerStyle(.segmented)
                    .labelsHidden()
                    .frame(maxWidth: 230)

                    Spacer()
                    testConnectionButton
                }
                if friends.serviceMode == .custom || showCustomEndpoint {
                    TextField("自定义好友榜服务地址", text: customAddress)
                        .help("远程服务使用 HTTPS。本地联调用 http://127.0.0.1:8765。")
                }
            } else {
                HStack(spacing: 8) {
                    TextField("好友榜服务地址", text: customAddress)
                        .help("远程服务使用 HTTPS。本地联调用 http://127.0.0.1:8765。")
                    testConnectionButton
                }
                Text("官方托管服务上线后将支持免填地址直连；当前可填写自建 HTTPS 地址或本机联调 http://127.0.0.1:8765。")
                    .font(.caption2).foregroundStyle(.secondary)
            }
            if let diagnostic {
                Label(diagnostic.message, systemImage: diagnostic.ok ? "checkmark.circle.fill" : "exclamationmark.triangle.fill")
                    .font(.caption)
                    .foregroundStyle(diagnostic.ok ? .green : .orange)
            }
        }
    }

    private var testConnectionButton: some View {
        Button {
            testingConnection = true
            Task {
                diagnostic = await friends.testConnection(to: serverText)
                testingConnection = false
            }
        } label: {
            Text(testingConnection ? "测试中…" : "测试连接")
        }
        .disabled(testingConnection || serverText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
    }

    private var consent: some View {
        let isCreate = joinMode == .create
        return ScrollView {
            HStack(alignment: .top, spacing: 18) {
                VStack(alignment: .leading, spacing: 14) {
                    Text("确认榜单共享").font(.title2.bold())
                    Text(isCreate ? "创建「\(title)」" : "加入「\(joiningTitle)」").font(.headline)
                    Label("同步服务：\(currentServiceLabel)", systemImage: "server.rack")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Text("小组成员可看到以下内容").font(.callout).foregroundStyle(.secondary)
                    VStack(alignment: .leading, spacing: 8) {
                        Label("组内昵称（\(nickname)）", systemImage: "person.fill")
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
                    if !isCreate {
                        Text("可在好友榜停止共享或退出。挑战共享与双人赛默认关闭，分别确认后参加。")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    Divider().padding(.top, 4)
                    HStack {
                        Spacer()
                        Button("返回") { confirm = false }.disabled(friends.busy)
                        Button(isCreate ? "同意并创建" : "同意并加入") {
                            Task {
                                guard reviewed == joinDetails else { confirm = false; return }
                                if await friends.join(invite: code, title: title, nickname: nickname, create: isCreate, server: serverText) {
                                    addingGroup = false
                                    clearJoinDraft()
                                }
                            }
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(friends.busy)
                    }
                }
                .padding(18)
                .frame(maxWidth: .infinity, alignment: .topLeading)
                .background(cardSurface, in: RoundedRectangle(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.primary.opacity(0.08)).allowsHitTesting(false) }

                friendsGuideCard
            }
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
            guideRow(icon: "person.3.fill", color: .blue,
                     title: "免账号多小组切换",
                     detail: "无需注册手机号或邮箱，可同时加入多个小组并随时通过恢复口令换机迁移。")
            guideRow(icon: "lock.shield.fill", color: .green,
                     title: "隐私可控，随时撤回",
                     detail: "应用统计、快捷键与输入内容不上传。关闭共享立即停发，服务端撤回须等回执。")
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .topLeading)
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

    private func board(_ session: FriendsStore.GroupSession) -> some View {
        let membership = session.membership
        return VStack(alignment: .leading, spacing: 12) {
            boardHeader(session)
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    boardStatus(session)
                    // Scroll columns and member rows together on narrow windows.
                    ScrollView(.horizontal) {
                        rankings(membership)
                            .padding(.bottom, 4)
                    }
                    Divider()
                    groupActivities(membership)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.trailing, 6)
            }
            Divider()
            HStack {
                if let data = friends.board(day) {
                    let refreshed = data.refreshed.formatted(.dateTime.hour().minute())
                    Text("上次更新 \(refreshed)").font(.caption).foregroundStyle(.secondary)
                }
                Spacer()
                Button("每周回顾") { if let recaps = friends.challenge?.recaps, !recaps.isEmpty {
                    ShareWindow.present(RecapStudio(activity: activity, friends: friends, theme: theme, recaps: recaps))
                } }.disabled(friends.challenge?.recaps?.isEmpty != false)
                Button(friends.offline && !friends.challengeSharing ? L10n.t("重试", "Retry") : L10n.t("刷新", "Refresh")) {
                    Task {
                        await friends.refresh(day: day)
                        if boardPeriod == .weekly {
                            await friends.fetchWeeklyBoard(day: activity.today)
                        } else if boardPeriod == .monthly {
                            await friends.fetchMonthlyBoard(month: String(activity.today.prefix(7)))
                        }
                    }
                }
                .disabled(friends.busy)
                Button("晒我的") { controller.open(.share) }
                    .buttonStyle(.borderedProminent)
                    .disabled(!activity.canShareToday)
            }
        }
    }

    private func boardHeader(_ session: FriendsStore.GroupSession) -> some View {
        let membership = session.membership
        return VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                if friends.groups.count > 1 {
                    Menu {
                        ForEach(friends.groups) { item in
                            Button {
                                friends.selectGroup(item.id)
                            } label: {
                                if item.id == session.id {
                                    Label("\(item.membership.title)（\(item.membership.nickname)）", systemImage: "checkmark")
                                } else {
                                    Text("\(item.membership.title)（\(item.membership.nickname)）")
                                }
                            }
                        }
                    } label: {
                        HStack(spacing: 5) {
                            Text(membership.title).font(.title2.bold()).lineLimit(1)
                            Image(systemName: "chevron.down.circle.fill")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .menuStyle(.borderlessButton)
                    .frame(maxWidth: 200, alignment: .leading)
                } else {
                    Text(membership.title).font(.title2.bold()).lineLimit(1)
                }

                Text(friends.serviceOriginLabel(for: session.url))
                    .font(.caption2.weight(.medium))
                    .foregroundStyle(.secondary)
                    .padding(.horizontal, 7)
                    .padding(.vertical, 3)
                    .background(Color.primary.opacity(0.07), in: Capsule())
                    .lineLimit(1)

                if let summary = platformSummaryText(for: friends.board(day)?.members) {
                    Text(summary)
                        .font(.caption2.weight(.medium))
                        .foregroundStyle(theme.primary)
                        .padding(.horizontal, 7)
                        .padding(.vertical, 3)
                        .background(theme.primary.opacity(0.12), in: Capsule())
                        .lineLimit(1)
                }

                Button {
                    joinMode = .join
                    confirm = false
                    diagnostic = nil
                    addingGroup = true
                } label: {
                    Image(systemName: "plus")
                }
                .help("加入或创建新小组")

                Spacer()

                Button("改昵称") {
                    editingNickname = membership.nickname
                    sheet = .nickname
                }
                .disabled(friends.busy || friends.pending == .leave)

                Button("恢复口令") {
                    generatedRecovery = nil
                    recoveryFeedback = ""
                    sheet = .recovery
                }
                .disabled(friends.busy || friends.pending == .leave)

                if canManageGroup {
                    Button("管理") { detail = .management }.disabled(friends.pending == .leave)
                }
            }

            HStack(spacing: 8) {
                Picker("", selection: $boardPeriod) {
                    ForEach(BoardPeriod.allCases) { p in
                        Text(p.label).tag(p)
                    }
                }
                .pickerStyle(.segmented)
                .frame(width: 172)
                .onChange(of: boardPeriod) { value in
                    if value == .weekly {
                        Task { await friends.fetchWeeklyBoard(day: activity.today) }
                    } else if value == .monthly {
                        let month = String(activity.today.prefix(7))
                        Task { await friends.fetchMonthlyBoard(month: month) }
                    }
                }

                if boardPeriod == .daily {
                    Picker("日期", selection: $day) {
                        ForEach(RankDay.recent(), id: \.self) { date in
                            Text(date == activity.today ? L10n.t("今天 · \(RankDay.label(date))", "Today · \(RankDay.label(date))") : RankDay.label(date)).tag(date)
                        }
                    }.labelsHidden().frame(width: 144)
                }
                Spacer(minLength: 4)
                Button { detail = .awards } label: { Label("小组奖章", systemImage: "medal") }
                    .disabled(friends.challenge == nil)

                if friends.invitation != nil {
                    Button { shareInvitation() } label: { Label("邀请好友", systemImage: "person.badge.plus") }
                        .buttonStyle(.borderedProminent)
                        .disabled((friends.challenge.map { $0.weekEnd < activity.today } ?? true) || friends.pending != nil)
                }
            }
        }
    }

    @ViewBuilder
    private func boardStatus(_ session: FriendsStore.GroupSession) -> some View {
        let membership = session.membership
        if session.canShare && activity.canSendScores {
            let latest = friends.board(activity.today)
            let row = latest?.members.first { $0.id == membership.id }
            let status = friends.offline ? L10n.t("等待重试", "Waiting to retry")
                : latest == nil ? L10n.t("等待首次同步", "Waiting for the first sync")
                : row?.presses == nil && row?.distance == nil ? L10n.t("等待首次记录", "Waiting for activity")
                : L10n.t("同步成功", "Synced")
            Text(L10n.t("已加入 · ", "Joined · ") + status).font(.caption).foregroundStyle(.secondary)
        }
        if friends.sharing && friends.pending == nil {
            manualStatusBar
        }
        if friends.challengeSharing { challengeSyncStatus(memberID: membership.id) }
        if !session.privacy.pending.isEmpty || friends.offline || !session.canShare || !activity.canSendScores {
            let bannerText: String = {
                if !session.privacy.identityVerified { return L10n.t("身份或服务待核对，我已停止向本组发送。","Verify membership or service. Sending is stopped.") }
                if session.privacy.staleLeave { return "成员角色已改变，旧退出失效。请前往隐私中心核对。" }
                if session.privacy.unsaved { return "本机未保存，未提交，请重新确认。" }
                if !session.privacy.pending.isEmpty { return L10n.t("我有 \(session.privacy.pending.count) 项撤回等待服务端确认。","\(session.privacy.pending.count) withdrawals awaiting server confirmation.") }
                if session.privacy.paused { return L10n.t("我的共享已暂停，已上传的成绩保留。","My sharing is paused. Previous scores remain.") }
                if session.privacy.blocked || !activity.canSendScores { return "成绩已停发，接续结果请在隐私中心核对。" }
                if session.privacy.recovered && !session.sharing { return "已恢复身份，本机停发。请核对授权和其他设备未知的待办。" }
                if friends.offline {
                    if friends.isLoopback(session.url) && FriendsServiceConfig.hasOfficialEndpoint {
                        return "当前小组连接本机联调地址（未启动）· 可点击右上角「+」加入官方托管小组，或在「设置 → 好友榜」移除本机旧组"
                    }
                    return "当前离线 · 恢复连接后自动补传"
                }
                return session.privacy.withdrawn ? L10n.t("我在本组的共享已撤回","My sharing has been withdrawn") : "本机已停发，服务端授权请在隐私中心核对。"
            }()
            HStack {
                Text(bannerText).frame(maxWidth: .infinity, alignment: .leading)
                Button(L10n.t("管理我的共享", "Manage my sharing")) {
                    controller.openPrivacy("sharing", id:session.id, source:"friends:"+session.id)
                }
                .modifier(ToolReturnFocus(workspace:controller.workspace,id:"friends:"+session.id))
            }
            .font(.caption)
            .padding(8)
            .background(theme.primary.opacity(0.10), in: RoundedRectangle(cornerRadius: 6))
        }
    }

    @ViewBuilder
    private func groupActivities(_ membership: FriendMembership) -> some View {
        if let challenge = friends.challenge {
            let participating = friends.challengeSharing && challenge.weekStart <= activity.today && activity.today <= challenge.weekEnd
            let qKey = participating ? activity.todayQualifyingKey(for: membership.id) : nil
            let qAltKey = participating ? activity.todayQualifyingAltKey(for: membership.id) : nil
            WeeklyTheme(challenge: challenge)
            GroupChallengeCards(
                challenge: challenge,
                qualifyingKey: qKey,
                qualifyingAltKey: qAltKey,
                personalAward: participating ? challenge.personalAwards?
                    .filter { $0.weekStart == challenge.weekStart }
                    .max(by: { $0.resolvedTier < $1.resolvedTier }) : nil,
                theme: theme
            )
            HStack {
                Text(participating
                     ? challenge.contributionPrompt(qualifyingKey: qKey, qualifyingAltKey: qAltKey) ?? "本周挑战进度很棒，继续保持！"
                     : friends.challengeSharing ? "正在等待本周挑战进度更新。"
                     : "参加挑战后，你的常用键和光标里程可以为小组贡献进度。")
                    .font(.caption).foregroundStyle(.secondary)
                Spacer()
                Button(friends.challengeSharing ? "停止挑战共享" : "参加挑战") {
                    if friends.challengeSharing {
                        withdrawingChallenge = friends.activeGroupID
                    } else {
                        confirmingParticipation = friends.activeGroupID
                    }
                }
                .disabled(!friends.challengeSharing && (!friends.sharing || friends.busy || friends.activeSession?.privacy.pending.isEmpty != true))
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

        if friends.challenge == nil && friends.challengeSharing {
            Button(L10n.t("停止挑战共享", "Stop challenge sharing")) {
                withdrawingChallenge = friends.activeGroupID
            }
        }
        PairGameView(friends: friends).id(membership.id)
        CustomEventView(friends: friends).id(membership.id)
    }

    private func rankings(_ membership: FriendMembership) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            if boardPeriod == .weekly {
                periodBoardSection(
                    membership: membership,
                    pressesTitle: L10n.t("本周按键", "Week Presses"),
                    distanceTitle: L10n.t("本周光标", "Week Distance"),
                    kudosTitle: L10n.t("本周获赞", "Week Kudos"),
                    emptyText: friends.busy
                        ? L10n.t("正在加载本周榜单…", "Loading weekly board…")
                        : L10n.t("点击刷新获取本周榜单", "Click Refresh to load weekly board"),
                    members: friends.weeklyBoard?.members
                )
            } else if boardPeriod == .monthly {
                periodBoardSection(
                    membership: membership,
                    pressesTitle: L10n.t("本月按键", "Month Presses"),
                    distanceTitle: L10n.t("本月光标", "Month Distance"),
                    kudosTitle: L10n.t("本月获赞", "Month Kudos"),
                    emptyText: friends.busy
                        ? L10n.t("正在加载本月榜单…", "Loading monthly board…")
                        : L10n.t("点击刷新获取本月榜单", "Click Refresh to load monthly board"),
                    members: friends.monthlyBoard?.members
                )
            } else {
                HStack(spacing: 6) {
                    ForEach(Column.allCases, id: \.self) { column in sortableHeader(column) }
                }
                .padding(.horizontal, 8)
                Divider()
                if friends.board(day) == nil {
                    Text(friends.busy ? L10n.t("正在加载…", "Loading…") : L10n.t("该日期暂无已同步的榜单", "No synced board for this date"))
                        .foregroundStyle(.secondary).frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    VStack(spacing: 0) {
                        ForEach(sortedRows, id: \.row.id) { entry in
                            row(entry.row, rank: entry.rank, own: entry.row.id == membership.id)
                            Divider()
                        }
                    }
                }
            }
        }
    }

    private func challengeSyncStatus(memberID: String) -> some View {
        let week = RhythmDay.week(containing: RankDay.date(activity.today) ?? .now)
        let first = week.first ?? activity.today
        let localMeters = activity.challengeMeters(for: memberID, from: first, through: activity.today)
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
                    Text("今日记录 \(CursorDistance.formatted(meters: activity.todayChallengeMeters(for: memberID))) · 上次同步 \(RankDay.key(receipt.syncedAt)) \(clock)")
                        .foregroundStyle(.secondary)
                } else {
                    Text("今日记录 \(CursorDistance.formatted(meters: activity.todayChallengeMeters(for: memberID))) · 尚无已确认的同步时间")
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

    private var manualStatusBar: some View {
        HStack(spacing: 6) {
            Text(L10n.t("状态", "Status"))
                .font(.caption.weight(.semibold))
                .foregroundStyle(.secondary)
            ForEach(MemberStatusTag.allCases) { tag in
                let active = friends.myStatus == tag.rawValue
                Button {
                    Task { await friends.setMemberStatus(active ? nil : tag.rawValue) }
                } label: {
                    Text(tag.badgeText)
                        .font(.caption2.weight(active ? .semibold : .regular))
                        .padding(.horizontal, 7)
                        .padding(.vertical, 3)
                        .background(active ? theme.tertiary.opacity(0.22) : Color.primary.opacity(0.06), in: Capsule())
                        .overlay(Capsule().strokeBorder(active ? theme.tertiary : .clear, lineWidth: 1))
                }
                .buttonStyle(.plain)
                .disabled(friends.busy)
            }
            if friends.myStatus != nil {
                Button(L10n.t("清除", "Clear")) {
                    Task { await friends.setMemberStatus(nil) }
                }
                .font(.caption2)
                .buttonStyle(.plain)
                .foregroundStyle(.secondary)
            }
            Spacer()
            Text(L10n.t("手动设置 · 次日零点清空 · 不探测应用", "Manual · Clears at midnight · No app tracking"))
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(1)
        }
        .padding(.horizontal, 9)
        .padding(.vertical, 5)
        .background(Color.primary.opacity(0.04), in: RoundedRectangle(cornerRadius: 7))
    }

    @ViewBuilder
    private func periodBoardSection(
        membership: FriendMembership,
        pressesTitle: String,
        distanceTitle: String,
        kudosTitle: String,
        emptyText: String,
        members: [PeriodBoardMember]?
    ) -> some View {
        HStack(spacing: 10) {
            Text(L10n.t("名次", "Rank")).frame(width: 50, alignment: .leading)
            Text(L10n.t("昵称", "Member")).frame(width: 170, alignment: .leading)
            Text(L10n.t("活跃天数", "Active Days")).frame(width: 84, alignment: .trailing)
            Text(pressesTitle).frame(width: 100, alignment: .trailing)
            Text(distanceTitle).frame(width: 110, alignment: .trailing)
            Text(kudosTitle).frame(width: 72, alignment: .trailing)
            Spacer()
        }
        .font(.callout.weight(.semibold))
        .foregroundStyle(.secondary)
        .padding(.horizontal, 8)
        Divider()
        if let members {
            VStack(spacing: 0) {
                ForEach(Array(members.enumerated()), id: \.element.id) { index, item in
                    let own = item.id == membership.id
                    HStack(spacing: 10) {
                        Text("#\(index + 1)").frame(width: 50, alignment: .leading)
                        HStack(spacing: 5) {
                            Text(own ? L10n.t("我 · \(item.nickname)", "Me · \(item.nickname)") : item.nickname)
                                .lineLimit(1).truncationMode(.tail)
                            if let badge = platformBadgeLabel(item.platform) {
                                Text(badge)
                                    .font(.system(size: 9, weight: .semibold))
                                    .foregroundStyle(item.platform == "windows" ? theme.secondary : theme.primary)
                                    .padding(.horizontal, 5).padding(.vertical, 1.5)
                                    .background((item.platform == "windows" ? theme.secondary : theme.primary).opacity(0.14), in: Capsule())
                            }
                            if let statusRaw = item.status, let statusTag = MemberStatusTag(rawValue: statusRaw) {
                                Text(statusTag.emoji).font(.system(size: 10)).help(statusTag.badgeText)
                            }
                        }
                        .frame(width: 170, alignment: .leading)
                        Text("\(item.activeDays)").frame(width: 84, alignment: .trailing)
                        Text(item.presses?.formatted() ?? "—").frame(width: 100, alignment: .trailing)
                        Text(item.distance.map { CursorDistance.formatted(meters: $0 * CursorDistance.referenceMetersPerPoint) } ?? "—")
                            .frame(width: 110, alignment: .trailing)
                        Text("♥ \(item.periodKudos)").frame(width: 72, alignment: .trailing)
                        Spacer()
                    }
                    .fontWeight(own ? .semibold : .regular)
                    .monospacedDigit()
                    .padding(.horizontal, 8).padding(.vertical, 9)
                    .background(own ? theme.primary.opacity(0.12) : .clear, in: RoundedRectangle(cornerRadius: 6))
                    Divider()
                }
            }
        } else {
            Text(emptyText)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    private func platformSummaryText(for members: [FriendRow]?) -> String? {
        guard let members else { return nil }
        let macCount = members.filter { $0.platform == "macos" }.count
        let winCount = members.filter { $0.platform == "windows" }.count
        var parts: [String] = []
        if macCount > 0 { parts.append("Mac \(macCount)") }
        if winCount > 0 { parts.append("Win \(winCount)") }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }

    private func platformBadgeLabel(_ platform: String?) -> String? {
        switch platform {
        case "macos": return "Mac"
        case "windows": return "Win"
        default: return nil
        }
    }

    private func row(_ member: FriendRow, rank: Int?, own: Bool) -> some View {
        HStack(spacing: 6) {
            value(rank?.formatted(), column: .rank)
            HStack(spacing: 5) {
                Text(own ? "我 · \(member.nickname)" : member.nickname)
                    .lineLimit(1)
                    .truncationMode(.tail)
                if let badge = platformBadgeLabel(member.platform) {
                    Text(badge)
                        .font(.system(size: 9, weight: .semibold))
                        .foregroundStyle(member.platform == "windows" ? theme.secondary : theme.primary)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 1.5)
                        .background((member.platform == "windows" ? theme.secondary : theme.primary).opacity(0.14),
                                    in: Capsule())
                        .fixedSize()
                }
                if let statusRaw = member.status, let statusTag = MemberStatusTag(rawValue: statusRaw) {
                    Text(statusTag.emoji)
                        .font(.system(size: 10))
                        .help(statusTag.badgeText)
                }
            }
            .frame(width: Column.nickname.width, alignment: .leading)
            Group {
                if let key = member.topKey, let count = member.topKeyCount {
                    let displayKey = LocalizedKeyName.display(key)
                    HStack(spacing: 5) {
                        Text(displayKey)
                            .lineLimit(1).truncationMode(.tail)
                            .padding(.horizontal, 6).padding(.vertical, 3)
                            .background(Color.primary.opacity(0.1), in: RoundedRectangle(cornerRadius: 5))
                        Text(L10n.t("\(count.formatted()) 次", "\(count.formatted())")).foregroundStyle(.secondary).fixedSize()
                    }
                    .help("\(displayKey) · \(count.formatted())")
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
            kudosCell(member, own: own)
        }
        .fontWeight(own ? .semibold : .regular)
        .monospacedDigit()
        .padding(.horizontal, 8).padding(.vertical, 9)
        .background(own ? theme.primary.opacity(0.12) : .clear, in: RoundedRectangle(cornerRadius: 6))
    }

    @ViewBuilder
    private func kudosCell(_ member: FriendRow, own: Bool) -> some View {
        let count = member.kudosToday ?? 0
        let liked = member.likedByMe == true
        let weekCount = member.kudosWeek ?? count
        if own {
            HStack(spacing: 3) {
                Image(systemName: count > 0 ? "heart.fill" : "heart")
                    .font(.caption)
                    .foregroundStyle(count > 0 ? theme.highlight : .secondary.opacity(0.6))
                if count > 0 {
                    Text("\(count)").font(.caption)
                }
            }
            .frame(width: Column.kudos.width, alignment: .trailing)
            .help("本周获赞 \(weekCount) 次")
        } else {
            Button {
                Task { await friends.toggleKudos(targetMemberID: member.id, day: day) }
            } label: {
                HStack(spacing: 3) {
                    Image(systemName: liked ? "heart.fill" : "heart")
                        .font(.caption)
                        .foregroundStyle(liked ? theme.highlight : .secondary)
                    if count > 0 {
                        Text("\(count)").font(.caption).foregroundStyle(liked ? theme.highlight : .primary)
                    }
                }
                .padding(.horizontal, 5)
                .padding(.vertical, 3)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .disabled(!friends.sharing || friends.offline || friends.busy || friends.pending != nil)
            .frame(width: Column.kudos.width, alignment: .trailing)
            .help(liked ? "取消点赞 · 本周获赞 \(weekCount) 次" : "给 TA 点赞 · 本周获赞 \(weekCount) 次")
        }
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
                let others = friends.managedMembers.filter { $0.id != membership.id }
                HStack {
                    Text("邀请码").foregroundStyle(.secondary)
                    Text(invite).monospaced().textSelection(.enabled)
                    Spacer()
                    Button("复制") {
                        NSPasteboard.general.clearContents()
                        NSPasteboard.general.setString(invite, forType: .string)
                        inviteFeedback = "邀请码已复制"
                    }
                    Button("更换邀请码…") {
                        confirmingRotation = true
                    }.disabled(friends.busy || friends.pending != nil)
                }
                if !inviteFeedback.isEmpty { Text(inviteFeedback).font(.caption).foregroundStyle(.secondary) }
                Divider()
                if others.isEmpty {
                    Text("暂无其他小组成员。").font(.caption).foregroundStyle(.secondary)
                        .padding(.vertical, 6)
                } else {
                    ScrollView {
                        ForEach(others) { member in
                            HStack(spacing: 8) {
                                Text(member.nickname)
                                Spacer()
                                Button("设为群主…") {
                                    if let group = friends.activeSession, let role = group.privacy.remote {
                                        transferring = TransferReview(member: member, group: group.id, title: group.membership.title, role: role)
                                    }
                                }
                                .disabled(friends.busy || friends.pending != nil || friends.offline || friends.activeSession?.privacy.identityVerified != true)
                                Button("移除…", role: .destructive) { removing = member }
                                    .disabled(friends.busy || friends.pending != nil)
                            }.padding(.vertical, 4)
                        }
                    }.frame(maxHeight: 140)
                }
                Text("群主退出前须先转让。转让成功后你仍是普通成员，退出需另行确认。")
                    .font(.caption2).foregroundStyle(.secondary)
            }
            if let notice = friends.notice { Text(notice).font(.caption).foregroundStyle(.orange) }
        }
        .padding(.vertical, 8)
        .frame(maxWidth: .infinity, alignment: .leading)
        .task { await friends.loadMembers() }
        .alert(L10n.t("更换邀请码？", "Replace invite code?"), isPresented: $confirmingRotation) {
            Button(L10n.t("取消", "Cancel"), role: .cancel) {}
            Button(L10n.t("更换", "Replace"), role: .destructive) {
                inviteFeedback = ""
                Task { await friends.rotateInvite() }
            }
        } message: {
            Text(L10n.t("旧邀请码将立即失效。", "The existing invite code will stop working immediately."))
        }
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
        .alert("转让群主身份？", isPresented: Binding(
            get: { transferring != nil }, set: { if !$0 { transferring = nil } }
        ), presenting: transferring) { review in
            Button("取消", role: .cancel) { transferring = nil }
            Button("确认转让", role: .destructive) {
                transferring = nil
                Task {
                    if friends.activeSession?.id == review.group,
                       friends.activeSession?.privacy.remote == review.role,
                       await friends.transferOwner(to: review.member.id, for: review.group) {
                        detail = nil
                    }
                }
            }
        } message: { review in
            Text("转让后，\(review.member.nickname) 将成为「\(review.title)」的新群主并接管邀请码与成员管理。你仍是普通成员，退出需另行确认。")
        }
    }

    private var nicknameSheet: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("修改组内昵称").font(.title3.bold())
            TextField("新昵称（1 到 24 个可见字符）", text: $editingNickname)
                .textFieldStyle(.roundedBorder)
            Text("仅修改当前小组中的展示名称，历史与本周趣榜会即时更新。")
                .font(.caption).foregroundStyle(.secondary)
            if let notice = friends.notice { Text(notice).font(.caption).foregroundStyle(.orange) }
            HStack {
                Spacer()
                Button(L10n.t("取消", "Cancel")) { sheet = nil }.keyboardShortcut(.cancelAction)
                Button(L10n.t("保存", "Save")) {
                    Task {
                        if await friends.updateNickname(editingNickname) {
                            sheet = nil
                        }
                    }
                }
                .keyboardShortcut(.defaultAction)
                .disabled(friends.busy || editingNickname.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }
        }
        .padding(20)
        .frame(width: 380)
    }

    private var recoverySheet: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("小组身份恢复口令").font(.title3.bold())
            Text("一次性口令 7 天有效。恢复后旧凭证失效，新设备仅恢复小组身份，不恢复发送。旧设备的离线待办无法随口令迁移，请核对服务端状态。")
                .font(.caption).foregroundStyle(.secondary)

            if let reply = generatedRecovery {
                VStack(alignment: .leading, spacing: 8) {
                    Text(reply.recoveryCode)
                        .font(.title3.monospaced().bold())
                        .textSelection(.enabled)
                        .frame(maxWidth: .infinity, alignment: .center)
                        .padding(10)
                        .background(Color.primary.opacity(0.06), in: RoundedRectangle(cornerRadius: 8))
                    HStack {
                        Text("有效期至 \(reply.expiresAt)（单次有效）")
                            .font(.caption2).foregroundStyle(.secondary)
                        Spacer()
                        Button("复制口令") {
                            NSPasteboard.general.clearContents()
                            let ok = NSPasteboard.general.setString(reply.recoveryCode, forType: .string)
                            recoveryFeedback = ok ? "已复制恢复口令，请妥善保存" : "复制失败"
                        }
                    }
                    if !recoveryFeedback.isEmpty {
                        Text(recoveryFeedback).font(.caption).foregroundStyle(.green)
                    }
                }
            }

            if let notice = friends.notice { Text(notice).font(.caption).foregroundStyle(.orange) }

            HStack {
                Button(generatedRecovery == nil ? "生成恢复口令" : "重新生成") {
                    recoveryFeedback = ""
                    let token = UUID()
                    recoveryRequest = token
                    Task {
                        let result = await friends.generateRecoveryCode()
                        guard token == recoveryRequest, sheet == .recovery else { return }
                        generatedRecovery = result
                    }
                }
                .disabled(friends.busy)
                Spacer()
                Button(L10n.t("完成", "Done")) { sheet = nil }.keyboardShortcut(.defaultAction)
            }
        }
        .padding(20)
        .frame(width: 450)
    }
}

private struct InvitationStudio: View {
    @ObservedObject var activity: ActivityStore
    @ObservedObject var friends: FriendsStore
    let theme: AppTheme
    @State private var inviteFeedback = ""
    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text(inviteFeedback).font(.caption)
                Button(L10n.t("复制邀请链接", "Copy invite link")) {
                    guard let link = friends.invitation?.link else { return }
                    NSPasteboard.general.clearContents()
                    inviteFeedback = NSPasteboard.general.setString(link.absoluteString, forType: .string)
                        ? L10n.t("已复制链接", "Link copied") : L10n.t("复制失败", "Copy failed")
                }.disabled(friends.pending != nil || friends.offline)
            }.padding(8)
            ShareView(activity: activity, theme: theme, friends: friends, template: "invite")
        }
    }
}

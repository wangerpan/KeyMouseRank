import AppKit
import Security

enum FriendsServiceMode: String, Codable, CaseIterable, Identifiable {
    case official = "官方托管"
    case custom = "自定义 / 自建"

    var id: Self { self }
}

enum FriendsServiceConfig {
    static var officialEndpoint: String {
        if let plist = Bundle.main.object(forInfoDictionaryKey: "FriendsOfficialEndpoint") as? String,
           let url = groupServerURL(plist) {
            return url.absoluteString
        }
        if let env = ProcessInfo.processInfo.environment["KMR_OFFICIAL_ENDPOINT"],
           let url = groupServerURL(env) {
            return url.absoluteString
        }
        return ""
    }

    static var hasOfficialEndpoint: Bool { !officialEndpoint.isEmpty }
}

struct ConnectionDiagnostic {
    let ok: Bool
    let latencyMs: Int?
    let version: String?
    let capabilities: [String]
    let message: String
}

struct FriendRow: Codable, Identifiable {
    var id: String
    var nickname: String
    var presses: Int?
    var distance: Double?
    var topKey: String?
    var topKeyCount: Int?
    var leftClicks: Int?
    var rightClicks: Int?
    var platform: String?
    var status: String?
    var kudosToday: Int?
    var kudosWeek: Int?
    var likedByMe: Bool?
}

enum MemberStatusTag: String, CaseIterable, Identifiable {
    case coding
    case grinding
    case meeting
    case chilling
    case focus

    var id: Self { self }

    var emoji: String {
        switch self {
        case .coding: return "💻"
        case .grinding: return "🔥"
        case .meeting: return "🎙️"
        case .chilling: return "☕"
        case .focus: return "🎧"
        }
    }

    var label: String {
        switch self {
        case .coding: return L10n.t("专注编码", "Coding")
        case .grinding: return L10n.t("疯狂赶需求", "Shipping")
        case .meeting: return L10n.t("开会沟通中", "In Meeting")
        case .chilling: return L10n.t("摸鱼充电中", "Chilling")
        case .focus: return L10n.t("勿扰冲刺", "Deep Focus")
        }
    }

    var badgeText: String { "\(emoji) \(label)" }
}

struct PeriodBoardMember: Codable, Identifiable {
    let id: String
    let nickname: String
    let presses: Int?
    let distance: Double?
    let activeDays: Int
    let kudosMonth: Int?
    let kudosWeek: Int?
    let platform: String?
    let status: String?

    var periodKudos: Int { kudosWeek ?? kudosMonth ?? 0 }
}

typealias MonthlyBoardMember = PeriodBoardMember

struct WeeklyBoardResponse: Codable {
    let weekStart: String
    let weekEnd: String
    let members: [PeriodBoardMember]
}

struct MonthlyBoardResponse: Codable {
    let month: String
    let members: [PeriodBoardMember]
}

struct GroupAward: Decodable, Identifiable {
    enum Kind: String, Decodable {
        case keys, marathon, marathon_2k, marathon_5k, marathon_10k, scroll_surfer

        var title: String {
            switch self {
            case .keys: return L10n.t("键帽收集奖章", "Keycap Collector")
            case .marathon: return L10n.t("光标迷你马拉松奖章", "Cursor Mini Marathon")
            case .marathon_2k: return L10n.t("马拉松青铜奖章", "Marathon Bronze")
            case .marathon_5k: return L10n.t("马拉松白银奖章", "Marathon Silver")
            case .marathon_10k: return L10n.t("马拉松黄金奖章", "Marathon Gold")
            case .scroll_surfer: return L10n.t("滚轮冲浪手奖章", "Scroll Surfer")
            }
        }

        var badgeLabel: String {
            switch self {
            case .keys: return L10n.t("6 键", "6 keys")
            case .marathon: return "1 km"
            case .marathon_2k: return "2 km"
            case .marathon_5k: return "5 km"
            case .marathon_10k: return "10 km"
            case .scroll_surfer: return "100 m"
            }
        }

        var goalDescription: String {
            switch self {
            case .keys: return L10n.t("集齐 6 种键帽", "Collect 6 keycaps")
            case .marathon: return L10n.t("完成 1,000 米", "Reach 1,000 m")
            case .marathon_2k: return L10n.t("完成 2,000 米（青铜）", "Reach 2,000 m (Bronze)")
            case .marathon_5k: return L10n.t("完成 5,000 米（白银）", "Reach 5,000 m (Silver)")
            case .marathon_10k: return L10n.t("完成 10,000 米（黄金）", "Reach 10,000 m (Gold)")
            case .scroll_surfer: return L10n.t("累计滚轮 100 米", "Scroll 100 m")
            }
        }
    }

    let id: String
    let kind: Kind
    let weekStart: String
    let completed: String
    let keys: [String]
    let meters: Double
}

struct GroupFunAward: Decodable, Identifiable {
    let title: String
    let nickname: String
    let detail: String

    var id: String { "\(title):\(nickname)" }
}

struct GroupKeyMatch: Decodable {
    let keys: [String]
    let memberCount: Int

    func description(weekly: Bool = false) -> String {
        let names = keys.prefix(2).map { "「\($0)」" }.joined(separator: "、")
        if keys.count == 1 {
            return "\(memberCount) 位成员的最常用键\(weekly ? "曾是" : "都是")\(names)"
        }
        let others = keys.count > 2 ? "等 \(keys.count) 种键" : ""
        return "\(names)\(others)各\(weekly ? "曾是" : "是") \(memberCount) 位成员的最常用键"
    }
}

struct GroupWeeklyRecap: Decodable, Identifiable {
    let weekStart: String
    let weekEnd: String
    let keys: [String]
    let meters: Double
    let match: GroupKeyMatch?
    let funAwards: [GroupFunAward]?

    var id: String { weekStart }
    var weekLabel: String { "\(RankDay.label(weekStart))–\(RankDay.label(weekEnd))" }
}

struct PersonalMarathonAward: Decodable, Identifiable {
    let weekStart: String
    let completed: String
    let tier: Int?

    var id: String { "\(weekStart):\(tier ?? 1000)" }
    var resolvedTier: Int { tier ?? 1_000 }
    var tierLabel: String { "\(resolvedTier / 1_000) 公里" }
}

struct ChallengeSyncReceipt: Codable {
    let weekStart: String
    let meters: Double
    let syncedAt: Date
}

struct GroupChallenge: Decodable {
    let weekStart: String
    let weekEnd: String
    let keys: [String]
    let meters: Double
    let contributors: Int
    let marathonComplete: Bool
    let participating: Bool
    let awards: [GroupAward]
    let snapshotDay: String?
    let todayMatch: GroupKeyMatch?
    let recaps: [GroupWeeklyRecap]?
    let ownMeters: Double?
    let ownKeyParticipation: Bool?
    let scrollMeters: Double?
    let ownScrollMeters: Double?
    let scrollGoal: Double?
    let scrollComplete: Bool?
    let personalAwards: [PersonalMarathonAward]?
    let membership: FriendMembership?

    var weekLabel: String { "\(RankDay.label(weekStart))–\(RankDay.label(weekEnd))" }

    func keyMatch(on day: String) -> GroupKeyMatch? {
        snapshotDay == day ? todayMatch : nil
    }
}

struct GroupInvitation: Equatable {
    let endpoint: URL?
    let code: String

    var schemeLink: URL? {
        var components = URLComponents()
        components.scheme = "keymouserank"
        components.host = "join"
        var items = [URLQueryItem(name: "invite", value: code)]
        if let endpoint {
            items.insert(URLQueryItem(name: "server", value: endpoint.absoluteString), at: 0)
        }
        components.queryItems = items
        return components.url
    }

    var landingLink: URL? {
        guard let endpoint else { return schemeLink }
        if endpoint.scheme == "https" {
            var components = URLComponents(url: endpoint, resolvingAgainstBaseURL: false)
            let basePath = (components?.path ?? "").trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            components?.path = (basePath.isEmpty ? "" : "/" + basePath) + "/join/\(code)"
            components?.query = nil
            components?.fragment = nil
            return components?.url ?? schemeLink
        }
        return schemeLink
    }

    var link: URL? { landingLink }

    static func parse(_ url: URL) -> Self? {
        guard let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
              components.scheme == "keymouserank", components.host == "join", components.path.isEmpty,
              components.user == nil, components.password == nil, components.port == nil, components.fragment == nil,
              let items = components.queryItems, !items.isEmpty, items.count <= 2,
              let code = items.first(where: { $0.name == "invite" })?.value?.uppercased(),
              code.range(of: "^[A-Z2-9]{8}$", options: .regularExpression) != nil else { return nil }
        if items.count == 1 {
            let official = groupServerURL(FriendsServiceConfig.officialEndpoint)
            return Self(endpoint: official, code: code)
        }
        guard let server = items.first(where: { $0.name == "server" })?.value,
              let endpoint = groupServerURL(server) else { return nil }
        return Self(endpoint: endpoint, code: code)
    }
}

private func groupServerURL(_ value: String) -> URL? {
    let text = value.trimmingCharacters(in: .whitespacesAndNewlines)
    guard let url = URL(string: text), let host = url.host, !host.isEmpty,
          url.user == nil, url.password == nil, url.query == nil, url.fragment == nil,
          url.scheme == "https" || (url.scheme == "http" && ["127.0.0.1", "localhost"].contains(host))
    else { return nil }
    var normalized = URLComponents(url: url, resolvingAgainstBaseURL: false)
    if normalized?.path == "/" { normalized?.path = "" }
    return normalized?.url ?? url
}

private func sameEndpoint(_ lhs: URL, _ rhs: URL) -> Bool {
    lhs.scheme?.lowercased() == rhs.scheme?.lowercased() &&
        lhs.host?.lowercased() == rhs.host?.lowercased() &&
        lhs.port == rhs.port &&
        lhs.path.trimmingCharacters(in: CharacterSet(charactersIn: "/")) ==
            rhs.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
}

struct FriendBoard: Codable {
    var members: [FriendRow]
    var refreshed: Date
}

struct FriendMembership: Codable, Equatable {
    var id: String
    var title: String
    var nickname: String
    var owner: Bool
    var invite: String?
}

struct RecoveryCodeReply: Decodable {
    let recoveryCode: String
    let expiresAt: String
}

private struct MembershipReply: Decodable {
    var membership: FriendMembership
    var token: String
    var sharing: Bool?
    var challengeSharing: Bool?
}

private struct MembershipWrapper: Decodable {
    var membership: FriendMembership
}

private struct HealthReply: Decodable {
    var ready: Bool
    var version: String?
    var capabilities: [String]?
}

private struct JoinRequest: Encodable {
    var title: String?
    var invite: String?
    var nickname: String
}

private struct SharingRequest: Encodable { var enabled: Bool }
private struct ScoreRequest: Encodable { var scores: [SharedScore] }
private struct ChallengeScoreRequest: Encodable { var scores: [ChallengeScore] }
private struct NicknameRequest: Encodable { var nickname: String }
private struct NicknameReply: Decodable { var nickname: String }
private struct PlatformRequest: Encodable {
    var platform: String?
    enum CodingKeys: String, CodingKey { case platform }
    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        if let platform {
            try container.encode(platform, forKey: .platform)
        } else {
            try container.encodeNil(forKey: .platform)
        }
    }
}
private struct PlatformReply: Decodable { var platform: String? }
private struct StatusRequest: Encodable {
    var status: String?
    enum CodingKeys: String, CodingKey { case status }
    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        if let status {
            try container.encode(status, forKey: .status)
        } else {
            try container.encodeNil(forKey: .status)
        }
    }
}
private struct StatusReply: Decodable { var status: String?; var statusDay: String? }
private struct KudosRequest: Encodable { var targetMemberId: String; var day: String }
private struct KudosReply: Decodable {
    var day: String
    var targetMemberId: String
    var liked: Bool
    var count: Int
}
private struct TransferOwnerRequest: Encodable { var targetMemberId: String }
private struct RecoverRequest: Encodable { var recoveryCode: String }
private struct ErrorReply: Decodable { var message: String }
private struct InviteReply: Decodable { var invite: String }
private struct InviteLookup: Encodable { var invite: String }
private struct GroupTitle: Decodable { var title: String }

private enum FriendsError: LocalizedError {
    case endpoint, expired, invalidResponse, keychain, notFound(String), rejected(String), finalRejection(String)

    var errorDescription: String? {
        switch self {
        case .endpoint: return "请填写好友榜服务地址。远程服务需要使用 HTTPS。"
        case .expired: return "你已退出小组，或小组已被解散。"
        case .invalidResponse: return "好友榜服务返回了无法识别的结果。"
        case .keychain: return "无法访问 macOS 钥匙串，请检查后重试。"
        case .notFound(let message), .rejected(let message), .finalRejection(let message): return message
        }
    }
}

private final class FriendsSessionDelegate: NSObject, URLSessionTaskDelegate, Sendable {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest) async -> URLRequest? { nil }
}

struct ReleaseMetadata: Decodable {
    let tag_name: String
    let html_url: String

    static func githubRelease(location: String) -> ReleaseMetadata? {
        let prefix = "https://github.com/wangerpan/KeyMouseRank/releases/tag/"
        guard location.hasPrefix(prefix) else { return nil }
        let tag = String(location.dropFirst(prefix.count))
        guard tag.range(of: #"^v[0-9]+\.[0-9]+\.[0-9]+$"#, options: .regularExpression) != nil else { return nil }
        return ReleaseMetadata(tag_name: tag, html_url: location)
    }

    static func fetch(_ url: URL) async throws -> ReleaseMetadata {
        let session = URLSession(configuration: .ephemeral, delegate: FriendsSessionDelegate(), delegateQueue: nil)
        defer { session.finishTasksAndInvalidate() }
        var request = URLRequest(url: url, timeoutInterval: 8)
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw URLError(.badServerResponse) }
        if http.statusCode == 404 && url.host == "keymouserank.objwep.chatgpt.site" {
            // Read GitHub's release tag without following redirects or sending any member data.
            var latest = URLRequest(url: URL(string: "https://github.com/wangerpan/KeyMouseRank/releases/latest")!,
                                    timeoutInterval: 8)
            latest.httpMethod = "HEAD"
            let (_, result) = try await session.data(for: latest)
            guard let redirect = result as? HTTPURLResponse, redirect.statusCode == 302,
                  let location = redirect.value(forHTTPHeaderField: "Location"),
                  let release = githubRelease(location: location) else { throw URLError(.badServerResponse) }
            return release
        }
        guard (200..<300).contains(http.statusCode) else { throw URLError(.badServerResponse) }
        return try JSONDecoder().decode(ReleaseMetadata.self, from: data)
    }
}

@MainActor
final class FriendsStore: ObservableObject {
    enum Pending: String, Codable { case disable, leave, disableChallenge }

    struct GroupSession: Codable, Identifiable {
        var membership: FriendMembership
        var url: URL
        var sharing: Bool
        var pending: Pending?
        var challengeSharing: Bool?
        var sharePlatform: Bool?
        var challengeReceipt: ChallengeSyncReceipt?
        var pairDisable: Bool?
        var pairRemovals: [String]?
        var pairWaiting: Bool { pairDisable == true || pairRemovals?.isEmpty == false }
        var events: CustomEventList?
        var eventRemovals: [String: Bool]?
        var legacyVersion: String?
        var eventsStale: Bool?
        var cache: [String: FriendBoard] = [:]

        var id: String { membership.id }
    }

    private struct WorkspaceState: Codable {
        var groups: [GroupSession]
        var activeGroupID: String?
    }

    private struct LegacyState: Codable {
        var membership: FriendMembership
        var url: URL
        var sharing: Bool
        var pending: Pending?
        var challengeSharing: Bool?
        var challengeReceipt: ChallengeSyncReceipt?
        var cache: [String: FriendBoard] = [:]
    }

    @Published private var workspace = WorkspaceState(groups: [], activeGroupID: nil)
    @Published private(set) var busy = false
    @Published private(set) var offlineByGroup: [String: Bool] = [:]
    @Published private(set) var managedMembersByGroup: [String: [FriendRow]] = [:]
    @Published private(set) var challengesByGroup: [String: GroupChallenge] = [:]
    @Published private(set) var monthlyBoardsByGroup: [String: MonthlyBoardResponse] = [:]
    @Published private(set) var weeklyBoardsByGroup: [String: WeeklyBoardResponse] = [:]
    @Published private(set) var myStatusByGroup: [String: String] = [:]
    @Published private(set) var notice: String?
    @Published private(set) var incomingInvitation: GroupInvitation?
    @Published var serviceMode: FriendsServiceMode {
        didSet { UserDefaults.standard.set(serviceMode.rawValue, forKey: serviceModeKey) }
    }
    @Published var endpoint: String {
        didSet { UserDefaults.standard.set(endpoint, forKey: "friendsEndpoint") }
    }

    private let activity: ActivityStore
    private var queuedRefresh: String?
    private var silentRefreshing = false
    private(set) var lastForegroundRefreshAt: Date = .distantPast
    private var timer: Timer?
    private let session: URLSession
    private let keychainService = "com.opc.keymouserank.friends"
    private let stateKey = "friendsState"
    private let serviceModeKey = "friendsServiceMode"

    var groups: [GroupSession] { workspace.groups }
    var activeGroupID: String? {
        if let id = workspace.activeGroupID, workspace.groups.contains(where: { $0.id == id }) {
            return id
        }
        return workspace.groups.first?.id
    }
    var activeSession: GroupSession? {
        guard let id = activeGroupID else { return nil }
        return workspace.groups.first { $0.id == id }
    }

    var membership: FriendMembership? { activeSession?.membership }
    var sharing: Bool { activeSession?.sharing == true }
    var pending: Pending? { activeSession?.pending }
    var challengeSharing: Bool { activeSession?.sharing == true && activeSession?.challengeSharing == true }
    var sharePlatform: Bool { activeSession?.sharing == true && activeSession?.sharePlatform == true }
    var challengeReceipt: ChallengeSyncReceipt? { activeSession?.challengeReceipt }
    var offline: Bool { activeGroupID.flatMap { offlineByGroup[$0] } ?? false }
    var challenge: GroupChallenge? { activeGroupID.flatMap { challengesByGroup[$0] } }
    var monthlyBoard: MonthlyBoardResponse? { activeGroupID.flatMap { monthlyBoardsByGroup[$0] } }
    var weeklyBoard: WeeklyBoardResponse? { activeGroupID.flatMap { weeklyBoardsByGroup[$0] } }
    var myStatus: String? { activeGroupID.flatMap { myStatusByGroup[$0] } }
    var managedMembers: [FriendRow] { activeGroupID.flatMap { managedMembersByGroup[$0] } ?? [] }
    var invitation: GroupInvitation? {
        guard let activeSession, let code = activeSession.membership.invite else { return nil }
        return GroupInvitation(endpoint: activeSession.url, code: code)
    }

    var activeEndpointText: String {
        switch serviceMode {
        case .official: return FriendsServiceConfig.officialEndpoint
        case .custom: return endpoint
        }
    }

    init(activity: ActivityStore) {
        self.activity = activity
        let initialEndpoint = UserDefaults.standard.string(forKey: "friendsEndpoint") ?? ""
        endpoint = initialEndpoint
        let storedMode = UserDefaults.standard.string(forKey: serviceModeKey).flatMap(FriendsServiceMode.init(rawValue:))
        if let storedMode {
            if storedMode == .official && !FriendsServiceConfig.hasOfficialEndpoint {
                serviceMode = .custom
            } else if storedMode == .custom,
                      FriendsServiceConfig.hasOfficialEndpoint,
                      let initialURL = groupServerURL(initialEndpoint),
                      let officialURL = groupServerURL(FriendsServiceConfig.officialEndpoint),
                      sameEndpoint(initialURL, officialURL) {
                serviceMode = .official
            } else {
                serviceMode = storedMode
            }
        } else if FriendsServiceConfig.hasOfficialEndpoint && initialEndpoint.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            serviceMode = .official
        } else {
            serviceMode = .custom
        }
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 8
        config.timeoutIntervalForResource = 12
        session = URLSession(configuration: config, delegate: FriendsSessionDelegate(), delegateQueue: nil)
        if let data = UserDefaults.standard.data(forKey: stateKey) {
            if let decoded = try? JSONDecoder().decode(WorkspaceState.self, from: data) {
                workspace = decoded
            } else if let legacy = try? JSONDecoder().decode(LegacyState.self, from: data) {
                let session = GroupSession(
                    membership: legacy.membership,
                    url: legacy.url,
                    sharing: legacy.sharing,
                    pending: legacy.pending,
                    challengeSharing: legacy.challengeSharing,
                    challengeReceipt: legacy.challengeReceipt,
                    cache: legacy.cache
                )
                workspace = WorkspaceState(groups: [session], activeGroupID: session.id)
                activity.migrateLegacyGroupData(to: session.id)
                persist()
            }
        }
        syncActivityFlags()
        timer = Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { [weak self] _ in
            Task { @MainActor in await self?.refreshAll(day: RankDay.key()) }
        }
        Task { await refreshAll(day: RankDay.key()) }
    }

    func session(for groupID: String) -> GroupSession? {
        workspace.groups.first { $0.id == groupID }
    }

    func isLoopback(_ url: URL) -> Bool {
        ["127.0.0.1", "localhost"].contains(url.host ?? "")
    }

    func forceRemoveLocalGroup(groupID: String) {
        resetLocalMembership(for: groupID)
        notice = nil
    }

    func serviceOriginLabel(for url: URL) -> String {
        if let official = groupServerURL(FriendsServiceConfig.officialEndpoint), sameEndpoint(url, official) {
            return "官方托管服务"
        }
        if isLoopback(url) {
            return "本机联调（\(url.host ?? "127.0.0.1")）"
        }
        return "自定义服务（\(url.host ?? url.absoluteString)）"
    }

    func selectGroup(_ id: String) {
        guard workspace.groups.contains(where: { $0.id == id }) else { return }
        workspace.activeGroupID = id
        notice = nil
        persist()
        Task { await refresh(day: RankDay.key()) }
    }

    func board(_ day: String) -> FriendBoard? { activeSession?.cache[day] }

    func ranked(_ day: String) -> [(row: FriendRow, rank: Int?)] {
        let rows = (board(day)?.members ?? []).sorted {
            let first = $0.presses ?? -1, second = $1.presses ?? -1
            if first != second { return first > second }
            if $0.nickname != $1.nickname { return $0.nickname < $1.nickname }
            return $0.id < $1.id
        }
        var previous: Int?
        var rank = 0
        return rows.enumerated().map { position, row in
            guard let value = row.presses else { return (row, nil) }
            if value != previous { rank = position + 1; previous = value }
            return (row, rank)
        }
    }

    var todayPressRank: Int? {
        guard !offline, sharing, let membership, let board = board(RankDay.key()),
              (0..<600).contains(Date.now.timeIntervalSince(board.refreshed)) else { return nil }
        return ranked(RankDay.key()).first { $0.row.id == membership.id }?.rank
    }

    func acceptInvitation(_ url: URL) -> Bool {
        guard let invitation = GroupInvitation.parse(url) else { return false }
        if let existing = workspace.groups.first(where: { session in
            session.membership.invite?.uppercased() == invitation.code &&
            (invitation.endpoint.map { sameEndpoint(session.url, $0) } ?? true)
        }) {
            workspace.activeGroupID = existing.id
            incomingInvitation = nil
            notice = "已切换至小组「\(existing.membership.title)」。"
            persist()
            return true
        }
        // A link is untrusted. Stage it without rewriting the user's preferred server.
        incomingInvitation = invitation
        return true
    }

    func clearIncomingInvitation() {
        incomingInvitation = nil
    }

    func testConnection(to rawEndpoint: String? = nil) async -> ConnectionDiagnostic {
        let targetText = rawEndpoint ?? activeEndpointText
        guard let url = groupServerURL(targetText) else {
            return ConnectionDiagnostic(
                ok: false, latencyMs: nil, version: nil, capabilities: [],
                message: FriendsError.endpoint.localizedDescription
            )
        }
        let started = Date()
        do {
            let data = try await fetch(url, "health")
            let ms = max(1, Int((Date().timeIntervalSince(started) * 1000).rounded()))
            let reply = try JSONDecoder().decode(HealthReply.self, from: data)
            guard reply.ready else {
                return ConnectionDiagnostic(
                    ok: false, latencyMs: ms, version: reply.version, capabilities: reply.capabilities ?? [],
                    message: "服务暂未就绪。"
                )
            }
            let versionNote = reply.version.map { " · 服务端 v\($0)" } ?? ""
            let pairNote = reply.capabilities?.contains("pair_guess_v1") == true
                ? L10n.t("支持双人赛", "Pair games supported")
                : L10n.t("此服务暂不支持双人赛", "Pair games unavailable on this server")
            return ConnectionDiagnostic(
                ok: true, latencyMs: ms, version: reply.version, capabilities: reply.capabilities ?? [],
                message: "连接正常 · \(ms) ms\(versionNote) · \(pairNote)"
            )
        } catch {
            return ConnectionDiagnostic(
                ok: false, latencyMs: nil, version: nil, capabilities: [],
                message: error.localizedDescription
            )
        }
    }

    func openExisting(invite: String, endpoint: URL) -> Bool {
        guard let existing = groups.first(where: {
            $0.membership.invite?.uppercased() == invite.uppercased() && sameEndpoint($0.url, endpoint)
        }) else { return false }
        selectGroup(existing.id)
        incomingInvitation = nil
        notice = L10n.t("已打开已加入的小组。", "Opened your existing group.")
        return true
    }

    func groupTitle(invite: String, server: String? = nil) async -> String? {
        var title: String?
        await perform(trackGroupID: nil) {
            guard let url = groupServerURL(server ?? self.activeEndpointText) else { throw FriendsError.endpoint }
            let data = try await self.fetch(url, "v1/invitations/lookup", method: "POST",
                                            body: try JSONEncoder().encode(InviteLookup(invite: invite)))
            title = try JSONDecoder().decode(GroupTitle.self, from: data).title
        }
        return title
    }

    func join(invite: String, title: String, nickname: String, create: Bool, server: String? = nil) async -> Bool {
        var succeeded = false
        await perform(trackGroupID: nil) {
            guard let base = groupServerURL(server ?? self.activeEndpointText) else { throw FriendsError.endpoint }
            if !create, self.openExisting(invite: invite, endpoint: base) { succeeded = true; return }
            let payload = JoinRequest(title: create ? title : nil, invite: create ? nil : invite, nickname: nickname)
            let data: Data
            do {
                data = try await self.fetch(base, create ? "v1/groups" : "v1/memberships", method: "POST",
                                            body: try JSONEncoder().encode(payload))
            } catch is URLError {
                throw FriendsError.rejected(L10n.t("尚未确认是否加入。请先检查小组列表，或向群主核对昵称后再试。", "Membership not confirmed. Check your groups or ask the owner before retrying."))
            }
            let result = try JSONDecoder().decode(MembershipReply.self, from: data)
            do {
                try self.storeToken(result.token, for: result.membership.id)
            } catch {
                _ = try? await self.fetch(base, "v1/membership", method: "DELETE", token: result.token)
                throw error
            }
            let newSession = GroupSession(membership: result.membership, url: base, sharing: true)
            self.workspace.groups.append(newSession)
            self.workspace.activeGroupID = newSession.id
            self.incomingInvitation = nil
            self.syncActivityFlags()
            self.persist()
            // Membership is durable at this point. Never submit a second join for a failed first read.
            succeeded = true
            do {
                try await self.synchronize(groupID: newSession.id, day: RankDay.key())
                self.notice = L10n.t("已加入小组。", "Joined group.")
            } catch FriendsError.expired {
                self.resetLocalMembership(for: newSession.id)
                throw FriendsError.expired
            } catch {
                self.offlineByGroup[newSession.id] = true
                self.notice = L10n.t("已加入，首次同步等待重试。请刷新榜单。", "Joined. Refresh to retry the first sync.")
            }
        }
        return succeeded
    }

    func recoverMembership(recoveryCode: String) async -> Bool {
        var succeeded = false
        await perform(trackGroupID: nil) {
            let base = try self.configuredURL()
            let data = try await self.fetch(base, "v1/membership/recover", method: "POST",
                                            body: try JSONEncoder().encode(RecoverRequest(recoveryCode: recoveryCode)))
            let result = try JSONDecoder().decode(MembershipReply.self, from: data)
            try self.storeToken(result.token, for: result.membership.id)
            let sharing = result.sharing ?? true
            if let index = self.index(of: result.membership.id) {
                self.workspace.groups[index].membership = result.membership
                self.workspace.groups[index].url = base
                self.workspace.groups[index].sharing = sharing
                if let challengeSharing = result.challengeSharing {
                    self.workspace.groups[index].challengeSharing = sharing && challengeSharing
                }
                self.workspace.groups[index].pending = nil
            } else {
                self.workspace.groups.append(GroupSession(membership: result.membership, url: base,
                                                          sharing: sharing, challengeSharing: result.challengeSharing))
            }
            self.workspace.activeGroupID = result.membership.id
            self.incomingInvitation = nil
            self.syncActivityFlags()
            self.persist()
            try await self.synchronize(groupID: result.membership.id, day: RankDay.key())
            succeeded = true
        }
        return succeeded
    }

    func refresh(day: String) async {
        guard let groupID = activeGroupID else { return }
        if busy || silentRefreshing {
            queuedRefresh = day
            return
        }
        await perform(trackGroupID: groupID) {
            try await self.synchronize(groupID: groupID, day: day)
            self.lastForegroundRefreshAt = .now
        }
    }

    func silentRefresh(day: String) async {
        guard let groupID = activeGroupID, !busy, !silentRefreshing else { return }
        silentRefreshing = true
        defer {
            silentRefreshing = false
            if let queued = queuedRefresh {
                queuedRefresh = nil
                Task { await refresh(day: queued) }
            }
        }
        do {
            try await synchronize(groupID: groupID, day: day)
            offlineByGroup[groupID] = false
            notice = nil
            lastForegroundRefreshAt = .now
        } catch FriendsError.expired {
            resetLocalMembership(for: groupID)
            offlineByGroup[groupID] = false
            notice = FriendsError.expired.localizedDescription
        } catch is URLError {
            offlineByGroup[groupID] = true
            notice = "暂时无法连接好友榜服务。"
        } catch {
            offlineByGroup[groupID] = false
            notice = error.localizedDescription
        }
    }

    func refreshAll(day: String) async {
        let ids = workspace.groups.map(\.id)
        guard !ids.isEmpty else { return }
        if busy {
            queuedRefresh = day
            return
        }
        busy = true
        notice = nil
        defer {
            busy = false
            if let queued = queuedRefresh {
                queuedRefresh = nil
                Task { await refresh(day: queued) }
            }
        }
        for id in ids {
            do {
                try await synchronize(groupID: id, day: day)
                offlineByGroup[id] = false
                lastForegroundRefreshAt = .now
            } catch FriendsError.expired {
                resetLocalMembership(for: id)
                if id == activeGroupID || workspace.groups.isEmpty {
                    notice = FriendsError.expired.localizedDescription
                }
            } catch is URLError {
                offlineByGroup[id] = true
                if id == activeGroupID { notice = "暂时无法连接好友榜服务。" }
            } catch {
                offlineByGroup[id] = false
                if id == activeGroupID { notice = error.localizedDescription }
            }
        }
    }

    func changeSharing(_ enabled: Bool, for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID,
              let idx = index(of: targetID) else { return }
        let current = workspace.groups[idx]
        guard current.sharing != enabled, current.pending == nil, !busy else { return }
        if !enabled {
            requestRemoval(.disable, for: targetID)
            await perform(trackGroupID: targetID) { try await self.synchronize(groupID: targetID, day: RankDay.key()) }
        } else {
            await perform(trackGroupID: targetID) {
                let token = try self.token(for: targetID)
                _ = try await self.fetch(current.url, "v1/sharing", method: "PUT", token: token,
                                         body: try JSONEncoder().encode(SharingRequest(enabled: true)))
                self.activity.clearSharedScores(for: targetID)
                if let latestIdx = self.index(of: targetID) {
                    self.workspace.groups[latestIdx].sharing = true
                }
                self.syncActivityFlags()
                self.persist()
                try await self.synchronize(groupID: targetID, day: RankDay.key())
            }
        }
    }

    func leave(groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID,
              index(of: targetID) != nil, !busy else { return }
        requestRemoval(.leave, for: targetID)
        await perform(trackGroupID: targetID) { try await self.synchronize(groupID: targetID, day: RankDay.key()) }
    }

    func changeChallengeSharing(_ enabled: Bool, for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID,
              let idx = index(of: targetID) else { return }
        let session = workspace.groups[idx]
        let isChallengeActive = session.sharing && session.challengeSharing == true
        guard session.sharing, session.pending == nil, !enabled || challengesByGroup[targetID] != nil,
              isChallengeActive != enabled, !busy else { return }
        if !enabled {
            stopChallengeSharing(for: targetID)
            if let latestIdx = index(of: targetID) {
                workspace.groups[latestIdx].pending = .disableChallenge
                workspace.groups[latestIdx].cache = [:]
            }
            syncActivityFlags()
            persist()
            await perform(trackGroupID: targetID) { try await self.synchronize(groupID: targetID, day: RankDay.key()) }
        } else {
            await perform(trackGroupID: targetID) {
                let token = try self.token(for: targetID)
                _ = try await self.fetch(session.url, "v1/challenge-sharing", method: "PUT", token: token,
                                         body: try JSONEncoder().encode(SharingRequest(enabled: true)))
                self.activity.clearChallengeScores(for: targetID)
                if let latestIdx = self.index(of: targetID) {
                    self.workspace.groups[latestIdx].challengeSharing = true
                }
                self.syncActivityFlags()
                self.persist()
                try await self.synchronize(groupID: targetID, day: RankDay.key())
            }
        }
    }

    func updateNickname(_ nickname: String, for groupID: String? = nil) async -> Bool {
        guard let targetID = groupID ?? activeGroupID,
              let session = session(for: targetID) else { return false }
        var succeeded = false
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            let data = try await self.fetch(session.url, "v1/membership/nickname", method: "PUT", token: token,
                                            body: try JSONEncoder().encode(NicknameRequest(nickname: nickname)))
            let reply = try JSONDecoder().decode(NicknameReply.self, from: data)
            if let idx = self.index(of: targetID) {
                self.workspace.groups[idx].membership.nickname = reply.nickname
                self.persist()
            }
            try await self.synchronize(groupID: targetID, day: RankDay.key())
            succeeded = true
        }
        return succeeded
    }

    func setMemberStatus(_ status: String?, for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID,
              let session = session(for: targetID),
              session.sharing, session.pending == nil else { return }
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            let data: Data
            do {
                data = try await self.fetch(
                    session.url, "v1/membership/status", method: "PUT", token: token,
                    body: try JSONEncoder().encode(StatusRequest(status: status))
                )
            } catch FriendsError.notFound {
                throw FriendsError.notFound(L10n.t("当前好友榜服务暂不支持手动状态标签（需将服务端升级至 v1.3）。",
                                                   "This server does not support manual status tags yet (requires v1.3)."))
            }
            let reply = try JSONDecoder().decode(StatusReply.self, from: data)
            if let s = reply.status {
                self.myStatusByGroup[targetID] = s
            } else {
                self.myStatusByGroup.removeValue(forKey: targetID)
            }
            try await self.synchronize(groupID: targetID, day: RankDay.key())
        }
    }

    func fetchWeeklyBoard(day: String? = nil, for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID,
              let session = session(for: targetID) else { return }
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            var items = [URLQueryItem(name: "period", value: "week")]
            if let day { items.append(URLQueryItem(name: "day", value: day)) }
            let data: Data
            do {
                data = try await self.fetch(session.url, "v1/board", method: "GET", token: token, queryItems: items)
            } catch FriendsError.notFound {
                throw FriendsError.notFound(L10n.t("当前好友榜服务暂不支持周度榜单（需将服务端升级至 v1.3）。",
                                                   "This server does not support weekly boards yet (requires v1.3)."))
            }
            if let decoded = try? JSONDecoder().decode(WeeklyBoardResponse.self, from: data) {
                self.weeklyBoardsByGroup[targetID] = decoded
            } else {
                throw FriendsError.notFound(L10n.t("当前好友榜服务暂不支持周度榜单（需将服务端升级至 v1.3）。",
                                                   "This server does not support weekly boards yet (requires v1.3)."))
            }
        }
    }

    func fetchMonthlyBoard(month: String, for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID,
              let session = session(for: targetID) else { return }
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            let data: Data
            do {
                data = try await self.fetch(
                    session.url, "v1/board", method: "GET", token: token,
                    queryItems: [URLQueryItem(name: "month", value: month)]
                )
            } catch FriendsError.notFound {
                throw FriendsError.notFound(L10n.t("当前好友榜服务暂不支持月度榜单（需将服务端升级至 v1.3）。",
                                                   "This server does not support monthly boards yet (requires v1.3)."))
            }
            if let decoded = try? JSONDecoder().decode(MonthlyBoardResponse.self, from: data) {
                self.monthlyBoardsByGroup[targetID] = decoded
            } else {
                throw FriendsError.notFound(L10n.t("当前好友榜服务暂不支持月度榜单（需将服务端升级至 v1.3）。",
                                                   "This server does not support monthly boards yet (requires v1.3)."))
            }
        }
    }

    func setSharePlatform(_ enabled: Bool, for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID,
              let session = session(for: targetID),
              session.sharing, session.pending == nil else { return }
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            let data: Data
            do {
                data = try await self.fetch(
                    session.url, "v1/membership/platform", method: "PUT", token: token,
                    body: try JSONEncoder().encode(PlatformRequest(platform: enabled ? "macos" : nil))
                )
            } catch FriendsError.notFound {
                throw FriendsError.notFound("当前好友榜服务暂不支持展示设备平台（需将服务端升级至 v1.2）。")
            }
            let reply = try JSONDecoder().decode(PlatformReply.self, from: data)
            if let idx = self.index(of: targetID) {
                self.workspace.groups[idx].sharePlatform = reply.platform != nil
                self.persist()
            }
            try await self.synchronize(groupID: targetID, day: RankDay.key())
        }
    }

    func toggleKudos(targetMemberID: String, day: String) async {
        guard let targetID = activeGroupID,
              let session = session(for: targetID),
              session.sharing, session.pending == nil,
              targetMemberID != session.membership.id else { return }
        let currentlyLiked = session.cache[day]?.members.first(where: { $0.id == targetMemberID })?.likedByMe == true
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            let data: Data
            do {
                if currentlyLiked {
                    data = try await self.fetch(
                        session.url, "v1/kudos", method: "DELETE", token: token,
                        queryItems: [
                            URLQueryItem(name: "targetMemberId", value: targetMemberID),
                            URLQueryItem(name: "day", value: day)
                        ]
                    )
                } else {
                    data = try await self.fetch(
                        session.url, "v1/kudos", method: "POST", token: token,
                        body: try JSONEncoder().encode(KudosRequest(targetMemberId: targetMemberID, day: day))
                    )
                }
            } catch FriendsError.notFound {
                throw FriendsError.notFound("当前好友榜服务暂不支持点赞功能（需将服务端升级至 v1.2）。")
            }
            let reply = try JSONDecoder().decode(KudosReply.self, from: data)
            if let idx = self.index(of: targetID),
               var board = self.workspace.groups[idx].cache[reply.day],
               let rowIdx = board.members.firstIndex(where: { $0.id == reply.targetMemberId }) {
                let wasLiked = board.members[rowIdx].likedByMe == true
                board.members[rowIdx].likedByMe = reply.liked
                board.members[rowIdx].kudosToday = reply.count
                let prevWeek = board.members[rowIdx].kudosWeek ?? 0
                if reply.liked && !wasLiked {
                    board.members[rowIdx].kudosWeek = prevWeek + 1
                } else if !reply.liked && wasLiked {
                    board.members[rowIdx].kudosWeek = max(0, prevWeek - 1)
                }
                self.workspace.groups[idx].cache[reply.day] = board
                self.persist()
            }
        }
    }

    func transferOwner(to memberID: String, for groupID: String? = nil) async -> Bool {
        guard let targetID = groupID ?? activeGroupID,
              let session = session(for: targetID), session.membership.owner else { return false }
        var succeeded = false
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            let data = try await self.fetch(session.url, "v1/group/transfer-owner", method: "POST", token: token,
                                            body: try JSONEncoder().encode(TransferOwnerRequest(targetMemberId: memberID)))
            let reply = try JSONDecoder().decode(MembershipWrapper.self, from: data)
            if let idx = self.index(of: targetID) {
                self.workspace.groups[idx].membership = reply.membership
                self.managedMembersByGroup.removeValue(forKey: targetID)
                self.persist()
            }
            try await self.synchronize(groupID: targetID, day: RankDay.key())
            succeeded = true
        }
        return succeeded
    }

    func generateRecoveryCode(for groupID: String? = nil) async -> RecoveryCodeReply? {
        guard let targetID = groupID ?? activeGroupID,
              let session = session(for: targetID) else { return nil }
        var reply: RecoveryCodeReply?
        await perform(trackGroupID: targetID) {
            let token = try self.token(for: targetID)
            let data = try await self.fetch(session.url, "v1/membership/recovery", method: "POST", token: token)
            reply = try JSONDecoder().decode(RecoveryCodeReply.self, from: data)
        }
        return reply
    }

    func rotateInvite(for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID else { return }
        await perform(trackGroupID: targetID) {
            guard let session = self.session(for: targetID), session.membership.owner else { return }
            let token = try self.token(for: targetID)
            let data = try await self.fetch(session.url, "v1/invite", method: "POST", token: token)
            if let idx = self.index(of: targetID) {
                self.workspace.groups[idx].membership.invite = try JSONDecoder().decode(InviteReply.self, from: data).invite
                self.persist()
            }
        }
    }

    func loadMembers(for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID else { return }
        await perform(trackGroupID: targetID) { try await self.fetchMembers(for: targetID) }
    }

    private func fetchMembers(for groupID: String) async throws {
        guard let session = session(for: groupID), session.membership.owner else { return }
        let token = try token(for: groupID)
        let data = try await fetch(session.url, "v1/members", token: token)
        managedMembersByGroup[groupID] = try JSONDecoder().decode([FriendRow].self, from: data)
    }

    func remove(_ memberID: String, for groupID: String? = nil) async {
        guard let targetID = groupID ?? activeGroupID else { return }
        await perform(trackGroupID: targetID) {
            guard let session = self.session(for: targetID), session.membership.owner else { return }
            let token = try self.token(for: targetID)
            _ = try await self.fetch(session.url, "v1/members/\(memberID)", method: "DELETE", token: token)
            try await self.fetchMembers(for: targetID)
            try await self.synchronize(groupID: targetID, day: RankDay.key())
        }
    }

    private func index(of groupID: String) -> Int? {
        workspace.groups.firstIndex { $0.id == groupID }
    }

    private func syncActivityFlags() {
        activity.activeSharedMemberIDs = Set(workspace.groups.filter(\.sharing).map(\.id))
        activity.activeChallengeMemberIDs = Set(
            workspace.groups.filter { $0.sharing && $0.challengeSharing == true }.map(\.id)
        )
    }

    private func requestRemoval(_ pending: Pending, for groupID: String) {
        stopChallengeSharing(for: groupID)
        if let idx = index(of: groupID) {
            workspace.groups[idx].pending = pending
            workspace.groups[idx].sharing = false
            workspace.groups[idx].sharePlatform = false
            workspace.groups[idx].cache = [:]
        }
        myStatusByGroup.removeValue(forKey: groupID)
        monthlyBoardsByGroup.removeValue(forKey: groupID)
        weeklyBoardsByGroup.removeValue(forKey: groupID)
        syncActivityFlags()
        persist()
        activity.clearSharedScores(for: groupID)
    }

    private func stopChallengeSharing(for groupID: String) {
        clearPair(groupID)
        if let idx = index(of: groupID) {
            workspace.groups[idx].challengeSharing = false
            workspace.groups[idx].challengeReceipt = nil
        }
        syncActivityFlags()
        activity.clearChallengeScores(for: groupID)
    }

    // Only pending removals persist with membership. Predictions expire with the in-memory response.
    @Published private(set) var pairs: [String: PairState] = [:]
    @Published private(set) var pairSupported: Set<String> = []
    @Published private(set) var pairStale: Set<String> = []
    private var pairGeneration: [String: UUID] = [:]
    private var pairUpdates: Set<String> = []
    private let pairPath = "v1/pair-games"

    private func clearPair(_ id: String) {
        pairGeneration[id] = UUID()
        pairs[id] = nil
        pairStale.remove(id)
    }

    private func supportsPair(_ url: URL, force: Bool = false) async throws -> Bool {
        if !force, let cached = eventSupport[url], Date().timeIntervalSince(cached.0) < 600 { return cached.3 }
        let data = try await fetch(url, "health")
        let health = try JSONDecoder().decode(HealthReply.self, from: data)
        let supported = health.capabilities?.contains("pair_guess_v1") == true
        eventSupport[url] = (.now, health.capabilities?.contains("custom_challenges") == true, health.version ?? "—", supported)
        return supported
    }

    private func loadPairs(_ id: String, _ token: String) async {
        guard let group = session(for: id), group.pending == nil, !group.pairWaiting else { return }
        let generation = UUID()
        pairGeneration[id] = generation
        do {
            let supported = try await supportsPair(group.url)
            guard generation == pairGeneration[id] else { return }
            guard supported else { pairSupported.remove(id); clearPair(id); return }
            pairSupported.insert(id)
            guard group.sharing, group.challengeSharing == true else { clearPair(id); return }
            let data = try await fetch(group.url, pairPath, token: token)
            guard generation == pairGeneration[id], session(for: id)?.url == group.url else { return }
            let state = try PairState.decode(data)
            pairs[id] = state
            pairStale.remove(id)
            if state.serverDay == RankDay.key(), state.games.contains(where: { $0.status == "finished" && $0.validDays >= 2 }) {
                MedalActions.mark(35, day: state.serverDay)
            }
        } catch {
            guard generation == pairGeneration[id] else { return }
            pairStale.insert(id)
            if case FriendsError.notFound = error {
                eventSupport[group.url] = nil
                if (try? await supportsPair(group.url, force: true)) == false {
                    pairSupported.remove(id); clearPair(id)
                }
            }
        }
    }

    private func flushPairRemovals(_ id: String, _ token: String) async throws {
        guard let group = session(for: id), group.pairWaiting else { return }
        guard try await supportsPair(group.url) else { pairStale.insert(id); return }
        let targets = group.pairDisable == true ? [""] : group.pairRemovals ?? []
        for target in targets {
            guard target.isEmpty || CustomEvent.valid(target) else { throw FriendsError.invalidResponse }
            do {
                let path = pairPath + (target.isEmpty ? "/preference" : "/" + target)
                let data = try await fetch(group.url, path, method: target.isEmpty ? "PUT" : "DELETE", token: token,
                    body: target.isEmpty ? Data(#"{"enabled":false,"consentVersion":1}"#.utf8) : nil)
                let state = try PairState.decode(data)
                guard !state.games.contains(where: { $0.id == target }), !target.isEmpty || !state.enabled,
                      let i = index(of: id), workspace.groups[i].url == group.url else { throw FriendsError.invalidResponse }
                if target.isEmpty { workspace.groups[i].pairDisable = nil; workspace.groups[i].pairRemovals = nil }
                else { workspace.groups[i].pairRemovals?.removeAll { $0 == target } }
                persist()
            } catch FriendsError.notFound {
                eventSupport[group.url] = nil
                _ = try? await supportsPair(group.url, force: true)
                pairStale.insert(id)
                return
            }
        }
    }

    func changePair(groupID id: String, action: String, gameID: String = "", body: Data? = nil) async {
        guard !busy, id == activeGroupID, let i = index(of: id), pairUpdates.insert(id).inserted else { return }
        defer { pairUpdates.remove(id) }
        let group = workspace.groups[i]
        guard group.sharing, group.challengeSharing == true, group.pending == nil else { return }
        if action == "disable" || action == "remove" {
            if action == "disable" { workspace.groups[i].pairDisable = true }
            else if CustomEvent.valid(gameID), pairs[id]?.games.contains(where: { $0.id == gameID }) == true {
                workspace.groups[i].pairRemovals = Array(Set((group.pairRemovals ?? []) + [gameID]))
            } else { return }
            clearPair(id)
            persist()
            await perform(trackGroupID: id) {
                let token = try self.token(for: id)
                try await self.flushPairRemovals(id, token)
                await self.loadPairs(id, token)
            }
            return
        }
        guard pairSupported.contains(id), !pairStale.contains(id), !group.pairWaiting,
              !offline, let state = pairs[id], state.eligible else { return }
        let path: String, method: String
        switch action {
        case "enable": path = pairPath + "/preference"; method = "PUT"
        case "invite" where state.enabled: path = pairPath; method = "POST"
        case "accept" where state.enabled && CustomEvent.valid(gameID):
            path = pairPath + "/" + gameID + "/accept"; method = "PUT"
        default: return
        }
        let generation = UUID()
        pairGeneration[id] = generation
        await perform(trackGroupID: id) {
            let token = try self.token(for: id)
            do {
                let data = try await self.fetch(group.url, path, method: method, token: token,
                    body: action == "enable" ? Data(#"{"enabled":true,"consentVersion":1}"#.utf8) : body)
                guard self.pairGeneration[id] == generation, self.session(for: id)?.url == group.url else { return }
                self.pairs[id] = try PairState.decode(data)
            } catch {
                if case FriendsError.notFound = error { self.eventSupport[group.url] = nil }
                await self.loadPairs(id, token)
                throw error
            }
        }
    }

    private var eventSupport: [URL: (Date, Bool, String, Bool)] = [:]
    private let eventPath = "v1/custom-challenges"

    // The queue lives inside the original endpoint/member session. Only removals are queued.
    private func flushEventRemovals(_ groupID: String, _ token: String) async throws {
        guard let idx = index(of: groupID) else { return }
        let state = workspace.groups[idx]
        for (id, cancel) in state.eventRemovals ?? [:] {
            guard CustomEvent.valid(id) else { throw FriendsError.invalidResponse }
            let path = eventPath + "/" + id + (cancel ? "" : "/participation")
            do {
                _ = try await fetch(
                    state.url, path, method: cancel ? "DELETE" : "PUT", token: token,
                    body: cancel ? nil : Data(#"{"enabled":false}"#.utf8))
            } catch FriendsError.notFound {
                eventSupport[state.url] = nil
                // A legacy server can also return 404. Only discard a missing event
                // when the collection itself still exists.
                _ = try await fetch(state.url, eventPath, token: token)
            } catch FriendsError.finalRejection(let reason) {
                notice = reason
            }
            if let i = index(of: groupID) {
                workspace.groups[i].eventRemovals?[id] = nil
                workspace.groups[i].events = nil
                persist()
            }
        }
    }

    private func loadEvents(_ groupID: String, _ token: String) async {
        guard let idx = index(of: groupID) else { return }
        let url = workspace.groups[idx].url
        do {
            _ = try await supportsPair(url)
            guard let (_, supported, version, _) = eventSupport[url], let i = index(of: groupID) else { return }
            workspace.groups[i].legacyVersion = supported ? nil : version
            guard supported else { workspace.groups[i].events = nil; return }
            let data = try await fetch(url, eventPath, token: token)
            let list = try JSONDecoder().decode(CustomEventList.self, from: data)
            guard let i = index(of: groupID), list.items.allSatisfy({ CustomEvent.valid($0.id) }),
                HistorySafety.validDay(list.serverDay)
            else { return }
            workspace.groups[i].events = list
            workspace.groups[i].eventsStale = false
            if list.serverDay == RankDay.key(), workspace.groups[i].eventRemovals?.isEmpty != false {
                let finished = list.items.filter { $0.joined && ["completed","expired"].contains($0.status) }
                if Dictionary(grouping: finished, by: \.kind).values.contains(where: { Set($0.map(\.id)).count >= 2 }) {
                    MedalActions.mark(36, day: list.serverDay)
                }
            }
        } catch {
            if case FriendsError.notFound = error { eventSupport[url] = nil }
            if let i = index(of: groupID) { workspace.groups[i].eventsStale = true }
        }
    }

    func changeEvent(groupID: String, id: String, action: String, create: Data? = nil) async {
        guard !busy, let state = activeSession, state.id == groupID, state.pending == nil else { return }
        let removing = action == "exit" || action == "cancel"
        guard removing || (!offline && state.eventsStale != true && state.events != nil) else { return }
        if action != "create" {
            guard CustomEvent.valid(id), let item = state.events?.items.first(where: { $0.id == id }),
                item.open
            else { return }
            if action == "join" && (!challengeSharing || !item.canJoin) { return }
            if action == "cancel" && !item.canCancel { return }
        }
        if removing, let i = index(of: groupID) {
            var queue = state.eventRemovals ?? [:]
            queue[id] = action == "cancel"
            workspace.groups[i].eventRemovals = queue
            persist()
        }
        await perform(trackGroupID: groupID) {
            let token = try self.token(for: groupID)
            try await self.flushEventRemovals(groupID, token)
            do {
                if action == "create", state.membership.owner, let create {
                    _ = try await self.fetch(state.url, self.eventPath, method: "POST", token: token, body: create)
                } else if action == "join" {
                    _ = try await self.fetch(
                        state.url, self.eventPath + "/" + id + "/participation", method: "PUT",
                        token: token, body: Data(#"{"enabled":true,"consentVersion":1}"#.utf8))
                }
            } catch {
                if case FriendsError.notFound = error { self.eventSupport[state.url] = nil }
                await self.loadEvents(groupID, token)
                self.persist()
                throw error
            }
            await self.loadEvents(groupID, token)
            self.persist()
        }
    }

    private func synchronize(groupID: String, day: String) async throws {
        guard let idx = index(of: groupID) else { return }
        var state = workspace.groups[idx]
        let token = try token(for: groupID)
        if state.pending == .leave {
            _ = try await fetch(state.url, "v1/membership", method: "DELETE", token: token)
            resetLocalMembership(for: groupID)
            return
        }
        if state.pending == .disable {
            _ = try await fetch(state.url, "v1/sharing", method: "PUT", token: token,
                                body: try JSONEncoder().encode(SharingRequest(enabled: false)))
            if let latest = index(of: groupID) {
                workspace.groups[latest].pending = nil
                workspace.groups[latest].pairDisable = nil
                workspace.groups[latest].pairRemovals = nil
                state = workspace.groups[latest]
            }
            persist()
        }
        if state.pending == .disableChallenge {
            _ = try await fetch(state.url, "v1/challenge-sharing", method: "PUT", token: token,
                                body: try JSONEncoder().encode(SharingRequest(enabled: false)))
            if let latest = index(of: groupID) {
                workspace.groups[latest].pending = nil
                workspace.groups[latest].pairDisable = nil
                workspace.groups[latest].pairRemovals = nil
                state = workspace.groups[latest]
            }
            persist()
        }
        do { try await flushPairRemovals(groupID, token) }
        catch FriendsError.expired { throw FriendsError.expired }
        catch { pairStale.insert(groupID) }
        try await flushEventRemovals(groupID, token)
        guard let fresh = index(of: groupID), workspace.groups[fresh].pending == nil else { return }
        state = workspace.groups[fresh]
        if state.sharing {
            let scores = activity.scores(for: groupID)
            if !scores.isEmpty {
                _ = try await fetch(state.url, "v1/scores", method: "PUT", token: token,
                                    body: try JSONEncoder().encode(ScoreRequest(scores: scores)))
                MedalActions.mark(31, day: RankDay.key())
            }
        }
        do {
            let overview = try await fetch(state.url, "v1/challenges", token: token)
            let decoded = try JSONDecoder().decode(GroupChallenge.self, from: overview)
            challengesByGroup[groupID] = decoded
            if let latestMembership = decoded.membership, let latest = index(of: groupID) {
                workspace.groups[latest].membership = latestMembership
                state = workspace.groups[latest]
            }
        } catch FriendsError.notFound {
            challengesByGroup.removeValue(forKey: groupID)
        }
        let currentChallenge = challengesByGroup[groupID]
        // A silent refresh can overlap a later opt-out on the main actor.
        guard let latest = index(of: groupID), workspace.groups[latest].pending == nil,
            workspace.groups[latest].eventRemovals?.isEmpty != false
        else { return }
        state = workspace.groups[latest]
        let isChallengeActive = state.sharing && state.challengeSharing == true
        if isChallengeActive, let currentChallenge {
            if !currentChallenge.participating {
                stopChallengeSharing(for: groupID)
                persist()
            } else {
                let scores = activity.challengeScores(for: groupID)
                if !scores.isEmpty {
                    let result = try await fetch(state.url, "v1/challenge-scores", method: "PUT", token: token,
                                                 body: try JSONEncoder().encode(ChallengeScoreRequest(scores: scores)))
                    let updated = try JSONDecoder().decode(GroupChallenge.self, from: result)
                    challengesByGroup[groupID] = updated
                    if let latestMembership = updated.membership, let latest = index(of: groupID) {
                        workspace.groups[latest].membership = latestMembership
                    }
                }
                if let confirmed = challengesByGroup[groupID], let i = index(of: groupID),
                   workspace.groups[i].challengeSharing == true && workspace.groups[i].pending == nil {
                    MedalActions.team(confirmed, day: RankDay.key())
                }
                if let latestChallenge = challengesByGroup[groupID],
                   let meters = latestChallenge.ownMeters,
                   let latest = index(of: groupID) {
                    workspace.groups[latest].challengeReceipt = ChallengeSyncReceipt(
                        weekStart: latestChallenge.weekStart, meters: meters, syncedAt: .now
                    )
                }
            }
        }
        await loadEvents(groupID, token)
        if !pairUpdates.contains(groupID) { await loadPairs(groupID, token) }
        let data = try await fetch(state.url, "v1/board", token: token, day: day)
        let members = try JSONDecoder().decode([FriendRow].self, from: data)
        if let latest = index(of: groupID) {
            workspace.groups[latest].cache[day] = FriendBoard(members: members, refreshed: .now)
            if let selfRow = members.first(where: { $0.id == groupID }) {
                if let s = selfRow.status {
                    myStatusByGroup[groupID] = s
                } else {
                    myStatusByGroup.removeValue(forKey: groupID)
                }
            }
            let recent = Set(RankDay.recent())
            workspace.groups[latest].cache = workspace.groups[latest].cache.filter { recent.contains($0.key) }
        }
        persist()
    }

    private func perform(trackGroupID: String?, _ work: () async throws -> Void) async {
        guard !busy else { return }
        busy = true
        notice = nil
        defer {
            busy = false
            if let day = queuedRefresh {
                queuedRefresh = nil
                Task { await refresh(day: day) }
            }
        }
        do {
            try await work()
            if let trackGroupID { offlineByGroup[trackGroupID] = false }
        } catch FriendsError.expired {
            if let trackGroupID {
                resetLocalMembership(for: trackGroupID)
                offlineByGroup[trackGroupID] = false
            }
            notice = FriendsError.expired.localizedDescription
        } catch is URLError {
            if let trackGroupID { offlineByGroup[trackGroupID] = true }
            notice = "暂时无法连接好友榜服务。"
        } catch {
            if let trackGroupID { offlineByGroup[trackGroupID] = false }
            notice = error.localizedDescription
        }
    }

    private func configuredURL() throws -> URL {
        guard let url = groupServerURL(activeEndpointText) else { throw FriendsError.endpoint }
        return url
    }

    private func fetch(_ base: URL, _ path: String, method: String = "GET", token: String? = nil,
                       body: Data? = nil, day: String? = nil, queryItems: [URLQueryItem]? = nil) async throws -> Data {
        var components = URLComponents(url: base.appending(path: path), resolvingAgainstBaseURL: false)!
        if let queryItems {
            components.queryItems = queryItems
        } else if let day {
            components.queryItems = [URLQueryItem(name: "day", value: day)]
        }
        guard let url = components.url else { throw FriendsError.endpoint }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.httpBody = body
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if body != nil { request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        if let token { request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization") }
        let (data, response) = try await session.data(for: request)
        guard let response = response as? HTTPURLResponse else { throw FriendsError.invalidResponse }
        if response.statusCode == 401, token != nil { throw FriendsError.expired }
        guard (200..<300).contains(response.statusCode) else {
            let message = (try? JSONDecoder().decode(ErrorReply.self, from: data))?.message
            if response.statusCode == 404 { throw FriendsError.notFound(message ?? "找不到该功能。") }
            if path.hasPrefix(eventPath), [403, 409].contains(response.statusCode) {
                throw FriendsError.finalRejection(message ?? "活动状态已变化。")
            }
            throw FriendsError.rejected(message ?? "好友榜服务暂不可用。")
        }
        return data
    }

    private func persist() {
        UserDefaults.standard.set(try? JSONEncoder().encode(workspace), forKey: stateKey)
    }

    private func resetLocalMembership(for groupID: String) {
        clearPair(groupID)
        pairGeneration[groupID] = nil
        pairSupported.remove(groupID)
        SecItemDelete(keychainQuery(groupID) as CFDictionary)
        activity.clearSharedScores(for: groupID)
        workspace.groups.removeAll { $0.id == groupID }
        if workspace.activeGroupID == groupID {
            workspace.activeGroupID = workspace.groups.first?.id
        }
        offlineByGroup.removeValue(forKey: groupID)
        challengesByGroup.removeValue(forKey: groupID)
        managedMembersByGroup.removeValue(forKey: groupID)
        syncActivityFlags()
        persist()
    }

    private func keychainQuery(_ id: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: keychainService,
         kSecAttrAccount as String: id]
    }

    private func storeToken(_ token: String, for id: String) throws {
        var query = keychainQuery(id)
        SecItemDelete(query as CFDictionary)
        query[kSecValueData as String] = Data(token.utf8)
        query[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        guard SecItemAdd(query as CFDictionary, nil) == errSecSuccess else { throw FriendsError.keychain }
    }

    private func token(for id: String) throws -> String {
        var query = keychainQuery(id)
        query[kSecReturnData as String] = true
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data, let token = String(data: data, encoding: .utf8)
        else { throw FriendsError.keychain }
        return token
    }
}

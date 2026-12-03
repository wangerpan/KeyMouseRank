import AppKit
import Security

struct FriendRow: Codable, Identifiable {
    var id: String
    var nickname: String
    var presses: Int?
    var distance: Double?
    var topKey: String?
    var topKeyCount: Int?
    var leftClicks: Int?
    var rightClicks: Int?
}

struct GroupAward: Decodable, Identifiable {
    enum Kind: String, Decodable {
        case keys, marathon, marathon_2k, marathon_5k, marathon_10k

        var title: String {
            switch self {
            case .keys: return "键帽收集奖章"
            case .marathon: return "光标迷你马拉松奖章"
            case .marathon_2k: return "马拉松青铜奖章"
            case .marathon_5k: return "马拉松白银奖章"
            case .marathon_10k: return "马拉松黄金奖章"
            }
        }

        var badgeLabel: String {
            switch self {
            case .keys: return "6 键"
            case .marathon: return "1 km"
            case .marathon_2k: return "2 km"
            case .marathon_5k: return "5 km"
            case .marathon_10k: return "10 km"
            }
        }

        var goalDescription: String {
            switch self {
            case .keys: return "集齐 6 种键帽"
            case .marathon: return "完成 1,000 米"
            case .marathon_2k: return "完成 2,000 米（青铜）"
            case .marathon_5k: return "完成 5,000 米（白银）"
            case .marathon_10k: return "完成 10,000 米（黄金）"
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
    let personalAwards: [PersonalMarathonAward]?

    var weekLabel: String { "\(RankDay.label(weekStart))–\(RankDay.label(weekEnd))" }

    func keyMatch(on day: String) -> GroupKeyMatch? {
        snapshotDay == day ? todayMatch : nil
    }
}

struct GroupInvitation: Equatable {
    let endpoint: URL
    let code: String

    var link: URL? {
        var components = URLComponents()
        components.scheme = "keymouserank"
        components.host = "join"
        components.queryItems = [.init(name: "server", value: endpoint.absoluteString), .init(name: "invite", value: code)]
        return components.url
    }

    static func parse(_ url: URL) -> Self? {
        guard let components = URLComponents(url: url, resolvingAgainstBaseURL: false),
              components.scheme == "keymouserank", components.host == "join", components.path.isEmpty,
              components.user == nil, components.password == nil, components.port == nil, components.fragment == nil,
              let items = components.queryItems, items.count == 2,
              let server = items.first(where: { $0.name == "server" })?.value,
              let endpoint = groupServerURL(server),
              let code = items.first(where: { $0.name == "invite" })?.value,
              code.range(of: "^[A-Z2-9]{8}$", options: .regularExpression) != nil else { return nil }
        return Self(endpoint: endpoint, code: code)
    }
}

private func groupServerURL(_ value: String) -> URL? {
    let text = value.trimmingCharacters(in: .whitespacesAndNewlines)
    guard let url = URL(string: text), let host = url.host, !host.isEmpty,
          url.user == nil, url.password == nil, url.query == nil, url.fragment == nil,
          url.scheme == "https" || (url.scheme == "http" && ["127.0.0.1", "localhost"].contains(host))
    else { return nil }
    return url
}

struct FriendBoard: Codable {
    var members: [FriendRow]
    var refreshed: Date
}

struct FriendMembership: Codable {
    var id: String
    var title: String
    var nickname: String
    var owner: Bool
    var invite: String?
}

private struct MembershipReply: Decodable {
    var membership: FriendMembership
    var token: String
}

private struct JoinRequest: Encodable {
    var title: String?
    var invite: String?
    var nickname: String
}

private struct SharingRequest: Encodable { var enabled: Bool }
private struct ScoreRequest: Encodable { var scores: [SharedScore] }
private struct ChallengeScoreRequest: Encodable { var scores: [ChallengeScore] }
private struct ErrorReply: Decodable { var message: String }
private struct InviteReply: Decodable { var invite: String }
private struct InviteLookup: Encodable { var invite: String }
private struct GroupTitle: Decodable { var title: String }

private enum FriendsError: LocalizedError {
    case endpoint, expired, invalidResponse, keychain, notFound(String), rejected(String)

    var errorDescription: String? {
        switch self {
        case .endpoint: return "请填写好友榜服务地址。远程服务需要使用 HTTPS。"
        case .expired: return "你已退出小组，或小组已被解散。"
        case .invalidResponse: return "好友榜服务返回了无法识别的结果。"
        case .keychain: return "无法访问 macOS 钥匙串，请检查后重试。"
        case .notFound(let message), .rejected(let message): return message
        }
    }
}

private final class FriendsSessionDelegate: NSObject, URLSessionTaskDelegate, Sendable {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest) async -> URLRequest? { nil }
}

@MainActor
final class FriendsStore: ObservableObject {
    enum Pending: String, Codable { case disable, leave, disableChallenge }

    private struct State: Codable {
        var membership: FriendMembership
        var url: URL
        var sharing: Bool
        var pending: Pending?
        var challengeSharing: Bool?
        var challengeReceipt: ChallengeSyncReceipt?
        var cache: [String: FriendBoard] = [:]
    }

    @Published private var state: State?
    @Published private(set) var busy = false
    @Published private(set) var offline = false
    @Published private(set) var managedMembers: [FriendRow] = []
    @Published private(set) var notice: String?
    @Published private(set) var challenge: GroupChallenge?
    @Published private(set) var incomingInvitation: GroupInvitation?
    @Published var endpoint: String {
        didSet { UserDefaults.standard.set(endpoint, forKey: "friendsEndpoint") }
    }

    private let activity: ActivityStore
    private var queuedRefresh: String?
    private var timer: Timer?
    private let session: URLSession
    private let keychainService = "com.opc.keymouserank.friends"
    private let stateKey = "friendsState"

    var membership: FriendMembership? { state?.membership }
    var sharing: Bool { state?.sharing == true }
    var pending: Pending? { state?.pending }
    var challengeSharing: Bool { state?.sharing == true && state?.challengeSharing == true }
    var challengeReceipt: ChallengeSyncReceipt? { state?.challengeReceipt }
    var invitation: GroupInvitation? {
        guard let state, let code = state.membership.invite else { return nil }
        return GroupInvitation(endpoint: state.url, code: code)
    }

    init(activity: ActivityStore) {
        self.activity = activity
        endpoint = UserDefaults.standard.string(forKey: "friendsEndpoint") ?? ""
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 8
        config.timeoutIntervalForResource = 12
        session = URLSession(configuration: config, delegate: FriendsSessionDelegate(), delegateQueue: nil)
        if let data = UserDefaults.standard.data(forKey: stateKey) {
            state = try? JSONDecoder().decode(State.self, from: data)
        }
        activity.sharesActivity = sharing
        activity.sharesChallengeDetails = challengeSharing
        timer = Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { [weak self] _ in
            Task { @MainActor in await self?.refresh(day: RankDay.key()) }
        }
        Task { await refresh(day: RankDay.key()) }
    }

    func board(_ day: String) -> FriendBoard? { state?.cache[day] }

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
              Date.now.timeIntervalSince(board.refreshed) < 600 else { return nil }
        return ranked(RankDay.key()).first { $0.row.id == membership.id }?.rank
    }

    func acceptInvitation(_ url: URL) -> Bool {
        guard let invitation = GroupInvitation.parse(url) else { return false }
        guard state == nil, !busy else {
            notice = "请在未加入小组时打开邀请链接。"
            return true
        }
        endpoint = invitation.endpoint.absoluteString
        incomingInvitation = invitation
        return true
    }

    func groupTitle(invite: String) async -> String? {
        var title: String?
        await perform {
            let data = try await self.fetch(self.configuredURL(), "v1/invitations/lookup", method: "POST",
                                            body: try JSONEncoder().encode(InviteLookup(invite: invite)))
            title = try JSONDecoder().decode(GroupTitle.self, from: data).title
        }
        return title
    }

    func join(invite: String, title: String, nickname: String, create: Bool) async {
        guard state == nil else { return }
        await perform {
            let base = try self.configuredURL()
            let payload = JoinRequest(title: create ? title : nil, invite: create ? nil : invite, nickname: nickname)
            let data = try await self.fetch(base, create ? "v1/groups" : "v1/memberships", method: "POST",
                                            body: try JSONEncoder().encode(payload))
            let result = try JSONDecoder().decode(MembershipReply.self, from: data)
            do {
                try self.storeToken(result.token, for: result.membership.id)
            } catch {
                _ = try? await self.fetch(base, "v1/membership", method: "DELETE", token: result.token)
                throw error
            }
            self.activity.clearSharedScores()
            self.state = State(membership: result.membership, url: base, sharing: true)
            self.incomingInvitation = nil
            self.persist()
            self.activity.sharesActivity = true
            try await self.synchronize(day: RankDay.key())
        }
    }

    func refresh(day: String) async {
        guard state != nil else { return }
        if busy {
            queuedRefresh = day
            return
        }
        await perform { try await self.synchronize(day: day) }
    }

    func changeSharing(_ enabled: Bool) async {
        guard let state, state.sharing != enabled, state.pending == nil, !busy else { return }
        if !enabled {
            requestRemoval(.disable)
            await refresh(day: RankDay.key())
        } else {
            await perform {
                let token = try self.token(for: state.membership.id)
                _ = try await self.fetch(state.url, "v1/sharing", method: "PUT", token: token,
                                         body: try JSONEncoder().encode(SharingRequest(enabled: true)))
                self.activity.clearSharedScores()
                self.state?.sharing = true
                self.persist()
                self.activity.sharesActivity = true
                try await self.synchronize(day: RankDay.key())
            }
        }
    }

    func leave() async {
        guard state != nil, !busy else { return }
        requestRemoval(.leave)
        await refresh(day: RankDay.key())
    }

    func changeChallengeSharing(_ enabled: Bool) async {
        guard let state, state.sharing, state.pending == nil, challenge != nil,
              challengeSharing != enabled, !busy else { return }
        if !enabled {
            stopChallengeSharing()
            self.state?.pending = .disableChallenge
            self.state?.cache = [:]
            persist()
            await refresh(day: RankDay.key())
        } else {
            await perform {
                let token = try self.token(for: state.membership.id)
                _ = try await self.fetch(state.url, "v1/challenge-sharing", method: "PUT", token: token,
                                         body: try JSONEncoder().encode(SharingRequest(enabled: true)))
                self.activity.clearChallengeScores()
                self.state?.challengeSharing = true
                self.persist()
                self.activity.sharesChallengeDetails = true
                try await self.synchronize(day: RankDay.key())
            }
        }
    }

    func rotateInvite() async {
        await perform {
            guard let state = self.state, state.membership.owner else { return }
            let token = try self.token(for: state.membership.id)
            let data = try await self.fetch(state.url, "v1/invite", method: "POST", token: token)
            self.state?.membership.invite = try JSONDecoder().decode(InviteReply.self, from: data).invite
            self.persist()
        }
    }

    func loadMembers() async {
        await perform { try await self.fetchMembers() }
    }

    private func fetchMembers() async throws {
        guard let state, state.membership.owner else { return }
        let token = try token(for: state.membership.id)
        let data = try await fetch(state.url, "v1/members", token: token)
        managedMembers = try JSONDecoder().decode([FriendRow].self, from: data)
    }

    func remove(_ id: String) async {
        await perform {
            guard let state = self.state, state.membership.owner else { return }
            let token = try self.token(for: state.membership.id)
            _ = try await self.fetch(state.url, "v1/members/\(id)", method: "DELETE", token: token)
            try await self.fetchMembers()
            try await self.synchronize(day: RankDay.key())
        }
    }

    private func requestRemoval(_ pending: Pending) {
        activity.sharesActivity = false
        stopChallengeSharing()
        state?.pending = pending
        state?.sharing = false
        state?.cache = [:]
        persist()
        activity.clearSharedScores()
    }

    private func stopChallengeSharing() {
        activity.sharesChallengeDetails = false
        state?.challengeSharing = false
        state?.challengeReceipt = nil
        activity.clearChallengeScores()
    }

    private func synchronize(day: String) async throws {
        guard let state else { return }
        let token = try token(for: state.membership.id)
        if state.pending == .leave {
            _ = try await fetch(state.url, "v1/membership", method: "DELETE", token: token)
            resetLocalMembership()
            return
        }
        if state.pending == .disable {
            _ = try await fetch(state.url, "v1/sharing", method: "PUT", token: token,
                                body: try JSONEncoder().encode(SharingRequest(enabled: false)))
            self.state?.pending = nil
            persist()
        }
        if state.pending == .disableChallenge {
            _ = try await fetch(state.url, "v1/challenge-sharing", method: "PUT", token: token,
                                body: try JSONEncoder().encode(SharingRequest(enabled: false)))
            self.state?.pending = nil
            persist()
        }
        if self.state?.sharing == true {
            let scores = activity.scores()
            if !scores.isEmpty {
                _ = try await fetch(state.url, "v1/scores", method: "PUT", token: token,
                                    body: try JSONEncoder().encode(ScoreRequest(scores: scores)))
            }
        }
        do {
            let overview = try await fetch(state.url, "v1/challenges", token: token)
            self.challenge = try JSONDecoder().decode(GroupChallenge.self, from: overview)
        } catch FriendsError.notFound {
            self.challenge = nil
        }
        if challengeSharing, let challenge {
            if !challenge.participating {
                stopChallengeSharing()
                persist()
            } else {
                let scores = activity.challengeScores()
                if !scores.isEmpty {
                    let result = try await fetch(state.url, "v1/challenge-scores", method: "PUT", token: token,
                                                 body: try JSONEncoder().encode(ChallengeScoreRequest(scores: scores)))
                    self.challenge = try JSONDecoder().decode(GroupChallenge.self, from: result)
                }
                if let latest = self.challenge, let meters = latest.ownMeters {
                    self.state?.challengeReceipt = ChallengeSyncReceipt(weekStart: latest.weekStart,
                                                                         meters: meters, syncedAt: .now)
                    persist()
                }
            }
        }
        let data = try await fetch(state.url, "v1/board", token: token, day: day)
        let members = try JSONDecoder().decode([FriendRow].self, from: data)
        self.state?.cache[day] = FriendBoard(members: members, refreshed: .now)
        let recent = Set(RankDay.recent())
        self.state?.cache = self.state?.cache.filter { recent.contains($0.key) } ?? [:]
        persist()
    }

    private func perform(_ work: () async throws -> Void) async {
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
            offline = false
        } catch FriendsError.expired {
            resetLocalMembership()
            offline = false
            notice = FriendsError.expired.localizedDescription
        } catch is URLError {
            offline = true
            notice = "暂时无法连接好友榜服务。"
        } catch {
            offline = false
            notice = error.localizedDescription
        }
    }

    private func configuredURL() throws -> URL {
        guard let url = groupServerURL(endpoint) else { throw FriendsError.endpoint }
        return url
    }

    private func fetch(_ base: URL, _ path: String, method: String = "GET", token: String? = nil,
                       body: Data? = nil, day: String? = nil) async throws -> Data {
        var components = URLComponents(url: base.appending(path: path), resolvingAgainstBaseURL: false)!
        if let day { components.queryItems = [URLQueryItem(name: "day", value: day)] }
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
            throw FriendsError.rejected(message ?? "好友榜服务暂不可用。")
        }
        return data
    }

    private func persist() {
        UserDefaults.standard.set(state.flatMap { try? JSONEncoder().encode($0) }, forKey: stateKey)
    }

    private func resetLocalMembership() {
        if let id = state?.membership.id { SecItemDelete(keychainQuery(id) as CFDictionary) }
        activity.sharesActivity = false
        stopChallengeSharing()
        activity.clearSharedScores()
        state = nil
        challenge = nil
        managedMembers = []
        persist()
    }

    private func keychainQuery(_ id: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: keychainService,
         kSecAttrAccount as String: id]
    }

    private func storeToken(_ token: String, for id: String) throws {
        var query = keychainQuery(id)
        query[kSecValueData as String] = Data(token.utf8)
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

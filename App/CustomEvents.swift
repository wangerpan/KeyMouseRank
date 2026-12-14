import SwiftUI

struct CustomEventList: Codable {
    let serverDay: String
    let items: [CustomEvent]
}

struct CustomEvent: Identifiable, Codable {
    let id, kind, status, startDay, endDay: String
    let target, participants, contributors: Int?
    let progress: Double?
    let completedDay: String?
    let joined, canJoin, canCancel: Bool
    static func valid(_ id: String) -> Bool {
        id.range(of: "^[a-zA-Z0-9_-]{1,80}$", options: .regularExpression) != nil
    }
    var open: Bool { ["scheduled", "active", "settling"].contains(status) }
    var name: String { EventKind(rawValue: kind)?.label ?? "—" }
    var phase: String {
        switch status {
        case "scheduled": return L10n.t("报名中", "Registration")
        case "active": return L10n.t("进行中", "Active")
        case "settling": return L10n.t("补传结算中", "Settling")
        case "completed": return L10n.t("已获团队奖章", "Team medal")
        case "cancelled": return L10n.t("已取消", "Cancelled")
        default: return L10n.t("已结束", "Ended")
        }
    }
}

private enum EventKind: String, CaseIterable {
    case cursor_relay, scroll_climb, key_set, matching, everyone
    var label: String {
        switch self {
        case .cursor_relay: return L10n.t("环城接力 · m", "Cursor relay · m")
        case .scroll_climb: return L10n.t("滚轮登山 · m", "Scroll climb · m")
        case .key_set: return L10n.t("键帽拼图 · 种", "Key set · keys")
        case .matching: return L10n.t("默契挑战 · 天", "Matching · days")
        case .everyone: return L10n.t("全员参与", "Everyone")
        }
    }
    var targets: [Int] {
        switch self {
        case .cursor_relay: return [1000, 5000, 10000]
        case .scroll_climb: return [100, 500, 1000]
        case .key_set: return [6, 10, 15]
        case .matching: return [2, 3, 5]
        case .everyone: return []
        }
    }
}

struct CustomEventView: View {
    @ObservedObject var friends: FriendsStore
    @State private var kind = EventKind.cursor_relay
    @State private var option = 0
    @State private var start = 1
    @State private var duration = 7
    @State private var requestID = UUID().uuidString
    @State private var confirm: CustomEvent?
    @State private var action = ""

    var body: some View {
        if let group = friends.activeSession {
            if let version = group.legacyVersion {
                Text(L10n.t("服务端 v\(version) 仅支持原有挑战。", "Server v\(version) supports weekly challenges only."))
                    .font(.caption).foregroundStyle(.secondary)
            } else if let list = group.events {
                let stale = friends.offline || group.eventsStale == true
                VStack(alignment: .leading, spacing: 9) {
                    HStack {
                        Label(L10n.t("小组自定义挑战", "Group challenges"), systemImage: "flag.checkered").font(.headline)
                        Spacer()
                        Text((stale ? L10n.t("离线缓存 ", "Cached ") : "") + list.serverDay + " · UTC+8")
                            .font(.caption).foregroundStyle(.secondary)
                    }
                    if group.eventRemovals?.isEmpty == false || group.pending != nil {
                        Text(L10n.t("撤回或取消尚待服务端确认，重连后优先处理。", "Removal pending. Retrying before uploads."))
                    } else if let item = list.items.first(where: \.open) {
                        Text("\(item.name) · \(item.phase) · \(item.startDay) – \(item.endDay)")
                        Text(
                            L10n.t(
                                "已报名 \(item.participants ?? 0) 人 · 实际贡献 \(item.contributors ?? 0) 人",
                                "\(item.participants ?? 0) signed up · \(item.contributors ?? 0) contributors")
                                + " · \(String(format: "%.1f", item.progress ?? 0)) / \(item.target ?? 0)")
                        if item.completedDay != nil {
                            Text(L10n.t("暂时达标，补传期后锁定结果。", "Provisional until settlement."))
                        }
                        HStack {
                            if item.joined {
                                Button(L10n.t("退出本场", "Withdraw")) {
                                    action = "exit"
                                    confirm = item
                                }
                            } else if item.canJoin && friends.challengeSharing && group.sharing {
                                Button(L10n.t("报名", "Join")) {
                                    action = "join"
                                    confirm = item
                                }.disabled(stale)
                            } else if item.status == "scheduled" {
                                Text(L10n.t("报名前需先开启榜单与挑战共享。", "Enable leaderboard and challenge sharing to join."))
                            }
                            if item.canCancel {
                                Button(L10n.t("取消活动", "Cancel event")) {
                                    action = "cancel"
                                    confirm = item
                                }
                            }
                        }
                    } else if group.membership.owner {
                        create(group.id, list.serverDay).disabled(stale)
                    } else {
                        Text(L10n.t("等待群主发起活动。", "No open challenge."))
                    }
                    if list.items.contains(where: { !$0.open }) {
                        DisclosureGroup(L10n.t("最近结束", "Past events")) {
                            ForEach(list.items.filter { !$0.open }) { item in
                                Text("\(item.name) · \(item.phase) · \(item.completedDay ?? item.endDay)")
                            }
                        }
                    }
                }
                .padding(12).background(.quaternary.opacity(0.5), in: RoundedRectangle(cornerRadius: 10))
                .disabled(friends.busy)
                .alert(item: $confirm) { item in
                    let label =
                        action == "join"
                        ? L10n.t("同意并报名", "Agree and join")
                        : action == "exit" ? L10n.t("退出本场", "Withdraw") : L10n.t("取消本组活动", "Cancel group event")
                    let note =
                        action == "join"
                        ? L10n.t(
                            "仅用本组活动日期内的每日主键和备选键及次数、有效按键数、光标米数、左右点击、滚轮米数与格数结算。至少两人贡献，可随时退出。",
                            "Uses the group's daily top and alternate keys and counts, eligible presses, cursor meters, left/right clicks, scroll meters and ticks. Two contributors required. You can withdraw."
                        ) : L10n.t("仅影响本场，离线操作需等服务端确认。", "Only this event is affected. Offline changes await confirmation.")
                    return Alert(
                        title: Text(label),
                        message: Text("\(item.name) · \(item.target ?? 0) · \(item.startDay) – \(item.endDay)\n\(note)"),
                        primaryButton: .default(Text(label)) {
                            let intent = action
                            Task { await friends.changeEvent(groupID: group.id, id: item.id, action: intent) }
                        }, secondaryButton: .cancel())
                }
            } else if friends.offline || group.eventsStale == true || group.eventRemovals?.isEmpty == false || group.pending != nil {
                VStack(alignment: .leading, spacing: 6) {
                    Text(L10n.t("小组自定义挑战", "Group challenges")).font(.headline)
                    Text(
                        group.eventRemovals?.isEmpty == false || group.pending != nil
                            ? L10n.t("撤回或取消尚待服务端确认，重连后优先处理。", "Removal pending. Retrying before uploads.")
                            : L10n.t("小组自定义挑战离线，待刷新后显示最新状态。", "Group challenges offline. Awaiting refresh.")
                    )
                    .font(.caption).foregroundStyle(.secondary)
                }
                .padding(12).background(.quaternary.opacity(0.5), in: RoundedRectangle(cornerRadius: 10))
            }
        }
    }

    private func create(_ groupID: String, _ day: String) -> some View {
        let targets = kind.targets.filter { kind != .matching || $0 <= duration }
        let target = targets.indices.contains(option) ? targets[option] : targets.first
        let first = HistoryTimeline.shift(day, by: start)
        return DisclosureGroup(L10n.t("创建小组活动", "Create challenge")) {
            VStack(alignment: .leading) {
                HStack {
                    Picker(L10n.t("类型", "Kind"), selection: $kind) {
                        ForEach(EventKind.allCases, id: \.self) { Text($0.label).tag($0) }
                    }
                    if target != nil {
                        Picker(L10n.t("目标", "Target"), selection: $option) {
                            ForEach(targets.indices, id: \.self) { Text(String(targets[$0])).tag($0) }
                        }
                    }
                }
                HStack {
                    Picker(L10n.t("开始", "Start"), selection: $start) {
                        ForEach(1...7, id: \.self) { Text(HistoryTimeline.shift(day, by: $0)).tag($0) }
                    }
                    Picker(L10n.t("持续天数", "Days"), selection: $duration) {
                        ForEach([3, 7, 14, 28], id: \.self) { Text(String($0)).tag($0) }
                    }
                    Button(L10n.t("创建，不自动报名", "Create without joining")) {
                        let payload: [String: Any] = [
                            "requestId": requestID, "kind": kind.rawValue,
                            "target": target.map { $0 as Any } ?? NSNull(), "startDay": first, "durationDays": duration,
                        ]
                        let body = try? JSONSerialization.data(withJSONObject: payload)
                        Task { await friends.changeEvent(groupID: groupID, id: "", action: "create", create: body) }
                    }
                }
            }
            .onChange(of: kind) { _ in option = 0 }
            .onChange(of: duration) { _ in option = 0 }
            .onChange(of: "\(first)-\(duration)-\(kind.rawValue)-\(option)") { _ in requestID = UUID().uuidString }
            .onDisappear { requestID = UUID().uuidString }
        }
    }
}

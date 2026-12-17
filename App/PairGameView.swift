import SwiftUI

struct PairGameView: View {
  @ObservedObject var friends: FriendsStore
  @State private var consentEnable = false
  @State private var confirmDisable = false
  @State private var confirmRemoveID: String?
  @State private var draft: Draft?
  @State private var submitting = false
  @State private var uncertain = false
  @State private var dateShifted = false

  private struct InviteBody: Encodable {
    let opponentId, requestId, expectedStartDay: String
    let picks: [String]
    let consentVersion: Int
  }
  private struct AcceptBody: Encodable {
    let expectedStartDay: String
    let picks: [String]
    let consentVersion: Int
  }
  private struct Draft {
    let acceptGameID: String?
    var opponentId, requestId, startDay: String
    var picks: [String?] = [nil, nil, nil]
    var reviewing = false
  }
  private struct Ctx {
    let gid: String
    let state: PairState
    let hasOpen, eligible, noPositive: Bool
  }
  private var busy: Bool { friends.busy || submitting }

  var body: some View {
    if let session = friends.activeSession, friends.pending == nil, !session.membership.id.isEmpty {
      let gid = session.membership.id
      let supported = friends.pairSupported.contains(gid)
      let waiting = session.pairWaiting == true
      if supported || waiting { sectionBody(gid: gid, supported: supported, waiting: waiting) }
    }
  }

  @ViewBuilder
  private func sectionBody(gid: String, supported: Bool, waiting: Bool) -> some View {
    let stale = friends.pairStale.contains(gid)
    let state = friends.pairs[gid]
    let eligible = friends.sharing && friends.challengeSharing && (state?.eligible ?? false)
    let noPositive = friends.offline || stale || waiting || busy || !supported || !eligible

    VStack(alignment: .leading, spacing: 8) {
      HStack(spacing: 8) {
        Text(L10n.t("双人赛 · 猜默契", "Pair Game · Guess the Match")).font(.headline)
        Spacer()
        if busy { ProgressView().controlSize(.small) }
        Button(L10n.t("刷新", "Refresh")) { refresh(gid) }.buttonStyle(.bordered).controlSize(.small)
          .disabled(busy)
      }
      if waiting {
        banner(
          "正在等待服务器确认关闭或移除双人赛；确认前禁用新邀请与接受，请联网后刷新。",
          "Waiting for server confirmation of pair-game opt-out or removal. New invites and accepts stay disabled until confirmed; refresh when online.",
          true, gid)
      }
      if friends.offline {
        banner(
          "当前离线，已禁用开启、邀请与接受；关闭双人赛与退出/删除仍可提交。",
          "Offline: enabling, inviting, and accepting are disabled. Turning off, leaving, or deleting remains available.",
          false, gid)
      } else if stale || uncertain {
        banner(
          "状态尚未确认或可能已过期，请先刷新查看当前对局后再开启、邀请或接受。",
          "Status is unconfirmed or may be outdated. Refresh before enabling, inviting, or accepting.",
          true, gid)
      }
      if supported {
        if let state {
          let c = Ctx(
            gid: gid, state: state, hasOpen: state.games.contains { $0.status != "finished" },
            eligible: eligible, noPositive: noPositive)
          preferenceView(c)
          if state.enabled && eligible && !c.hasOpen {
            if let d = draft, d.acceptGameID == nil, let cur = Self.addDays(state.serverDay, 2),
              let days = Self.matchDays(d.startDay)
            {
              draftBox(c, draft: d, days: days, acceptGame: nil, currentStart: cur)
            } else if state.candidates.isEmpty {
              note("同组暂无其他已开放双人赛的成员。", "No other opted-in members in this group yet.")
            } else if let cur = Self.addDays(state.serverDay, 2) {
              Button(L10n.t("发起双人赛", "Invite to Pair Game")) {
                openInvite(peerID: "", startDay: cur)
              }.buttonStyle(.borderedProminent).controlSize(.small).disabled(noPositive)
            }
          } else if state.enabled && c.hasOpen {
            note(
              "当前组内已有未结束的双人赛，结算前不可发起新邀请或再来一局。",
              "You already have an open pair round in this group; new invites and replays unlock after settlement."
            )
          }
          ForEach(
            state.games.filter { $0.status != "finished" }
              + state.games.filter { $0.status == "finished" }
          ) { gameCard(c, game: $0) }
        } else if !waiting {
          banner(
            "尚未获取双人赛状态，请刷新后再试。", "Pair game state not loaded yet. Refresh to check.", true, gid)
        }
      }
    }
    .padding(10).background(RoundedRectangle(cornerRadius: 10).fill(Color.primary.opacity(0.035)))
    .overlay(RoundedRectangle(cornerRadius: 10).stroke(Color.secondary.opacity(0.22), lineWidth: 1))
    .onChange(of: state?.serverDay) { newDay in
      guard let newDay, let next = Self.addDays(newDay, 2), var d = draft, d.acceptGameID == nil,
        d.startDay != next
      else { return }
      d.startDay = next
      d.picks = [nil, nil, nil]
      d.reviewing = false
      d.requestId = UUID().uuidString.lowercased()
      draft = d
      dateShifted = true
    }
  }

  @ViewBuilder
  private func preferenceView(_ c: Ctx) -> some View {
    if c.state.enabled {
      HStack(spacing: 8) {
        Text(L10n.t("已开放本组双人赛（仅双方可见）", "Pair game enabled (visible only to both players)")).font(
          .subheadline)
        Spacer()
        if confirmDisable {
          Button(L10n.t("取消", "Cancel")) { confirmDisable = false }.buttonStyle(.bordered)
            .controlSize(.small).disabled(busy)
          Button(L10n.t("确认关闭", "Confirm Off")) {
            confirmDisable = false
            disablePair(c.gid)
          }.buttonStyle(.borderedProminent).tint(.red).controlSize(.small).disabled(busy)
        } else {
          Button(L10n.t("关闭双人赛", "Turn Off")) { confirmDisable = true }.buttonStyle(.bordered)
            .controlSize(.small).disabled(busy)
        }
      }
      if confirmDisable {
        note(
          "关闭将清除本组未结束对局、预测与保留结果，不影响原小组共享。",
          "Turning off clears pending rounds, predictions, and kept results without changing group sharing."
        )
      } else if !c.eligible {
        note(
          "基础榜或挑战共享未开启，当前无法发起或接受新对局。",
          "Basic and challenge sharing must stay on to send or accept invites.")
      }
    } else if !c.eligible {
      note(
        "需先开启基础榜与挑战共享，再单独开放三日双人赛。若只想看榜，可保持关闭。",
        "Enable basic and challenge sharing first to opt into 3-day pair games. Keep off if you only want the leaderboard."
      )
    } else if consentEnable {
      VStack(alignment: .leading, spacing: 6) {
        Text(L10n.t("独立同意开启本组双人赛", "Confirm Opting In")).font(.subheadline.weight(.semibold))
        note(
          "开启后同组已开放成员可邀请你；拒绝不通知全组。仅比较比赛日已授权合格主键（有效键≥80、主键≥10次、占比≥8%），只展示相同/不同/资料不足，不展示键名或次数；原好友榜可见字段不变，可随时关闭并清理双人记录。",
          "Other opted-in group members can invite you; declining does not notify the group. Compares only already-authorized qualified daily top-key summaries (≥80 keys, ≥10 hits, ≥8%), showing only same/different/insufficient data—never key names or counts. Existing leaderboard visibility stays unchanged; turn off anytime to clear pair records."
        )
        HStack(spacing: 8) {
          Button(L10n.t("取消", "Cancel")) { consentEnable = false }.buttonStyle(.bordered)
            .controlSize(.small).disabled(busy)
          Button(L10n.t("同意并开启", "Agree & Enable")) { enablePair(c.gid) }.buttonStyle(
            .borderedProminent
          ).controlSize(.small).disabled(c.noPositive)
        }
      }.padding(8).background(RoundedRectangle(cornerRadius: 8).fill(Color.primary.opacity(0.04)))
    } else {
      HStack(spacing: 8) {
        note(
          "各猜未来三天最常用键是否相同，仅双方可见，默认关闭。",
          "Guess if your daily top key matches a friend over 3 days. Private to both players; off by default."
        )
        Spacer()
        Button(L10n.t("开放双人赛", "Enable")) { consentEnable = true }.buttonStyle(.borderedProminent)
          .controlSize(.small).disabled(c.noPositive)
      }
    }
  }

  @ViewBuilder
  private func gameCard(_ c: Ctx, game: PairState.Game) -> some View {
    let days = Self.matchDays(game.startDay)
    VStack(alignment: .leading, spacing: 6) {
      HStack(spacing: 6) {
        Text(game.nickname).font(.subheadline.weight(.semibold))
        Text(Self.statusText(game.status)).font(.caption.weight(.medium)).padding(.horizontal, 6)
          .padding(.vertical, 2).background(Capsule().fill(Color.secondary.opacity(0.16)))
        Spacer()
        Text(days.map { "\($0[0]) ~ \($0[2])" } ?? game.startDay).font(.caption).foregroundColor(
          .secondary)
      }
      if game.status == "pending" {
        note(
          "截止时间：北京时间 \(game.startDay) 00:00 前。",
          "Deadline: before \(game.startDay) 00:00 Beijing time.")
        if game.initiator {
          note("等待对方填写预测并接受。", "Waiting for opponent to submit predictions and accept.")
          if let days { myPicksRow(days: days, picks: game.picks) }
        } else if let d = draft, d.acceptGameID == game.id, d.startDay == game.startDay, let days {
          draftBox(c, draft: d, days: days, acceptGame: game, currentStart: game.startDay)
        } else if days != nil {
          Button(L10n.t("填写预测并接受", "Predict & Accept")) {
            confirmRemoveID = nil
            consentEnable = false
            draft = Draft(
              acceptGameID: game.id, opponentId: game.opponentId, requestId: "",
              startDay: game.startDay)
          }.buttonStyle(.borderedProminent).controlSize(.small).disabled(
            c.noPositive || !c.state.enabled)
        }
      } else if game.status == "scheduled" {
        note("已锁定双方预测，接受当天数据不计入比赛。", "Predictions locked. Acceptance-day data does not count.")
        if let days { myPicksRow(days: days, picks: game.picks) }
      } else if game.status == "active" || game.status == "settling" {
        let lock =
          game.status == "settling"
          ? (Self.addDays(game.startDay, 4).map {
            L10n.t(" 补传期至 \($0) 00:00 锁定。", " Backfill locks at \($0) 00:00.")
          } ?? "") : ""
        Text(
          L10n.t(
            "双方共同有效天数：\(game.validDays) / 3 天（结算前不揭晓对方预测与比分）。",
            "Shared valid days: \(game.validDays) / 3 (opponent picks & scores stay hidden until settled)."
          ) + lock
        )
        .font(.caption).foregroundColor(.secondary).fixedSize(horizontal: false, vertical: true)
        if let days { myPicksRow(days: days, picks: game.picks) }
      } else if game.status == "finished" {
        finishedView(game: game, days: days)
      }
      HStack(spacing: 8) {
        if game.status == "finished", !c.hasOpen, c.state.enabled, c.eligible,
          !c.state.candidates.isEmpty, let nextStart = Self.addDays(c.state.serverDay, 2)
        {
          Button(L10n.t("再来一局", "Play Again")) {
            openInvite(
              peerID: c.state.candidates.contains { $0.id == game.opponentId }
                ? game.opponentId : "", startDay: nextStart)
          }
          .buttonStyle(.bordered).controlSize(.small).disabled(c.noPositive)
        }
        Spacer()
        if confirmRemoveID == game.id {
          Button(L10n.t("取消", "Cancel")) { confirmRemoveID = nil }.buttonStyle(.bordered)
            .controlSize(.small).disabled(busy)
          Button(Self.removeLabel(game, confirm: true)) {
            confirmRemoveID = nil
            removeGame(gid: c.gid, gameID: game.id)
          }.buttonStyle(.borderedProminent).tint(.red).controlSize(.small).disabled(busy)
        } else {
          Button(Self.removeLabel(game, confirm: false)) { confirmRemoveID = game.id }.buttonStyle(
            .bordered
          ).controlSize(.small).disabled(busy)
        }
      }
    }
    .padding(8).background(RoundedRectangle(cornerRadius: 8).fill(Color.primary.opacity(0.03)))
    .overlay(RoundedRectangle(cornerRadius: 8).stroke(Color.secondary.opacity(0.18), lineWidth: 1))
  }

  @ViewBuilder
  private func draftBox(
    _ c: Ctx, draft d: Draft, days: [String], acceptGame: PairState.Game?, currentStart: String
  ) -> some View {
    let isInvite = acceptGame == nil
    let peer = isInvite ? c.state.candidates.first { $0.id == d.opponentId } : nil
    let opponent = acceptGame?.nickname ?? peer?.nickname
    let sameDate = !isInvite || d.startDay == currentStart
    let picks = d.picks.compactMap { $0 }
    let canSubmit = !c.noPositive && c.state.enabled && opponent != nil && sameDate

    VStack(alignment: .leading, spacing: 6) {
      HStack {
        Text(
          isInvite
            ? L10n.t("发起双人赛邀请", "New Pair Game Invite") : L10n.t("填写预测并接受", "Predict & Accept")
        ).font(.subheadline.weight(.semibold))
        Spacer()
        Button(L10n.t("取消", "Cancel")) {
          draft = nil
          dateShifted = false
        }.buttonStyle(.borderless).controlSize(.small).disabled(busy)
      }
      if isInvite && (dateShifted || !sameDate) {
        HStack(spacing: 6) {
          Text(
            L10n.t(
              "比赛日已更新为 \(currentStart) 起，请重新选择预测并确认。",
              "Match dates changed to \(currentStart). Re-select picks and confirm.")
          ).font(.caption).foregroundColor(.orange).fixedSize(horizontal: false, vertical: true)
          if !sameDate {
            Button(L10n.t("更新日期", "Use New Dates")) {
              openInvite(peerID: peer?.id ?? "", startDay: currentStart)
            }.buttonStyle(.bordered).controlSize(.small)
          }
        }
      }
      if !d.reviewing || !sameDate || picks.count != 3 || opponent == nil {
        if isInvite {
          Picker(
            L10n.t("选择对手", "Opponent"),
            selection: Binding(
              get: { peer?.id ?? "" },
              set: {
                draft?.opponentId = $0
                draft?.requestId = UUID().uuidString.lowercased()
                draft?.reviewing = false
              })
          ) {
            Text(L10n.t("请选择同组成员", "Select a group member")).tag("")
            ForEach(c.state.candidates) { Text($0.nickname).tag($0.id) }
          }.controlSize(.small)
        }
        note(
          "逐日选择（无默认项）：两人当日最常用键是否相同？", "Choose per day (no defaults): will your daily top key match?"
        )
        ForEach(0..<3, id: \.self) { i in
          HStack(spacing: 6) {
            Text(days[i]).font(.caption.monospacedDigit()).frame(width: 84, alignment: .leading)
            choiceBtn(L10n.t("相同", "Same"), active: d.picks[i] == "same") { setPick(i, "same") }
            choiceBtn(L10n.t("不同", "Different"), active: d.picks[i] == "different") {
              setPick(i, "different")
            }
          }
        }
        Button(L10n.t("核对并确认", "Review & Confirm")) {
          dateShifted = false
          draft?.reviewing = true
        }.buttonStyle(.borderedProminent).controlSize(.small).disabled(
          !canSubmit || picks.count != 3)
      } else if let opponent {
        let lock = Self.addDays(d.startDay, 4) ?? ""
        let exp = Self.addDays(d.startDay, 11) ?? ""
        Text(
          L10n.t(
            "核对确认：对手 \(opponent) ｜ 比赛日 \(days[0]) 至 \(days[2])",
            "Review: \(opponent) | Match days \(days[0]) to \(days[2])")
        ).font(.caption.weight(.semibold))
        myPicksRow(days: days, picks: picks)
        Text(
          L10n.t(
            "截止：北京时间 \(d.startDay) 00:00 前。仅比较已授权合格主键汇总（≥80键、≥10次、≥8%），不展示键名或次数；\(lock) 00:00 结算前彼此不可见，结果保留 7 天至 \(exp) 00:00 删除。",
            "Deadline: before \(d.startDay) 00:00 Beijing time. Compares only already-authorized qualified top-key summaries (≥80 keys, ≥10 hits, ≥8%), never key names or counts. Hidden until lock (\(lock) 00:00); kept 7 days until \(exp) 00:00."
          )
        )
        .font(.caption2).foregroundColor(.secondary).fixedSize(horizontal: false, vertical: true)
        HStack(spacing: 8) {
          Button(L10n.t("返回修改", "Edit")) { draft?.reviewing = false }.buttonStyle(.bordered)
            .controlSize(.small).disabled(busy)
          Button(isInvite ? L10n.t("同意并邀请", "Agree & Invite") : L10n.t("同意并接受", "Agree & Accept")) {
            if let g = acceptGame {
              sendAccept(gid: c.gid, game: g, picks: picks)
            } else {
              sendInvite(gid: c.gid, draft: d, picks: picks, currentStart: currentStart)
            }
          }.buttonStyle(.borderedProminent).controlSize(.small).disabled(!canSubmit)
        }
      }
    }.padding(8).background(RoundedRectangle(cornerRadius: 8).fill(Color.primary.opacity(0.04)))
  }

  @ViewBuilder
  private func finishedView(game: PairState.Game, days: [String]?) -> some View {
    let skipped = max(0, 3 - game.validDays)
    if game.validDays < 2 || game.score == nil || game.opponentScore == nil {
      Text(L10n.t("资料不足，本场未判胜负", "Insufficient data — no winner decided")).font(
        .subheadline.weight(.medium))
    } else if let s = game.score, let o = game.opponentScore {
      Text(
        s > o
          ? L10n.t("你赢了（\(s) 比 \(o)）", "You won (\(s) – \(o))")
          : s < o
            ? L10n.t("\(game.nickname)赢了（\(s) 比 \(o)）", "\(game.nickname) won (\(s) – \(o))")
            : L10n.t("平局（\(s) 比 \(o)）", "Tie (\(s) – \(o))")
      ).font(.subheadline.weight(.semibold))
    }
    note(
      "共同有效 \(game.validDays) 天，跳过 \(skipped) 天",
      "Shared valid days: \(game.validDays), skipped: \(skipped)")
    if let days, game.picks.count == 3, let opp = game.opponentPicks, opp.count == 3,
      let out = game.outcomes, out.count == 3
    {
      ForEach(0..<3, id: \.self) { i in
        HStack(spacing: 6) {
          Text(days[i]).font(.caption.monospacedDigit()).frame(width: 82, alignment: .leading)
          Text(L10n.t("我：\(Self.pickText(game.picks[i]))", "Me: \(Self.pickText(game.picks[i]))"))
            .font(.caption)
          Text(L10n.t("对方：\(Self.pickText(opp[i]))", "Peer: \(Self.pickText(opp[i]))")).font(
            .caption)
          Spacer()
          Text(Self.outcomeText(out[i])).font(.caption.weight(.medium)).foregroundColor(.secondary)
        }
      }
    }
    if let exp = Self.addDays(game.startDay, 11) {
      Text(
        L10n.t(
          "结果保留 7 天，北京时间 \(exp) 00:00 自动删除。",
          "Kept 7 days; auto-deleted at \(exp) 00:00 Beijing time.")
      ).font(.caption2).foregroundColor(.secondary)
    }
  }

  private func note(_ zh: String, _ en: String) -> some View {
    Text(L10n.t(zh, en)).font(.caption).foregroundColor(.secondary).fixedSize(
      horizontal: false, vertical: true)
  }
  @ViewBuilder private func banner(_ zh: String, _ en: String, _ showRefresh: Bool, _ gid: String)
    -> some View
  {
    HStack(alignment: .top, spacing: 8) {
      Text(L10n.t(zh, en)).font(.caption).fixedSize(horizontal: false, vertical: true)
      Spacer(minLength: 4)
      if showRefresh {
        Button(L10n.t("刷新状态", "Refresh")) { refresh(gid) }.buttonStyle(.bordered).controlSize(
          .small
        ).disabled(busy)
      }
    }.padding(8).background(RoundedRectangle(cornerRadius: 8).fill(Color.orange.opacity(0.12)))
  }
  @ViewBuilder private func choiceBtn(_ title: String, active: Bool, action: @escaping () -> Void)
    -> some View
  {
    if active {
      Button(title, action: action).buttonStyle(.borderedProminent).controlSize(.small)
    } else {
      Button(title, action: action).buttonStyle(.bordered).controlSize(.small)
    }
  }
  @ViewBuilder private func myPicksRow(days: [String], picks: [String]) -> some View {
    if picks.count == 3, days.count == 3 {
      HStack(spacing: 8) {
        ForEach(0..<3, id: \.self) { i in
          Text("\(String(days[i].suffix(5))) \(Self.pickText(picks[i]))").font(
            .caption.monospacedDigit()
          ).padding(.horizontal, 6).padding(.vertical, 2).background(
            RoundedRectangle(cornerRadius: 4).fill(Color.primary.opacity(0.05)))
        }
      }
    }
  }

  private func setPick(_ i: Int, _ val: String) {
    draft?.picks[i] = val
    draft?.reviewing = false
    if draft?.acceptGameID == nil { draft?.requestId = UUID().uuidString.lowercased() }
  }
  private func openInvite(peerID: String, startDay: String) {
    consentEnable = false
    confirmDisable = false
    confirmRemoveID = nil
    dateShifted = false
    draft = Draft(
      acceptGameID: nil, opponentId: peerID, requestId: UUID().uuidString.lowercased(),
      startDay: startDay)
  }
  private func settled(_ gid: String) -> Bool {
    friends.activeGroupID == gid && friends.pending == nil && !friends.pairStale.contains(gid)
      && friends.activeSession?.pairWaiting != true
  }
  private func runTask(_ work: @escaping () async -> Void) {
    guard !busy else { return }
    submitting = true
    Task {
      defer { submitting = false }
      await work()
    }
  }
  private func refresh(_ gid: String) {
    runTask {
      await friends.refresh(day: RankDay.key())
      if settled(gid) { uncertain = false }
    }
  }
  private func enablePair(_ gid: String) {
    guard !friends.offline, settled(gid) else { return }
    runTask {
      await friends.changePair(groupID: gid, action: "enable", gameID: "", body: nil)
      let ok = settled(gid) && friends.pairs[gid]?.enabled == true
      if ok { consentEnable = false }
      uncertain = !ok
    }
  }
  private func disablePair(_ gid: String) {
    consentEnable = false
    draft = nil
    confirmRemoveID = nil
    runTask {
      await friends.changePair(groupID: gid, action: "disable", gameID: "", body: nil)
      uncertain = !(settled(gid) && friends.pairs[gid]?.enabled != true) && !friends.offline
    }
  }
  private func removeGame(gid: String, gameID: String) {
    if draft?.acceptGameID == gameID { draft = nil }
    runTask {
      await friends.changePair(groupID: gid, action: "remove", gameID: gameID, body: nil)
      uncertain =
        !(settled(gid) && !(friends.pairs[gid]?.games.contains { $0.id == gameID } ?? false))
        && !friends.offline
    }
  }
  private func sendInvite(gid: String, draft d: Draft, picks: [String], currentStart: String) {
    guard !friends.offline, settled(gid), d.startDay == currentStart, picks.count == 3,
      let body = try? JSONEncoder().encode(
        InviteBody(
          opponentId: d.opponentId, requestId: d.requestId, expectedStartDay: d.startDay,
          picks: picks, consentVersion: 1))
    else { return }
    runTask {
      await friends.changePair(groupID: gid, action: "invite", gameID: "", body: body)
      let ok =
        settled(gid)
        && (friends.pairs[gid]?.games.contains {
          $0.requestId == d.requestId && $0.initiator && $0.opponentId == d.opponentId
            && $0.picks == picks
        } == true)
      if ok {
        draft = nil
        dateShifted = false
      } else {
        draft?.reviewing = false
      }
      uncertain = !ok
    }
  }
  private func sendAccept(gid: String, game: PairState.Game, picks: [String]) {
    guard !friends.offline, settled(gid), game.status == "pending", !game.initiator,
      picks.count == 3,
      let body = try? JSONEncoder().encode(
        AcceptBody(expectedStartDay: game.startDay, picks: picks, consentVersion: 1))
    else { return }
    runTask {
      await friends.changePair(groupID: gid, action: "accept", gameID: game.id, body: body)
      let ok =
        settled(gid)
        && friends.pairs[gid]?.games.contains {
          $0.id == game.id && $0.status != "pending" && $0.picks == picks
        } == true
      if ok { draft = nil } else { draft?.reviewing = false }
      uncertain = !ok
    }
  }

  private static func addDays(_ iso: String, _ offset: Int) -> String? {
    let p = iso.split(separator: "-")
    guard p.count == 3, p[0].count == 4, p[1].count == 2, p[2].count == 2, let y = Int(p[0]),
      let m = Int(p[1]), let d = Int(p[2])
    else { return nil }
    var cal = Calendar(identifier: .gregorian)
    cal.timeZone = TimeZone(secondsFromGMT: 0) ?? .current
    guard let base = cal.date(from: DateComponents(year: y, month: m, day: d, hour: 12)) else {
      return nil
    }
    let chk = cal.dateComponents([.year, .month, .day], from: base)
    guard chk.year == y, chk.month == m, chk.day == d,
      let next = cal.date(byAdding: .day, value: offset, to: base)
    else { return nil }
    let c = cal.dateComponents([.year, .month, .day], from: next)
    guard let ny = c.year, let nm = c.month, let nd = c.day else { return nil }
    return String(format: "%04d-%02d-%02d", ny, nm, nd)
  }
  private static func matchDays(_ start: String) -> [String]? {
    guard let d0 = addDays(start, 0), let d1 = addDays(start, 1), let d2 = addDays(start, 2) else {
      return nil
    }
    return [d0, d1, d2]
  }
  private static func statusText(_ s: String) -> String {
    [
      "pending": L10n.t("待接受", "Pending"), "scheduled": L10n.t("已约定", "Scheduled"),
      "active": L10n.t("进行中", "In Progress"), "settling": L10n.t("补传中", "Settling"),
      "finished": L10n.t("已结算", "Finished"),
    ][s] ?? s
  }
  private static func pickText(_ p: String) -> String {
    p == "same" ? L10n.t("相同", "Same") : p == "different" ? L10n.t("不同", "Different") : "—"
  }
  private static func outcomeText(_ o: String) -> String {
    [
      "same": L10n.t("实际相同", "Matched"), "different": L10n.t("实际不同", "Different"),
      "unknown": L10n.t("资料不足", "Insufficient data"),
    ][o] ?? "—"
  }
  private static func removeLabel(_ g: PairState.Game, confirm: Bool) -> String {
    let pair =
      g.status == "pending"
      ? (g.initiator ? ("撤销邀请", "Cancel Invite") : ("拒绝", "Decline"))
      : g.status == "finished" ? ("删除记录", "Delete Record") : ("退出本场", "Leave Round")
    return confirm ? L10n.t("确认\(pair.0)", "Confirm \(pair.1)") : L10n.t(pair.0, pair.1)
  }
}

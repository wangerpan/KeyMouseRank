import Foundation

struct PairState: Decodable {
  let serverDay: String
  let enabled, eligible: Bool
  let candidates: [Peer]
  let games: [Game]

  struct Peer: Identifiable, Decodable {
    let id, nickname: String
  }

  struct Game: Identifiable, Decodable {
    let id, opponentId, nickname, startDay, status: String
    let initiator: Bool
    let requestId: String?
    let picks: [String]
    let validDays: Int
    let opponentPicks, outcomes: [String]?
    let score, opponentScore: Int?
  }

  static func decode(_ data: Data) throws -> Self {
    let state = try JSONDecoder().decode(Self.self, from: data)
    guard HistorySafety.validDay(state.serverDay),
      Set(state.games.map(\.id)).count == state.games.count,
      Set(state.candidates.map(\.id)).count == state.candidates.count,
      state.candidates.allSatisfy({ CustomEvent.valid($0.id) }),
      state.games.allSatisfy({ $0.isValid })
    else { throw CocoaError(.coderReadCorrupt) }
    return state
  }
}

extension PairState.Game {
  fileprivate var isValid: Bool {
    let allowed: Set<String> = ["same", "different"]
    guard CustomEvent.valid(id), CustomEvent.valid(opponentId), HistorySafety.validDay(startDay),
      (0...3).contains(validDays), initiator || requestId == nil,
      picks.count == (status == "pending" && !initiator ? 0 : 3),
      picks.allSatisfy(allowed.contains)
    else { return false }
    if status == "finished" {
      guard let outcomes, let opponentPicks, let score, let opponentScore else { return false }
      return outcomes.count == 3 && opponentPicks.count == 3
        && opponentPicks.allSatisfy(allowed.contains)
        && outcomes.allSatisfy { $0 == "unknown" || allowed.contains($0) }
        && outcomes.filter(allowed.contains).count == validDays
        && zip(picks, outcomes).filter { $0 == $1 }.count == score
        && zip(opponentPicks, outcomes).filter { $0 == $1 }.count == opponentScore
    }
    return ["pending", "scheduled", "active", "settling"].contains(status)
      && outcomes == nil && opponentPicks == nil && score == nil && opponentScore == nil
  }
}

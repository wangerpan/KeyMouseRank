from __future__ import annotations

from datetime import date, datetime, timedelta
import hashlib
import json
import re
import sqlite3
from typing import Any, Dict, List, Optional, Sequence, Tuple
import uuid

CONSENT_VERSION = 1
VALID_PICKS = ("same", "different")
_ISO_DAY_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

SCHEMA = """
CREATE TABLE IF NOT EXISTS pair_game_prefs (
    member_id TEXT PRIMARY KEY REFERENCES challenge_members(member_id) ON DELETE CASCADE,
    consent_version INTEGER NOT NULL,
    enabled_day TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pair_games (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    initiator_id TEXT NOT NULL REFERENCES challenge_members(member_id) ON DELETE CASCADE,
    opponent_id TEXT NOT NULL REFERENCES challenge_members(member_id) ON DELETE CASCADE,
    request_id TEXT NOT NULL,
    start_day TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'finished')),
    initiator_picks TEXT NOT NULL,
    opponent_picks TEXT,
    initiator_consent INTEGER NOT NULL,
    opponent_consent INTEGER,
    outcomes TEXT,
    valid_days INTEGER,
    initiator_score INTEGER,
    opponent_score INTEGER,
    created_day TEXT NOT NULL,
    UNIQUE(initiator_id, request_id),
    CHECK (initiator_id <> opponent_id)
);
CREATE INDEX IF NOT EXISTS idx_pair_games_group_init ON pair_games(group_id, initiator_id);
CREATE INDEX IF NOT EXISTS idx_pair_games_group_opp ON pair_games(group_id, opponent_id);
CREATE INDEX IF NOT EXISTS idx_pair_games_state_start ON pair_games(state, start_day);
CREATE INDEX IF NOT EXISTS idx_pair_games_start ON pair_games(start_day);

CREATE TABLE IF NOT EXISTS pair_game_slots (
    member_id TEXT PRIMARY KEY REFERENCES challenge_members(member_id) ON DELETE CASCADE,
    game_id TEXT NOT NULL REFERENCES pair_games(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_pair_game_slots_game ON pair_game_slots(game_id);

CREATE TABLE IF NOT EXISTS pair_game_cooldowns (
    member_a TEXT NOT NULL REFERENCES challenge_members(member_id) ON DELETE CASCADE,
    member_b TEXT NOT NULL REFERENCES challenge_members(member_id) ON DELETE CASCADE,
    day TEXT NOT NULL,
    PRIMARY KEY (member_a, member_b, day),
    CHECK (member_a < member_b)
);
CREATE INDEX IF NOT EXISTS idx_pair_game_cooldowns_day ON pair_game_cooldowns(day);
CREATE INDEX IF NOT EXISTS idx_pair_game_cooldowns_b ON pair_game_cooldowns(member_b);

CREATE TABLE IF NOT EXISTS pair_game_tombstones (
    token TEXT PRIMARY KEY,
    expires_day TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pair_game_tombstones_expires ON pair_game_tombstones(expires_day);

CREATE TRIGGER IF NOT EXISTS pair_games_sharing_off
AFTER UPDATE OF sharing ON members
WHEN NEW.sharing != 1
BEGIN
    DELETE FROM pair_game_prefs WHERE member_id = NEW.id;
    DELETE FROM pair_game_slots
    WHERE member_id = NEW.id
       OR game_id IN (
           SELECT id FROM pair_games WHERE initiator_id = NEW.id OR opponent_id = NEW.id
       );
    DELETE FROM pair_games WHERE initiator_id = NEW.id OR opponent_id = NEW.id;
    DELETE FROM pair_game_cooldowns WHERE member_a = NEW.id OR member_b = NEW.id;
END;
"""


class PairError(Exception):
    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = int(status)
        self.message = str(message)


def eligible_key(key: Optional[str], count: Optional[int], total: Optional[int]) -> bool:
    return (
        isinstance(key, str)
        and key != ""
        and isinstance(count, int)
        and not isinstance(count, bool)
        and isinstance(total, int)
        and not isinstance(total, bool)
        and total >= 80
        and count >= 10
        and count * 100 >= total * 8
    )


def _as_date(current: date) -> date:
    if isinstance(current, datetime):
        return current.date()
    if isinstance(current, date):
        return current
    raise TypeError("current must be a datetime.date instance")


def _tombstone_token(initiator_id: str, request_id: str) -> str:
    payload = f"pair_guess_v1:{initiator_id}:{request_id}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def _record_tombstone(db: sqlite3.Connection, initiator_id: str, request_id: str, expires_day: str) -> None:
    db.execute(
        "INSERT OR IGNORE INTO pair_game_tombstones (token, expires_day) VALUES (?, ?)",
        (_tombstone_token(initiator_id, request_id), expires_day),
    )


def _pair_order(member_a: str, member_b: str) -> Tuple[str, str]:
    if member_a < member_b:
        return member_a, member_b
    return member_b, member_a


def _match_days(start_day_iso: str) -> List[str]:
    start = date.fromisoformat(start_day_iso)
    return [(start + timedelta(days=offset)).isoformat() for offset in range(3)]


def _fetch_member_scores(
    db: sqlite3.Connection, member_ids: Tuple[str, str], days: Sequence[str]
) -> Dict[Tuple[str, str], Tuple[Optional[str], int, int]]:
    if not days:
        return {}
    placeholders = ",".join("?" for _ in days)
    rows = db.execute(
        f"""
        SELECT member_id, day, top_key, key_count, key_total
        FROM challenge_scores
        WHERE member_id IN (?, ?) AND day IN ({placeholders})
        """,
        (member_ids[0], member_ids[1], *days),
    ).fetchall()
    result: Dict[Tuple[str, str], Tuple[Optional[str], int, int]] = {}
    for row in rows:
        result[(row["member_id"], row["day"])] = (
            row["top_key"],
            row["key_count"],
            row["key_total"],
        )
    return result


def _evaluate_game(
    db: sqlite3.Connection,
    initiator_id: str,
    opponent_id: str,
    start_day_iso: str,
    initiator_picks: Sequence[str],
    opponent_picks: Sequence[str],
) -> Tuple[List[str], int, int, int]:
    days = _match_days(start_day_iso)
    scores = _fetch_member_scores(db, (initiator_id, opponent_id), days)
    outcomes: List[str] = []
    valid_days = 0
    initiator_score = 0
    opponent_score = 0
    for idx, day_iso in enumerate(days):
        init_entry = scores.get((initiator_id, day_iso))
        opp_entry = scores.get((opponent_id, day_iso))
        if (
            init_entry is not None
            and opp_entry is not None
            and eligible_key(*init_entry)
            and eligible_key(*opp_entry)
        ):
            outcome = "same" if init_entry[0] == opp_entry[0] else "different"
            valid_days += 1
            if initiator_picks[idx] == outcome:
                initiator_score += 1
            if opponent_picks[idx] == outcome:
                opponent_score += 1
        else:
            outcome = "unknown"
        outcomes.append(outcome)
    return outcomes, valid_days, initiator_score, opponent_score


def _count_live_valid_days(
    db: sqlite3.Connection,
    initiator_id: str,
    opponent_id: str,
    start_day_iso: str,
    current_iso: str,
) -> int:
    days = [day_iso for day_iso in _match_days(start_day_iso) if day_iso <= current_iso]
    if not days:
        return 0
    scores = _fetch_member_scores(db, (initiator_id, opponent_id), days)
    valid = 0
    for day_iso in days:
        init_entry = scores.get((initiator_id, day_iso))
        opp_entry = scores.get((opponent_id, day_iso))
        if (
            init_entry is not None
            and opp_entry is not None
            and eligible_key(*init_entry)
            and eligible_key(*opp_entry)
        ):
            valid += 1
    return valid


def cleanup(db: sqlite3.Connection, member_id: str, *, keep_cooldown: bool = False) -> None:
    if not isinstance(member_id, str) or not member_id:
        return
    unfinished = db.execute(
        """
        SELECT initiator_id, request_id, start_day
        FROM pair_games
        WHERE (initiator_id = ? OR opponent_id = ?) AND state != 'finished'
        """,
        (member_id, member_id),
    ).fetchall()
    for row in unfinished:
        _record_tombstone(db, row["initiator_id"], row["request_id"], row["start_day"])
    db.execute("DELETE FROM pair_game_prefs WHERE member_id = ?", (member_id,))
    db.execute(
        """
        DELETE FROM pair_game_slots
        WHERE member_id = ?
           OR game_id IN (
               SELECT id FROM pair_games WHERE initiator_id = ? OR opponent_id = ?
           )
        """,
        (member_id, member_id, member_id),
    )
    db.execute(
        "DELETE FROM pair_games WHERE initiator_id = ? OR opponent_id = ?",
        (member_id, member_id),
    )
    if not keep_cooldown:
        db.execute(
            "DELETE FROM pair_game_cooldowns WHERE member_a = ? OR member_b = ?",
            (member_id, member_id),
        )


def advance(db: sqlite3.Connection, current: date) -> None:
    cur = _as_date(current)
    cur_iso = cur.isoformat()

    # 1. Remove preferences, cooldowns, and games for disqualified or removed members
    # (including members whose sharing was turned off by older clients).
    db.execute(
        """
        DELETE FROM pair_game_prefs
        WHERE member_id NOT IN (
            SELECT m.id
            FROM members m
            JOIN challenge_members cm ON cm.member_id = m.id
            WHERE m.sharing = 1
        )
        """
    )

    db.execute(
        """
        DELETE FROM pair_game_cooldowns
        WHERE day < ?
           OR member_a NOT IN (
               SELECT m.id
               FROM members m
               JOIN challenge_members cm ON cm.member_id = m.id
               WHERE m.sharing = 1
           )
           OR member_b NOT IN (
               SELECT m.id
               FROM members m
               JOIN challenge_members cm ON cm.member_id = m.id
               WHERE m.sharing = 1
           )
        """,
        (cur_iso,),
    )

    invalid_games = db.execute(
        """
        SELECT id, initiator_id, request_id, start_day, state
        FROM pair_games
        WHERE NOT EXISTS (
            SELECT 1
            FROM members mi
            JOIN challenge_members cmi ON cmi.member_id = mi.id
            JOIN pair_game_prefs ppi ON ppi.member_id = mi.id
            WHERE mi.id = pair_games.initiator_id
              AND mi.group_id = pair_games.group_id
              AND mi.sharing = 1
        )
        OR NOT EXISTS (
            SELECT 1
            FROM members mo
            JOIN challenge_members cmo ON cmo.member_id = mo.id
            JOIN pair_game_prefs ppo ON ppo.member_id = mo.id
            WHERE mo.id = pair_games.opponent_id
              AND mo.group_id = pair_games.group_id
              AND mo.sharing = 1
        )
        """
    ).fetchall()
    for row in invalid_games:
        if row["state"] != "finished" and row["start_day"] > cur_iso:
            _record_tombstone(db, row["initiator_id"], row["request_id"], row["start_day"])
        db.execute("DELETE FROM pair_games WHERE id = ?", (row["id"],))

    # 2. Purge expired replay tombstones.
    db.execute("DELETE FROM pair_game_tombstones WHERE expires_day <= ?", (cur_iso,))

    # 3. Expire unaccepted invitations once start_day arrives (D+2 00:00).
    db.execute(
        "DELETE FROM pair_games WHERE state = 'pending' AND start_day <= ?",
        (cur_iso,),
    )

    # 4. Delete games whose 7-day result retention period has elapsed (D+13 00:00 = start_day + 11).
    expire_cutoff = (cur - timedelta(days=11)).isoformat()
    db.execute(
        "DELETE FROM pair_games WHERE start_day <= ?",
        (expire_cutoff,),
    )

    # 5. Lock and settle accepted games whose backfill day has ended (D+6 00:00 = start_day + 4).
    settle_cutoff = (cur - timedelta(days=4)).isoformat()
    to_settle = db.execute(
        """
        SELECT id, initiator_id, opponent_id, start_day, initiator_picks, opponent_picks
        FROM pair_games
        WHERE state = 'accepted' AND start_day <= ?
        """,
        (settle_cutoff,),
    ).fetchall()
    for row in to_settle:
        init_picks = json.loads(row["initiator_picks"])
        opp_picks = json.loads(row["opponent_picks"])
        outcomes, valid_days, init_score, opp_score = _evaluate_game(
            db,
            row["initiator_id"],
            row["opponent_id"],
            row["start_day"],
            init_picks,
            opp_picks,
        )
        db.execute(
            """
            UPDATE pair_games
            SET state = 'finished',
                outcomes = ?,
                valid_days = ?,
                initiator_score = ?,
                opponent_score = ?
            WHERE id = ?
            """,
            (json.dumps(outcomes), valid_days, init_score, opp_score, row["id"]),
        )
        db.execute("DELETE FROM pair_game_slots WHERE game_id = ?", (row["id"],))


def _is_strict_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _validate_nonempty_id(value: Any, message: str) -> str:
    if (
        not isinstance(value, str)
        or not (1 <= len(value) <= 128)
        or value != value.strip()
        or any(ord(ch) < 32 or ord(ch) == 127 for ch in value)
    ):
        raise PairError(400, message)
    return value


def _validate_iso_day(value: Any) -> str:
    if not isinstance(value, str) or not _ISO_DAY_RE.match(value):
        raise PairError(400, "比赛开始日期格式无效")
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        raise PairError(400, "比赛开始日期无效")
    if parsed.isoformat() != value:
        raise PairError(400, "比赛开始日期格式无效")
    return value


def _validate_picks(value: Any) -> List[str]:
    if not isinstance(value, list) or len(value) != 3:
        raise PairError(400, "请为三个比赛日分别选择预测结果")
    picks: List[str] = []
    for item in value:
        if not isinstance(item, str) or item not in VALID_PICKS:
            raise PairError(400, "预测选项无效，仅支持相同或不同")
        picks.append(item)
    return picks


def _validate_consent(value: Any) -> int:
    if not _is_strict_int(value) or value != CONSENT_VERSION:
        raise PairError(400, "请先阅读并确认当前版本的双人赛说明")
    return value


def _require_dict_body(body: Any) -> Dict[str, Any]:
    if body is None:
        return {}
    if not isinstance(body, dict):
        raise PairError(400, "请求参数格式无效")
    return body


def _require_empty_body(body: Any) -> None:
    if body is None:
        return
    if not isinstance(body, dict) or len(body) != 0:
        raise PairError(400, "该请求不支持附加参数")


def _get_member_status(db: sqlite3.Connection, member_id: str) -> Tuple[str, bool, bool]:
    row = db.execute(
        """
        SELECT
            m.group_id AS group_id,
            CASE WHEN m.sharing = 1 AND cm.member_id IS NOT NULL THEN 1 ELSE 0 END AS eligible,
            CASE WHEN m.sharing = 1 AND cm.member_id IS NOT NULL AND p.member_id IS NOT NULL THEN 1 ELSE 0 END AS enabled
        FROM members m
        LEFT JOIN challenge_members cm ON cm.member_id = m.id
        LEFT JOIN pair_game_prefs p ON p.member_id = m.id
        WHERE m.id = ?
        """,
        (member_id,),
    ).fetchone()
    if row is None:
        raise PairError(401, "登录状态已失效，请重新连接")
    return row["group_id"], bool(row["eligible"]), bool(row["enabled"])


def _wire_status(state: str, start_day_iso: str, current: date) -> str:
    if state == "pending":
        return "pending"
    if state == "finished":
        return "finished"
    start_day = date.fromisoformat(start_day_iso)
    if current < start_day:
        return "scheduled"
    if current <= start_day + timedelta(days=2):
        return "active"
    return "settling"


def _build_state(db: sqlite3.Connection, member_id: str, current: date) -> Dict[str, Any]:
    group_id, eligible, enabled = _get_member_status(db, member_id)
    current_iso = current.isoformat()

    candidates: List[Dict[str, str]] = []
    games: List[Dict[str, Any]] = []

    if enabled:
        cand_rows = db.execute(
            """
            SELECT m.id, m.nickname
            FROM members m
            JOIN challenge_members cm ON cm.member_id = m.id
            JOIN pair_game_prefs p ON p.member_id = m.id
            WHERE m.group_id = ?
              AND m.id != ?
              AND m.sharing = 1
            ORDER BY m.nickname COLLATE NOCASE ASC, m.id ASC
            """,
            (group_id, member_id),
        ).fetchall()
        candidates = [{"id": row["id"], "nickname": row["nickname"]} for row in cand_rows]

        game_rows = db.execute(
            """
            SELECT
                g.id,
                g.initiator_id,
                g.opponent_id,
                g.request_id,
                g.start_day,
                g.state,
                g.initiator_picks,
                g.opponent_picks,
                g.outcomes,
                g.valid_days,
                g.initiator_score,
                g.opponent_score,
                mi.nickname AS initiator_nickname,
                mo.nickname AS opponent_nickname
            FROM pair_games g
            JOIN members mi ON mi.id = g.initiator_id
            JOIN members mo ON mo.id = g.opponent_id
            WHERE g.group_id = ?
              AND (g.initiator_id = ? OR g.opponent_id = ?)
            ORDER BY
                CASE WHEN g.state = 'finished' THEN 1 ELSE 0 END ASC,
                g.start_day DESC,
                g.id ASC
            """,
            (group_id, member_id, member_id),
        ).fetchall()

        for row in game_rows:
            is_initiator = row["initiator_id"] == member_id
            status = _wire_status(row["state"], row["start_day"], current)

            if is_initiator:
                other_id = row["opponent_id"]
                other_nickname = row["opponent_nickname"]
                my_picks = json.loads(row["initiator_picks"])
            else:
                other_id = row["initiator_id"]
                other_nickname = row["initiator_nickname"]
                if status == "pending":
                    my_picks = []
                else:
                    my_picks = json.loads(row["opponent_picks"])

            if status == "finished":
                valid_days = int(row["valid_days"])
            elif status in ("active", "settling"):
                valid_days = _count_live_valid_days(
                    db,
                    row["initiator_id"],
                    row["opponent_id"],
                    row["start_day"],
                    current_iso,
                )
            else:
                valid_days = 0

            entry: Dict[str, Any] = {
                "id": row["id"],
                "opponentId": other_id,
                "nickname": other_nickname,
                "initiator": is_initiator,
                "startDay": row["start_day"],
                "status": status,
                "picks": my_picks,
                "validDays": valid_days,
            }
            if is_initiator:
                entry["requestId"] = row["request_id"]

            if status == "finished":
                if is_initiator:
                    entry["opponentPicks"] = json.loads(row["opponent_picks"])
                    entry["score"] = int(row["initiator_score"])
                    entry["opponentScore"] = int(row["opponent_score"])
                else:
                    entry["opponentPicks"] = json.loads(row["initiator_picks"])
                    entry["score"] = int(row["opponent_score"])
                    entry["opponentScore"] = int(row["initiator_score"])
                entry["outcomes"] = json.loads(row["outcomes"])

            games.append(entry)

    return {
        "serverDay": current_iso,
        "enabled": enabled,
        "eligible": eligible,
        "candidates": candidates,
        "games": games,
    }


def _handle_put_preference(
    db: sqlite3.Connection, member_id: str, body: Any, current: date
) -> Dict[str, Any]:
    data = _require_dict_body(body)
    allowed_keys = {"enabled", "consentVersion"}
    if not set(data.keys()).issubset(allowed_keys) or "enabled" not in data:
        raise PairError(400, "开关设置参数无效")

    enabled_val = data["enabled"]
    if not isinstance(enabled_val, bool):
        raise PairError(400, "开关状态必须为布尔值")

    if enabled_val:
        if "consentVersion" not in data:
            raise PairError(400, "开启双人赛需要明确确认说明版本")
        consent = _validate_consent(data["consentVersion"])
        _, eligible, _ = _get_member_status(db, member_id)
        if not eligible:
            raise PairError(409, "请先开启基础共享和挑战共享，再开启双人赛")
        cur_iso = current.isoformat()
        db.execute(
            "INSERT OR IGNORE INTO pair_game_prefs (member_id, consent_version, enabled_day) VALUES (?, ?, ?)",
            (member_id, consent, cur_iso),
        )
        db.execute(
            "UPDATE pair_game_prefs SET consent_version = ? WHERE member_id = ?",
            (consent, member_id),
        )
        return _build_state(db, member_id, current)

    # Disabling pair games: validate consentVersion only if caller explicitly provided it.
    if "consentVersion" in data:
        _validate_consent(data["consentVersion"])

    # Ensure caller still exists (401 if deleted).
    _get_member_status(db, member_id)

    # A pair-only opt-out cannot be used to bypass a same-day refusal.
    cleanup(db, member_id, keep_cooldown=True)
    return _build_state(db, member_id, current)


def _handle_post_game(
    db: sqlite3.Connection, member_id: str, body: Any, current: date
) -> Dict[str, Any]:
    data = _require_dict_body(body)
    required_keys = {"opponentId", "requestId", "expectedStartDay", "picks", "consentVersion"}
    if set(data.keys()) != required_keys:
        raise PairError(400, "邀请参数不完整或包含无效字段")

    opponent_id = _validate_nonempty_id(data["opponentId"], "对手信息无效")
    request_id = _validate_nonempty_id(data["requestId"], "请求标识无效")
    expected_start_day = _validate_iso_day(data["expectedStartDay"])
    picks = _validate_picks(data["picks"])
    consent = _validate_consent(data["consentVersion"])

    group_id, eligible, enabled = _get_member_status(db, member_id)
    if opponent_id == member_id:
        raise PairError(400, "不能邀请自己参加双人赛")
    if not eligible:
        raise PairError(409, "请先开启基础共享和挑战共享后再发起邀请")
    if not enabled:
        raise PairError(409, "请先开启本组双人赛开关后再发起邀请")

    # Idempotency check for an existing game created by this initiator with the same requestId.
    existing = db.execute(
        """
        SELECT opponent_id, start_day, initiator_picks, initiator_consent
        FROM pair_games
        WHERE initiator_id = ? AND request_id = ?
        """,
        (member_id, request_id),
    ).fetchone()
    if existing is not None:
        if (
            existing["opponent_id"] == opponent_id
            and existing["start_day"] == expected_start_day
            and json.loads(existing["initiator_picks"]) == picks
            and existing["initiator_consent"] == consent
        ):
            return _build_state(db, member_id, current)
        raise PairError(409, "该请求参数与已提交的邀请不一致")

    # Reject late replay of previously cancelled/rejected requests until original start day.
    tombstone = db.execute(
        "SELECT 1 FROM pair_game_tombstones WHERE token = ?",
        (_tombstone_token(member_id, request_id),),
    ).fetchone()
    if tombstone is not None:
        raise PairError(409, "该邀请已失效，请重新发起新邀请")

    expected_server_start = (current + timedelta(days=2)).isoformat()
    if expected_start_day != expected_server_start:
        raise PairError(409, "比赛日期已变更，请刷新后重新确认")

    # Verify target is a member of the same group (404 if missing or cross-group).
    opp_row = db.execute(
        """
        SELECT
            m.id,
            CASE WHEN m.sharing = 1 AND cm.member_id IS NOT NULL THEN 1 ELSE 0 END AS eligible,
            CASE WHEN m.sharing = 1 AND cm.member_id IS NOT NULL AND p.member_id IS NOT NULL THEN 1 ELSE 0 END AS enabled
        FROM members m
        LEFT JOIN challenge_members cm ON cm.member_id = m.id
        LEFT JOIN pair_game_prefs p ON p.member_id = m.id
        WHERE m.id = ? AND m.group_id = ?
        """,
        (opponent_id, group_id),
    ).fetchone()
    if opp_row is None:
        raise PairError(404, "未找到该同组成员")
    if not bool(opp_row["eligible"]) or not bool(opp_row["enabled"]):
        raise PairError(409, "对方暂未开放双人赛，当前无法邀请")

    cur_iso = current.isoformat()
    pair_a, pair_b = _pair_order(member_id, opponent_id)
    cooldown = db.execute(
        "SELECT 1 FROM pair_game_cooldowns WHERE member_a = ? AND member_b = ? AND day = ?",
        (pair_a, pair_b, cur_iso),
    ).fetchone()
    if cooldown is not None:
        raise PairError(409, "今日暂不可再次向对方发起邀请，请明日再试")

    my_slot = db.execute(
        "SELECT 1 FROM pair_game_slots WHERE member_id = ?",
        (member_id,),
    ).fetchone()
    if my_slot is not None:
        raise PairError(409, "你当前已有未结束的双人赛，请先完成后再发起")

    opp_slot = db.execute(
        "SELECT 1 FROM pair_game_slots WHERE member_id = ?",
        (opponent_id,),
    ).fetchone()
    if opp_slot is not None:
        raise PairError(409, "对方当前暂不可接受邀请，请稍后再试")

    game_id = str(uuid.uuid4())
    db.execute(
        """
        INSERT INTO pair_games (
            id, group_id, initiator_id, opponent_id, request_id,
            start_day, state, initiator_picks, opponent_picks,
            initiator_consent, opponent_consent, outcomes, valid_days,
            initiator_score, opponent_score, created_day
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, NULL, ?, NULL, NULL, NULL, NULL, NULL, ?)
        """,
        (
            game_id,
            group_id,
            member_id,
            opponent_id,
            request_id,
            expected_start_day,
            json.dumps(picks),
            consent,
            cur_iso,
        ),
    )
    db.execute(
        "INSERT INTO pair_game_slots (member_id, game_id) VALUES (?, ?), (?, ?)",
        (member_id, game_id, opponent_id, game_id),
    )
    return _build_state(db, member_id, current)


def _handle_accept_game(
    db: sqlite3.Connection, member_id: str, game_id: str, body: Any, current: date
) -> Dict[str, Any]:
    data = _require_dict_body(body)
    required_keys = {"expectedStartDay", "picks", "consentVersion"}
    if set(data.keys()) != required_keys:
        raise PairError(400, "接受邀请参数不完整或包含无效字段")

    expected_start_day = _validate_iso_day(data["expectedStartDay"])
    picks = _validate_picks(data["picks"])
    consent = _validate_consent(data["consentVersion"])

    group_id, eligible, enabled = _get_member_status(db, member_id)

    game = db.execute(
        """
        SELECT
            id, group_id, initiator_id, opponent_id, start_day, state,
            opponent_picks, opponent_consent
        FROM pair_games
        WHERE id = ?
        """,
        (game_id,),
    ).fetchone()
    if (
        game is None
        or game["group_id"] != group_id
        or member_id not in (game["initiator_id"], game["opponent_id"])
    ):
        raise PairError(404, "未找到该双人赛记录")

    if game["initiator_id"] == member_id:
        raise PairError(403, "仅受邀方可以接受该双人赛邀请")

    if not eligible or not enabled:
        raise PairError(409, "当前状态不可参加双人赛，请刷新后重试")

    if game["state"] == "finished":
        raise PairError(409, "该双人赛已结束，无法重复接受")

    if game["state"] == "accepted":
        stored_picks = json.loads(game["opponent_picks"])
        if (
            game["start_day"] == expected_start_day
            and stored_picks == picks
            and game["opponent_consent"] == consent
        ):
            return _build_state(db, member_id, current)
        raise PairError(409, "该双人赛已确认，无法修改预测内容")

    # State is pending.
    if current.isoformat() >= game["start_day"]:
        raise PairError(409, "该邀请已过接受截止时间")
    if expected_start_day != game["start_day"]:
        raise PairError(409, "比赛日期已变更，请刷新后重新确认")

    db.execute(
        """
        UPDATE pair_games
        SET state = 'accepted',
            opponent_picks = ?,
            opponent_consent = ?
        WHERE id = ? AND state = 'pending'
        """,
        (json.dumps(picks), consent, game_id),
    )
    return _build_state(db, member_id, current)


def _handle_delete_game(
    db: sqlite3.Connection, member_id: str, game_id: str, body: Any, current: date
) -> Dict[str, Any]:
    _require_empty_body(body)
    group_id, _, _ = _get_member_status(db, member_id)

    game = db.execute(
        """
        SELECT id, group_id, initiator_id, opponent_id, request_id, start_day, state
        FROM pair_games
        WHERE id = ?
        """,
        (game_id,),
    ).fetchone()

    # Unknown ID: neutral idempotent deletion (supports safe retries without retaining deleted records).
    if game is None:
        return _build_state(db, member_id, current)

    # Known ID belonging to other members: 404 to avoid leaking or allowing unauthorized deletion.
    if game["group_id"] != group_id or member_id not in (game["initiator_id"], game["opponent_id"]):
        raise PairError(404, "未找到该双人赛记录")

    cur_iso = current.isoformat()
    if game["state"] == "pending" and member_id == game["opponent_id"]:
        pair_a, pair_b = _pair_order(game["initiator_id"], game["opponent_id"])
        db.execute(
            "INSERT OR IGNORE INTO pair_game_cooldowns (member_a, member_b, day) VALUES (?, ?, ?)",
            (pair_a, pair_b, cur_iso),
        )

    if game["state"] != "finished" and game["start_day"] > cur_iso:
        _record_tombstone(db, game["initiator_id"], game["request_id"], game["start_day"])

    db.execute("DELETE FROM pair_games WHERE id = ?", (game_id,))
    return _build_state(db, member_id, current)


def dispatch(
    db: sqlite3.Connection,
    member: sqlite3.Row,
    method: str,
    path: str,
    body: Any,
    current: date,
) -> Dict[str, Any]:
    if member is None:
        raise PairError(401, "登录状态已失效，请重新连接")
    cur = _as_date(current)
    member_id = member["id"]
    if not isinstance(member_id, str) or not member_id:
        raise PairError(401, "登录状态已失效，请重新连接")
    if not isinstance(method, str) or not isinstance(path, str):
        raise PairError(400, "请求方式或路径无效")

    verb = method.upper()
    parts = path.split("/")

    # /v1/pair-games
    if parts == ["", "v1", "pair-games"]:
        if verb == "GET":
            _require_empty_body(body)
            return _build_state(db, member_id, cur)
        if verb == "POST":
            return _handle_post_game(db, member_id, body, cur)
        raise PairError(405, "不支持的请求方式")

    # /v1/pair-games/preference
    if parts == ["", "v1", "pair-games", "preference"]:
        if verb == "PUT":
            return _handle_put_preference(db, member_id, body, cur)
        raise PairError(405, "不支持的请求方式")

    # /v1/pair-games/{id}/accept
    if len(parts) == 5 and parts[0] == "" and parts[1] == "v1" and parts[2] == "pair-games" and parts[4] == "accept":
        game_id = parts[3]
        if not game_id:
            raise PairError(404, "未找到该双人赛记录")
        if verb == "PUT":
            return _handle_accept_game(db, member_id, game_id, body, cur)
        raise PairError(405, "不支持的请求方式")

    # /v1/pair-games/{id}
    if len(parts) == 4 and parts[0] == "" and parts[1] == "v1" and parts[2] == "pair-games":
        game_id = parts[3]
        if not game_id:
            raise PairError(404, "未找到该双人赛记录")
        if verb == "DELETE":
            return _handle_delete_game(db, member_id, game_id, body, cur)
        raise PairError(405, "不支持的请求方式")

    raise PairError(404, "请求的接口不存在")

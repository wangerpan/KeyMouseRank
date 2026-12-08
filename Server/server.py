"""Invite-only leaderboard for KeyMouseRank (macOS & Windows). Start behind HTTPS for remote use."""
import argparse
import hashlib
import html
import json
import re
import secrets
import sqlite3
import string
import uuid
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from time import monotonic
from threading import Lock
from urllib.parse import parse_qs, quote, urlsplit


SCHEMA = """
CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, invite TEXT NOT NULL UNIQUE,
    last_active_at TEXT
);
CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY, group_id TEXT NOT NULL REFERENCES groups ON DELETE CASCADE,
    nickname TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
    owner INTEGER NOT NULL DEFAULT 0, sharing INTEGER NOT NULL DEFAULT 1,
    recovery_hash TEXT, recovery_expires_at TEXT, platform TEXT
);
CREATE INDEX IF NOT EXISTS member_group ON members(group_id);
CREATE TABLE IF NOT EXISTS scores (
    member_id TEXT REFERENCES members ON DELETE CASCADE, day TEXT NOT NULL,
    presses INTEGER NOT NULL, distance REAL NOT NULL,
    PRIMARY KEY(member_id, day)
);
CREATE INDEX IF NOT EXISTS score_day ON scores(day);
CREATE TABLE IF NOT EXISTS challenge_members (
    member_id TEXT PRIMARY KEY REFERENCES members ON DELETE CASCADE,
    starts TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS challenge_scores (
    member_id TEXT REFERENCES members ON DELETE CASCADE, day TEXT NOT NULL,
    top_key TEXT, key_count INTEGER NOT NULL, key_total INTEGER NOT NULL,
    meters REAL NOT NULL, left_clicks INTEGER NOT NULL, right_clicks INTEGER NOT NULL,
    alt_key TEXT, alt_key_count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(member_id, day)
);
CREATE TABLE IF NOT EXISTS awards (
    id TEXT PRIMARY KEY, group_id TEXT REFERENCES groups ON DELETE CASCADE,
    kind TEXT NOT NULL, week TEXT NOT NULL, completed TEXT NOT NULL,
    keys TEXT NOT NULL, meters REAL NOT NULL,
    UNIQUE(group_id, kind, week)
);
CREATE TABLE IF NOT EXISTS personal_milestones (
    member_id TEXT REFERENCES members ON DELETE CASCADE, week TEXT NOT NULL,
    completed TEXT NOT NULL,
    PRIMARY KEY(member_id, week)
);
CREATE TABLE IF NOT EXISTS personal_tier_milestones (
    member_id TEXT REFERENCES members ON DELETE CASCADE, week TEXT NOT NULL,
    tier INTEGER NOT NULL, completed TEXT NOT NULL,
    PRIMARY KEY(member_id, week, tier)
);
CREATE TABLE IF NOT EXISTS kudos (
    group_id TEXT NOT NULL REFERENCES groups ON DELETE CASCADE,
    from_member_id TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
    to_member_id TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
    day TEXT NOT NULL,
    PRIMARY KEY(from_member_id, to_member_id, day)
);
CREATE INDEX IF NOT EXISTS kudos_group_day ON kudos(group_id, day);
"""
BEIJING = timezone(timedelta(hours=8))
KEY_GOAL = 6
MARATHON_GOAL = 1000
MARATHON_TIERS = (
    ("marathon", 1000),
    ("marathon_2k", 2000),
    ("marathon_5k", 5000),
    ("marathon_10k", 10000),
)
PERSONAL_TIERS = (1000, 3000, 5000)


def week_start(day):
    return day - timedelta(days=day.weekday())


def eligible_key(key, count, total):
    return key is not None and total >= 80 and count >= 10 and count * 100 >= total * 8


def matching_keys(rows):
    members_by_key = {}
    for row in rows:
        if row["top_key"] is not None:
            members_by_key.setdefault(row["top_key"], set()).add(row["member_id"])
    maximum = max((len(members) for members in members_by_key.values()), default=0)
    if maximum < 2:
        return None
    return {
        "keys": sorted(key for key, members in members_by_key.items() if len(members) == maximum),
        "memberCount": maximum,
    }


def weekly_fun_awards(rows):
    by_member = {}
    best_focus = None  # (ratio, member_id, nickname, key)
    for row in rows:
        mid = row["member_id"]
        entry = by_member.setdefault(mid, {"nickname": row["nickname"], "meters": 0.0, "clicks": 0, "right": 0})
        entry["meters"] += row["meters"]
        entry["clicks"] += row["left_clicks"] + row["right_clicks"]
        entry["right"] += row["right_clicks"]
        if row["top_key"] is not None and row["key_total"] >= 80:
            ratio = row["key_count"] / row["key_total"]
            if best_focus is None or ratio > best_focus[0]:
                best_focus = (ratio, mid, row["nickname"], row["top_key"])
    if len(by_member) < 2:
        return []
    awards = []
    top_runner = max(by_member.items(), key=lambda item: (item[1]["meters"], item[0]))
    if top_runner[1]["meters"] > 0:
        awards.append({"title": "光标领跑王", "nickname": top_runner[1]["nickname"],
                       "detail": f"本周累计 {top_runner[1]['meters']:.0f} 米"})
    top_clicker = max(by_member.items(), key=lambda item: (item[1]["clicks"], item[0]))
    if top_clicker[1]["clicks"] > 0:
        awards.append({"title": "点击达人", "nickname": top_clicker[1]["nickname"],
                       "detail": f"本周点击 {top_clicker[1]['clicks']} 次"})
    top_right = max(by_member.items(), key=lambda item: (item[1]["right"], item[0]))
    if top_right[1]["right"] > 0:
        awards.append({"title": "右键大师", "nickname": top_right[1]["nickname"],
                       "detail": f"本周右键 {top_right[1]['right']} 次"})
    if best_focus is not None:
        awards.append({"title": "专注键主", "nickname": best_focus[2],
                       "detail": f"单日「{best_focus[3]}」占比 {best_focus[0] * 100:.0f}%"})
    return awards


class Problem(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message


def today():
    return datetime.now(BEIJING).date()


def retained(day):
    if not isinstance(day, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
        return False
    try:
        return today() - timedelta(days=29) <= date.fromisoformat(day) <= today()
    except ValueError:
        return False


def name(value, desc):
    if not isinstance(value, str):
        raise Problem(400, f"请填写{desc}。")
    result = value.strip()
    if not 1 <= len(result) <= 24 or not all(character.isprintable() for character in result):
        raise Problem(400, f"{desc}需要在 1 到 24 个可见字符之间。")
    return result


ALPHABET = string.ascii_uppercase.replace("O", "").replace("I", "") + "23456789"
RECOVERY_PATTERN = re.compile(r"^KMR-REC-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$")


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def new_invite(db):
    while True:
        code = "".join(secrets.choice(ALPHABET) for _ in range(8))
        if db.execute("SELECT 1 FROM groups WHERE invite = ?", (code,)).fetchone() is None:
            return code


def new_recovery_code():
    groups = ["".join(secrets.choice(ALPHABET) for _ in range(4)) for _ in range(4)]
    return "KMR-REC-" + "-".join(groups)


def ensure_schema(db):
    db.executescript(SCHEMA)
    score_cols = {row[1] for row in db.execute("PRAGMA table_info(challenge_scores)")}
    if "alt_key" not in score_cols:
        db.execute("ALTER TABLE challenge_scores ADD COLUMN alt_key TEXT")
    if "alt_key_count" not in score_cols:
        db.execute("ALTER TABLE challenge_scores ADD COLUMN alt_key_count INTEGER NOT NULL DEFAULT 0")
    group_cols = {row[1] for row in db.execute("PRAGMA table_info(groups)")}
    if "last_active_at" not in group_cols:
        db.execute("ALTER TABLE groups ADD COLUMN last_active_at TEXT")
    member_cols = {row[1] for row in db.execute("PRAGMA table_info(members)")}
    if "recovery_hash" not in member_cols:
        db.execute("ALTER TABLE members ADD COLUMN recovery_hash TEXT")
    if "recovery_expires_at" not in member_cols:
        db.execute("ALTER TABLE members ADD COLUMN recovery_expires_at TEXT")
    if "platform" not in member_cols:
        db.execute("ALTER TABLE members ADD COLUMN platform TEXT")


class RankServer(ThreadingHTTPServer):
    def __init__(self, address, database):
        self.database = database
        self.rate_lock = Lock()
        self.join_attempts = {}
        self.create_attempts = {}
        self.last_cleanup_at = 0.0
        with closing(sqlite3.connect(self.database, timeout=5)) as db, db:
            db.execute("PRAGMA busy_timeout=5000")
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("PRAGMA synchronous=NORMAL")
            ensure_schema(db)
        super().__init__(address, Handler)

    def limit_join(self, address):
        now = monotonic()
        with self.rate_lock:
            if len(self.join_attempts) > 500:
                self.join_attempts = {
                    key: state for key, state in self.join_attempts.items() if now - state[0] < 60
                }
            started, count = self.join_attempts.get(address, (now, 0))
            if now - started >= 60:
                started, count = now, 0
            if count >= 60:
                raise Problem(429, "申请过于频繁，请稍后再试。")
            self.join_attempts[address] = (started, count + 1)

    def limit_create_group(self, address):
        now = monotonic()
        with self.rate_lock:
            if len(self.create_attempts) > 500:
                self.create_attempts = {
                    key: state for key, state in self.create_attempts.items() if now - state[0] < 3600
                }
            started, count = self.create_attempts.get(address, (now, 0))
            if now - started >= 3600:
                started, count = now, 0
            if count >= 20:
                raise Problem(429, "创建小组过于频繁，请稍后再试。")
            self.create_attempts[address] = (started, count + 1)

    def maybe_cleanup(self, db):
        now = monotonic()
        with self.rate_lock:
            if now - self.last_cleanup_at < 3600:
                return
            self.last_cleanup_at = now
        cutoff = (today() - timedelta(days=29)).isoformat()
        db.execute("DELETE FROM scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM challenge_scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM kudos WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM groups WHERE id NOT IN (SELECT DISTINCT group_id FROM members)")

    def connect(self):
        connection = sqlite3.connect(self.database, timeout=5)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA busy_timeout=5000")
        connection.execute("PRAGMA foreign_keys=ON")
        return connection


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"

    def setup(self):
        super().setup()
        self.connection.settimeout(12)

    def log_message(self, fmt, *args):
        # Request paths, membership credentials and activity data stay out of logs.
        pass

    do_GET = do_POST = do_PUT = do_DELETE = lambda self: self.handle_request()

    def handle_request(self):
        parsed = urlsplit(self.path)
        if self.command == "GET" and parsed.path.startswith("/join/"):
            match = re.fullmatch(r"/join/([A-Z2-9]{8})", parsed.path)
            if not match:
                self.send_html(404, self.render_landing_page(None))
            else:
                self.send_html(200, self.render_landing_page(match.group(1)))
            return
        try:
            with closing(self.server.connect()) as db, db:
                if self.command in ("POST", "PUT", "DELETE"):
                    db.execute("BEGIN IMMEDIATE")
                if self.command == "GET" and parsed.path == "/health":
                    result = {
                        "ready": True,
                        "version": "1.2",
                        "capabilities": [
                            "nickname", "transfer_owner", "recovery", "landing_join",
                            "platform_badge", "kudos",
                        ],
                    }
                else:
                    result = self.route(db, parsed.path, parse_qs(parsed.query))
                    if self.command in ("POST", "PUT", "DELETE"):
                        self.server.maybe_cleanup(db)
            self.send_json(200, result)
        except Problem as error:
            self.send_json(error.status, {"message": error.message})
        except (sqlite3.Error, OSError):
            self.send_json(503, {"message": "好友榜暂不可用，请稍后刷新。"})

    def route(self, db, path, query):
        route = self.command, path
        if route in (
            ("POST", "/v1/groups"),
            ("POST", "/v1/memberships"),
            ("POST", "/v1/invitations/lookup"),
            ("POST", "/v1/membership/recover"),
        ):
            ip = self.client_address[0]
            self.server.limit_join(ip)
            payload = self.body()
            if path == "/v1/invitations/lookup":
                return {"title": self.invited_group(db, payload.get("invite"))["title"]}
            if path == "/v1/membership/recover":
                return self.recover_membership(db, payload)
            if path == "/v1/groups":
                self.server.limit_create_group(ip)
            return self.join(db, payload, path == "/v1/groups")

        member = self.member(db)
        if route == ("GET", "/v1/board"):
            day = query.get("day", [""])[0]
            if not retained(day):
                raise Problem(400, "只可查看最近 30 天的榜单。")
            day_obj = date.fromisoformat(day)
            week_begin = week_start(day_obj).isoformat()
            week_end = (week_start(day_obj) + timedelta(days=6)).isoformat()
            rows = db.execute("""
                SELECT m.id, m.nickname, s.presses, s.distance, c.top_key AS topKey,
                       CASE WHEN c.top_key IS NOT NULL THEN c.key_count END AS topKeyCount,
                       c.left_clicks AS leftClicks, c.right_clicks AS rightClicks,
                       CASE WHEN m.sharing = 1 THEN m.platform ELSE NULL END AS platform,
                       CASE WHEN m.sharing = 1 THEN (
                           SELECT COUNT(*) FROM kudos k
                           WHERE k.group_id = m.group_id AND k.to_member_id = m.id AND k.day = ?
                       ) ELSE 0 END AS kudosToday,
                       CASE WHEN m.sharing = 1 THEN (
                           SELECT COUNT(*) FROM kudos k
                           WHERE k.group_id = m.group_id AND k.to_member_id = m.id AND k.day BETWEEN ? AND ?
                       ) ELSE 0 END AS kudosWeek,
                       CASE WHEN m.sharing = 1 AND EXISTS(
                           SELECT 1 FROM kudos k
                           WHERE k.group_id = m.group_id AND k.from_member_id = ? AND k.to_member_id = m.id AND k.day = ?
                       ) THEN 1 ELSE 0 END AS likedByMe
                FROM members m
                LEFT JOIN scores s ON s.member_id = m.id AND s.day = ? AND m.sharing = 1
                LEFT JOIN challenge_scores c ON c.member_id = m.id AND c.day = ? AND m.sharing = 1
                WHERE m.group_id = ? AND (m.sharing = 1 OR m.id = ?)
            """, (day, week_begin, week_end, member["id"], day, day, day, member["group_id"], member["id"]))
            result = []
            for row in rows:
                item = dict(row)
                item["likedByMe"] = bool(item["likedByMe"])
                result.append(item)
            return result
        if route == ("PUT", "/v1/scores"):
            return self.save_scores(db, member, self.body())
        if route == ("GET", "/v1/challenges"):
            return self.challenges(db, member)
        if route == ("PUT", "/v1/challenge-sharing"):
            enabled = self.body().get("enabled")
            if type(enabled) is not bool:
                raise Problem(400, "挑战共享状态无效。")
            if enabled:
                if not member["sharing"]:
                    raise Problem(409, "请先开启榜单共享。")
                db.execute("INSERT OR IGNORE INTO challenge_members VALUES (?, ?)",
                           (member["id"], today().isoformat()))
            else:
                self.withdraw_challenges(db, member["id"])
            return {}
        if route == ("PUT", "/v1/challenge-scores"):
            return self.save_challenge_scores(db, member, self.body())
        if route == ("PUT", "/v1/sharing"):
            enabled = self.body().get("enabled")
            if type(enabled) is not bool:
                raise Problem(400, "共享状态无效。")
            db.execute("UPDATE members SET sharing = ? WHERE id = ?", (enabled, member["id"]))
            if not enabled:
                db.execute("DELETE FROM scores WHERE member_id = ?", (member["id"],))
                db.execute("DELETE FROM kudos WHERE from_member_id = ? OR to_member_id = ?",
                           (member["id"], member["id"]))
                db.execute("UPDATE members SET platform = NULL WHERE id = ?", (member["id"],))
                self.withdraw_challenges(db, member["id"])
            return {}
        if route == ("PUT", "/v1/membership/nickname"):
            return self.update_nickname(db, member, self.body())
        if route == ("PUT", "/v1/membership/platform"):
            return self.update_platform(db, member, self.body())
        if route == ("POST", "/v1/kudos"):
            return self.add_kudos(db, member, self.body())
        if route == ("DELETE", "/v1/kudos"):
            return self.delete_kudos(db, member, query)
        if route == ("POST", "/v1/group/transfer-owner"):
            return self.transfer_owner(db, member, self.body())
        if route == ("POST", "/v1/membership/recovery"):
            return self.create_recovery(db, member)
        if route == ("DELETE", "/v1/membership"):
            if member["owner"]:
                db.execute("DELETE FROM groups WHERE id = ?", (member["group_id"],))
            else:
                db.execute("DELETE FROM members WHERE id = ?", (member["id"],))
            return {}
        if path == "/v1/invite" and self.command == "POST":
            self.require_owner(member)
            code = new_invite(db)
            db.execute("UPDATE groups SET invite = ?, last_active_at = ? WHERE id = ?",
                       (code, today().isoformat(), member["group_id"]))
            return {"invite": code}
        if route == ("GET", "/v1/members"):
            self.require_owner(member)
            rows = db.execute("SELECT id, nickname FROM members WHERE group_id = ? ORDER BY nickname",
                              (member["group_id"],)).fetchall()
            return [dict(row) for row in rows]
        if self.command == "DELETE" and re.fullmatch(r"/v1/members/[a-f0-9]{32}", path):
            self.require_owner(member)
            db.execute("DELETE FROM members WHERE id = ? AND group_id = ? AND owner = 0",
                       (path.rsplit("/", 1)[-1], member["group_id"]))
            return {}
        raise Problem(404, "找不到该功能。")

    def join(self, db, payload, create):
        nickname = name(payload.get("nickname"), "昵称")
        now_day = today().isoformat()
        if create:
            group_id, title, code = uuid.uuid4().hex, name(payload.get("title"), "小组名称"), new_invite(db)
            db.execute("INSERT INTO groups (id, title, invite, last_active_at) VALUES (?, ?, ?, ?)",
                       (group_id, title, code, now_day))
        else:
            group = self.invited_group(db, payload.get("invite"))
            group_id, title, code = group["id"], group["title"], None
            size = db.execute("SELECT count(*) FROM members WHERE group_id = ?", (group_id,)).fetchone()[0]
            if size >= 50:
                raise Problem(409, "小组人数已满。")
            db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (now_day, group_id))
        member_id, token = uuid.uuid4().hex, secrets.token_urlsafe(32)
        db.execute("INSERT INTO members (id, group_id, nickname, token_hash, owner) VALUES (?, ?, ?, ?, ?)",
                   (member_id, group_id, nickname, token_hash(token), create))
        return {"membership": {"id": member_id, "title": title, "nickname": nickname,
                               "owner": bool(create), "invite": code}, "token": token}

    def update_nickname(self, db, member, payload):
        nickname = name(payload.get("nickname"), "昵称")
        db.execute("UPDATE members SET nickname = ? WHERE id = ?", (nickname, member["id"]))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        return {"nickname": nickname}

    def update_platform(self, db, member, payload):
        platform = payload.get("platform")
        if platform is not None and platform not in ("macos", "windows"):
            raise Problem(400, "设备平台仅支持 macos、windows 或 null。")
        if platform is not None and not member["sharing"]:
            raise Problem(409, "请先开启榜单共享。")
        db.execute("UPDATE members SET platform = ? WHERE id = ?", (platform, member["id"]))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        return {"platform": platform}

    def add_kudos(self, db, member, payload):
        target_id = payload.get("targetMemberId")
        day = payload.get("day") or today().isoformat()
        if not retained(day):
            raise Problem(400, "只可对最近 30 天的记录点赞。")
        if not isinstance(target_id, str) or not re.fullmatch(r"[a-f0-9]{32}", target_id):
            raise Problem(400, "请选择有效的成员。")
        if target_id == member["id"]:
            raise Problem(400, "不能给自己点赞。")
        target = db.execute(
            "SELECT id, sharing FROM members WHERE id = ? AND group_id = ?",
            (target_id, member["group_id"]),
        ).fetchone()
        if target is None:
            raise Problem(404, "未找到该小组成员。")
        if not member["sharing"] or not target["sharing"]:
            raise Problem(409, "开启榜单共享后才可互赞。")
        db.execute(
            "INSERT OR IGNORE INTO kudos (group_id, from_member_id, to_member_id, day) VALUES (?, ?, ?, ?)",
            (member["group_id"], member["id"], target_id, day),
        )
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        count = db.execute(
            "SELECT COUNT(*) FROM kudos WHERE group_id = ? AND to_member_id = ? AND day = ?",
            (member["group_id"], target_id, day),
        ).fetchone()[0]
        return {"day": day, "targetMemberId": target_id, "liked": True, "count": count}

    def delete_kudos(self, db, member, query):
        target_id = query.get("targetMemberId", [None])[0]
        day = query.get("day", [None])[0]
        if target_id is None and int(self.headers.get("Content-Length", "0") or "0") > 0:
            payload = self.body()
            target_id = payload.get("targetMemberId")
            day = payload.get("day")
        day = day or today().isoformat()
        if not retained(day):
            raise Problem(400, "只可取消最近 30 天的点赞。")
        if not isinstance(target_id, str) or not re.fullmatch(r"[a-f0-9]{32}", target_id):
            raise Problem(400, "请选择有效的成员。")
        target = db.execute(
            "SELECT id FROM members WHERE id = ? AND group_id = ?",
            (target_id, member["group_id"]),
        ).fetchone()
        if target is None:
            raise Problem(404, "未找到该小组成员。")
        db.execute(
            "DELETE FROM kudos WHERE group_id = ? AND from_member_id = ? AND to_member_id = ? AND day = ?",
            (member["group_id"], member["id"], target_id, day),
        )
        count = db.execute(
            "SELECT COUNT(*) FROM kudos WHERE group_id = ? AND to_member_id = ? AND day = ?",
            (member["group_id"], target_id, day),
        ).fetchone()[0]
        return {"day": day, "targetMemberId": target_id, "liked": False, "count": count}

    def transfer_owner(self, db, member, payload):
        self.require_owner(member)
        target_id = payload.get("targetMemberId")
        if not isinstance(target_id, str) or not re.fullmatch(r"[a-f0-9]{32}", target_id):
            raise Problem(400, "请选择有效的成员。")
        if target_id == member["id"]:
            raise Problem(400, "你已经是当前群主。")
        target = db.execute(
            "SELECT id FROM members WHERE id = ? AND group_id = ?",
            (target_id, member["group_id"]),
        ).fetchone()
        if target is None:
            raise Problem(404, "未找到该小组成员。")
        db.execute("UPDATE members SET owner = 0 WHERE id = ?", (member["id"],))
        db.execute("UPDATE members SET owner = 1 WHERE id = ?", (target_id,))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        group = db.execute("SELECT title FROM groups WHERE id = ?", (member["group_id"],)).fetchone()
        return {
            "membership": {
                "id": member["id"],
                "title": group["title"] if group else "",
                "nickname": member["nickname"],
                "owner": False,
                "invite": None,
            }
        }

    def create_recovery(self, db, member):
        code = new_recovery_code()
        expires_at = (datetime.now(BEIJING) + timedelta(days=7)).isoformat(timespec="seconds")
        db.execute(
            "UPDATE members SET recovery_hash = ?, recovery_expires_at = ? WHERE id = ?",
            (token_hash(code), expires_at, member["id"]),
        )
        return {"recoveryCode": code, "expiresAt": expires_at}

    def recover_membership(self, db, payload):
        raw = payload.get("recoveryCode")
        if not isinstance(raw, str):
            raise Problem(401, "恢复口令无效或已过期。")
        code = raw.strip().upper()
        if not RECOVERY_PATTERN.fullmatch(code):
            raise Problem(401, "恢复口令无效或已过期。")
        row = db.execute(
            "SELECT id, group_id, nickname, owner, recovery_expires_at FROM members WHERE recovery_hash = ?",
            (token_hash(code),),
        ).fetchone()
        if row is None or not row["recovery_expires_at"]:
            raise Problem(401, "恢复口令无效或已过期。")
        try:
            expires_at = datetime.fromisoformat(row["recovery_expires_at"])
        except ValueError:
            raise Problem(401, "恢复口令无效或已过期。") from None
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=BEIJING)
        if datetime.now(BEIJING) > expires_at:
            db.execute("UPDATE members SET recovery_hash = NULL, recovery_expires_at = NULL WHERE id = ?", (row["id"],))
            raise Problem(401, "恢复口令无效或已过期。")
        group = db.execute("SELECT title, invite FROM groups WHERE id = ?", (row["group_id"],)).fetchone()
        if group is None:
            raise Problem(401, "恢复口令无效或已过期。")
        new_token = secrets.token_urlsafe(32)
        db.execute(
            "UPDATE members SET token_hash = ?, recovery_hash = NULL, recovery_expires_at = ? WHERE id = ?",
            (token_hash(new_token), None, row["id"]),
        )
        is_owner = bool(row["owner"])
        return {
            "membership": {
                "id": row["id"],
                "title": group["title"],
                "nickname": row["nickname"],
                "owner": is_owner,
                "invite": group["invite"] if is_owner else None,
            },
            "token": new_token,
        }

    @staticmethod
    def invited_group(db, invite):
        if not isinstance(invite, str) or not re.fullmatch(r"[A-Z2-9]{8}", invite.strip().upper()):
            raise Problem(400, "请输入有效的邀请码。")
        group = db.execute("SELECT id, title FROM groups WHERE invite = ?", (invite.strip().upper(),)).fetchone()
        if group is None:
            raise Problem(404, "邀请码无效或已被更换。")
        return group

    def member(self, db):
        prefix, _, token = self.headers.get("Authorization", "").partition(" ")
        if prefix == "Bearer" and 32 <= len(token) <= 128:
            result = db.execute("SELECT * FROM members WHERE token_hash = ?", (token_hash(token),)).fetchone()
            if result is not None:
                return result
        raise Problem(401, "你已退出小组，或小组已被解散。")

    @staticmethod
    def require_owner(member):
        if not member["owner"]:
            raise Problem(403, "只有群主可以执行此操作。")

    def save_scores(self, db, member, payload):
        if not member["sharing"]:
            raise Problem(409, "榜单共享已关闭。")
        scores = payload.get("scores")
        if not isinstance(scores, list) or len(scores) > 30:
            raise Problem(400, "提交的统计条数无效。")
        for score in scores:
            if not isinstance(score, dict) or set(score) != {"day", "presses", "distance"}:
                raise Problem(400, "仅接受日期、按键总次数和光标总距离。")
            day, presses, distance = score["day"], score["presses"], score["distance"]
            if (not retained(day) or type(presses) is not int or not 0 <= presses <= 10 ** 8
                    or type(distance) not in (int, float) or not 0 <= distance <= 10 ** 12):
                raise Problem(400, "统计值或日期无效。")
            db.execute("""
                INSERT INTO scores VALUES (?, ?, ?, ?)
                ON CONFLICT(member_id, day) DO UPDATE SET
                    presses = max(scores.presses, excluded.presses),
                    distance = max(scores.distance, excluded.distance)
            """, (member["id"], day, presses, distance))
        db.execute("DELETE FROM scores WHERE day < ?", ((today() - timedelta(days=29)).isoformat(),))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        return {}

    @staticmethod
    def withdraw_challenges(db, member_id):
        db.execute("DELETE FROM challenge_members WHERE member_id = ?", (member_id,))
        db.execute("DELETE FROM challenge_scores WHERE member_id = ?", (member_id,))
        db.execute("DELETE FROM personal_milestones WHERE member_id = ?", (member_id,))
        db.execute("DELETE FROM personal_tier_milestones WHERE member_id = ?", (member_id,))

    def save_challenge_scores(self, db, member, payload):
        registration = db.execute("SELECT starts FROM challenge_members WHERE member_id = ?", (member["id"],)).fetchone()
        if not member["sharing"] or registration is None:
            raise Problem(409, "请先确认挑战数据共享。")
        scores = payload.get("scores")
        required = {"day", "keyCount", "keyTotal", "meters", "leftClicks", "rightClicks"}
        optional = {"topKey", "altKey", "altKeyCount"}
        if not isinstance(scores, list) or len(scores) > 30:
            raise Problem(400, "提交的挑战统计条数无效。")
        for score in scores:
            if not isinstance(score, dict) or set(score) - optional != required:
                raise Problem(400, "仅接受挑战所需的每日汇总。")
            day, key = score["day"], score.get("topKey")
            alt_key, alt_count = score.get("altKey"), score.get("altKeyCount", 0)
            count, total, meters = score["keyCount"], score["keyTotal"], score["meters"]
            left, right = score["leftClicks"], score["rightClicks"]
            if (not retained(day) or any(type(value) is not int or not 0 <= value <= 10 ** 8
                                         for value in (count, total, left, right, alt_count))
                    or count > total or alt_count > total
                    or type(meters) not in (int, float) or not 0 <= meters <= 10 ** 6
                    or (key is None and (count != 0 or total != 0))
                    or (key is not None and (name(key, "常用键") != key or count == 0))
                    or (alt_key is None and alt_count != 0)
                    or (alt_key is not None and (name(alt_key, "备选键") != alt_key or alt_count == 0))):
                raise Problem(400, "挑战汇总值或日期无效。")
            if day < registration["starts"]:
                continue
            db.execute("""
                INSERT INTO challenge_scores VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(member_id, day) DO UPDATE SET
                  top_key = CASE WHEN excluded.key_total > key_total THEN excluded.top_key ELSE top_key END,
                  key_count = CASE WHEN excluded.key_total > key_total THEN excluded.key_count ELSE key_count END,
                  alt_key = CASE WHEN excluded.key_total > key_total THEN excluded.alt_key ELSE alt_key END,
                  alt_key_count = CASE WHEN excluded.key_total > key_total THEN excluded.alt_key_count ELSE alt_key_count END,
                  key_total = max(key_total, excluded.key_total),
                  meters = max(meters, excluded.meters),
                  left_clicks = max(left_clicks, excluded.left_clicks),
                  right_clicks = max(right_clicks, excluded.right_clicks)
            """, (member["id"], day, key, count, total, meters, left, right, alt_key, alt_count))
        db.execute("DELETE FROM challenge_scores WHERE day < ?", ((today() - timedelta(days=29)).isoformat(),))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        return self.challenges(db, member)

    def challenges(self, db, member):
        current = today()
        start = week_start(current)
        start_key = start.isoformat()
        earliest = (current - timedelta(days=29)).isoformat()
        current_key = current.isoformat()
        group = member["group_id"]
        weeks = {start_key: []}
        rows = db.execute("""
            SELECT c.*, m.nickname FROM challenge_scores c JOIN members m ON m.id = c.member_id
            JOIN challenge_members participating ON participating.member_id = c.member_id
            WHERE m.group_id = ? AND m.sharing = 1 AND c.day BETWEEN ? AND ?
            ORDER BY c.day, c.member_id
        """, (group, earliest, current_key))
        for row in rows:
            week = week_start(date.fromisoformat(row["day"])).isoformat()
            weeks.setdefault(week, []).append(row)

        existing_award_rows = db.execute(
            "SELECT * FROM awards WHERE group_id = ? ORDER BY completed DESC, kind", (group,)
        ).fetchall()
        existing_award_keys = {(row["kind"], row["week"]) for row in existing_award_rows}
        existing_personal = {
            row["week"]
            for row in db.execute("SELECT week FROM personal_milestones WHERE member_id = ?", (member["id"],))
        }
        existing_personal_tiers = {
            (row["week"], row["tier"])
            for row in db.execute("SELECT week, tier FROM personal_tier_milestones WHERE member_id = ?", (member["id"],))
        }

        progress = {}
        pending_awards = []
        for week, scores in weeks.items():
            summary, new_awards = self.settle_week(week, scores, current_key)
            progress[week] = summary
            for award in new_awards:
                if (award[1], award[2]) not in existing_award_keys:
                    pending_awards.append(award)

        own_meters = 0.0
        pending_personal = []
        pending_personal_tiers = []
        for week, scores in weeks.items():
            meters = 0.0
            for row in scores:
                if row["member_id"] != member["id"]:
                    continue
                previous = meters
                meters += row["meters"]
                if previous < MARATHON_GOAL <= meters and week not in existing_personal:
                    existing_personal.add(week)
                    pending_personal.append((member["id"], week, row["day"]))
                for tier in PERSONAL_TIERS:
                    if previous < tier <= meters and (week, tier) not in existing_personal_tiers:
                        existing_personal_tiers.add((week, tier))
                        pending_personal_tiers.append((member["id"], week, tier, row["day"]))
            if week == start_key:
                own_meters = meters

        if pending_awards or pending_personal or pending_personal_tiers:
            if not db.in_transaction:
                db.rollback()
                db.execute("BEGIN IMMEDIATE")
            for kind, week, completed, keys_json, distance in pending_awards:
                db.execute("""INSERT INTO awards VALUES (?, ?, ?, ?, ?, ?, ?)
                              ON CONFLICT(group_id, kind, week) DO NOTHING""",
                           ("KMR-" + secrets.token_hex(8).upper(), group, kind, week,
                            completed, keys_json, distance))
            member_row = db.execute("SELECT sharing FROM members WHERE id = ?", (member["id"],)).fetchone()
            still_participating = (
                (pending_personal or pending_personal_tiers)
                and member_row is not None
                and member_row["sharing"] == 1
                and db.execute("SELECT 1 FROM challenge_members WHERE member_id = ?", (member["id"],)).fetchone() is not None
            )
            if still_participating:
                for mid, week, completed in pending_personal:
                    db.execute("""
                        INSERT INTO personal_milestones VALUES (?, ?, ?)
                        ON CONFLICT(member_id, week) DO NOTHING
                    """, (mid, week, completed))
                for mid, week, tier, completed in pending_personal_tiers:
                    db.execute("""
                        INSERT INTO personal_tier_milestones VALUES (?, ?, ?, ?)
                        ON CONFLICT(member_id, week, tier) DO NOTHING
                    """, (mid, week, tier, completed))
            if pending_awards:
                existing_award_rows = db.execute(
                    "SELECT * FROM awards WHERE group_id = ? ORDER BY completed DESC, kind", (group,)
                ).fetchall()

        personal_awards = [
            {"weekStart": row["week"], "completed": row["completed"], "tier": row["tier"]}
            for row in db.execute(
                "SELECT week, tier, completed FROM personal_tier_milestones WHERE member_id = ? ORDER BY week DESC, tier DESC",
                (member["id"],),
            )
        ]
        if not personal_awards:
            personal_awards = [
                {"weekStart": row["week"], "completed": row["completed"], "tier": MARATHON_GOAL}
                for row in db.execute("SELECT week, completed FROM personal_milestones WHERE member_id = ? ORDER BY week DESC",
                                      (member["id"],))
            ]
        awards = [
            {"id": row["id"], "kind": row["kind"], "weekStart": row["week"],
             "completed": row["completed"], "keys": json.loads(row["keys"]), "meters": row["meters"]}
            for row in existing_award_rows
        ]
        for award in awards:
            award_week = award["weekStart"]
            if award_week < earliest:
                continue
            summary = progress.setdefault(award_week, {"keys": [], "meters": 0, "contributors": 0,
                                                       "marathonComplete": False})
            if award["kind"] == "keys":
                summary["keys"] = award["keys"]
            else:
                summary["meters"] = max(summary["meters"], award["meters"])
                summary["marathonComplete"] = True
        recaps = [
            {"weekStart": week, "weekEnd": (date.fromisoformat(week) + timedelta(days=6)).isoformat(),
             "keys": summary["keys"], "meters": summary["meters"],
             "match": matching_keys(weeks.get(week, [])),
             "funAwards": weekly_fun_awards(weeks.get(week, []))}
            for week, summary in sorted(progress.items(), reverse=True)
            if week == start_key or week >= earliest
        ]
        group_row = db.execute("SELECT title, invite FROM groups WHERE id = ?", (group,)).fetchone()
        membership_info = None
        if group_row is not None:
            is_owner = bool(member["owner"])
            membership_info = {
                "id": member["id"],
                "title": group_row["title"],
                "nickname": member["nickname"],
                "owner": is_owner,
                "invite": group_row["invite"] if is_owner else None,
            }
        return {
            **progress[start_key], "weekStart": start_key, "weekEnd": (start + timedelta(days=6)).isoformat(),
            "snapshotDay": current_key, "todayMatch": matching_keys(row for row in weeks[start_key]
                                                                    if row["day"] == current_key),
            "recaps": recaps,
            "ownMeters": own_meters,
            "personalAwards": personal_awards,
            "participating": db.execute("SELECT 1 FROM challenge_members WHERE member_id = ?", (member["id"],)).fetchone() is not None,
            "awards": awards,
            "membership": membership_info,
        }

    @staticmethod
    def settle_week(week, scores, current):
        keys, contributors = [], set()
        meters = 0.0
        key_completed = None
        marathon_completed = {}
        settled_by_day = {}
        for row in scores:
            if row["day"] < current:
                settled_by_day.setdefault(row["day"], []).append(row)
            if row["meters"] > 0:
                contributors.add(row["member_id"])
                meters += row["meters"]
            if len(contributors) >= 2:
                for kind, goal in MARATHON_TIERS:
                    if kind not in marathon_completed and meters >= goal:
                        marathon_completed[kind] = (row["day"], meters)
        for day in sorted(settled_by_day):
            if len(keys) >= KEY_GOAL:
                break
            day_rows = settled_by_day[day]
            for row in day_rows:
                if len(keys) >= KEY_GOAL:
                    break
                key = row["top_key"]
                if key not in keys and eligible_key(key, row["key_count"], row["key_total"]):
                    keys.append(key)
                    if len(keys) == KEY_GOAL:
                        key_completed = day
            for row in day_rows:
                if len(keys) >= KEY_GOAL:
                    break
                alt_key = row["alt_key"]
                alt_count = row["alt_key_count"]
                if alt_key is not None and alt_key not in keys and eligible_key(alt_key, alt_count, row["key_total"]):
                    keys.append(alt_key)
                    if len(keys) == KEY_GOAL:
                        key_completed = day
        pending_awards = []
        if key_completed is not None:
            pending_awards.append(("keys", week, key_completed, json.dumps(keys, ensure_ascii=False), 0))
        for kind, (day, distance) in marathon_completed.items():
            pending_awards.append((kind, week, day, "[]", distance))
        return {"keys": keys, "meters": meters, "contributors": len(contributors),
                "marathonComplete": "marathon" in marathon_completed}, pending_awards

    def body(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 1 <= size <= 32768:
                raise ValueError
            result = json.loads(self.rfile.read(size))
        except (ValueError, OSError):
            raise Problem(400, "请求格式无效。") from None
        if not isinstance(result, dict):
            raise Problem(400, "请求格式无效。")
        return result

    def send_json(self, status, result):
        payload = json.dumps(result, ensure_ascii=False).encode()
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(payload)
        except OSError:
            pass

    def send_html(self, status, body):
        payload = body.encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(payload)
        except OSError:
            pass

    def render_landing_page(self, code):
        if code is None:
            return """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>邀请链接无效 · 键鼠趣味榜</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:480px;margin:64px auto;padding:0 20px;color:#1d1d1f">
<h2>邀请链接无效</h2>
<p>请向群主确认最新的 8 位小组邀请码，或在 macOS / Windows 客户端内直接输入邀请码加入。</p>
</body></html>"""
        host = (self.headers.get("Host") or "").strip()
        proto = (self.headers.get("X-Forwarded-Proto") or "").strip().lower()
        ua = (self.headers.get("User-Agent") or "").lower()
        is_windows = "windows" in ua
        scheme_url = f"keymouserank://join?invite={code}"
        if re.fullmatch(r"[A-Za-z0-9.-]+(?::\d{1,5})?", host):
            hostname = host.split(":", 1)[0].lower()
            if proto == "https":
                origin = f"https://{host}"
                scheme_url = f"keymouserank://join?server={quote(origin, safe='')}&invite={code}"
            elif hostname in ("127.0.0.1", "localhost"):
                origin = f"http://{host}"
                scheme_url = f"keymouserank://join?server={quote(origin, safe='')}&invite={code}"
        safe_code = html.escape(code)
        safe_url = html.escape(scheme_url, quote=True)
        platform_badge = "键鼠趣味榜 · Windows / macOS"
        if is_windows:
            primary_guide = "检测到 Windows 设备：如尚未安装客户端，请先下载并启动 Windows 版「键鼠趣味榜」，进入「好友榜 → 加入小组」输入上方邀请码。"
            secondary_guide = "同时支持 macOS 13+ 客户端跨端同榜与周挑战。"
        else:
            primary_guide = "如尚未安装客户端，请先下载并打开 macOS 版「键鼠趣味榜」，进入「好友榜 → 加入小组」输入上方邀请码。"
            secondary_guide = "同时支持 Windows 10/11 客户端跨端同榜与周挑战。"
        return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>加入键鼠趣味榜小组</title>
<style>
body{{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;background:#f5f5f7;color:#1d1d1f;margin:0;padding:32px 16px}}
.card{{max-width:460px;margin:24px auto;background:#fff;border-radius:16px;padding:28px;box-shadow:0 8px 30px rgba(0,0,0,.06)}}
.badge{{display:inline-block;font-size:12px;font-weight:600;color:#0a66c2;background:#e8f2fc;padding:4px 10px;border-radius:99px}}
.code{{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:28px;font-weight:700;letter-spacing:3px;text-align:center;background:#f5f5f7;padding:14px;border-radius:10px;margin:16px 0}}
.btn{{display:block;text-align:center;background:#0a66c2;color:#fff;text-decoration:none;font-weight:600;padding:12px 16px;border-radius:10px;margin-top:12px}}
.btn-sub{{display:block;width:100%;box-sizing:border-box;text-align:center;background:#eef1f5;color:#1d1d1f;border:0;font-size:14px;font-weight:600;padding:10px 16px;border-radius:10px;margin-top:8px;cursor:pointer}}
.hint{{font-size:13px;color:#6e6e73;line-height:1.6;margin-top:16px}}
.subhint{{font-size:12px;color:#86868b;line-height:1.5;margin-top:6px}}
</style>
</head>
<body>
<div class="card">
<span class="badge">{platform_badge}</span>
<h1 style="font-size:22px;margin:12px 0 6px">邀请你加入好友小组</h1>
<p style="font-size:14px;color:#6e6e73;margin:0">跨应用输入仅在本机内存聚合，只同步你授权的每日汇总。</p>
<div class="code" id="code">{safe_code}</div>
<a class="btn" href="{safe_url}">在键鼠趣味榜中打开</a>
<button class="btn-sub" onclick="navigator.clipboard&&navigator.clipboard.writeText('{safe_code}').then(()=>this.textContent='已复制邀请码')">复制 8 位邀请码</button>
<p class="hint">{primary_guide}</p>
<p class="subhint">{secondary_guide}</p>
</div>
</body>
</html>"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--db", type=Path, default=Path("leaderboard.sqlite3"))
    args = parser.parse_args()
    args.db.parent.mkdir(parents=True, exist_ok=True)
    args.db.touch(mode=0o600, exist_ok=True)
    with closing(sqlite3.connect(args.db)) as db, db:
        db.execute("PRAGMA busy_timeout=5000")
        db.execute("PRAGMA journal_mode=WAL")
        db.execute("PRAGMA synchronous=NORMAL")
        ensure_schema(db)
        cutoff = (today() - timedelta(days=29)).isoformat()
        db.execute("DELETE FROM scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM challenge_scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM kudos WHERE day < ?", (cutoff,))
    with RankServer((args.host, args.port), args.db) as server:
        print(f"Leaderboard listening on {args.host}:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

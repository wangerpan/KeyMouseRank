"""Invite-only leaderboard for KeyMouseRank (macOS & Windows). Start behind HTTPS for remote use."""
import argparse
import hashlib
import html
import json
import os
import re
import secrets
import sqlite3
import string
import threading
import urllib.error
import urllib.request
import uuid
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from time import monotonic
from threading import Lock
from urllib.parse import parse_qs, quote, urlsplit

if __package__:
    from . import pair_games
else:
    import pair_games


SCHEMA = """
CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, invite TEXT NOT NULL UNIQUE,
    last_active_at TEXT
);
CREATE TABLE IF NOT EXISTS members (
    id TEXT PRIMARY KEY, group_id TEXT NOT NULL REFERENCES groups ON DELETE CASCADE,
    nickname TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
    owner INTEGER NOT NULL DEFAULT 0, sharing INTEGER NOT NULL DEFAULT 1,
    recovery_hash TEXT, recovery_expires_at TEXT, platform TEXT,
    status TEXT, status_day TEXT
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
    scroll_meters REAL NOT NULL DEFAULT 0, scroll_notches INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(member_id, day)
);
CREATE TABLE IF NOT EXISTS custom_challenges (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('key_set','cursor_relay','scroll_climb','everyone','matching')),
  target INTEGER, start_day TEXT NOT NULL, end_day TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('scheduled','active','settling','completed','expired','cancelled')),
  completed_day TEXT, UNIQUE(group_id, request_id),
  CHECK(start_day <= end_day)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_custom_challenge
  ON custom_challenges(group_id) WHERE status IN ('scheduled','active','settling');
CREATE TABLE IF NOT EXISTS custom_participants (
  challenge_id TEXT NOT NULL REFERENCES custom_challenges(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  consent_version INTEGER NOT NULL, joined_day TEXT NOT NULL,
  PRIMARY KEY(challenge_id, member_id)
);
CREATE INDEX IF NOT EXISTS custom_by_member ON custom_participants(member_id);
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
RETENTION_DAYS = 64
KEY_GOAL = 6
MARATHON_GOAL = 1000
SCROLL_SURFER_GOAL = 100.0
ALLOWED_STATUSES = ("coding", "grinding", "meeting", "chilling", "focus")
MARATHON_TIERS = (
    ("marathon", 1000),
    ("marathon_2k", 2000),
    ("marathon_5k", 5000),
    ("marathon_10k", 10000),
)
PERSONAL_TIERS = (1000, 3000, 5000)


def week_start(day):
    return day - timedelta(days=day.weekday())


eligible_key = pair_games.eligible_key


def accepts_scroll_award(user_agent):
    """Swift clients before build 130 decode the award kind as a closed enum."""
    match = re.search(r"(?:^|\s)KeyMouseRank/(\d+)(?:\.(\d+))?", user_agent, re.I)
    if not match:
        return "CFNetwork/" not in user_agent
    major, minor = match.groups()
    if len(major) > 9 or (minor and len(minor) > 9):
        return False
    return int(major) >= 130 if minor is None else (int(major), int(minor)) >= (1, 3)


CUSTOM_TARGETS = {
    "key_set": (6, 10, 15), "cursor_relay": (1000, 5000, 10000),
    "scroll_climb": (100, 500, 1000), "matching": (2, 3, 5), "everyone": (None,),
}
OPEN_EVENTS = ("scheduled", "active", "settling")


def custom_progress(db, event, current, viewer=None):
    """Derive a group result from the existing member/day rows. No personal ledger."""
    rows = db.execute("""
        SELECT p.member_id AS participant, s.* FROM custom_participants p
        JOIN members m ON m.id=p.member_id AND m.sharing=1 AND m.group_id=?
        JOIN challenge_members cm ON cm.member_id=m.id
        LEFT JOIN challenge_scores s ON s.member_id=m.id AND s.day>=cm.starts
             AND s.day BETWEEN ? AND ? AND s.day<=?
        WHERE p.challenge_id=? AND p.consent_version=1 AND p.joined_day<?
        ORDER BY s.day, p.member_id
    """, (event["group_id"], event["start_day"], event["end_day"], current.isoformat(),
          event["id"], event["start_day"])).fetchall()
    members = {r["participant"] for r in rows}
    contributors, found, matches, pairs = set(), set(), set(), {}
    kind = event["kind"]
    target = len(members) if kind == "everyone" else event["target"]
    progress, completed = 0, None
    for r in rows:
        day, mid = r["day"], r["participant"]
        if day is None:
            continue
        if kind == "key_set":
            for key, count in ((r["top_key"], r["key_count"]), (r["alt_key"], r["alt_key_count"])):
                if key not in found and eligible_key(key, count, r["key_total"]):
                    found.add(key)
                    contributors.add(mid)
                    break
            progress = len(found)
        elif kind == "matching":
            if eligible_key(r["top_key"], r["key_count"], r["key_total"]):
                pair = pairs.setdefault((day, r["top_key"]), set())
                pair.add(mid)
                if len(pair) >= 2:
                    matches.add(day)
                    contributors.update(pair)
            progress = len(matches)
        elif kind == "everyone":
            if any(r[k] > 0 for k in ("key_total", "meters", "left_clicks", "right_clicks", "scroll_meters")):
                contributors.add(mid)
            progress = len(contributors)
        else:
            value = r["meters" if kind == "cursor_relay" else "scroll_meters"]
            if value > 0:
                progress += value
                contributors.add(mid)
        if completed is None and len(contributors) >= 2 and progress >= target:
            completed = day
    return dict(target=target, progress=progress, participants=len(members),
                contributors=len(contributors), joined=viewer in members, completedDay=completed)


def advance_custom(db, current):
    """Caller holds BEGIN IMMEDIATE. Finalize before cleanup, withdrawals or late uploads."""
    for event in db.execute("""
        SELECT * FROM custom_challenges WHERE status IN ('scheduled','active','settling')
        AND start_day<=?
    """, (current.isoformat(),)).fetchall():
        end = date.fromisoformat(event["end_day"])
        completed = None
        if current <= end:
            status = "active"
        elif current == end + timedelta(days=1):
            status = "settling"
        else:
            if date.fromisoformat(event["start_day"]) >= current - timedelta(days=RETENTION_DAYS):
                completed = custom_progress(db, event, current)["completedDay"]
            status = "completed" if completed else "expired"
            db.execute("DELETE FROM custom_participants WHERE challenge_id=?", (event["id"],))
        if status != event["status"]:
            db.execute("UPDATE custom_challenges SET status=?,completed_day=? WHERE id=? AND status=?",
                       (status, completed, event["id"], event["status"]))


def custom_item(db, event, member, current):
    status = event["status"]
    item = dict(id=event["id"], kind=event["kind"], status=status, startDay=event["start_day"],
                endDay=event["end_day"], target=event["target"], completedDay=event["completed_day"],
                joined=False, canJoin=False, canCancel=False)
    if status in OPEN_EVENTS:
        item.update(custom_progress(db, event, current, member["id"]))
        item["canCancel"] = bool(member["owner"] and status != "settling")
        item["canJoin"] = bool(status == "scheduled" and not item["joined"] and member["sharing"] and
                               db.execute("SELECT 1 FROM challenge_members WHERE member_id=?",
                                          (member["id"],)).fetchone())
    return item


def create_custom(db, group, payload, current):
    if set(payload) != {"requestId", "kind", "target", "startDay", "durationDays"}:
        raise Problem(400, "活动参数不完整或多余。")
    key, kind, target = payload["requestId"], payload["kind"], payload["target"]
    length, start = payload["durationDays"], payload["startDay"]
    if (not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,80}", key)
            or not isinstance(kind, str) or kind not in CUSTOM_TARGETS
            or (target is not None and type(target) is not int) or target not in CUSTOM_TARGETS[kind]
            or type(length) is not int or length not in (3, 7, 14, 28)
            or (kind == "matching" and target > length)
            or not isinstance(start, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", start)):
        raise Problem(400, "活动类型、目标或日期无效。")
    prior = db.execute("SELECT * FROM custom_challenges WHERE group_id=? AND request_id=?", (group, key)).fetchone()
    if prior:
        days = (date.fromisoformat(prior["end_day"]) - date.fromisoformat(prior["start_day"])).days + 1
        if (prior["kind"], prior["target"], prior["start_day"], days) != (kind, target, start, length):
            raise Problem(409, "该请求编号已用于另一组参数。")
        return prior
    try:
        day = date.fromisoformat(start)
    except ValueError:
        raise Problem(400, "活动日期无效。") from None
    if not 1 <= (day - current).days <= 7:
        raise Problem(400, "请选择未来七天内的开始日期。")
    if db.execute("""SELECT 1 FROM custom_challenges WHERE group_id=?
                     AND status IN ('scheduled','active','settling')""", (group,)).fetchone():
        raise Problem(409, "本组已有尚未结算的活动。")
    ident = uuid.uuid4().hex
    db.execute("""INSERT INTO custom_challenges
        (id, group_id, request_id, kind, target, start_day, end_day, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')""",
               (ident, group, key, kind, target, start, (day + timedelta(days=length - 1)).isoformat()))
    return db.execute("SELECT * FROM custom_challenges WHERE id=?", (ident,)).fetchone()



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
        entry = by_member.setdefault(mid, {
            "nickname": row["nickname"], "meters": 0.0, "clicks": 0, "right": 0,
            "scroll_meters": 0.0, "scroll_notches": 0,
        })
        entry["meters"] += row["meters"]
        entry["clicks"] += row["left_clicks"] + row["right_clicks"]
        entry["right"] += row["right_clicks"]
        entry["scroll_meters"] += row["scroll_meters"] if "scroll_meters" in row.keys() and row["scroll_meters"] else 0.0
        entry["scroll_notches"] += row["scroll_notches"] if "scroll_notches" in row.keys() and row["scroll_notches"] else 0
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
    top_scroll = max(by_member.items(), key=lambda item: (item[1]["scroll_meters"], item[0]))
    if top_scroll[1]["scroll_meters"] > 0:
        awards.append({"title": "滚轮冲浪手", "nickname": top_scroll[1]["nickname"],
                       "detail": f"本周滚轮 {top_scroll[1]['scroll_meters']:.1f} 米 · {top_scroll[1]['scroll_notches']} 格"})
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
        return today() - timedelta(days=RETENTION_DAYS) <= date.fromisoformat(day) <= today()
    except ValueError:
        return False


def month_bounds(month_str):
    if not isinstance(month_str, str) or not re.fullmatch(r"\d{4}-\d{2}", month_str):
        return None
    year, month = int(month_str[:4]), int(month_str[5:7])
    if not 1 <= month <= 12:
        return None
    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        end = date(year, month + 1, 1) - timedelta(days=1)
    earliest = today() - timedelta(days=RETENTION_DAYS)
    if end < earliest or start > today():
        return None
    return max(start, earliest).isoformat(), min(end, today()).isoformat()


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
    db.executescript(SCHEMA + '\n' + pair_games.SCHEMA)
    score_cols = {row[1] for row in db.execute("PRAGMA table_info(challenge_scores)")}
    if "alt_key" not in score_cols:
        db.execute("ALTER TABLE challenge_scores ADD COLUMN alt_key TEXT")
    if "alt_key_count" not in score_cols:
        db.execute("ALTER TABLE challenge_scores ADD COLUMN alt_key_count INTEGER NOT NULL DEFAULT 0")
    if "scroll_meters" not in score_cols:
        db.execute("ALTER TABLE challenge_scores ADD COLUMN scroll_meters REAL NOT NULL DEFAULT 0")
    if "scroll_notches" not in score_cols:
        db.execute("ALTER TABLE challenge_scores ADD COLUMN scroll_notches INTEGER NOT NULL DEFAULT 0")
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
    if "status" not in member_cols:
        db.execute("ALTER TABLE members ADD COLUMN status TEXT")
    if "status_day" not in member_cols:
        db.execute("ALTER TABLE members ADD COLUMN status_day TEXT")


    if "role_version" not in group_cols:
        db.execute("ALTER TABLE groups ADD COLUMN role_version INTEGER NOT NULL DEFAULT 1")
    for column in ("basic_version", "challenge_version", "platform_version", "guarded"):
        if column not in member_cols:
            db.execute(f"ALTER TABLE members ADD COLUMN {column} INTEGER NOT NULL DEFAULT {0 if column == 'guarded' else 1}")
    if "start_day" not in member_cols:
        db.execute("ALTER TABLE members ADD COLUMN start_day TEXT")
    db.executescript("""
        CREATE TABLE IF NOT EXISTS service_identity(id TEXT PRIMARY KEY);
        INSERT INTO service_identity SELECT lower(hex(randomblob(16))) WHERE NOT EXISTS(SELECT 1 FROM service_identity);
        CREATE TABLE IF NOT EXISTS privacy_receipts(
            member_id TEXT REFERENCES members ON DELETE CASCADE, request_id TEXT NOT NULL,
            operation TEXT NOT NULL, version INTEGER NOT NULL, PRIMARY KEY(member_id, request_id));
        CREATE TABLE IF NOT EXISTS score_baseline(
            member_id TEXT PRIMARY KEY REFERENCES members ON DELETE CASCADE,
            day TEXT NOT NULL, version INTEGER NOT NULL, presses INTEGER NOT NULL, distance REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS removal_receipts(
            credential TEXT PRIMARY KEY, operation TEXT NOT NULL, day TEXT NOT NULL);
        CREATE TRIGGER IF NOT EXISTS roster_join AFTER INSERT ON members BEGIN
            UPDATE groups SET role_version=role_version+1 WHERE id=NEW.group_id;
        END;
        CREATE TRIGGER IF NOT EXISTS roster_leave AFTER DELETE ON members BEGIN
            UPDATE groups SET role_version=role_version+1 WHERE id=OLD.group_id;
        END;
        CREATE TRIGGER IF NOT EXISTS roster_transfer AFTER UPDATE OF owner ON members WHEN OLD.owner!=NEW.owner BEGIN
            UPDATE groups SET role_version=role_version+1 WHERE id=NEW.group_id;
        END;
    """)


class RankServer(ThreadingHTTPServer):
    # Keep simultaneous board and challenge refreshes queued while handlers start.
    request_queue_size = max(64, ThreadingHTTPServer.request_queue_size)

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
        self.last_settlement = None
        self.maintain()
        super().__init__(address, Handler)

    def maintain(self):
        current = today()
        if self.last_settlement != current:
            with closing(self.connect()) as db, db:
                db.execute("BEGIN IMMEDIATE")
                advance_custom(db, current)
                pair_games.advance(db, current)
                self.maybe_cleanup(db)
            self.last_settlement = current

    def service_actions(self):
        try:
            self.maintain()
        except sqlite3.Error:
            pass  # A busy database is retried on the next tick.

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
        cutoff = (today() - timedelta(days=RETENTION_DAYS)).isoformat()
        db.execute("DELETE FROM scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM challenge_scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM kudos WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM removal_receipts WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM score_baseline WHERE day < ?", (cutoff,))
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
                if self.command != "GET" or parsed.path.startswith(("/v1/custom-challenges", "/v1/pair-games")):
                    db.execute("BEGIN IMMEDIATE")
                    self.request_day = today()
                    advance_custom(db, self.request_day)
                    # Freeze completed predictions before accepting any late daily update.
                    if self.server.last_settlement != self.request_day:
                        pair_games.advance(db, self.request_day)
                elif self.server.last_settlement != today():
                    self.server.maintain()
                if self.command == "GET" and parsed.path == "/health":
                    result = {
                        "ready": True,
                        "version": "1.7",
                        "capabilities": [
                            "nickname", "transfer_owner", "recovery", "landing_join",
                            "platform_badge", "kudos", "weekly_board", "monthly_board",
                            "member_status", "scroll_challenge", "custom_challenges", "pair_guess_v1", "privacy_v1",
                        ],
                    }
                else:
                    result = self.route(db, parsed.path, parse_qs(parsed.query))
                    if self.command in ("POST", "PUT", "DELETE"):
                        self.server.maybe_cleanup(db)
            created = self.command == "POST" and parsed.path == "/v1/custom-challenges"
            self.send_json(201 if created else 200, result)
        except (Problem, pair_games.PairError) as error:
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

        if route == ("POST", "/v1/privacy/receipt"):
            return self.removal_receipt(db, self.body())
        member = self.member(db)
        if route == ("POST", "/v1/privacy/check"):
            if self.body() or query:
                raise Problem(400, "不接受附加参数。")
            db.execute("UPDATE members SET guarded=1 WHERE id=?", (member["id"],))
            return self.privacy_state(db, member)
        if route == ("PUT", "/v1/privacy"):
            return self.privacy_operation(db, member, self.body())
        if member["guarded"] and route in {
            ("PUT", "/v1/challenge-sharing"), ("PUT", "/v1/sharing"), ("PUT", "/v1/membership/platform"),
            ("POST", "/v1/group/transfer-owner"), ("DELETE", "/v1/membership")
        }:
            raise Problem(409, "请使用支持分项授权的客户端。")
        if path == "/v1/pair-games" or path.startswith("/v1/pair-games/"):
            if urlsplit(self.path).query:
                raise Problem(400, "不接受附加参数。")
            if self.command in ("GET", "DELETE") and self.headers.get("Content-Length", "0") != "0":
                raise Problem(400, "不接受附加内容。")
            payload = self.body() if self.command in ("POST", "PUT") else {}
            return pair_games.dispatch(db, member, self.command, path, payload, self.request_day)
        if path.startswith("/v1/custom-challenges"):
            if query:
                raise Problem(400, "不接受附加参数。")
            return self.custom_route(db, member, path)
        if route == ("GET", "/v1/board"):
            month_param = query.get("month", [None])[0]
            period_param = query.get("period", [None])[0]
            today_str = today().isoformat()
            if month_param is not None:
                bounds = month_bounds(month_param)
                if bounds is None:
                    raise Problem(400, "只可查看保留期（最近 65 天）内的自然月榜单。")
                month_start, month_end = bounds
                return {
                    "month": month_param,
                    "members": self.period_board_members(db, member, month_start, month_end, today_str, "kudosMonth"),
                }

            if period_param == "week":
                day_param = query.get("day", [today_str])[0]
                if not retained(day_param):
                    raise Problem(400, "只可查看最近 65 天的榜单。")
                day_obj = date.fromisoformat(day_param)
                w_start = week_start(day_obj).isoformat()
                w_end = (week_start(day_obj) + timedelta(days=6)).isoformat()
                return {
                    "weekStart": w_start,
                    "weekEnd": w_end,
                    "members": self.period_board_members(db, member, w_start, w_end, today_str, "kudosWeek"),
                }

            day = query.get("day", [""])[0]
            if not retained(day):
                raise Problem(400, "只可查看最近 65 天的榜单。")
            day_obj = date.fromisoformat(day)
            week_begin = week_start(day_obj).isoformat()
            week_end = (week_start(day_obj) + timedelta(days=6)).isoformat()
            rows = db.execute("""
                SELECT m.id, m.nickname, s.presses, s.distance, c.top_key AS topKey,
                       CASE WHEN c.top_key IS NOT NULL THEN c.key_count END AS topKeyCount,
                       c.left_clicks AS leftClicks, c.right_clicks AS rightClicks,
                       CASE WHEN m.sharing = 1 THEN m.platform ELSE NULL END AS platform,
                       CASE WHEN m.sharing = 1 AND m.status_day = ? THEN m.status ELSE NULL END AS status,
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
            """, (today_str, day, week_begin, week_end, member["id"], day, day, day, member["group_id"], member["id"]))
            result = []
            for row in rows:
                item = dict(row)
                item["likedByMe"] = bool(item["likedByMe"])
                result.append(item)
            return result
        if route == ("PUT", "/v1/scores"):
            return self.checked_scores(db, member)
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
            return self.checked_scores(db, member, challenge=True)
        if route == ("PUT", "/v1/sharing"):
            enabled = self.body().get("enabled")
            if type(enabled) is not bool:
                raise Problem(400, "共享状态无效。")
            if not enabled:
                self.withdraw_all(db, member["id"])
            # Preserve replay protection before the disqualification trigger removes the game.
            db.execute("UPDATE members SET sharing = ? WHERE id = ?", (enabled, member["id"]))
            return {}
        if route == ("PUT", "/v1/membership/nickname"):
            return self.update_nickname(db, member, self.body())
        if route == ("PUT", "/v1/membership/platform"):
            return self.update_platform(db, member, self.body())
        if route == ("PUT", "/v1/membership/status"):
            return self.update_status(db, member, self.body())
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
                raise Problem(409, "旧版退出请求无法解散小组，请更新客户端。")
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

    def privacy_state(self, db, member):
        """All identity, scope and generation facts are sampled in the caller's write transaction."""
        state = db.execute("""
            SELECT m.*, g.role_version, (SELECT id FROM service_identity) service_id,
                   (SELECT COUNT(*) FROM members WHERE group_id=m.group_id) member_count,
                   EXISTS(SELECT 1 FROM challenge_members WHERE member_id=m.id) challenge
            FROM members m JOIN groups g ON g.id=m.group_id WHERE m.id=?
        """, (member["id"],)).fetchone()
        return dict(serviceId=state["service_id"], groupId=state["group_id"], memberId=state["id"],
                    roleVersion=state["role_version"], memberCount=state["member_count"], owner=bool(state["owner"]),
                    sharing=bool(state["sharing"]), challengeSharing=bool(state["challenge"]),
                    sharePlatform=state["platform"] is not None, basicVersion=state["basic_version"],
                    challengeVersion=state["challenge_version"], platformVersion=state["platform_version"])

    def checked_scores(self, db, member, challenge=False):
        payload = self.body()
        proof = payload.get("proof")
        if member["guarded"] or proof is not None:
            current = self.privacy_state(db, member)
            expected = {k: current[k] for k in ("serviceId", "groupId", "memberId")}
            expected["version"] = current["challengeVersion" if challenge else "basicVersion"]
            expected["scope"] = "challenge" if challenge else "basic"
            if (not isinstance(proof, dict) or type(proof.get("version")) is not int
                    or proof != expected or set(payload) != {"proof", "scores"}):
                raise Problem(409, "成绩所属授权已变更，请重新核对。")
            if member["start_day"] and isinstance(payload["scores"], list):
                if any(isinstance(s, dict) and isinstance(s.get("day"), str) and s["day"] < member["start_day"]
                       for s in payload["scores"]):
                    raise Problem(409, "不能补交接续之前的成绩。")
        elif set(payload) != {"scores"}:
            raise Problem(400, "仅接受成绩汇总。")
        return (self.save_challenge_scores if challenge else self.save_scores)(db, member, payload)

    @staticmethod
    def operation_hash(op):
        return token_hash(json.dumps(op, sort_keys=True, separators=(",", ":")))

    def removal_receipt(self, db, op):
        # An exact request and the original credential prove a lost reply after the member is gone.
        prefix, _, token = self.headers.get("Authorization", "").partition(" ")
        if prefix == "Bearer" and 32 <= len(token) <= 128 and db.execute(
            "SELECT 1 FROM removal_receipts WHERE credential=? AND operation=?",
            (token_hash(token), self.operation_hash(op))
        ).fetchone():
            return {"operation": op, "covered": [op["kind"], "disable", "disableChallenge", "disablePlatform"]}
        raise Problem(401, "没有匹配的操作回执。")

    def privacy_operation(self, db, member, op):
        scopes = {"enable": "basic", "disable": "basic", "resume": "basic", "leave": "basic",
                  "transfer": "basic", "dissolve": "basic", "enableChallenge": "challenge",
                  "disableChallenge": "challenge", "enablePlatform": "platform", "disablePlatform": "platform"}
        kind = op.get("kind")
        required = {"serviceId", "groupId", "memberId", "requestId", "kind", "version", "roleVersion", "memberCount"}
        if kind == "transfer":
            required.add("targetMemberId")
        if kind == "enablePlatform":
            required.add("platform")
        if (not isinstance(kind, str) or kind not in scopes or set(op) != required
                or any(type(op[k]) is not int for k in ("version", "roleVersion", "memberCount"))
                or not isinstance(op["requestId"], str) or not re.fullmatch(r"[0-9a-fA-F-]{32,36}", op["requestId"])):
            raise Problem(400, "请核对操作及影响范围。")
        remote = self.privacy_state(db, member)
        if not member["guarded"] or any(op[k] != remote[k] for k in ("serviceId", "groupId", "memberId")):
            raise Problem(409, "服务或成员身份不一致。")
        scope = scopes[kind]
        current = remote[scope + "Version"]
        digest = self.operation_hash(op)
        previous = db.execute("SELECT * FROM privacy_receipts WHERE member_id=? AND request_id=?",
                              (member["id"], op["requestId"])).fetchone()
        covered = ["disable", "disableChallenge", "disablePlatform"] if kind == "disable" else [kind]
        if previous:
            if previous["operation"] != digest or previous["version"] != current or kind in ("transfer", "dissolve"):
                raise Problem(409, "操作已过期，请重新核对。")
            return {"operation": op, "covered": covered, "remote": remote}
        if current != op["version"]:
            raise Problem(409, "授权版本变化，请重新确认。")
        if kind in ("leave", "transfer", "dissolve") and (
                op["roleVersion"] != remote["roleVersion"] or op["memberCount"] != remote["memberCount"]):
            raise Problem(409, "成员或角色已变化，原操作失效。")
        mid = member["id"]
        if kind in ("leave", "dissolve"):
            if kind == "dissolve":
                self.require_owner(member)
                db.execute("DELETE FROM groups WHERE id=?", (member["group_id"],))
            elif member["owner"]:
                raise Problem(409, "群主不可直接退出，请先转让。")
            else:
                db.execute("DELETE FROM members WHERE id=? AND owner=0", (mid,))
            db.execute("INSERT INTO removal_receipts VALUES(?,?,?)", (member["token_hash"], digest, str(today())))
            return {"operation": op, "covered": [op["kind"], "disable", "disableChallenge", "disablePlatform"]}
        if kind == "transfer":
            self.transfer_owner(db, member, op)
        else:
            if kind == "disable":
                self.withdraw_all(db, mid)
                db.execute("""UPDATE members SET sharing=0, challenge_version=challenge_version+1,
                           platform_version=platform_version+1 WHERE id=?""", (mid,))
            elif kind in ("enable", "resume"):
                if kind == "resume" and not member["sharing"]:
                    raise Problem(409, "请先确认基础共享。")
                # Freeze only the already committed aggregate. The write transaction serializes
                # old uploads with the generation switch. No server value is copied back locally.
                boundary = str(self.request_day)
                if db.execute("SELECT 1 FROM challenge_scores WHERE member_id=? AND day>=?", (mid, boundary)).fetchone():
                    raise Problem(409, "当日挑战键频不能安全合并，请于北京时间次日核对接续。")
                if kind == "enable" and db.execute("SELECT 1 FROM scores WHERE member_id=? AND day>=?", (mid, boundary)).fetchone():
                    raise Problem(409, "当日已有成绩，请于北京时间次日核对授权。")
                db.execute("DELETE FROM score_baseline WHERE member_id=?", (mid,))
                if kind == "resume":
                    db.execute("""INSERT INTO score_baseline(member_id,day,version,presses,distance)
                                  SELECT member_id,day,?,presses,distance FROM scores
                                  WHERE member_id=? AND day=?""", (current + 1, mid, boundary))
                db.execute("""UPDATE members SET sharing=1, start_day=?, challenge_version=challenge_version+1
                              WHERE id=?""", (boundary, mid))
            elif kind == "disableChallenge":
                self.withdraw_challenges(db, mid)
            elif kind == "enableChallenge":
                if not member["sharing"]:
                    raise Problem(409, "请先确认基础共享。")
                if db.execute("SELECT 1 FROM challenge_scores WHERE member_id=? AND day>=?", (mid, str(today()))).fetchone():
                    raise Problem(409, "今天已有挑战成绩，请于北京时间次日再次核对。")
                db.execute("INSERT OR REPLACE INTO challenge_members VALUES(?,?)", (mid, str(today())))
            elif kind == "enablePlatform":
                if op["platform"] not in ("windows", "macos"):
                    raise Problem(400, "不支持的设备平台。")
                self.update_platform(db, member, op)
            elif kind == "disablePlatform":
                self.update_platform(db, member, {"platform": None})
            # Column name is selected from the closed set above, never supplied by a client.
            db.execute(f"UPDATE members SET {scope}_version={scope}_version+1 WHERE id=?", (mid,))
        updated = self.privacy_state(db, member)
        db.execute("INSERT INTO privacy_receipts VALUES(?,?,?,?)",
                   (mid, op["requestId"], digest, updated[scope + "Version"]))
        return {"operation": op, "covered": covered, "remote": updated}

    def withdraw_all(self, db, mid):
        db.execute("DELETE FROM score_baseline WHERE member_id=?", (mid,))
        db.execute("DELETE FROM scores WHERE member_id=?", (mid,))
        db.execute("DELETE FROM kudos WHERE from_member_id=? OR to_member_id=?", (mid, mid))
        db.execute("UPDATE members SET platform=NULL, status=NULL, status_day=NULL WHERE id=?", (mid,))
        self.withdraw_challenges(db, mid)

    def custom_route(self, db, member, path):
        group, current = member["group_id"], self.request_day
        if path == "/v1/custom-challenges":
            if self.command == "GET":
                events = db.execute("""
                    SELECT *, status IN ('scheduled','active','settling') AS opened
                    FROM custom_challenges WHERE group_id=?
                    ORDER BY opened DESC, rowid DESC LIMIT 9
                """, (group,)).fetchall()
                return {"serverDay": current.isoformat(), "items": [
                    custom_item(db, event, member, current) for event in events[:8 + int(bool(events and events[0]["opened"]))]]}
            if self.command == "POST":
                self.require_owner(member)
                return custom_item(db, create_custom(db, group, self.body(), current), member, current)
        match = re.fullmatch(r"/v1/custom-challenges/([a-zA-Z0-9_-]+)(/participation)?", path)
        if not match:
            raise Problem(404, "未找到该活动。")
        ident, action = match.groups()
        event = db.execute("SELECT * FROM custom_challenges WHERE group_id=? AND id=?", (group, ident)).fetchone()
        if not event:
            raise Problem(404, "未找到该活动。")
        if self.command == "DELETE" and not action:
            self.require_owner(member)
            if self.headers.get("Content-Length", "0") != "0" and self.body():
                raise Problem(400, "取消活动不需要额外参数。")
            if event["status"] not in ("scheduled", "active", "cancelled"):
                raise Problem(409, "活动已进入结算。")
            db.execute("DELETE FROM custom_participants WHERE challenge_id=?", (ident,))
            db.execute("UPDATE custom_challenges SET status='cancelled' WHERE id=?", (ident,))
        elif self.command == "PUT" and action:
            payload = self.body()
            enabled = payload.get("enabled")
            if (type(enabled) is not bool or set(payload) != ({"enabled", "consentVersion"} if enabled else {"enabled"})
                    or (enabled and (type(payload["consentVersion"]) is not int or payload["consentVersion"] != 1))):
                raise Problem(400, "请确认本场活动的共享说明。")
            if enabled:
                item = custom_item(db, event, member, current)
                if not item["joined"] and not item["canJoin"]:
                    raise Problem(409, "活动已截止或未开启相应共享。")
                db.execute("INSERT OR IGNORE INTO custom_participants VALUES (?,?,1,?)",
                           (ident, member["id"], current.isoformat()))
            else:
                db.execute("DELETE FROM custom_participants WHERE challenge_id=? AND member_id=?",
                           (ident, member["id"]))
        else:
            raise Problem(404, "未找到该操作。")
        event = db.execute("SELECT * FROM custom_challenges WHERE id=?", (ident,)).fetchone()
        return custom_item(db, event, member, current)


    def period_board_members(self, db, member, start_day, end_day, today_str, kudos_field):
        if kudos_field not in ("kudosMonth", "kudosWeek"):
            raise ValueError("invalid kudos_field")
        rows = db.execute(f"""
            SELECT m.id, m.nickname,
                   CASE WHEN m.sharing = 1 THEN COALESCE(SUM(s.presses), 0) ELSE NULL END AS presses,
                   CASE WHEN m.sharing = 1 THEN COALESCE(SUM(s.distance), 0.0) ELSE NULL END AS distance,
                   CASE WHEN m.sharing = 1 THEN COUNT(DISTINCT CASE WHEN s.presses > 0 OR s.distance > 0 THEN s.day END) ELSE 0 END AS activeDays,
                   CASE WHEN m.sharing = 1 THEN m.platform ELSE NULL END AS platform,
                   CASE WHEN m.sharing = 1 AND m.status_day = ? THEN m.status ELSE NULL END AS status,
                   CASE WHEN m.sharing = 1 THEN (
                       SELECT COUNT(*) FROM kudos k
                       WHERE k.group_id = m.group_id AND k.to_member_id = m.id AND k.day BETWEEN ? AND ?
                   ) ELSE 0 END AS {kudos_field}
            FROM members m
            LEFT JOIN scores s ON s.member_id = m.id AND s.day BETWEEN ? AND ? AND m.sharing = 1
            WHERE m.group_id = ? AND (m.sharing = 1 OR m.id = ?)
            GROUP BY m.id
            ORDER BY COALESCE(presses, -1) DESC, COALESCE(distance, -1.0) DESC, m.nickname ASC
        """, (today_str, start_day, end_day, start_day, end_day, member["group_id"], member["id"]))
        return [dict(row) for row in rows]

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

    def update_status(self, db, member, payload):
        status = payload.get("status")
        if status is not None and status not in ALLOWED_STATUSES:
            raise Problem(400, "无效的手动状态标签。")
        if status is not None and not member["sharing"]:
            raise Problem(409, "请先开启榜单共享。")
        status_day = today().isoformat() if status is not None else None
        db.execute("UPDATE members SET status = ?, status_day = ? WHERE id = ?",
                   (status, status_day, member["id"]))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        return {"status": status, "statusDay": status_day}

    def add_kudos(self, db, member, payload):
        target_id = payload.get("targetMemberId")
        day = payload.get("day") or today().isoformat()
        if not retained(day):
            raise Problem(400, "只可对最近 65 天的记录点赞。")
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
            raise Problem(400, "只可取消最近 65 天的点赞。")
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
            "UPDATE members SET token_hash = ?, recovery_hash = NULL, recovery_expires_at = ?, guarded = 1 WHERE id = ?",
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
            # Legacy clients interpret absent fields as consent. A recovered credential never
            # starts local sharing. The authoritative service facts are a separate object.
            "sharing": False, "challengeSharing": False, "sharePlatform": False,
            "privacy": self.privacy_state(db, row),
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
        raise Problem(401, "成员身份待核对，服务端删除未确认。")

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
            baseline = db.execute("""SELECT presses,distance FROM score_baseline
                                     WHERE member_id=? AND day=? AND version=?""",
                                  (member["id"], day, member["basic_version"])).fetchone()
            if baseline:
                presses += baseline["presses"]
                distance += baseline["distance"]
                if presses > 10 ** 8 or distance > 10 ** 12:
                    raise Problem(400, "接续后的统计值超出范围。")
            db.execute("""
                INSERT INTO scores VALUES (?, ?, ?, ?)
                ON CONFLICT(member_id, day) DO UPDATE SET
                    presses = max(scores.presses, excluded.presses),
                    distance = max(scores.distance, excluded.distance)
            """, (member["id"], day, presses, distance))
        db.execute("DELETE FROM scores WHERE day < ?", ((today() - timedelta(days=RETENTION_DAYS)).isoformat(),))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        return {}

    @staticmethod
    def withdraw_challenges(db, member_id):
        pair_games.cleanup(db, member_id)
        db.execute("DELETE FROM custom_participants WHERE member_id=?", (member_id,))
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
        optional = {"topKey", "altKey", "altKeyCount", "scrollMeters", "scrollNotches"}
        if not isinstance(scores, list) or len(scores) > 30:
            raise Problem(400, "提交的挑战统计条数无效。")
        for score in scores:
            if not isinstance(score, dict) or set(score) - optional != required:
                raise Problem(400, "仅接受挑战所需的每日汇总。")
            day, key = score["day"], score.get("topKey")
            alt_key, alt_count = score.get("altKey"), score.get("altKeyCount", 0)
            count, total, meters = score["keyCount"], score["keyTotal"], score["meters"]
            left, right = score["leftClicks"], score["rightClicks"]
            scroll_meters = score.get("scrollMeters", 0.0)
            scroll_notches = score.get("scrollNotches", 0)
            if (not retained(day) or any(type(value) is not int or not 0 <= value <= 10 ** 8
                                         for value in (count, total, left, right, alt_count, scroll_notches))
                    or count > total or alt_count > total
                    or type(meters) not in (int, float) or not 0 <= meters <= 10 ** 6
                    or type(scroll_meters) not in (int, float) or not 0 <= scroll_meters <= 10 ** 6
                    or (key is None and (count != 0 or total != 0))
                    or (key is not None and (name(key, "常用键") != key or count == 0))
                    or (alt_key is None and alt_count != 0)
                    or (alt_key is not None and (name(alt_key, "备选键") != alt_key or alt_count == 0))):
                raise Problem(400, "挑战汇总值或日期无效。")
            if day < registration["starts"]:
                continue
            db.execute("""
                INSERT INTO challenge_scores (
                    member_id, day, top_key, key_count, key_total, meters,
                    left_clicks, right_clicks, alt_key, alt_key_count, scroll_meters, scroll_notches
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(member_id, day) DO UPDATE SET
                  top_key = CASE WHEN excluded.key_total > key_total THEN excluded.top_key ELSE top_key END,
                  key_count = CASE WHEN excluded.key_total > key_total THEN excluded.key_count ELSE key_count END,
                  alt_key = CASE WHEN excluded.key_total > key_total THEN excluded.alt_key ELSE alt_key END,
                  alt_key_count = CASE WHEN excluded.key_total > key_total THEN excluded.alt_key_count ELSE alt_key_count END,
                  key_total = max(key_total, excluded.key_total),
                  meters = max(meters, excluded.meters),
                  left_clicks = max(left_clicks, excluded.left_clicks),
                  right_clicks = max(right_clicks, excluded.right_clicks),
                  scroll_meters = max(scroll_meters, excluded.scroll_meters),
                  scroll_notches = max(scroll_notches, excluded.scroll_notches)
            """, (member["id"], day, key, count, total, meters, left, right, alt_key, alt_count,
                  float(scroll_meters), scroll_notches))
        db.execute("DELETE FROM challenge_scores WHERE day < ?", ((today() - timedelta(days=RETENTION_DAYS)).isoformat(),))
        db.execute("UPDATE groups SET last_active_at = ? WHERE id = ?", (today().isoformat(), member["group_id"]))
        return self.challenges(db, member)

    def challenges(self, db, member):
        current = today()
        start = week_start(current)
        start_key = start.isoformat()
        earliest = (current - timedelta(days=RETENTION_DAYS)).isoformat()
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
        own_scroll_meters = 0.0
        pending_personal = []
        pending_personal_tiers = []
        for week, scores in weeks.items():
            meters = 0.0
            scroll_meters = 0.0
            for row in scores:
                if row["member_id"] != member["id"]:
                    continue
                previous = meters
                meters += row["meters"]
                scroll_meters += row["scroll_meters"] if "scroll_meters" in row.keys() and row["scroll_meters"] else 0.0
                if previous < MARATHON_GOAL <= meters and week not in existing_personal:
                    existing_personal.add(week)
                    pending_personal.append((member["id"], week, row["day"]))
                for tier in PERSONAL_TIERS:
                    if previous < tier <= meters and (week, tier) not in existing_personal_tiers:
                        existing_personal_tiers.add((week, tier))
                        pending_personal_tiers.append((member["id"], week, tier, row["day"]))
            if week == start_key:
                own_meters = meters
                own_scroll_meters = scroll_meters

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
            summary = progress.setdefault(award_week, {
                "keys": [], "meters": 0, "contributors": 0,
                "marathonComplete": False, "scrollMeters": 0.0,
                "scrollGoal": SCROLL_SURFER_GOAL, "scrollComplete": False,
            })
            if award["kind"] == "keys":
                summary["keys"] = award["keys"]
            elif award["kind"] == "scroll_surfer":
                summary["scrollMeters"] = max(summary["scrollMeters"], award["meters"])
                summary["scrollComplete"] = True
            else:
                summary["meters"] = max(summary["meters"], award["meters"])
                summary["marathonComplete"] = True
        recaps = [
            {"weekStart": week, "weekEnd": (date.fromisoformat(week) + timedelta(days=6)).isoformat(),
             "keys": summary["keys"], "meters": summary["meters"],
             "scrollMeters": summary["scrollMeters"],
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
            # Private confirmation uses existing settled aggregates only. Never return the member's key.
            "ownKeyParticipation": any(
                row["member_id"] == member["id"] and row["day"] < current_key and (
                    eligible_key(row["top_key"], row["key_count"], row["key_total"])
                    or (row["alt_key"] is not None and eligible_key(row["alt_key"], row["alt_key_count"], row["key_total"]))
                ) for row in weeks[start_key]
            ),
            "ownScrollMeters": own_scroll_meters,
            "personalAwards": personal_awards,
            "participating": db.execute("SELECT 1 FROM challenge_members WHERE member_id = ?", (member["id"],)).fetchone() is not None,
            "awards": awards if accepts_scroll_award(self.headers.get("User-Agent", "")) else [
                award for award in awards if award["kind"] != "scroll_surfer"
            ],
            "membership": membership_info,
        }

    @staticmethod
    def settle_week(week, scores, current):
        keys, contributors, scroll_contributors = [], set(), set()
        meters = 0.0
        scroll_meters = 0.0
        key_completed = None
        marathon_completed = {}
        scroll_completed = None
        settled_by_day = {}
        for row in scores:
            if row["day"] < current:
                settled_by_day.setdefault(row["day"], []).append(row)
            if row["meters"] > 0:
                contributors.add(row["member_id"])
                meters += row["meters"]
            row_scroll = row["scroll_meters"] if "scroll_meters" in row.keys() and row["scroll_meters"] else 0.0
            if row_scroll > 0:
                scroll_contributors.add(row["member_id"])
                scroll_meters += row_scroll
            if len(contributors) >= 2:
                for kind, goal in MARATHON_TIERS:
                    if kind not in marathon_completed and meters >= goal:
                        marathon_completed[kind] = (row["day"], meters)
            if len(scroll_contributors) >= 2 and scroll_completed is None and scroll_meters >= SCROLL_SURFER_GOAL:
                scroll_completed = (row["day"], scroll_meters)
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
        if scroll_completed is not None:
            pending_awards.append(("scroll_surfer", week, scroll_completed[0], "[]", scroll_completed[1]))
        return {"keys": keys, "meters": meters, "contributors": len(contributors),
                "marathonComplete": "marathon" in marathon_completed,
                "scrollMeters": scroll_meters, "scrollGoal": SCROLL_SURFER_GOAL,
                "scrollComplete": scroll_completed is not None}, pending_awards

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
        accept_lang = (self.headers.get("Accept-Language") or "").lower()
        default_en = bool(accept_lang) and not accept_lang.startswith("zh") and "zh" not in accept_lang.split(",")[0]
        if code is None:
            if default_en:
                return """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Invalid Invite · KeyMouseRank</title></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:480px;margin:64px auto;padding:0 20px;color:#1d1d1f">
<h2>Invalid Invite Link</h2>
<p>Please check the 8-character group invite code with your group owner or enter it directly inside the macOS / Windows KeyMouseRank app.</p>
</body></html>"""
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
        origin = ""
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
        zh_primary = (
            "检测到 Windows 设备：如尚未安装客户端，请先下载并启动 Windows 版「键鼠趣味榜」，进入「好友榜 → 加入小组」输入上方邀请码。"
            if is_windows else
            "如尚未安装客户端，请先下载并打开 macOS 版「键鼠趣味榜」，进入「好友榜 → 加入小组」输入上方邀请码。"
        )
        zh_secondary = "同时支持 macOS 13+ 客户端跨端同榜与周挑战。" if is_windows else "同时支持 Windows 10/11 客户端跨端同榜与周挑战。"
        en_primary = (
            "Windows detected: download and launch KeyMouseRank for Windows, then open Friends → Join Group and enter the invite code above."
            if is_windows else
            "Download and open KeyMouseRank for macOS, then go to Friends → Join Group and enter the invite code above."
        )
        en_secondary = "Cross-platform leaderboards and weekly challenges work seamlessly across macOS 13+ and Windows 10/11."
        if re.search(r"Android|iPhone|iPad|Mobile", self.headers.get("User-Agent", ""), re.I):
            zh_primary = "复制邀请码，在电脑上打开键鼠趣味榜，在「好友榜 → 加入小组」中粘贴。"
            en_primary = "Copy this code and paste it in Friends → Join Group on your computer."
        init_lang = "en" if default_en else "zh"
        return f"""<!doctype html>
<html lang="{ 'en' if default_en else 'zh-CN' }">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{ 'Join KeyMouseRank Group' if default_en else '加入键鼠趣味榜小组' }</title>
<style>
body{{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;background:#f5f5f7;color:#1d1d1f;margin:0;padding:32px 16px}}
.card{{max-width:460px;margin:24px auto;background:#fff;border-radius:16px;padding:28px;box-shadow:0 8px 30px rgba(0,0,0,.06)}}
.top{{display:flex;justify-content:space-between;align-items:center;gap:8px}}
.badge{{display:inline-block;font-size:12px;font-weight:600;color:#0a66c2;background:#e8f2fc;padding:4px 10px;border-radius:99px}}
.lang-btn{{border:1px solid #d1d5db;background:#fff;color:#374151;font-size:12px;font-weight:600;padding:4px 10px;border-radius:99px;cursor:pointer}}
.code{{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:28px;font-weight:700;letter-spacing:3px;text-align:center;background:#f5f5f7;padding:14px;border-radius:10px;margin:16px 0}}
.btn{{display:block;text-align:center;background:#0a66c2;color:#fff;text-decoration:none;font-weight:600;padding:12px 16px;border-radius:10px;margin-top:12px}}
.btn-sub{{display:block;width:100%;box-sizing:border-box;text-align:center;background:#eef1f5;color:#1d1d1f;border:0;font-size:14px;font-weight:600;padding:10px 16px;border-radius:10px;margin-top:8px;cursor:pointer}}
.hint{{font-size:13px;color:#6e6e73;line-height:1.6;margin-top:16px}}
.subhint{{font-size:12px;color:#86868b;line-height:1.5;margin-top:6px}}
</style>
</head>
<body>
<div class="card">
<div class="top">
<span class="badge" id="badge">{ 'KeyMouseRank · Windows / macOS' if default_en else '键鼠趣味榜 · Windows / macOS' }</span>
<button class="lang-btn" id="langBtn" onclick="toggleLang()">{ '中文' if default_en else 'EN' }</button>
</div>
<h1 id="title" style="font-size:22px;margin:12px 0 6px">{ 'You are invited to a group' if default_en else '邀请你加入好友小组' }</h1>
<p id="sub" style="font-size:14px;color:#6e6e73;margin:0">{ 'Input counts are aggregated only in local memory; only opted-in daily summaries sync.' if default_en else '跨应用输入仅在本机内存聚合，只同步你授权的每日汇总。' }</p>
<p class="hint" id="origin">{html.escape(origin)}</p>
<div class="code" id="code">{safe_code}</div>
<a class="btn" id="openBtn" href="{safe_url}">{ 'Open in KeyMouseRank' if default_en else '在键鼠趣味榜中打开' }</a>
<button class="btn-sub" id="copyBtn" onclick="copyCode()">{ 'Copy 8-char Invite Code' if default_en else '复制 8 位邀请码' }</button>
<p><a id="download" href="https://github.com/wangerpan/KeyMouseRank/releases/latest" rel="noopener noreferrer" referrerpolicy="no-referrer" target="_blank">{'Download for Windows / macOS' if default_en else '下载 Windows / macOS 版'}</a></p>
<p class="hint" id="hint">{ en_primary if default_en else zh_primary }</p>
<p class="subhint" id="subhint">{ en_secondary if default_en else zh_secondary }</p>
</div>
<script>
let lang = "{init_lang}";
const COPY = {{
  zh: {{ badge:"键鼠趣味榜 · Windows / macOS", btn:"EN", title:"邀请你加入好友小组", sub:"跨应用输入仅在本机内存聚合，只同步你授权的每日汇总。", open:"在键鼠趣味榜中打开", copy:"复制 8 位邀请码", copied:"已复制邀请码", hint:{json.dumps(zh_primary)}, subhint:{json.dumps(zh_secondary)} }},
  en: {{ badge:"KeyMouseRank · Windows / macOS", btn:"中文", title:"You are invited to a group", sub:"Input counts are aggregated only in local memory; only opted-in daily summaries sync.", open:"Open in KeyMouseRank", copy:"Copy 8-char Invite Code", copied:"Invite Code Copied", hint:{json.dumps(en_primary)}, subhint:{json.dumps(en_secondary)} }}
}};
function toggleLang(){{
  lang = lang === "zh" ? "en" : "zh";
  const c = COPY[lang];
  document.getElementById("download").textContent = lang === "zh" ? "下载 Windows / macOS 版" : "Download for Windows / macOS";
  document.getElementById("badge").textContent = c.badge;
  document.getElementById("langBtn").textContent = c.btn;
  document.getElementById("title").textContent = c.title;
  document.getElementById("sub").textContent = c.sub;
  document.getElementById("openBtn").textContent = c.open;
  document.getElementById("copyBtn").textContent = c.copy;
  document.getElementById("hint").textContent = c.hint;
  document.getElementById("subhint").textContent = c.subhint;
}}
async function copyCode(){{
  try {{
    await navigator.clipboard.writeText("{safe_code}");
    document.getElementById("copyBtn").textContent = COPY[lang].copied;
  }} catch {{
    const range = document.createRange();
    range.selectNodeContents(document.getElementById("code"));
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    document.getElementById("copyBtn").textContent = lang === "zh" ? "已选中，请手动复制" : "Selected, please copy manually";
  }}
}}
</script>
</body>
</html>"""


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise Problem(400, "Webhook 不允许重定向。")


class WebhookDispatcher:
    def __init__(self, database: Path, config_path: Path):
        self.database = database
        self.config_path = config_path
        self.sent_keys = set()
        self._stop = threading.Event()
        self._thread = None

    def load_schedules(self):
        data = json.loads(self.config_path.read_text(encoding="utf-8"))
        schedules = data.get("schedules", [])
        return [s for s in schedules if isinstance(s, dict) and s.get("enabled", True)]

    @staticmethod
    def validate_url(url: str):
        parsed = urlsplit(url or "")
        host = (parsed.hostname or "").lower()
        if parsed.scheme == "https":
            return True
        if parsed.scheme == "http" and host in ("127.0.0.1", "localhost"):
            return True
        return False

    @staticmethod
    def build_summary(db, group_id: str, mode: str, lang: str = "zh-Hans"):
        current = today()
        if mode == "weekly":
            start = week_start(current)
            start_key, end_key = start.isoformat(), current.isoformat()
            rows = db.execute("""
                SELECT m.nickname, COALESCE(SUM(s.presses), 0) AS presses, COALESCE(SUM(s.distance), 0.0) AS distance
                FROM members m
                LEFT JOIN scores s ON s.member_id = m.id AND s.day BETWEEN ? AND ?
                WHERE m.group_id = ? AND m.sharing = 1
                GROUP BY m.id
                ORDER BY presses DESC, distance DESC, m.nickname ASC
                LIMIT 5
            """, (start_key, end_key, group_id)).fetchall()
        else:
            day_key = current.isoformat()
            rows = db.execute("""
                SELECT m.nickname, COALESCE(s.presses, 0) AS presses, COALESCE(s.distance, 0.0) AS distance
                FROM members m
                LEFT JOIN scores s ON s.member_id = m.id AND s.day = ?
                WHERE m.group_id = ? AND m.sharing = 1
                ORDER BY presses DESC, distance DESC, m.nickname ASC
                LIMIT 5
            """, (day_key, group_id)).fetchall()
        group = db.execute("SELECT title FROM groups WHERE id = ?", (group_id,)).fetchone()
        title = group["title"] if group else group_id
        is_en = str(lang).lower().startswith("en")
        if mode == "weekly":
            heading = f"KeyMouseRank Weekly Recap · {title}" if is_en else f"键鼠趣味榜 · 本周结算（{title}）"
        else:
            heading = f"KeyMouseRank Daily Summary · {title}" if is_en else f"键鼠趣味榜 · 今日快报（{title}）"
        lines = []
        for idx, row in enumerate(rows, 1):
            meters = row["distance"] * 0.0254 / 72.0
            if is_en:
                lines.append(f"#{idx} {row['nickname']}: {row['presses']:,} presses · {meters:.1f} m")
            else:
                lines.append(f"#{idx} {row['nickname']}：{row['presses']:,} 键 · {meters:.1f} 米")
        if not lines:
            lines.append("No opted-in member scores yet." if is_en else "暂无开启共享的成员数据。")
        return heading, "\n".join(lines)

    @staticmethod
    def format_payload(provider: str, heading: str, body: str):
        p = (provider or "").lower()
        if p == "feishu":
            return {"msg_type": "text", "content": {"text": f"{heading}\n{body}"}}
        if p == "wecom":
            return {"msgtype": "markdown", "markdown": {"content": f"### {heading}\n{body}"}}
        if p == "discord":
            return {"embeds": [{"title": heading, "description": body}]}
        return {"text": f"*{heading}*\n{body}"}

    def send_payload(self, url: str, payload: dict):
        if not self.validate_url(url):
            raise ValueError(f"Unsafe webhook URL rejected: {url}")
        opener = urllib.request.build_opener(_NoRedirect())
        req = urllib.request.Request(
            url,
            data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
            headers={"Content-Type": "application/json; charset=utf-8"},
            method="POST",
        )
        with opener.open(req, timeout=5) as resp:
            return resp.status

    def dispatch_due(self, now_dt=None):
        now_dt = now_dt or datetime.now(BEIJING)
        hhmm = now_dt.strftime("%H:%M")
        weekday_prefix = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"][now_dt.weekday()]
        day_key = now_dt.date().isoformat()
        results = []
        with closing(sqlite3.connect(self.database, timeout=5)) as db:
            db.row_factory = sqlite3.Row
            for sched in self.load_schedules():
                gid = sched.get("groupId", "")
                provider = sched.get("provider", "slack")
                url = sched.get("url", "")
                lang = sched.get("language", "zh-Hans")
                if sched.get("dailyTime") == hhmm:
                    dedup = ("daily", gid, url, day_key)
                    if dedup not in self.sent_keys:
                        h, b = self.build_summary(db, gid, "daily", lang)
                        self.send_payload(url, self.format_payload(provider, h, b))
                        self.sent_keys.add(dedup)
                        results.append(dedup)
                if sched.get("weeklyTime") == f"{weekday_prefix} {hhmm}":
                    dedup = ("weekly", gid, url, day_key)
                    if dedup not in self.sent_keys:
                        h, b = self.build_summary(db, gid, "weekly", lang)
                        self.send_payload(url, self.format_payload(provider, h, b))
                        self.sent_keys.add(dedup)
                        results.append(dedup)
        return results

    def start(self):
        if self._thread is not None:
            return
        def loop():
            while not self._stop.wait(30):
                try:
                    self.dispatch_due()
                except Exception:
                    pass
        self._thread = threading.Thread(target=loop, daemon=True)
        self._thread.start()

    def stop(self):
        self._stop.set()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--db", type=Path, default=Path("leaderboard.sqlite3"))
    parser.add_argument("--webhook-config", type=Path, default=None)
    parser.add_argument("--test-webhook", action="store_true")
    args = parser.parse_args()
    args.db.parent.mkdir(parents=True, exist_ok=True)
    args.db.touch(mode=0o600, exist_ok=True)
    with closing(sqlite3.connect(args.db)) as db, db:
        db.execute("PRAGMA busy_timeout=5000")
        db.execute("PRAGMA journal_mode=WAL")
        db.execute("PRAGMA synchronous=NORMAL")
        ensure_schema(db)
        cutoff = (today() - timedelta(days=RETENTION_DAYS)).isoformat()
        db.execute("DELETE FROM scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM challenge_scores WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM kudos WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM removal_receipts WHERE day < ?", (cutoff,))
        db.execute("DELETE FROM score_baseline WHERE day < ?", (cutoff,))
    wh_path = args.webhook_config or (Path(os.environ["KMR_WEBHOOK_CONFIG"]) if os.environ.get("KMR_WEBHOOK_CONFIG") else None)
    dispatcher = WebhookDispatcher(args.db, wh_path) if wh_path else None
    if args.test_webhook:
        if dispatcher is None:
            raise SystemExit("Please specify --webhook-config or KMR_WEBHOOK_CONFIG")
        with closing(sqlite3.connect(args.db, timeout=5)) as db:
            db.row_factory = sqlite3.Row
            for sched in dispatcher.load_schedules():
                h, b = dispatcher.build_summary(db, sched["groupId"], "daily", sched.get("language", "zh-Hans"))
                payload = dispatcher.format_payload(sched.get("provider", "slack"), h, b)
                status = dispatcher.send_payload(sched["url"], payload)
                print(f"Webhook test -> {sched.get('provider')} HTTP {status}", flush=True)
        return
    if dispatcher is not None:
        dispatcher.start()
    with RankServer((args.host, args.port), args.db) as server:
        print(f"Leaderboard listening on {args.host}:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            if dispatcher is not None:
                dispatcher.stop()


if __name__ == "__main__":
    main()

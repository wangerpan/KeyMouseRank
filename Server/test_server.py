import concurrent.futures
import json
import sqlite3
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import server as srv


class RankServerTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp.name) / "leaderboard.sqlite3"
        self.server = srv.RankServer(("127.0.0.1", 0), self.db_path)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.tmp.cleanup()

    def request(self, method, path, body=None, token=None, headers=None):
        data = None if body is None else json.dumps(body).encode("utf-8")
        req = urllib.request.Request(self.base + path, data=data, method=method)
        req.add_header("Accept", "application/json")
        if data is not None:
            req.add_header("Content-Type", "application/json")
        if token is not None:
            req.add_header("Authorization", "Bearer " + token)
        for key, value in (headers or {}).items():
            req.add_header(key, value)
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                raw = resp.read().decode("utf-8")
                ctype = resp.headers.get("Content-Type", "")
                return resp.status, (json.loads(raw) if "application/json" in ctype else raw)
        except urllib.error.HTTPError as err:
            raw = err.read().decode("utf-8")
            ctype = err.headers.get("Content-Type", "")
            return err.code, (json.loads(raw) if "application/json" in ctype else raw)

    def test_health_and_wal_mode(self):
        with sqlite3.connect(self.db_path) as db:
            mode = db.execute("PRAGMA journal_mode").fetchone()[0]
        self.assertEqual(mode.lower(), "wal")

        status, payload = self.request("GET", "/health")
        self.assertEqual(status, 200)
        self.assertTrue(payload["ready"])
        self.assertEqual(payload["version"], "1.2")
        self.assertEqual(
            set(payload["capabilities"]),
            {"nickname", "transfer_owner", "recovery", "landing_join", "platform_badge", "kudos"},
        )

    def test_legacy_v1_schema_migration(self):
        with tempfile.TemporaryDirectory() as legacy_tmp:
            legacy_db = Path(legacy_tmp) / "legacy.sqlite3"
            with sqlite3.connect(legacy_db) as db:
                db.executescript("""
                    CREATE TABLE groups (id TEXT PRIMARY KEY, title TEXT NOT NULL, invite TEXT NOT NULL UNIQUE);
                    CREATE TABLE members (
                        id TEXT PRIMARY KEY, group_id TEXT NOT NULL REFERENCES groups ON DELETE CASCADE,
                        nickname TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
                        owner INTEGER NOT NULL DEFAULT 0, sharing INTEGER NOT NULL DEFAULT 1
                    );
                    CREATE TABLE scores (member_id TEXT, day TEXT NOT NULL, presses INTEGER NOT NULL, distance REAL NOT NULL, PRIMARY KEY(member_id, day));
                    CREATE TABLE challenge_members (member_id TEXT PRIMARY KEY, starts TEXT NOT NULL);
                    CREATE TABLE challenge_scores (
                        member_id TEXT, day TEXT NOT NULL, top_key TEXT, key_count INTEGER NOT NULL,
                        key_total INTEGER NOT NULL, meters REAL NOT NULL, left_clicks INTEGER NOT NULL, right_clicks INTEGER NOT NULL,
                        PRIMARY KEY(member_id, day)
                    );
                    CREATE TABLE awards (id TEXT PRIMARY KEY, group_id TEXT, kind TEXT NOT NULL, week TEXT NOT NULL, completed TEXT NOT NULL, keys TEXT NOT NULL, meters REAL NOT NULL, UNIQUE(group_id, kind, week));
                    CREATE TABLE personal_milestones (member_id TEXT, week TEXT NOT NULL, completed TEXT NOT NULL, PRIMARY KEY(member_id, week));
                    CREATE TABLE personal_tier_milestones (member_id TEXT, week TEXT NOT NULL, tier INTEGER NOT NULL, completed TEXT NOT NULL, PRIMARY KEY(member_id, week, tier));
                """)
            migrated_srv = srv.RankServer(("127.0.0.1", 0), legacy_db)
            migrated_srv.server_close()
            with sqlite3.connect(legacy_db) as db:
                group_cols = {r[1] for r in db.execute("PRAGMA table_info(groups)")}
                member_cols = {r[1] for r in db.execute("PRAGMA table_info(members)")}
                score_cols = {r[1] for r in db.execute("PRAGMA table_info(challenge_scores)")}
            self.assertIn("last_active_at", group_cols)
            self.assertTrue({"recovery_hash", "recovery_expires_at", "platform"}.issubset(member_cols))
            self.assertTrue({"alt_key", "alt_key_count"}.issubset(score_cols))

    def test_non_member_isolation_and_retained_date_validation(self):
        status, g1 = self.request("POST", "/v1/groups", {"title": "一组", "nickname": "甲"})
        self.assertEqual(status, 200)
        tok1 = g1["token"]

        bad_token = "invalid-token-012345678901234567890123456"
        for method, path in (("GET", f"/v1/board?day={srv.today().isoformat()}"),
                             ("GET", "/v1/challenges"),
                             ("PUT", "/v1/membership/nickname")):
            code, _ = self.request(method, path, {"nickname": "X"} if method == "PUT" else None, token=bad_token)
            self.assertEqual(code, 401)

        expired_day = (srv.today() - timedelta(days=35)).isoformat()
        code, _ = self.request("GET", f"/v1/board?day={expired_day}", token=tok1)
        self.assertEqual(code, 400)

    def test_landing_page_privacy(self):
        _, g = self.request("POST", "/v1/groups", {"title": "私密群名", "nickname": "群主张三"})
        invite = g["membership"]["invite"]

        status, body = self.request(
            "GET", f"/join/{invite}",
            headers={"Host": "rank.example.com", "X-Forwarded-Proto": "https"},
        )
        self.assertEqual(status, 200)
        self.assertIn(invite, body)
        self.assertIn("keymouserank://join?", body)
        self.assertNotIn("私密群名", body)
        self.assertNotIn("群主张三", body)

        bad_status, _ = self.request("GET", "/join/INVALID1")
        self.assertEqual(bad_status, 404)
        short_status, _ = self.request("GET", "/join/BAD")
        self.assertEqual(short_status, 404)

    def test_nickname_transfer_and_recovery_lifecycle(self):
        _, g1 = self.request("POST", "/v1/groups", {"title": "研发组", "nickname": "老王"})
        _, g2 = self.request("POST", "/v1/groups", {"title": "旁观组", "nickname": "外人"})
        tok1, m1_id, inv1 = g1["token"], g1["membership"]["id"], g1["membership"]["invite"]
        m_other_id = g2["membership"]["id"]

        _, m2 = self.request("POST", "/v1/memberships", {"invite": inv1, "nickname": "小李"})
        tok2, m2_id = m2["token"], m2["membership"]["id"]

        # Nickname update
        self.assertEqual(self.request("PUT", "/v1/membership/nickname", {"nickname": "  "}, tok2)[0], 400)
        st, nn = self.request("PUT", "/v1/membership/nickname", {"nickname": "李工"}, tok2)
        self.assertEqual(st, 200)
        self.assertEqual(nn["nickname"], "李工")
        _, board = self.request("GET", f"/v1/board?day={srv.today().isoformat()}", token=tok1)
        self.assertTrue(any(r["id"] == m2_id and r["nickname"] == "李工" for r in board))

        # Owner transfer checks
        self.assertEqual(self.request("POST", "/v1/group/transfer-owner", {"targetMemberId": m1_id}, tok2)[0], 403)
        self.assertEqual(self.request("POST", "/v1/group/transfer-owner", {"targetMemberId": m_other_id}, tok1)[0], 404)
        self.assertEqual(self.request("POST", "/v1/group/transfer-owner", {"targetMemberId": m1_id}, tok1)[0], 400)

        st, tr = self.request("POST", "/v1/group/transfer-owner", {"targetMemberId": m2_id}, tok1)
        self.assertEqual(st, 200)
        self.assertFalse(tr["membership"]["owner"])
        st, ch2 = self.request("GET", "/v1/challenges", token=tok2)
        self.assertEqual(st, 200)
        self.assertTrue(ch2["membership"]["owner"])
        self.assertEqual(ch2["membership"]["invite"], inv1)
        self.assertEqual(self.request("GET", "/v1/members", token=tok2)[0], 200)
        self.assertEqual(self.request("GET", "/v1/members", token=tok1)[0], 403)

        # Recovery flow
        st, rec = self.request("POST", "/v1/membership/recovery", {}, tok2)
        self.assertEqual(st, 200)
        code = rec["recoveryCode"]
        self.assertEqual(self.request("POST", "/v1/membership/recover", {"recoveryCode": "KMR-REC-AAAA-AAAA-AAAA-AAAA"})[0], 401)
        st, recovered = self.request("POST", "/v1/membership/recover", {"recoveryCode": code.lower()})
        self.assertEqual(st, 200)
        self.assertEqual(recovered["membership"]["id"], m2_id)
        self.assertTrue(recovered["membership"]["owner"])
        new_tok2 = recovered["token"]
        self.assertNotEqual(new_tok2, tok2)
        self.assertEqual(self.request("GET", "/v1/challenges", token=tok2)[0], 401)
        self.assertEqual(self.request("POST", "/v1/membership/recover", {"recoveryCode": code})[0], 401)
        self.assertEqual(self.request("GET", "/v1/challenges", token=new_tok2)[0], 200)

    def test_challenges_idempotent_max_concurrent_reads_and_withdrawal(self):
        _, g = self.request("POST", "/v1/groups", {"title": "挑战组", "nickname": "A"})
        tok1, inv = g["token"], g["membership"]["invite"]
        _, m2 = self.request("POST", "/v1/memberships", {"invite": inv, "nickname": "B"})
        tok2 = m2["token"]

        self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled": True}, tok1)[0], 200)
        self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled": True}, tok2)[0], 200)

        today_str = srv.today().isoformat()
        # Submit higher score then lower snapshot -> server keeps max
        self.request("PUT", "/v1/challenge-scores", {"scores": [{
            "day": today_str, "topKey": "A", "keyCount": 120, "keyTotal": 300,
            "altKey": "B", "altKeyCount": 40, "meters": 1600.0, "leftClicks": 20, "rightClicks": 5
        }]}, tok1)
        st, after_lower = self.request("PUT", "/v1/challenge-scores", {"scores": [{
            "day": today_str, "topKey": "Z", "keyCount": 50, "keyTotal": 100,
            "meters": 900.0, "leftClicks": 10, "rightClicks": 1
        }]}, tok1)
        self.assertEqual(st, 200)
        self.assertEqual(after_lower["ownMeters"], 1600.0)

        st, ch2 = self.request("PUT", "/v1/challenge-scores", {"scores": [{
            "day": today_str, "topKey": "C", "keyCount": 90, "keyTotal": 200,
            "meters": 600.0, "leftClicks": 5, "rightClicks": 3
        }]}, tok2)
        self.assertEqual(st, 200)
        self.assertTrue(ch2["marathonComplete"])
        self.assertGreaterEqual({a["kind"] for a in ch2["awards"]}, {"marathon", "marathon_2k"})

        # Concurrent reads under WAL
        def read_both(idx):
            t = tok1 if idx % 2 == 0 else tok2
            c1, _ = self.request("GET", "/v1/challenges", token=t)
            c2, _ = self.request("GET", f"/v1/board?day={today_str}", token=t)
            return c1 == 200 and c2 == 200

        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
            self.assertTrue(all(pool.map(read_both, range(40))))

        # Withdrawal clears personal records/awards while preserving group awards
        self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled": False}, tok2)[0], 200)
        st, ch2_after = self.request("GET", "/v1/challenges", token=tok2)
        self.assertEqual(st, 200)
        self.assertFalse(ch2_after["participating"])
        self.assertEqual(ch2_after["personalAwards"], [])
        self.assertTrue(any(a["kind"] == "marathon" for a in ch2_after["awards"]))

    def test_platform_badge_kudos_isolation_and_landing_ua(self):
        _, g1 = self.request("POST", "/v1/groups", {"title": "双端组", "nickname": "Mac用户"})
        _, g2 = self.request("POST", "/v1/groups", {"title": "别组", "nickname": "外组人"})
        tok1, m1_id, inv1 = g1["token"], g1["membership"]["id"], g1["membership"]["invite"]
        m_other_id = g2["membership"]["id"]
        _, m2 = self.request("POST", "/v1/memberships", {"invite": inv1, "nickname": "Win用户"})
        tok2, m2_id = m2["token"], m2["membership"]["id"]

        # Platform validation and update
        self.assertEqual(self.request("PUT", "/v1/membership/platform", {"platform": "linux"}, tok1)[0], 400)
        self.assertEqual(self.request("PUT", "/v1/membership/platform", {"platform": "macos"}, tok1)[0], 200)
        self.assertEqual(self.request("PUT", "/v1/membership/platform", {"platform": "windows"}, tok2)[0], 200)

        today_str = srv.today().isoformat()
        # Kudos rules: cannot self-like, cannot like cross-group
        self.assertEqual(self.request("POST", "/v1/kudos", {"targetMemberId": m1_id, "day": today_str}, tok1)[0], 400)
        self.assertEqual(self.request("POST", "/v1/kudos", {"targetMemberId": m_other_id, "day": today_str}, tok1)[0], 404)

        # Idempotent kudos add + board reflection
        st, k1 = self.request("POST", "/v1/kudos", {"targetMemberId": m2_id, "day": today_str}, tok1)
        self.assertEqual(st, 200)
        self.assertTrue(k1["liked"])
        self.assertEqual(k1["count"], 1)
        st, k1_dup = self.request("POST", "/v1/kudos", {"targetMemberId": m2_id, "day": today_str}, tok1)
        self.assertEqual(st, 200)
        self.assertEqual(k1_dup["count"], 1)

        st, board1 = self.request("GET", f"/v1/board?day={today_str}", token=tok1)
        self.assertEqual(st, 200)
        row2 = next(r for r in board1 if r["id"] == m2_id)
        self.assertEqual(row2["platform"], "windows")
        self.assertEqual(row2["kudosToday"], 1)
        self.assertEqual(row2["kudosWeek"], 1)
        self.assertTrue(row2["likedByMe"])

        # Cancel kudos via query param
        st, del_k = self.request("DELETE", f"/v1/kudos?targetMemberId={m2_id}&day={today_str}", token=tok1)
        self.assertEqual(st, 200)
        self.assertFalse(del_k["liked"])
        self.assertEqual(del_k["count"], 0)

        # Re-like, then disable sharing on m2 -> clears platform and kudos
        self.request("POST", "/v1/kudos", {"targetMemberId": m2_id, "day": today_str}, tok1)
        self.assertEqual(self.request("PUT", "/v1/sharing", {"enabled": False}, tok2)[0], 200)
        self.assertEqual(self.request("PUT", "/v1/membership/platform", {"platform": "windows"}, tok2)[0], 409)
        self.assertEqual(self.request("POST", "/v1/kudos", {"targetMemberId": m2_id, "day": today_str}, tok1)[0], 409)

        # Clear platform explicitly on m1
        self.assertEqual(self.request("PUT", "/v1/membership/platform", {"platform": None}, tok1)[0], 200)
        _, board_after = self.request("GET", f"/v1/board?day={today_str}", token=tok1)
        row1 = next(r for r in board_after if r["id"] == m1_id)
        self.assertIsNone(row1["platform"])

        # Landing page adapts to Windows UA
        st, win_html = self.request(
            "GET", f"/join/{inv1}",
            headers={"Host": "rank.example.com", "X-Forwarded-Proto": "https",
                     "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"},
        )
        self.assertEqual(st, 200)
        self.assertIn("Windows", win_html)
        self.assertIn("检测到 Windows 设备", win_html)


if __name__ == "__main__":
    unittest.main()

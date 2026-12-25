"""HTTP integration fixtures use a disposable database and a Beijing calendar clock."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
import sqlite3
import unittest
from unittest.mock import patch
import test_server as fixture

srv = fixture.srv
PATH = "/v1/pair-games"
ENABLE = {"enabled": True, "consentVersion": 1}


class PairTests(unittest.TestCase):
    request = fixture.RankServerTests.request
    tearDown = fixture.RankServerTests.tearDown

    def setUp(self):
        self.n = 0
        clock = patch.object(srv, "today", lambda: self.day(self.n))
        clock.start()
        self.addCleanup(clock.stop)
        fixture.RankServerTests.setUp(self)
        _, a = self.request("POST", "/v1/groups", {"title": "Group", "nickname": "A"})
        _, b = self.request("POST", "/v1/memberships", {"invite": a["membership"]["invite"], "nickname": "B"})
        _, c = self.request("POST", "/v1/groups", {"title": "Other", "nickname": "C"})
        self.a, self.b, self.c = [m["token"] for m in (a, b, c)]
        self.x, self.y, self.z = [m["membership"]["id"] for m in (a, b, c)]
        self.accept = dict(expectedStartDay=str(self.day(2)), picks=["same", "different", "same"], consentVersion=1)
        self.invite = dict(self.accept, requestId="first", opponentId=self.y)
        for who in (self.a, self.b, self.c):
            self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled": True}, who)[0], 200)
            self.assertFalse(self.listing(who)["enabled"])
            self.assertEqual(self.request("PUT", PATH + "/preference", ENABLE, who)[0], 200)

    @staticmethod
    def day(n):
        return date(2026, 12, 29) + timedelta(days=n)

    def listing(self, who):
        status, reply = self.request("GET", PATH, token=who)
        self.assertEqual(status, 200, reply)
        return reply

    def create(self):
        code, reply = self.request("POST", PATH, self.invite, self.a)
        self.assertEqual(code, 200, reply)
        return PATH + "/" + reply["games"][0]["id"]

    def test_scope_and_consent(self):
        self.assertEqual(self.request("GET", PATH)[0], 401)
        for key, value in (("topKey", "A"), ("consentVersion", True), ("picks", ["same"]), ("picks", [{}, [], 1])):
            self.assertEqual(self.request("POST", PATH, {**self.invite, key: value}, self.a)[0], 400)
        self.assertEqual(self.request("POST", PATH, dict(self.invite, opponentId=self.z), self.a)[0], 404)
        path = self.create()
        self.assertEqual(self.listing(self.c)["games"], [])
        self.assertEqual(self.request("PUT", path + "/accept", self.accept, self.c)[0], 404)
        self.assertEqual(self.request("DELETE", path, token=self.c)[0], 404)
        self.assertEqual(self.request("PUT", path + "/accept", self.accept, self.a)[0], 403)
        self.assertEqual(self.listing(self.b)["games"][0]["picks"], [])
        for _ in range(2):
            self.assertEqual(self.request("DELETE", path, token=self.b)[0], 200)
        for rid in ("first", "new"):
            self.assertEqual(self.request("POST", PATH, dict(self.invite, requestId=rid), self.a)[0], 409)
        self.n = 1
        self.assertEqual(self.request("POST", PATH, self.invite, self.a)[0], 409)

    def test_concurrent_and_legacy_withdrawal(self):
        def create(reverse):
            payload = dict(self.invite, opponentId=self.x) if reverse else self.invite
            return self.request("POST", PATH, payload, self.b if reverse else self.a)[0]
        with ThreadPoolExecutor(max_workers=4) as pool:
            codes = list(pool.map(create, [True, False, True, False]))
        self.assertEqual(sorted(codes), [200, 200, 409, 409])
        self.assertEqual(len(self.listing(self.a)["games"]), 1)
        self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled": False}, self.b)[0], 200)
        self.assertEqual(self.listing(self.a)["games"], [])
        self.assertFalse(self.listing(self.b)["enabled"])
        with sqlite3.connect(self.db_path) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM pair_game_slots").fetchone()[0], 0)

    def test_settlement_backfill_and_expiry(self):
        path = self.create()
        reply = dict(self.accept, picks=["different"] * 3)
        for _ in range(2):
            self.assertEqual(self.request("PUT", path + "/accept", reply, self.b)[0], 200)
        def score(who, day, key):
            payload = {"scores": [dict(day=str(self.day(day)), topKey=key, keyCount=10, keyTotal=125,
                                       meters=0, leftClicks=1, rightClicks=0)]}
            self.assertEqual(self.request("PUT", "/v1/challenge-scores", payload, who)[0], 200)
        for self.n, status in ((1, "scheduled"), (2, "active"), (4, "active"), (5, "settling")):
            game = self.listing(self.b)["games"][0]
            self.assertEqual(game["status"], status)
            for key in ("score", "outcomes", "opponentPicks", "topKey", "requestId"):
                self.assertNotIn(key, game)
        for day in range(2, 5):
            score(self.a, day, "A")
        score(self.b, 2, "A")
        score(self.b, 3, "B")
        self.n = 6
        score(self.b, 4, "A")
        game = self.listing(self.a)["games"][0]
        self.assertEqual(game["outcomes"], ["same", "different", "unknown"])
        self.assertEqual((game["score"], game["opponentScore"], game["validDays"]), (2, 1, 2))
        self.n = 12
        self.assertEqual(self.listing(self.a)["games"][0], game)
        self.n = 13
        self.assertEqual(self.listing(self.a)["games"], [])

    def test_basic_opt_out_reenable_cannot_replay(self):
        self.create()
        for enabled in (False, True):
            self.assertEqual(self.request("PUT", "/v1/sharing", {"enabled": enabled}, self.b)[0], 200)
        self.assertFalse(self.listing(self.b)["eligible"])
        self.assertEqual(self.listing(self.a)["games"], [])
        self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled": True}, self.b)[0], 200)
        self.assertFalse(self.listing(self.b)["enabled"])
        self.assertEqual(self.request("PUT", PATH + "/preference", ENABLE, self.b)[0], 200)
        self.assertEqual(self.request("POST", PATH, self.invite, self.a)[0], 409)

    def test_unaccepted_invitation_expires_and_new_request_is_possible(self):
        path = self.create()
        self.n = 2
        self.assertEqual(self.listing(self.b)["games"], [])
        self.assertEqual(self.request("PUT", path + "/accept", self.accept, self.b)[0], 404)
        self.assertEqual(self.request("POST", PATH, self.invite, self.a)[0], 409)
        self.invite.update(requestId="later", expectedStartDay=str(self.day(4)))
        self.create()

    def test_only_pair_opt_out_and_old_service_member_cleanup(self):
        self.create()
        self.assertEqual(self.request("PUT", PATH + "/preference", dict(ENABLE,enabled=False), self.a)[0], 200)
        self.assertTrue(self.listing(self.a)["eligible"])
        self.assertEqual(self.listing(self.b)["games"], [])
        self.assertEqual(self.request("PUT", PATH + "/preference", ENABLE, self.a)[0], 200)
        self.invite["requestId"] = "second"
        self.create()
        self.assertEqual(self.request("DELETE", "/v1/members/" + self.y, token=self.a)[0], 200)
        self.assertEqual(self.request("GET", PATH, token=self.b)[0], 401)
        self.assertEqual(self.listing(self.a)["games"], [])
        self.assertEqual(self.request("DELETE", "/v1/membership", token=self.a)[0], 409)
        _, state = self.request("POST", "/v1/privacy/check", {}, self.a)
        op = {k: state[k] for k in ("serviceId", "groupId", "memberId", "roleVersion", "memberCount")}
        op.update(kind="dissolve", version=state["basicVersion"], requestId="1" * 32)
        self.assertEqual(self.request("PUT", "/v1/privacy", op, self.a)[0], 200)
        with sqlite3.connect(self.db_path) as db:
            self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
            self.assertEqual(db.execute("SELECT COUNT(*) FROM pair_game_prefs").fetchone()[0], 1)

    def test_no_result_with_zero_valid_days_and_deletion(self):
        path = self.create()
        self.assertEqual(self.request("PUT", path + "/accept", self.accept, self.b)[0], 200)
        self.n = 6
        game = self.listing(self.b)["games"][0]
        self.assertEqual(game["validDays"], 0)
        self.assertEqual(game["outcomes"], ["unknown"]*3)
        self.assertEqual(self.request("DELETE", path, token=self.a)[0], 200)
        self.assertEqual(self.listing(self.b)["games"], [])

    def test_landing_page_privacy_and_old_schema_reopen(self):
        status, page = self.request("GET", "/join/ABCDEF23", headers={"User-Agent":"iPhone"})
        self.assertEqual(status, 200)
        self.assertIn("no-referrer", page)
        self.assertIn("releases/latest", page)
        self.assertNotIn("releases/latest?", page)
        self.assertNotIn("Group A", page)
        path = self.create()
        with sqlite3.connect(self.db_path) as db:
            srv.ensure_schema(db)
            srv.ensure_schema(db)
        self.assertEqual(self.listing(self.a)["games"][0]["id"], path.split("/")[-1])

    def test_validity_boundaries_and_no_third_party_visibility(self):
        for count, total, valid in [(10,79,False),(10,80,True),(9,80,False),(10,125,True),(10,126,False)]:
            self.assertEqual(srv.eligible_key("A", count, total), valid)
        with sqlite3.connect(self.db_path) as db:
            invite = db.execute("SELECT invite FROM groups WHERE id=(SELECT group_id FROM members WHERE id=?)",
                                (self.x,)).fetchone()[0]
        _, other = self.request("POST", "/v1/memberships", {"invite": invite, "nickname": "Observer"})
        token = other["token"]
        self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled": True}, token)[0], 200)
        self.assertEqual(self.request("PUT", PATH + "/preference", ENABLE, token)[0], 200)
        self.assertEqual(self.request("POST", PATH, dict(self.invite,opponentId=self.x), self.a)[0], 400)
        path = self.create()
        self.assertEqual(self.listing(token)["games"], [])
        self.assertEqual(self.request("DELETE", path, token=token)[0], 404)
        self.assertEqual(self.request("PUT", path + "/accept", self.accept, token)[0], 404)

    def test_cancel_accept_race_does_not_resurrect_game(self):
        path = self.create()
        with ThreadPoolExecutor(max_workers=2) as pool:
            accept = pool.submit(self.request, "PUT", path + "/accept", self.accept, self.b)
            cancel = pool.submit(self.request, "DELETE", path, None, self.a)
            self.assertIn(accept.result()[0], (200,404))
            self.assertEqual(cancel.result()[0], 200)
        self.assertEqual(self.listing(self.b)["games"], [])
        self.assertEqual(self.request("PUT", path + "/accept", self.accept, self.b)[0], 404)

import unittest
import uuid
import test_server as fixture
from test_server import srv


class PrivacyTests(unittest.TestCase):
    request = fixture.RankServerTests.request
    tearDown = fixture.RankServerTests.tearDown

    def setUp(self):
        fixture.RankServerTests.setUp(self)
        _, self.a = self.request("POST", "/v1/groups", {"title": "Fixture", "nickname": "A"})
        _, self.b = self.request("POST", "/v1/memberships", {"nickname": "B", "invite": self.a["membership"]["invite"]})
        self.owner, self.member = self.a["token"], self.b["token"]
        self.day = str(srv.today())

    def check(self, token):
        status, reply = self.request("POST", "/v1/privacy/check", {}, token)
        self.assertEqual(status, 200)
        return reply

    def operation(self, remote, kind, **extra):
        op = {k: remote[k] for k in ("serviceId", "groupId", "memberId", "roleVersion", "memberCount")}
        scope = "challenge" if kind.endswith("Challenge") else "platform" if kind.endswith("Platform") else "basic"
        return dict(op, kind=kind, requestId=uuid.uuid4().hex, version=remote[scope+"Version"], **extra)

    def run_op(self, token, op, status=200):
        code, body = self.request("PUT", "/v1/privacy", op, token)
        self.assertEqual(code, status, body)
        if status == 200:
            self.assertEqual(body["operation"], op)
            self.assertIn(op["kind"], body["covered"])
        return body

    def upload(self, remote, status, scope="basic"):
        proof = {k: remote[k] for k in ("serviceId", "groupId", "memberId")}
        proof.update(scope=scope, version=remote[scope+"Version"])
        path, row = "/v1/scores", dict(day=self.day, presses=2, distance=10)
        if scope == "challenge":
            path = "/v1/challenge-scores"
            row = dict(day=self.day, keyCount=2, keyTotal=2, topKey="A", meters=0, leftClicks=0, rightClicks=0)
        self.assertEqual(self.request("PUT", path, dict(proof=proof, scores=[row]), self.member)[0], status)

    def test_pending_and_scope_generations(self):
        a = self.check(self.member)
        self.run_op(self.member, self.operation(a, "enablePlatform", platform="windows"))
        before = self.run_op(self.member, self.operation(a, "enableChallenge"))["remote"]
        self.upload(before, 200, "challenge")
        off = self.operation(before, "disableChallenge")
        platform = self.operation(before, "disablePlatform")
        self.assertTrue(self.run_op(self.member, platform)["remote"]["challengeSharing"])
        self.upload(before, 200, "challenge")
        reply = self.run_op(self.member, off)
        self.assertEqual(reply["covered"], ["disableChallenge"])
        self.assertEqual(self.run_op(self.member, off), reply)
        self.upload(before, 200)
        self.upload(before, 409, "challenge")
        current = self.run_op(self.member, self.operation(reply["remote"], "enableChallenge"))["remote"]
        self.run_op(self.member, off, 409)
        self.upload(before, 409, "challenge")
        self.upload(current, 200, "challenge")
        withdrawn = self.run_op(self.member, self.operation(current, "disable"))
        self.assertEqual(len(withdrawn["covered"]), 3)
        new = self.run_op(self.member, self.operation(withdrawn["remote"], "enable"))["remote"]
        self.upload(before, 409)
        self.upload(new, 200)
        self.assertEqual(self.request("PUT", "/v1/scores", {"scores": []}, self.member)[0], 409)
        self.run_op(self.member, self.operation(new, "resume"))

    def test_t48d_accepted_or_late_score_never_overwrites_or_replays(self):
        def send(remote, n, expected=200):
            proof = {k: remote[k] for k in ("serviceId", "groupId", "memberId")}
            proof.update(scope="basic", version=remote["basicVersion"])
            row = dict(day=self.day, presses=n, distance=n / 2)
            self.assertEqual(self.request("PUT", "/v1/scores", dict(proof=proof, scores=[row]), self.member)[0], expected)
        for accepted in (False, True):
            old = self.check(self.member)
            send(old, 100)
            if accepted:
                send(old, 105)
            op = self.operation(old, "resume")
            new = self.run_op(self.member, op)["remote"]
            send(old, 105, 409)
            send(new, 3)
            self.run_op(self.member, op)
            send(new, 3)
            send(new, 1)
            rows = self.request("GET", "/v1/board?day="+self.day, token=self.member)[1]
            row = next(r for r in rows if r["id"] == old["memberId"])
            self.assertEqual((row["presses"],row["distance"]), (108,54) if accepted else (103,51.5))
            removed = self.run_op(self.member, self.operation(new,"disable"))["remote"]
            self.run_op(self.member, self.operation(removed,"enable"))
            send(new, 3, 409)

    def test_t44_delayed_upload_and_repeated_receipts(self):
        current = self.check(self.member)
        self.upload(current, 200)
        op = self.operation(current,"disable")
        first = self.run_op(self.member,op)
        self.assertEqual(first,self.run_op(self.member,op))
        self.upload(current,409)
        rows = self.request("GET", "/v1/board?day="+self.day, token=self.member)[1]
        self.assertIsNone(next(r for r in rows if r["id"]==current["memberId"])["presses"])
        self.run_op(self.member,self.operation(first["remote"],"enable"))
        self.run_op(self.member, op, 409)
        self.upload(current,409)

    def test_t48d_unmergeable_keys_fail_closed(self):
        old = self.check(self.member)
        active = self.run_op(self.member, self.operation(old,"enableChallenge"))["remote"]
        self.upload(active,200,"challenge")
        self.run_op(self.member,self.operation(active,"resume"),409)
        self.assertEqual(self.check(self.member),active)


    def test_owner_change_lost_credential_and_role_reversal(self):
        self.assertEqual(self.request("DELETE", "/v1/membership", token=self.owner)[0], 409)
        self.assertEqual(self.request("GET", "/v1/members", token=self.owner)[0], 200)
        a, b = self.check(self.owner), self.check(self.member)
        leave = self.operation(b, "leave")
        self.run_op(self.owner, leave, 409)
        self.run_op(self.owner, self.operation(a, "leave"), 409)
        self.run_op(self.member, self.operation(b, "dissolve"), 403)
        self.run_op(self.owner, self.operation(a, "transfer", targetMemberId=b["memberId"]))
        self.run_op(self.member, leave, 409)
        _, code = self.request("POST", "/v1/membership/recovery", token=self.member)
        status, reply = self.request("POST", "/v1/membership/recover", {"recoveryCode":code["recoveryCode"]})
        self.assertEqual(status, 200)
        self.run_op(self.member, leave, 401)
        self.assertFalse(reply["sharing"])
        self.assertTrue(reply["privacy"]["sharing"])
        self.assertTrue(reply["privacy"]["owner"])
        self.member = reply["token"]
        self.run_op(self.member, leave, 409)
        self.run_op(self.member, self.operation(self.check(self.member), "transfer", targetMemberId=a["memberId"]))
        self.run_op(self.member, leave, 409)
        self.assertEqual(self.check(self.owner)["memberCount"], 2)

    def test_receipt_lookup_does_not_redo_removal(self):
        dissolve = self.operation(self.check(self.owner), "dissolve")
        op = self.operation(self.check(self.member), "leave")
        reply = self.run_op(self.member, op)
        self.assertEqual(self.request("POST", "/v1/privacy/receipt", op, self.member), (200, reply))
        self.assertEqual(self.request("POST", "/v1/privacy/receipt", op, self.owner)[0], 401)
        self.run_op(self.owner, dissolve, 409)
        self.run_op(self.owner, self.operation(self.check(self.owner), "dissolve"))
        self.assertEqual(self.request("GET", "/v1/members", token=self.owner)[0], 401)

    def test_wrong_binding_and_unsupported_fields(self):
        op = self.operation(self.check(self.member), "disable")
        for key in ("memberId", "serviceId", "groupId"):
            self.run_op(self.member, {**op, key: "wrong"}, 409)
        self.run_op(self.member, {**op, "application": "forbidden"}, 400)
        self.run_op(self.member, {**op, "version": True}, 400)
        self.assertTrue(self.check(self.member)["sharing"])
        self.assertEqual(self.request("PUT", "/v1/sharing", {"enabled": False}, self.member)[0], 409)

    def test_t28_scoped_rows_and_membership(self):
        from contextlib import closing
        import datetime
        remote = self.check(self.member)
        mid, gid, other = remote["memberId"], remote["groupId"], self.a["membership"]["id"]
        self.upload(remote, 200)
        self.run_op(self.member, self.operation(remote, "enablePlatform", platform="windows"))
        joined = self.run_op(self.member, self.operation(remote, "enableChallenge"))["remote"]
        self.upload(joined, 200, "challenge")
        self.assertEqual(self.request("PUT", "/v1/challenge-sharing", {"enabled":True}, self.owner)[0], 200)
        for who in (self.member, self.owner):
            self.assertEqual(self.request("PUT", "/v1/pair-games/preference", {"enabled":True,"consentVersion":1}, who)[0], 200)
        invite = dict(expectedStartDay=str(srv.today()+datetime.timedelta(days=2)), picks=["same"]*3,
                      consentVersion=1, requestId="pair", opponentId=mid)
        self.assertEqual(self.request("POST","/v1/pair-games",invite,self.owner)[0],200)
        with closing(self.server.connect()) as db, db:
            db.execute("INSERT INTO awards VALUES ('shared',?,'keys',?,?,'[]',0)", (gid,self.day,self.day))
            db.execute("INSERT OR REPLACE INTO personal_milestones VALUES (?,?,?)", (mid,self.day,self.day))
            db.execute("INSERT OR REPLACE INTO personal_tier_milestones VALUES (?,?,1000,?)", (mid,self.day,self.day))
            db.execute("INSERT INTO custom_challenges VALUES ('e',?,'r','everyone',NULL,?,?,'active',NULL)",(gid,self.day,self.day))
            db.execute("INSERT INTO custom_participants VALUES ('e',?,1,?)", (mid,self.day))
            db.executemany("INSERT INTO kudos VALUES (?,?,?,?)",[(gid,mid,other,self.day),(gid,other,mid,self.day)])
            db.execute("UPDATE members SET status='focus',status_day=? WHERE id=?", (self.day,mid))
        def check(basic,challenge,platform,member=True):
            with closing(self.server.connect()) as db:
                for table in ("challenge_scores","challenge_members","custom_participants",
                              "personal_milestones","personal_tier_milestones","pair_game_prefs"):
                    rows = db.execute("SELECT COUNT(*) FROM "+table+" WHERE member_id=?", (mid,)).fetchone()[0]
                    self.assertEqual(rows > 0, challenge, table)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM pair_games").fetchone()[0], int(challenge))
                self.assertEqual(db.execute("SELECT COUNT(*) FROM awards").fetchone()[0], 1)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM kudos").fetchone()[0], 2*int(basic))
                self.assertEqual(db.execute("SELECT COUNT(*) FROM scores").fetchone()[0], int(basic))
                row = db.execute("SELECT status,platform FROM members WHERE id=?", (mid,)).fetchone()
                self.assertEqual(bool(row), member)
                if row:
                    self.assertEqual(bool(row["platform"]), platform)
                    self.assertEqual(bool(row["status"]), basic)
        check(True, True, True)
        disabled = self.run_op(self.member, self.operation(joined, "disablePlatform"))["remote"]
        check(True, True, False)
        visible = self.run_op(self.member, self.operation(disabled, "enablePlatform",platform="macos"))["remote"]
        check(True, True, True)
        limited = self.run_op(self.member, self.operation(visible, "disableChallenge"))["remote"]
        check(True, False, True)
        stopped = self.run_op(self.member, self.operation(limited, "disable"))["remote"]
        check(False, False, False)
        self.run_op(self.member,self.operation(stopped,"leave"))
        check(False, False, False, False)

    def test_t41_transfer_then_leave_and_lost_dissolution_receipt(self):
        first,second = self.check(self.owner), self.check(self.member)
        self.run_op(self.owner,self.operation(first,"transfer",targetMemberId=second["memberId"]))
        self.run_op(self.owner,self.operation(self.check(self.owner),"leave"))
        self.assertEqual(self.check(self.member)["memberCount"],1)
        op = self.operation(self.check(self.member),"dissolve")
        result = self.run_op(self.member,op)
        self.assertEqual(self.request("POST","/v1/privacy/receipt",op,self.member),(200,result))
        self.assertEqual(self.request("POST","/v1/privacy/receipt",{**op,"kind":"leave"},self.member)[0],401)
        self.run_op(self.member,op,401)

    def test_t11_reject_unapproved_payload(self):
        current = self.check(self.member)
        proof={k:current[k] for k in ("serviceId","memberId","groupId")}
        proof.update(scope="basic",version=current["basicVersion"])
        row=dict(day=self.day,presses=1,distance=1)
        for key in ("app","applicationId","alias","path","category","keyFrequency","duration"):
            for payload in (dict(scores=[{**row,key:"fixture"}],proof=proof),
                            {"scores":[row],"proof":proof,key:"fixture"}):
                self.assertIn(self.request("PUT","/v1/scores",payload,self.member)[0],(400,409))
        rows=self.request("GET","/v1/board?day="+self.day,token=self.member)[1]
        self.assertIsNone(next(r for r in rows if r["id"]==current["memberId"])["presses"])

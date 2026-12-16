"""Opt-in isolated SQL Server integration. Cannot connect to Azure or an existing database."""
import base64
from contextlib import closing
from pathlib import Path
import os
import re
import secrets
import time
import unittest
from unittest.mock import patch
from uuid import uuid4

from AI import account_security as sec
from AI.web_accounts import authenticate, digest, run_action

ROOT = Path(__file__).resolve().parents[1]


@unittest.skipUnless(os.getenv("NVIP_LOCALDB_SECURITY_TEST") == "1", "Windows LocalDB opt-in")
class AccountLifecycle(unittest.TestCase):
    def test_authentication_verification_recovery_and_second_factor(self):
        import pyodbc
        from cryptography.fernet import Fernet
        dsn = (r"Driver={ODBC Driver 18 for SQL Server};Server=(localdb)\MSSQLLocalDB;"
               "Database=master;Trusted_Connection=yes;TrustServerCertificate=yes")
        name = "nvip_test_" + uuid4().hex
        with closing(pyodbc.connect(dsn, autocommit=True)) as admin:
            admin.execute(f"CREATE DATABASE [{name}]")
            try:
                with closing(pyodbc.connect(dsn.replace("Database=master", "Database="+name))) as db:
                    with db, closing(db.cursor()) as c:
                        c.execute("CREATE USER [ai-in-space] WITHOUT LOGIN")
                        for file in ("Database/Users.sql", "AI/sql/research_communication.sql",
                                     "AI/sql/workspace_accounts.sql", "AI/sql/account_management.sql",
                                     "AI/sql/account_security.sql", "AI/sql/account_security.sql"):
                            text = (ROOT / file).read_text(encoding="utf-8-sig").replace("N'NASA_DB'", "N'"+name+"'")
                            for batch in re.split(r"(?mi)^\s*GO\s*$", text):
                                if batch.strip():
                                    c.execute(batch)
                                    while c.nextset():
                                        pass
                        c.execute("EXECUTE AS USER = 'ai-in-space'")
                        with patch.dict(os.environ, NVIP_ACCOUNT_SECURITY="1",
                                        NVIP_FACTOR_KEY=Fernet.generate_key().decode(),
                                        NVIP_SMTP_HOST="localhost", NVIP_SMTP_FROM="test@example.org",
                                        NVIP_SMTP_USER="fixture", NVIP_SMTP_PASSWORD="fixture",
                                        NVIP_MAIL_KEY=secrets.token_hex(32)):
                            self.lifecycle(c)
                        c.execute("REVERT")
            finally:
                # Only the unique database created by this run, under the hard-coded local engine.
                admin.execute(f"ALTER DATABASE [{name}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE")
                admin.execute(f"DROP DATABASE [{name}]")

    def lifecycle(self, c):
        email = "fixture@example.org"
        body = dict(email=email, name="Test", password=secrets.token_hex(16), role="researcher")
        def login(**extra):
            return authenticate(c, {**body, **extra}, False)
        def token(result):
            self.assertEqual(result[0], 200)
            return digest(result[2].split(";")[0].split("=")[1])
        def issue(purpose, value):
            key = sec.token_hash(purpose, email+":"+value if purpose == "verify" else value)
            return c.execute("EXEC auth.IssueChallenge ?,?,?", email, purpose, key).fetchone().issued
        def code(secret, step):
            import hmac
            mac = hmac.digest(secret, step.to_bytes(8, "big"), "sha1")
            pos = mac[-1] & 15
            return f"{(int.from_bytes(mac[pos:pos+4],'big') & 0x7fffffff) % 1000000:06}"
        self.assertEqual(authenticate(c, body, True)[0], 202)
        self.assertIsNone(login()[2])
        self.assertIsNone(authenticate(c, body, False, browser=False)[2])
        verify = dict(email=email, code="12345678")
        def expire(purpose):
            c.execute("REVERT")
            c.execute("UPDATE auth.MailChallenges SET issued=DATEADD(minute,-20,SYSUTCDATETIME()) WHERE purpose=?", purpose)
            c.execute("EXECUTE AS USER = 'ai-in-space'")
        self.assertEqual(issue("verify", verify["code"]), 1)
        expire("verify")
        self.assertEqual(run_action(c, sec.MAIL[3], "POST", verify, None)[0], 400)
        self.assertEqual(issue("verify", verify["code"]), 1)
        for _ in range(5):
            self.assertEqual(run_action(c, sec.MAIL[3], "POST", dict(verify, code="00000000"), None)[0], 400)
        self.assertEqual(run_action(c, sec.MAIL[3], "POST", verify, None)[0], 400)
        expire("verify")
        self.assertEqual(issue("verify", verify["code"]), 1)
        self.assertEqual(issue("verify", "87654321"), 0)
        self.assertEqual(run_action(c, sec.MAIL[3], "POST", dict(verify, code="99999999"), None)[0], 400)
        self.assertEqual(run_action(c, sec.MAIL[3], "POST", verify, None)[0], 200)
        self.assertEqual(run_action(c, sec.MAIL[3], "POST", verify, None)[0], 400)
        first = token(login())
        existing = dict(body, email="existing@example.org", role="explorer")
        self.assertEqual(authenticate(c, existing, True)[0], 201)
        self.assertEqual(authenticate(c, existing, False)[0], 200)
        second = token(login())
        setup = run_action(c, sec.FACTOR[0], "POST", {}, second)[1]
        secret = base64.b32decode(setup["key"])
        step = int(time.time()) // 30
        clock = patch("AI.account_security.time.time", return_value=step * 30 + 10)
        clock.start()
        self.addCleanup(clock.stop)
        payload = dict(current_password=body["password"], setup=setup["setup"], code=code(secret, step-1))
        self.assertEqual(run_action(c, sec.FACTOR[1], "POST", payload, first)[0], 400)
        enabled = run_action(c, sec.FACTOR[1], "POST", payload, second)[1]
        self.assertTrue(enabled["enabled"])
        self.assertIsNone(run_action(c, "/api/web/auth/me", "GET", {}, first)[1]["user"])
        self.assertTrue(login()[1]["factor_required"])
        self.assertEqual(authenticate(c, body, False, browser=False)[0], 401)
        self.assertEqual(login(code=payload["code"])[0], 401)
        current = code(secret, step)
        active = token(login(code=current))
        self.assertEqual(login(code=current)[0], 401)
        value = secrets.token_urlsafe(32)
        self.assertEqual(issue("reset", value), 1)
        new = secrets.token_hex(16)
        reset = {"token": value, "new_password": new}
        expire("reset")
        self.assertEqual(run_action(c, sec.MAIL[1], "POST", reset, None)[0], 400)
        self.assertEqual(issue("reset", value), 1)
        self.assertEqual(run_action(c, sec.MAIL[1], "POST", reset, None)[0], 200)
        self.assertEqual(run_action(c, sec.MAIL[1], "POST", reset, None)[0], 400)
        self.assertIsNone(run_action(c, "/api/web/auth/me", "GET", {}, active)[1]["user"])
        self.assertEqual(login()[0], 401)
        body["password"] = new
        self.assertTrue(login()[1]["factor_required"])
        token(login(code=enabled["backup"]))
        self.assertIsNone(sec.state(c, email).factor)
        self.assertIsNone(sec.state(c, email).backup_hash)
        token(login())

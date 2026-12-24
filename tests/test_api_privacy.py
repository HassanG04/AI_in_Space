"""Release regressions for private data, user budgets and browser delivery."""
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from urllib.parse import urlsplit

from AI import security
from tests.test_role_access import application


class ReleaseAccessTests(TestCase):
    def setUp(self):
        self.port = urlsplit(self.enterContext(application())).port

    def call(self, path, method="GET", headers=None):
        conn = HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            conn.request(method, path, b"{}" if method == "POST" else None, headers or {})
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def test_anonymous_cannot_read_data_or_start_computation(self):
        for method, paths in {
            "GET": ("/api/catalog", "/api/catalog/snapshot", "/api/health", "/api/metrics",
                    "/api/science/summary", "/api/science/candidates", "/api/science/signals",
                    "/api/student/overview", "/api/research/knowledge", "/api/research/papers",
                    "/api/research/paper-sync", "/api/workspaces", "/api/future"),
            "POST": ("/api/classify/tabular", "/api/classify/image", "/api/priority",
                     "/api/student/simulate", "/api/student/chat", "/api/assistant/ask",
                     "/api/research/speak", "/api/research/ask", "/api/research/conversations",
                     "/api/v1/images/predict-change", "/api/web/auth/factor/start"),
        }.items():
            for path in paths:
                with self.subTest(path=path):
                    status, headers, _ = self.call(path, method, {"X-Role": "researcher"})
                    self.assertEqual(status, 401)
                    self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(self.call("/api/web/auth/me")[0], 200)
        self.assertEqual(self.call("/api/pilot/capabilities")[0], 200)
        self.assertIn(self.call("/api/internal/research/snapshot", "POST")[0], (401, 404))

    def test_revocation_outage_and_role_fail_closed(self):
        with patch("AI.app.verified_identity", side_effect=[("explorer", "test"), None, ("admin", "test"), RuntimeError()]):
            for expected in (200, 401, 401, 503):
                self.assertEqual(self.call("/api/catalog/snapshot?limit=1")[0], expected)

    def test_catalog_and_snapshot_share_user_budget_across_peers(self):
        with patch("AI.app.verified_identity", return_value=("explorer", "one")), \
                patch("AI.security.peer", side_effect=[str(i) for i in range(32)]), \
                patch("AI.security.monotonic", return_value=0):
            for _ in range(30):
                self.assertEqual(self.call("/api/catalog/snapshot?limit=1")[0], 200)
            status, headers, _ = self.call("/api/catalog")
            self.assertEqual((status, headers["Retry-After"]), (429, "2"))

    def test_size_cap_and_signed_in_science(self):
        with patch("AI.app.verified_identity", return_value=("explorer", "one")):
            with patch("AI.app.MANIFEST", {"payload": "x" * security.response_limit("/api/metrics")}):
                status, _, body = self.call("/api/metrics")
                self.assertEqual(status, 503)
                self.assertLess(len(body), 200)
            self.assertEqual(self.call("/api/health")[0], 200)
            self.assertEqual(self.call("/api/pilot/evidence", "POST")[0], 404)
            self.assertEqual(self.call("/api/catalog?q=" + "a" * 4100)[0], 414)

    def test_no_public_maps_or_internal_docs_and_limited_readiness(self):
        with TemporaryDirectory() as folder, patch("AI.app.FRONTEND", Path(folder)), \
                patch("AI.app.DEPLOYMENT_COMMIT", "a" * 40):
            root = Path(folder)
            (root / "index.html").write_text("placeholder")
            (root / "assets").mkdir()
            for filename in ("main.js.map", "main.MAP", "internal.md", "secrets.env", "main.js.map.gz"):
                (root / "assets" / filename).write_text("private")
                self.assertEqual(self.call("/assets/" + filename)[0], 404)
            for path in ("/docs", "/redoc", "/swagger", "/openapi.json"):
                self.assertEqual(self.call(path)[0], 404)
            status, headers, body = self.call("/ready", "HEAD")
            self.assertEqual((status, headers["X-NVIP-Release"], body), (503, "a" * 40, b""))

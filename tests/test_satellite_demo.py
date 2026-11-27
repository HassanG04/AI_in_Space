"""Same-origin demo integration tests for the satellite change route."""

import importlib.util
import json
from pathlib import Path
from threading import Thread
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from AI.app import DemoServer, STATIC, load_satellite_model
from src.nvip_imagery.change_upload import MAX_BYTES, ROUTE
from src.nvip_imagery.yolo_pairs import digest


def multipart(fields):
    boundary = "nvip-satellite-test"
    segments = []
    for name, filename, content in fields:
        segments.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; filename="{filename}"\r\n'
            'Content-Type: image/jpeg\r\n\r\n'.encode("ascii") + content + b"\r\n"
        )
    return b"".join(segments) + f"--{boundary}--\r\n".encode(), f"multipart/form-data; boundary={boundary}"


class SatelliteDemoTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.before = (STATIC / "examples/satellite-2018.jpg").read_bytes()
        cls.after = (STATIC / "examples/satellite-2019.jpg").read_bytes()
        cls.predictor = load_satellite_model() if importlib.util.find_spec("onnxruntime") else None
        cls.server = DemoServer(("127.0.0.1", 0), cls.predictor)
        cls.thread = Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.host = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=3)

    def request(self, path, body=None, ctype=None, status=200, headers=None):
        all_headers = dict(headers or {})
        if ctype:
            all_headers["Content-Type"] = ctype
        request = Request(self.host + path, data=body, headers=all_headers)
        try:
            with urlopen(request, timeout=10) as response:
                self.assertEqual(response.status, status)
                return response.read()
        except HTTPError as error:
            with error:
                self.assertEqual(error.code, status)
                return error.read()

    def test_same_origin_navigation_and_sample(self):
        self.assertIn(b'href="/satellite-change"', self.request("/"))
        self.assertIn(b"Compare images", self.request("/satellite-change"))
        self.assertEqual(self.request("/examples/satellite-2018.jpg"), self.before)
        self.assertEqual(self.request("/examples/satellite-2019.jpg"), self.after)
        health = json.loads(self.request("/api/health"))
        self.assertEqual(health["models"], ["tabular", "visual"])
        self.assertEqual(health["satellite_change"], self.predictor is not None)

    def test_onnx_artifact_matches_source(self):
        release = Path(__file__).resolve().parents[1] / "models/paired-land-cover-v1"
        meta = json.loads((release / "onnx-manifest.json").read_text(encoding="utf-8"))
        self.assertEqual(meta["source_sha256"], digest(release / "model.pt"))
        self.assertEqual(meta["sha256"], digest(release / "model.onnx"))

    def test_live_request_contract(self):
        body, ctype = multipart([("before", "before.jpg", self.before), ("after", "after.jpg", self.after)])
        if self.predictor is None:
            self.assertIn("unavailable", json.loads(self.request(ROUTE, body, ctype, 503))["error"])
            return
        result = json.loads(self.request(ROUTE, body, ctype))
        self.assertEqual(result["model_id"], "paired-land-cover-v1")
        self.assertEqual(result["source_dimensions"], [1024, 1024])
        self.assertEqual(len(result["changes"]), 4)
        self.assertEqual(len(result["description"]), 2)
        self.assertTrue(result["overlay_png"].startswith("data:image/png;base64,"))
        self.assertNotEqual(result["model_sha256"], result["runtime_artifact_sha256"])
        self.request(ROUTE, b"{}", "application/json", 415)
        self.request(ROUTE, b"", ctype, 413, {"Content-Length": str(MAX_BYTES + 1)})
        self.request(ROUTE, *multipart([("before", "before.jpg", self.before)]), status=400)

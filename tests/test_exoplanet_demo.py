import gzip
import hashlib
import json
from pathlib import Path
import sys
import unittest
import xml.etree.ElementTree as ET
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from AI.inference import Classifier, research_priority
from AI.transit import numeric_features, visual_features
from AI.app import DemoServer


class ExoplanetDemoTests(unittest.TestCase):
    def test_public_link_previews(self):
        with TemporaryDirectory() as directory, DemoServer(("127.0.0.1", 0)) as server:
            frontend = Path(directory)
            (frontend / "index.html").write_bytes((ROOT / "frontend/index.html").read_bytes())
            (frontend / "imagery").mkdir()
            image = "/imagery/nvip-saturn.jpg"
            card = (ROOT / "frontend/public" / image[1:]).read_bytes()
            (frontend / image[1:]).write_bytes(card)
            origin = f"http://127.0.0.1:{server.server_port}"
            public = "https://ai-in-space.azurewebsites.net"
            with patch("AI.app.FRONTEND", frontend):
                thread = Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01})
                thread.start()
                try:
                    for path in ("/", "/methodology", "/account"):
                        with urlopen(origin + path + "?query=private", timeout=5) as result:
                            html = result.read().decode()
                            self.assertIn(f'property="og:image" content="{public}{image}"', html)
                            self.assertNotIn("query=private", html)
                            if path == "/account":
                                self.assertNotIn('property="og:url"', html)
                                self.assertIsNone(result.headers.get("Link"))
                                self.assertEqual(result.headers["X-Robots-Tag"], "noindex")
                            else:
                                self.assertIn(f'property="og:url" content="{public}{path}"', html)
                                self.assertEqual(result.headers["Link"], f'<{public}{path}>; rel="canonical"')
                                self.assertIsNone(result.headers.get("X-Robots-Tag"))
                                title = ("NVIP | NASA Visual Intelligence Platform | AI in Space" if path == "/"
                                         else "AI in Space Research | Behind the Science at NVIP")
                                self.assertIn(f"<title>{title}</title>", html)
                                self.assertIn(f'property="og:title" content="{title}"', html)
                                self.assertIn(f'name="twitter:title" content="{title}"', html)
                                if path == "/":
                                    self.assertEqual(html.count('type="application/ld+json"'), 1)
                                    site = json.loads(html.split('id="nvip-site">', 1)[1].split("</script>", 1)[0])
                                    self.assertEqual(site, {"@context": "https://schema.org", "@type": "WebSite",
                                                           "name": "NASA Visual Intelligence Platform",
                                                           "alternateName": "NVIP", "url": public + "/"})
                                    self.assertIn('property="og:site_name" content="NASA Visual Intelligence Platform"', html)
                                else:
                                    self.assertIn('name="description" content="See how researchers use AI in space', html)
                    for path in ("/", "/methodology", image):
                        with urlopen(Request(origin + path, method="HEAD"), timeout=5) as result:
                            self.assertGreater(int(result.headers["Content-Length"]), 0)
                            self.assertEqual(result.read(), b"")
                    with urlopen(origin + image, timeout=5) as result:
                        self.assertEqual(result.headers.get_content_type(), "image/jpeg")
                        self.assertEqual(result.read(), card)
                finally:
                    server.shutdown()
                    thread.join()

    def test_frontend_and_api_share_one_origin(self):
        with TemporaryDirectory() as directory, DemoServer(("127.0.0.1", 0)) as server:
            frontend = Path(directory) / "dist"
            frontend.mkdir()
            (Path(directory) / "outside.mp3").write_bytes(b"private")
            index = b"<title>NVIP React</title>"
            (frontend / "index.html").write_bytes(index)
            icon = (ROOT / "frontend/public/favicon.png").read_bytes()
            (frontend / "favicon.png").write_bytes(icon)
            (frontend / "assets").mkdir()
            script = b"export {};" * 100
            asset = frontend / "assets" / "demo-123AbCd_.js"
            asset.write_bytes(script)
            asset.with_suffix(".js.gz").write_bytes(gzip.compress(script))
            music = frontend / "audio" / "music"
            music.mkdir(parents=True)
            (music / "track.ogg").write_bytes(b"OggS-test")
            effects = frontend / "audio" / "effects"
            effects.mkdir()
            click = (ROOT / "frontend/public/audio/effects/selection.mp3").read_bytes()
            (effects / "selection.mp3").write_bytes(click)
            narration = frontend / "audio" / "narration"
            narration.mkdir()
            clip = (ROOT / "frontend/public/audio/narration/starlight-1.mp3").read_bytes()
            (narration / "starlight-1.mp3").write_bytes(clip)
            (frontend / "audio" / "unlisted.mp3").write_bytes(clip)
            thread = Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01})
            with patch("AI.app.FRONTEND", frontend):
                thread.start()
                try:
                    origin = f"http://127.0.0.1:{server.server_port}"
                    for route in ("/", "/exoplanets/catalog", "/earth/change-detection",
                                  "/exoplanets/catalog/TOI-700.02?mission=TESS",
                                  "/exoplanets/catalog/K00001.01/?mission=Kepler"):
                        with urlopen(origin + route, timeout=5) as response:
                            self.assertEqual(response.read(), index)
                            self.assertEqual(response.headers["Cache-Control"], "no-store")
                    with urlopen(origin + "/favicon.png", timeout=5) as response:
                        self.assertEqual(response.headers.get_content_type(), "image/png")
                        self.assertEqual(response.read(), icon)
                    host = "https://ai-in-space.azurewebsites.net"
                    with urlopen(origin + "/robots.txt", timeout=5) as response:
                        self.assertEqual(response.headers.get_content_type(), "text/plain")
                        self.assertIn("Sitemap: " + host + "/sitemap.xml", response.read().decode())
                    with urlopen(origin + "/sitemap.xml", timeout=5) as response:
                        self.assertEqual(response.headers.get_content_type(), "application/xml")
                        self.assertEqual([loc.text for loc in ET.parse(response).iterfind(".//{*}loc")],
                                         [host + "/", host + "/methodology"])
                    for path in ("/", "/methodology", "/login", "/hub", "/account", "/unknown"):
                        with urlopen(origin + path, timeout=5) as response:
                            self.assertEqual(response.headers.get("X-Robots-Tag"),
                                             None if path in ("/", "/methodology") else "noindex")
                    script_url = origin + "/assets/" + asset.name
                    for accept, encoding in [("br, gzip", "gzip"), ("gzip;q=0, br", None), ("identity", None)]:
                        with urlopen(Request(script_url, headers={"Accept-Encoding": accept}), timeout=5) as response:
                            self.assertIn(response.headers.get_content_type(), {"text/javascript", "application/javascript"})
                            self.assertEqual(response.headers["Cache-Control"], "public, max-age=31536000, immutable")
                            self.assertEqual(response.headers["Vary"], "Accept-Encoding")
                            self.assertEqual(response.headers["Content-Encoding"], encoding)
                            received = response.read()
                            self.assertEqual(gzip.decompress(received) if encoding else received, script)
                    with urlopen(origin + "/audio/effects/selection.mp3", timeout=5) as response:
                        self.assertEqual(response.headers.get_content_type(), "audio/mpeg")
                        self.assertEqual(response.read(), click)
                    with urlopen(origin + "/audio/music/track.ogg", timeout=5) as response:
                        self.assertEqual(response.headers.get_content_type(), "audio/ogg")
                        self.assertEqual(response.read(), b"OggS-test")
                    with urlopen(origin + "/audio/narration/starlight-1.mp3", timeout=5) as response:
                        self.assertEqual(response.status, 200)
                        self.assertEqual(response.headers.get_content_type(), "audio/mpeg")
                        self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
                        self.assertEqual(response.read(), clip)
                    with patch("AI.app.verified_identity", return_value=("explorer", "test-user")), \
                            urlopen(origin + "/api/catalog?mission=TESS", timeout=5) as response:
                        rows = json.load(response)["results"]
                        self.assertTrue(rows)
                        self.assertTrue(all(row["mission"] == "TESS" for row in rows))
                    with self.assertRaises(HTTPError) as error:
                        urlopen(origin + "/api/unknown", timeout=5)
                    self.assertEqual(error.exception.code, 401)
                    error.exception.close()
                    for route in ( "/exoplanets/catalog/missing.js", "/audio/effects/missing.mp3", "/assets/missing.js", "/assets/" + asset.name + ".gz", "/audio/music/missing.ogg",
                                  "/audio/narration/missing.mp3", "/audio/unlisted.mp3",
                                  "/audio/narration/../../../outside.mp3"):
                        with self.assertRaises(HTTPError) as error:
                            urlopen(origin + route, timeout=5)
                        error.exception.close()
                        self.assertEqual(error.exception.code, 404)
                finally:
                    server.shutdown()
                    thread.join()

    def test_models_and_manifest(self):
        manifest = json.loads((ROOT / "AI/models/manifest.json").read_text())
        self.assertEqual(hashlib.sha256((ROOT/"AI/models/priority_policy.json").read_bytes()).hexdigest(),
                         manifest["priority_policy_sha256"])
        for name in ("tabular", "visual"):
            path = ROOT / f"AI/models/{name}.json"
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), manifest["models"][name]["sha256"])
            self.assertEqual(manifest["models"][name]["test"]["n"],
                             manifest["models"][name]["partitions"]["test"]["signals"])
        model = Classifier("tabular")
        prediction = model.predict(numeric_features("Kepler", 9.488, 2.9575, 615.8))
        self.assertIn(prediction["classification"], {"planet-like transit", "likely false positive"})
        self.assertTrue(np.isfinite(prediction["decision_score"]))

    def test_image_contract(self):
        with Image.open(ROOT / "AI/static/examples/planet.png") as image:
            prediction = Classifier("visual").predict(visual_features(image))
            self.assertTrue(np.isfinite(prediction["decision_score"]))
        with self.assertRaises(ValueError):
            visual_features(Image.new("L", (200, 200)))
        with self.assertRaises(ValueError):
            visual_features(Image.new("L", (96, 64), 255))

    def test_priority_and_invalid_data(self):
        self.assertEqual(research_priority("Kepler",1.2,1,600,11)["priority"], "high priority")
        incomplete = research_priority("TESS", None, 1, 600, 11)
        self.assertEqual(incomplete["priority"], "insufficient evidence")
        self.assertEqual(incomplete["missing_evidence"], ["small_radius"])
        self.assertAlmostEqual(sum(part["points"] for part in incomplete["reasons"]), incomplete["score"], places=1)
        self.assertIn("follow-up", incomplete["objective"])
        self.assertEqual(research_priority("TESS",12,100,80,16)["priority"], "low priority")
        with self.assertRaises(ValueError):
            numeric_features("TESS", -1, 2, 100)
        with self.assertRaises(ValueError):
            research_priority("TESS", 1, float("nan"), 600, 11)

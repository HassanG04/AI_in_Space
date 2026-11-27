import hashlib
import json
from pathlib import Path
import sys
import unittest

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from AI.inference import Classifier, research_priority
from AI.transit import numeric_features, visual_features


class ExoplanetDemoTests(unittest.TestCase):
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
        self.assertEqual(research_priority("TESS",None,1,600,11)["priority"], "insufficient evidence")
        self.assertEqual(research_priority("TESS",12,100,80,16)["priority"], "low priority")
        with self.assertRaises(ValueError):
            numeric_features("TESS", -1, 2, 100)
        with self.assertRaises(ValueError):
            research_priority("TESS", 1, float("nan"), 600, 11)

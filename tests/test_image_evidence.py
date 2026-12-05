"""Regression checks for the independent-image failures and evidence returned to the website."""

from pathlib import Path
import unittest
from unittest.mock import Mock

import numpy as np
from PIL import Image, ImageDraw

from AI.transit import screen_plot, numeric_features
from src.nvip_imagery.change_prediction import structural_change_map
from src.nvip_imagery.city_cover import analyze_urban_pair


class ImageEvidenceTests(unittest.TestCase):
    def test_positive_model_needs_a_central_dip(self):
        model = Mock()
        model.predict.side_effect = lambda _: {
            "classification": "planet-like transit",
            "decision_score": 1.0,
        }
        flat = Image.new("L", (96, 64), 255)
        ImageDraw.Draw(flat).line((0, 10, 95, 10), fill=0)
        self.assertEqual(screen_plot(model, flat)["classification"], "inconclusive")
        dip = flat.copy()
        ImageDraw.Draw(dip).rectangle((39, 0, 57, 63), fill=255)
        ImageDraw.Draw(dip).line([(38, 10), (44, 52), (52, 52), (58, 10)], fill=0)
        self.assertEqual(
            screen_plot(model, dip)["classification"], "planet-like transit"
        )

    def test_masked_color_difference_cannot_leak_into_neighbors(self):
        frames = np.full((2, 3, 32, 32), 65, np.uint8)
        frames[1, :, 13:17, 13:17] = 255
        valid = np.ones((32, 32), bool)
        valid[13:17, 13:17] = False
        self.assertFalse(structural_change_map(frames, valid, 32).any())

    def test_urban_direction_reverses_and_identical_dates_are_empty(self):
        path = Path(__file__).resolve().parents[1] / "AI/static/examples"
        with (
            Image.open(path / "satellite-2018.jpg") as a,
            Image.open(path / "satellite-2019.jpg") as b,
        ):
            first, second = a.convert("RGB"), b.convert("RGB")
        fwd = analyze_urban_pair(first, second)
        rev = analyze_urban_pair(second, first)
        self.assertEqual(
            (fwd["gain_pixels"], fwd["loss_pixels"]),
            (rev["loss_pixels"], rev["gain_pixels"]),
        )
        same = analyze_urban_pair(first, first)
        self.assertEqual(same["gain_pixels"] + same["loss_pixels"], 0)
        masked = analyze_urban_pair(first, second, Image.new("L", first.size, 0))
        self.assertEqual(masked["valid_pixels"], 0)

    def test_invalid_numeric_duration_cannot_receive_a_prediction(self):
        with self.assertRaisesRegex(ValueError, "shorter"):
            numeric_features("Kepler", 1, 24, 100)

"""Deterministic synthetic alignment controls on the 256-pixel analysis grid."""

import unittest
import importlib.util
import numpy as np


@unittest.skipUnless(importlib.util.find_spec("cv2"), "requires imagery registration")
class RegistrationTests(unittest.TestCase):
    def setUp(self):
        from src.nvip_imagery import registration

        self.reg = registration
        self.first = np.random.default_rng(20261205).integers(
            0, 255, (256, 256, 3), dtype=np.uint8
        )
        self.mask = np.ones((256, 256), bool)

    def test_two_pixel_shift_and_exposed_border(self):
        later = np.roll(self.first, 2, axis=1)
        aligned, support, info = self.reg.align(self.first, later, self.mask)
        self.assertIsNone(info["reason"])
        np.testing.assert_allclose(info["shift_px"], [2, 0], atol=0.15)
        self.assertLess(info["residual_px"], 0.25)
        self.assertFalse(support[:, -1].any())
        self.assertLess(
            np.abs(aligned[8:-8, 8:-8].astype(float) - self.first[8:-8, 8:-8]).mean(), 4
        )

    def test_subpixel_and_no_correspondence(self):
        later = self.reg.warp(self.first, -1.5, 1)
        _, _, info = self.reg.align(self.first, later, self.mask)
        self.assertIsNone(info["reason"])
        np.testing.assert_allclose(info["shift_px"], [1.5, -1], atol=0.5)
        _, usable, info = self.reg.align(self.first, np.zeros_like(later), self.mask)
        self.assertIsNotNone(info["reason"])
        self.assertFalse(usable.any())

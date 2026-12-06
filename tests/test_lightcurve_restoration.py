"""Offline contracts for acquisition, transit preservation and phase coverage."""
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import Mock

import numpy as np
import pandas as pd

from scripts.lightcurve_views import binned, clean, phase, views
from scripts.restore_lightcurve_archive import database, discover


class ArchiveTests(unittest.TestCase):
    def test_live_snapshot_does_not_block_verified_download(self):
        with tempfile.TemporaryDirectory() as folder:
            cache = Path(folder)
            writer = database(cache)
            reader = sqlite3.connect((cache/"manifest.sqlite").as_uri()+"?mode=ro",uri=True)
            try:
                reader.execute("BEGIN")
                self.assertEqual(reader.execute("SELECT COUNT(*) FROM target").fetchone()[0],0)
                writer.execute("PRAGMA busy_timeout=100")
                writer.execute("INSERT INTO target VALUES ('TESS',23)")
                writer.commit()
                self.assertEqual(reader.execute("SELECT COUNT(*) FROM target").fetchone()[0],0)
                reader.commit()
                self.assertEqual(reader.execute("SELECT COUNT(*) FROM target").fetchone()[0],1)
            finally:
                reader.close()
                writer.close()

    def test_sector_index_deduplicates_and_filters_targets(self):
        a = Mock()
        name = "tess2018206045859-s0001-0000000000000002-0120-s_lc.fits"
        a.get.return_value = (name + " " + name + " " + name.replace("0002-", "0003-")).encode()
        rows = discover(a, "TESS", 1, {2})
        self.assertEqual([(r[1], r[2], r[3]) for r in rows], [(2, 1, name)])

    def test_empty_inventory_distinct_from_bad_sector_response(self):
        a = Mock()
        a.get.return_value = b"<ListBucketResult/>"
        self.assertEqual(discover(a, "Kepler", 2, set()), [])
        with self.assertRaisesRegex(ValueError, "recognized SPOC"):
            discover(a, "TESS", 1, {2})


class ViewsTests(unittest.TestCase):
    def test_transit_depth_survives_drift_and_upper_outlier(self):
        t = np.arange(0, 40, .014)
        transits = np.abs(phase(t, 2.5, .3)) < .07
        f = (1 + .001*t) * (1 - .02*transits)
        f[25] *= 2
        q = np.zeros(len(t))
        q[26] = 1
        frame = pd.DataFrame(dict(time=t, flux=f, quality=q, segment=t>20))
        time, flux = clean(frame, [(2.5, .3, .14)])
        self.assertFalse(np.isin(t[[25,26]], time).any())
        inside = np.abs(phase(time, 2.5, .3)) < .07
        self.assertAlmostEqual(np.median(flux[~inside])-np.median(flux[inside]), .02, places=3)
        arrays = views(time, flux, 2.5, .3, .14)
        self.assertEqual(arrays["global"].shape, (2001,))
        self.assertEqual(arrays["local"].shape, (201,))
        self.assertTrue(arrays["odd_observed"].any())
        self.assertTrue(arrays["even_observed"].any())

    def test_interpolated_values_remain_identifiable(self):
        values, mask = binned(np.array([-.8,.8]), np.array([-.1,.1]), 1, 5)
        self.assertTrue(np.all(np.isfinite(values)))
        self.assertEqual(mask.tolist(), [True,False,False,False,True])
        self.assertAlmostEqual(values[2], 0)
        with self.assertRaisesRegex(ValueError, "coverage"):
            views(np.arange(20.), np.zeros(20), 1, 0, .1)

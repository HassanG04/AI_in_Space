"""Guards against admitting validation stars or fitting scalers on quarantined candidates."""
import tempfile
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

try:
    import pandas as pd
    import sklearn
    import astropy
except ImportError:
    pd=None

@unittest.skipUnless(pd is not None,"Optional astronomical and ML data dependencies")
class CohortSafety(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scripts=str(Path(__file__).resolve().parents[1]/"scripts")
        sys.path.insert(0,cls.scripts)

    @classmethod
    def tearDownClass(cls):
        sys.path.remove(cls.scripts)

    def test_queue_rejects_new_validation_positive(self):
        from restore_lightcurve_archive import training_candidates
        rows=pd.DataFrame({"mission":["TESS","TESS"],"label":["planet","planet"],"star_id":[1,2],"split_group":["a","b"]})
        with tempfile.TemporaryDirectory() as directory, patch("lightcurve_views.partitions",return_value={"a":"train","b":"validation"}):
            path=Path(directory)/"queue.csv"
            path.write_text("mission,star_id\nTESS,1\n")
            self.assertEqual(training_candidates(rows,path),{("TESS",1)})
            path.write_text("mission,star_id\nTESS,2\n")
            with self.assertRaises(ValueError):
                training_candidates(rows,path)

    def test_scaler_excludes_cross_catalogue_and_unresolved(self):
        from report_lightcurve_cohort import training_scalers, SCALARS
        rows=pd.DataFrame({"split":["train","train","train","test"],"label":["planet","planet","to_score","planet"],
                           "physical_group":["a","b","c","d"],"split_conflict":[False,True,False,False]})
        for c in SCALARS: rows[c]=[2.,200.,300.,400.]
        result=training_scalers(rows)
        self.assertEqual(result["training_signals"],1)
        self.assertEqual(result["scalars"][SCALARS[0]],dict(median=2.,iqr=1.,train_observations=1))

    def test_existing_star_identity_must_agree_with_the_frozen_mapping(self):
        from lightcurve_identity import attach_identity
        rows = pd.DataFrame({"signal_id": ["A", "B"]})
        mapping = pd.DataFrame({"signal_id": ["B", "A"], "physical_group": ["star-2", "star-1"],
                                "split_conflict": [True, False]})
        enriched = attach_identity(rows, mapping)
        self.assertEqual(enriched.physical_group.tolist(), ["star-1", "star-2"])
        self.assertTrue(attach_identity(enriched, mapping).equals(enriched))
        changed = enriched.copy()
        changed.loc[changed.signal_id.eq("B"), "split_conflict"] = False
        with self.assertRaisesRegex(ValueError, "differs"):
            attach_identity(changed, mapping)
        with self.assertRaisesRegex(ValueError, "Missing"):
            attach_identity(rows, mapping.iloc[:1])

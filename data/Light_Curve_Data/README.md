# Kepler and TESS light-curve samples

Delivered by Zeina's branch: 200 Kepler Parquet files, 255,210,821 bytes, plus
three catalog tables and three metadata/label tables. The 20 November integration
also includes six TESS Parquet files: 983,509 rows and 16,450,790 bytes.

- `kepler/Kepler_<KIC>.parquet`: extracted time, flux, flux error, quality and quarter.
- `tess/TESS_<TIC>.parquet`: extracted time, flux, flux error, quality and sector.
- `catalogs/{koi,tce,toi}.parquet`: retrieved source catalog representations.
- `metadata/koi_signals.parquet`: signal-level labels, keyed by KOI and KIC.
- `metadata/labels.parquet`: mission/catalog label rows; star IDs can repeat.
- `metadata/lightcurves_raw_manifest.parquet`: 200-star coverage and ambiguity flags.

The [source investigation](../../docs/research/zeina-emad/kepler-tess-lightcurves.md)
documents BKJD/TDB, PDCSAP electrons/second and Lightkurve's default quality mask.
These are extracted representations, with some flagged cadences already removed;
original MAST FITS headers/checksums are not supplied. All six TESS files decoded
and matched mission-specific IDs in the label table; no duplicate sector/time
rows were found. Their 103,538 missing flux/error rows are preserved, not imputed.
TESS units, original headers and source lineage still need acceptance.
See the [integration review](../../docs/research/team-integration-2026-11-20.md)
and its asset checksums. The existing 200-star coverage manifest covers Kepler only.

Run `notebooks/lightExtract.ipynb` from the repository root only when deliberately collecting
more data; it makes live requests and retries failed cache downloads. Verification
does not execute the notebook or make network calls.

KIC 3832474, 5897826 and 10662202 have mixed signal labels. Do not train against a
single star-level label for them. Kepler candidates counted as positives differ
from the TESS PC exclusion convention; resolve that policy before modelling.
Join-key review, source acknowledgements, TESS metadata and leakage-safe evaluation
remain pending. There is no trained candidate-confidence model in this dataset.

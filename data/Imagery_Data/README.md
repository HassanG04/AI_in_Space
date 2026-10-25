# Imagery sample

`raw/hg-01/` contains the original three 1200 × 900 NASA GIBS Terra/MODIS browse
images for the Nile Delta, dated 1 June, 15 June and 1 July 2024, plus original
service responses, source manifest, safe response headers and retrieval ledger.
The copied image bytes were verified against the manifest before inclusion.

These are rendered browse images. Exact acquisition times and calibrated physical
reflectance are unavailable. July contains cloud/black-edge artifacts; differences
are exploratory and do not demonstrate physical change.

```text
python scripts/download_hassan_imagery.py
python scripts/validate_hassan_pairs.py
python scripts/serve_hassan_imagery.py --port 8000
```

The downloader verifies its existing cache. The validator generates review pages
and exploratory maps in ignored `output/hassan-imagery/review/`. The local annotation
database is in ignored `data/Imagery_Data/local/`. No personal annotation database
is published. See [source notes](../../research/hassan-gebril/imagery-source.md)
and [remaining scientific work](../../research/hassan-gebril/progress-2026-10-23.md).

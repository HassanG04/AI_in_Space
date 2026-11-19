# Project data

All shared dataset files live under `data/`, grouped by their purpose. Source
research stays in `research/`, executable code stays in `scripts/` and `src/`,
and generated viewer pages stay in ignored `output/`.

| Folder | Contents | Main consumers |
|---|---|---|
| [AI_Data](AI_Data/README.md) | 23 original NASA/W3C references, 711 knowledge records, student material and simulator assumptions | Shahd, F9–F13 |
| [Exoplanet_Data](Exoplanet_Data/README.md) | Catalog CSV snapshots, supplied archive and historical profiling outputs | Fares Ahmed and Fares Hesham, F1/F2/F6/F8 |
| [Light_Curve_Data](Light_Curve_Data/README.md) | 200 extracted Kepler time series, catalogs, signal labels and coverage manifest | Zeina, F7 |
| [Imagery_Data](Imagery_Data/README.md) | Original browse sample plus reproducible Landsat-SCD, calibrated Delta and DynamicEarthNet catalogues; bulk imagery stays local | Hassan, F3–F5 |
| [General_Data](General_Data/README.md) | Supplied space-weather and near-Earth-object CSVs | Fares Hesham, F1/F2 |
| [references](references/) | Original supplied data-links document | All owners |

## Verify before processing

From the repository root, using Python 3.12:

```text
python -m pip install -r requirements-data.txt -r requirements-imagery.txt
python scripts/validate_project_data.py
python scripts/validate_shahd_ai_data.py --data data/AI_Data
python scripts/validate_hassan_pairs.py
```

[registry.json](registry.json) inventories the delivered evidence, its SHA-256,
byte size, previous path and source-branch revisions. Moving these files preserved
their committed bytes; the imagery cache was checked against its original manifest.
Hashes establish snapshot integrity, not scientific validity. Historic project
passages and generated profile reports retain their original source revision and
run context. Use this index for current paths.

## Processing rules and next work

1. Review source terms, units, identifiers, quality flags and missing metadata.
   See the [branch collection audit](../research/team-data-audit-2026-10-25.md).
2. Preserve originals. Put derived outputs in a separate `processed/` directory
   within the relevant domain, with parent hashes and transformation versions.
3. Agree the shared source registry and candidate/star joins. Exclude or explicitly
   resolve mixed-label stars before model splits; candidates are not confirmed planets.
4. Build deterministic preparation, profiles and validation before training or
   connecting assistant/UI consumers. No model performance or shared application
   completion follows from the presence of data.

New large downloads, embeddings, private workspaces, local databases and generated
products stay ignored until reviewed. The current bounded sample is intentionally
shared; do not force-add future bulk data. No credentials or assistant handoff
prompts belong in these folders.

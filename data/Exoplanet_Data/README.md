# Exoplanet catalogs

- `Cleaned/Kepler/` and `Cleaned/Tess/`: Fares Ahmed's exploratory cleaned
  tables (7,397 and 6,893 rows), metadata and dropped-column exports. The
  notebooks `notebooks/exoplanet/Kepler.ipynb` and `notebooks/exoplanet/Tess.ipynb` describe their transformations.
  Missing uncertainties were filled with zero; TESS also discards lower-error
  and limit/symmetry fields. These outputs are not accepted scientific/model
  inputs until those choices are reviewed. Original catalog snapshots remain
  intact. See the [integration review](../../docs/research/team-integration-2026-11-20.md).
- `catalogs/Kepler.csv` and `catalogs/Tess.csv`: the supplied catalog snapshots
  profiled by Fares Ahmed. Use `python scripts/profiling/profile_koi.py` / `python scripts/profiling/profile_toi.py`
  from the repository root; default profile output is `profiles/` in this folder.
- `catalogs/objects_of_interest/`: original supplied Kepler/TESS object-of-interest CSVs.
- `catalogs/confirmed_planets/K2_Planets.csv`: original supplied K2 table.
- `supplied_fares_hesham/`: the separate Kepler/TESS exports and `Planets.rar`
  previously under `Fares Hesham/`. They have different bytes from the primary
  snapshots and have deliberately not been deduplicated or replaced. The archive
  remains unexpanded and unverified as a science source.
- `profiles/`: historical reports and missingness tables. Their embedded input
  paths describe the original run; the files now live here.

Read [candidate-catalog.md](../../docs/candidate-catalog.md) for known schema/label
limitations and pending source review. Original download timestamps and exact
provenance remain unknown where the supplied files do not record them.
The repository inventory records existing snapshot hashes, not invented retrieval dates.

Before preparing combined tables, check units and versions, retain mission-specific
signal/star IDs and distinguish disposition, model confidence and research priority.

# Exoplanet catalogs

- `Cleaned/Kepler/` and `Cleaned/Tess/`: Fares Ahmed's exploratory cleaned
  tables (7,397 and 6,893 rows), metadata and dropped-column exports. The
  notebooks `notebooks/exoplanet/Kepler.ipynb` and `notebooks/exoplanet/Tess.ipynb` describe their transformations.
  Missing uncertainties were filled with zero; TESS also discards lower-error
  and limit/symmetry fields. These outputs are not accepted scientific/model
  inputs until those choices are reviewed. Original catalog snapshots remain
  intact. See the [integration review](../../docs/research/team-integration-2026-11-20.md).
- `Cleaned/Planets/`: Fares Hesham's cleaned exoplanet table
  (`Planets_Cleaned.csv`, 6,425 rows × 38 columns), retaining 35 core
  planetary, stellar, systemic, and observational columns from the full
  703-column `Planets.csv` catalog alongside 3 binary missingness flags
  (`pl_orbeccen_is_null`, `st_met_is_null`, `st_age_is_null`) generated
  during physics-based imputation. Original catalog snapshots remain intact.
- `catalogs/Kepler.csv` and `catalogs/Tess.csv`: the supplied catalog snapshots
  profiled by Fares Ahmed. Use `python scripts/profiling/profile_koi.py` / `python scripts/profiling/profile_toi.py`
  from the repository root; default profile output is `profiles/` in this folder.
- `catalogs/Planets.rar`: compressed archive containing the raw NASA Exoplanet
  Archive `Planets.csv` snapshot (6,445 rows × 703 columns) used to build
  `Cleaned/Planets/Planets_Cleaned.csv`.
- `catalogs/DONKI.csv`: raw NASA DONKI solar flare event catalog snapshot
  (10 rows × 15 columns).
- `catalogs/NeoWs.csv`: raw NASA NeoWs near-Earth object feed snapshot
  (10 rows × 3 columns).
- `catalogs/objects_of_interest/`: original supplied Kepler/TESS object-of-interest CSVs.
- `catalogs/confirmed_planets/K2_Planets.csv`: original supplied K2 table.

- `profiles/`: historical reports and missingness tables. Their embedded input
  paths describe the original run; the files now live here.

Read [candidate-catalog.md](../../docs/candidate-catalog.md) for known schema/label
limitations and pending source review. Original download timestamps and exact
provenance remain unknown where the supplied files do not record them.
The repository inventory records existing snapshot hashes, not invented retrieval dates.

Before preparing combined tables, check units and versions, retain mission-specific
signal/star IDs and distinguish disposition, model confidence and research priority.

**Branch inventory update — 20 November 2026:** the archive moved from
`supplied_fares_hesham/Planets.rar` to `catalogs/Planets.rar` with identical
bytes. The two removed supplied Kepler/TESS variants remain recorded under
`retired_assets` in `data/registry.json`, including recoverable Git paths and
checksums. They were not declared equivalent to the canonical catalogues.

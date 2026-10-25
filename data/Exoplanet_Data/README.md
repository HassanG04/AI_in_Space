# Exoplanet catalogs

- `catalogs/Kepler.csv` and `catalogs/Tess.csv`: the supplied catalog snapshots
  profiled by Fares Ahmed. Use `python profile_koi.py` / `python profile_toi.py`
  from the repository root; default profile output is `profiles/` in this folder.
- `catalogs/objects_of_interest/`: original supplied Kepler/TESS object-of-interest CSVs.
- `catalogs/confirmed_planets/K2_Planets.csv`: original supplied K2 table.
- `supplied_fares_hesham/`: the separate Kepler/TESS exports and `Planets.rar`
  previously under `Fares Hesham/`. They have different bytes from the primary
  snapshots and have deliberately not been deduplicated or replaced. The archive
  remains unexpanded and unverified as a science source.
- `profiles/`: historical reports and missingness tables. Their embedded input
  paths describe the original run; the files now live here.

Read [candidate-catalog.md](../../candidate-catalog.md) for known schema/label
limitations and pending source review. Original download timestamps and exact
provenance remain unknown where the supplied files do not record them.
The repository inventory records existing snapshot hashes, not invented retrieval dates.

Before preparing combined tables, check units and versions, retain mission-specific
signal/star IDs and distinguish disposition, model confidence and research priority.

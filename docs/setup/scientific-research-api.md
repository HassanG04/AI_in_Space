# Scientific data and research APIs

## Where the CSVs relate

The cleaned [Kepler](../../data/Exoplanet_Data/Cleaned/Kepler/Kepler_cleaned.csv) and [TESS](../../data/Exoplanet_Data/Cleaned/Tess/Tess_cleaned.csv) files describe candidates from different missions. A KIC or TIC identifies the observed star. A KOI or TOI identifies a particular candidate around that star. A host can have several signals with different dispositions.

| Source key | Referenced key in NASA_DB | Meaning |
| --- | --- | --- |
| `kepler_metadata.kepname`, `Light_Curve_Signals.kepoi_name` | `Kepler.kepoi_name` | Kepler candidate |
| `tess_metadata.toi`, `Light_Curve_Signals.toi` | `Tess.toi` | TESS candidate. The public display identifier is `toidisplay`, e.g. `TOI-700.02`. |
| `Light_Curve_Processing.signal_id` | `Light_Curve_Signals.signal_id` | Processing measurements for a particular signal |
| `Kepler.kepler_name` | `Planets.pl_name` | Named planet, where recorded |
| `Planets.hostid`, `Tess.hostid` | `Stars.starid` | Internal host record, where available |

Kepler `kepid` is a KIC number. TESS `tid` is a TIC number. Keep the mission alongside each value. Both host IDs and candidate IDs are strings at the API boundary. Null candidate links are retained. Science endpoints expose processing metadata; the underlying brightness time series requires a separately identified observation product.

Apply the [analytical views](../../AI/sql/scientific_views.sql) to NASA_DB in one transaction, splitting batches at `GO`. The application uses managed identity with SELECT on the three views. The [TESS CSV loader](../../scripts/sync_tess_science.py) inserts absent candidates and metadata. It sets a missing TESS signal link only when the source TOI and TIC both match. It resolves host-table references only for unique hostname matches.

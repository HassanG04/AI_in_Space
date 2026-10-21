# HG-01 — Imagery source investigation

**Status: NOT TESTED — preparation only**

**Owner / branch:** Hassan Gebril / `hassan-gebril`

**Features:** F3, F4, F5; [owner plan](../../Hassan.md)

**Prepared:** 21 October 2026; no source acceptance or scientific result claimed.

## First objective

Retrieve three small, real records, including two dates covering the same area.
Preserve their metadata and prove comparison suitability before building H3–H5.
Use [HG-01's acceptance criteria](../../docs/issues/HG-01-imagery-sources.md) and
the [full evidence template](../../docs/templates/source-investigation.md).

## Initial candidate and decision boundary

Start by assessing NASA Global Imagery Browse Services (GIBS). Its
[official access guide](https://nasa-gibs.github.io/gibs-api-docs/access-basics/)
documents public WMTS/WMS services, projection-specific grids and dated imagery.
This makes it a candidate for a small visual-comparison prototype. GIBS serves
visualizations; a displayed date is not automatically a precise acquisition time,
and a common tile grid does not establish scientifically comparable observations.

**Pending decision:** use GIBS only if product metadata can substantiate the
required footprint, time semantics and limitations. Otherwise investigate the
underlying science archive. Do not accept rendered RGB tiles as calibrated
measurements or use them to claim physical change. No exact record IDs, dates,
retrieval endpoints or access terms have yet been validated for this task.

## Bounded first session

1. Inspect the selected service's capabilities and one product's documentation.
   Choose one layer/instrument, declared projection and grid. Record product
   version and citation/access terms before asset retrieval.
2. Choose a small area and two supported historical dates; add a third record
   for a different date or quality condition. Derive bounds from metadata.
3. Use at most 20 total HTTP requests and 50 MiB total response bodies, including
   metadata. Limit each response to 10 MiB, each request to 30 seconds, concurrency
   to one, and retries to two within the total request limit. Stop if a limit is
   reached; do not expand coverage automatically. These are proposed work limits,
   not measured source costs.
4. Write original bytes and response metadata to ignored
   `data/raw/imagery/hg-01/`. Store request parameters and UTC retrieval time;
   exclude credentials, cookies and signed URL secrets. Commit only a small
   manifest, dictionary, retrieval code and this report.
5. Decode each image, compute SHA-256, inspect blank/cloud/no-data areas, and
   verify content type, dimensions and metadata. Preserve originals unchanged.
6. Evaluate pair compatibility and record a scoped accept/reject decision. Ask
   Fares Hesham to review shared metadata and Shahd to review consumer warnings.

## Manifest fields to populate from evidence

Follow the proposed [shared source asset contract](../../pipeline.md). These
notes do not change that contract; retain provider-specific fields in
`source_metadata_json` and unknown values explicitly as null/unknown.

| Evidence | Required content |
|---|---|
| Identity | `asset_id`, `source_id`, `source_record_id`, product/version, mission/instrument |
| Time | Observation value and original time system/precision; retrieval time separately |
| Spatial | Target, footprint/bounds with CRS, grid, resolution and pixel dimensions |
| Provenance | Source URL, exact request/filter parameters, original metadata path, terms |
| Bytes | Format/content type, byte size, SHA-256, local raw path, HTTP outcome |
| Pair | Two parent asset IDs, overlap evidence, alignment/processing compatibility, caveats |

## Evidence and tests still outstanding

- [ ] Three real records retrieved, decoded and checksummed; actual IDs recorded.
- [ ] Two distinct observation dates and common-area evidence established.
- [ ] Processing, registration, clouds, illumination and resolution assessed.
- [ ] Data dictionary filled from actual source metadata; unknowns identified.
- [ ] Missing/unsupported date and unavailable-record behavior observed.
- [ ] Corrupt bytes, wrong content type, size cap and missing fields tested locally
  with clearly labeled synthetic fixtures; originals remain unchanged.
- [ ] Incompatible pair rejected with a recorded reason.
- [ ] Reproducible bounded retrieval command and measured cost recorded.
- [ ] Suitability decision reviewed; scope limits visible to downstream users.

**Observed results:** official documentation read; no imagery download, decoding,
pair validation, scientific test or source acceptance has occurred. Repository
CI checks documentation and maintenance tooling only. The proposed 22 October
source gate remains pending evidence.

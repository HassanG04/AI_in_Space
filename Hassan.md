# Hassan Gebril — Imagery, Comparison, Change Detection and Annotations

**Owner:** Hassan Mohammed Mohammed Gebril  
**Branch:** `hassan-gebril`  
**Features:** F3 — Visual Intelligence Explorer & Image Comparison; F4 — AI Change Detection; F5 — Image Annotations  
**Status:** Local prototype implemented in part; independent audit found correctness, persistence, integration and validation gaps. H3–H6 are not complete.

**Source gate:** 22 October 2026 (proposed; acceptance pending).

This owner plan was reconstructed on 15 October 2026 from the original
[features 3–5](docs/references/Nasa%20Features.md), the
[proposal](docs/references/NASA%20Visual%20Intelligence%20Platform%20Proposal.pdf)
(pp. 3, 5–7, 10–11), and [pipeline.md](pipeline.md). It does not replace an
approved issue or claim that proposed infrastructure already exists.

## Current progress — 22 October 2026

Work on `hassan-gebril` under [HG-01](docs/issues/HG-01-imagery-sources.md).
The [independent progress report](research/hassan-gebril/progress-2026-10-22.md)
records verified achievements, reproduced defects, test limitations and the next
acceptance steps. It supersedes the earlier local “Complete & Verified” claims.

Three NASA Terra/MODIS browse images of the Nile Delta, dated 1 June, 15 June and
1 July 2024, have been retrieved and their original checksums verified locally.
The local implementation includes a comparison viewer, numerical exploratory
difference baseline, annotation schema and SQLite storage adapter. These support
prototype development; they do not establish calibrated physical change,
integrated persistence or shared-system acceptance.

**Verification:** 96 non-browser tests passed locally. The full-suite attempt failed
in browser setup before its five browser tests ran. Independent probes reproduced
annotation validation, stale-write, deletion and difference-region defects.
Interactive browser acceptance, calibrated-data evaluation and actual consumer
integration remain pending.

**Publication scope:** this update publishes the progress documentation. Prototype
source, new imagery reports, generated outputs, raw images, databases and local
audit tooling remain unpublished. Implementation paths referenced in the progress
report describe the local snapshot, not a runnable application in this branch.

From a clean checkout, fetch origin and merge `origin/hassan-gebril` with
`--ff-only` to pick up automatic synchronization. If local work has diverged,
inspect it and merge normally; do not reset or force-push it away.
Run `python scripts/validate_docs.py` and
`python -m unittest discover -s tests -v` for the checks present in that checkout.

## Mission and dependencies

Deliver a traceable image journey: select real observations of the same area or
target at different capture times, establish compatibility, compare them,
highlight possible changes, and save annotations without modifying source bytes.
Fares Hesham supplies shared metadata/profile conventions; Shahd consumes image,
comparison and annotation outputs in the accessible workspace and assistant.

## H1 — Source feasibility and bounded retrieval

Select an official NASA image source and test at least three representative
records, including a pair of the same footprint or astronomical target at
different observation times. A landing page or two visually similar images is
not proof of a usable pair.

Record source IDs, working URLs, capture and retrieval times, mission, instrument,
target/footprint, CRS where relevant, processing level, format, dimensions, byte
size, checksum, access terms and original metadata. Mark unavailable values as
unknown. Test failed access, corrupt downloads and missing fields. Bound requests
and storage before downloading. Preserve source headers and immutable originals.

Output: `research/hassan-gebril/imagery-source.md`, based on the
[source investigation template](docs/templates/source-investigation.md), with
retrieval instructions, a data dictionary and explicit suitability decision.

## H2 — Metadata, quality and pair validation

Map verified records to the shared source asset schema without silently renaming
fields. Validate body/target, spatial overlap, capture dates, projection,
resolution, processing compatibility and registration feasibility. Document
illumination, clouds, seasons and instrument differences as possible confounders.
Reject incompatible pairs with reasons; preserve every transformation and parent
asset ID. Freeze proposed payloads with Fares Hesham and Shahd through review.

## H3 — Visual comparison (F3)

Use the established application stack when it exists. Provide searchable image
metadata, zoom/pan, synchronized side-by-side, swipe and opacity overlay modes.
Show original observation times, source links, scale and registration status.
Warn when comparison is unavailable or images are unregistered. Do not build a
new stack simply to demonstrate this feature.

## H4 — Change baseline (F4)

Start with a reproducible, versioned CV baseline on validated image pairs;
OpenCV/SSIM is a candidate implementation, not an approved trained AI model.
Record alignment diagnostics, change mask/regions, method parameters and failure
conditions. Inspect a review set and report appropriate region/pixel metrics
only when reference evidence exists. Label results as possible changes requiring
review; distinguish physical change from registration or acquisition artifacts.

## H5 — Persistent annotations (F5)

Store rectangle/polygon geometry in a declared image coordinate frame with
image/pair ID, label, note, author/session identifier, timestamps, version and
evidence links. Provide create/read/update/delete and reload. Verify annotations
stay aligned under zoom/pan and resizing. Define access rules before sharing;
collaborative comments are deferred until authorization is implemented.

## H6 — Integration, demonstration and review

Connect accepted outputs to the shared API/storage contract and Shahd's consumer
flows. Supply a reproducible demo, actual source identifiers, transformation
versions, test results and [handoff](research/README.md). No source, infrastructure, model
performance or deployed UI may be described as complete without evidence.

## Acceptance criteria and tests

| Milestone | Verified local evidence | Remaining acceptance work | Status |
|---|---|---|---|
| H1 — Source feasibility | Three real browse images, provenance manifest and unchanged original hashes | Resolve missing scientific metadata and obtain source acceptance | Browse prototype evidence verified; acceptance pending |
| H2 — Metadata and pairing | Grid checks and registration diagnostics; June pair has four supported patches out of six | Enforce quality/registration decisions and obtain shared-schema acceptance | Partial |
| H3 / F3 — Comparison | Main comparison modes and pan/zoom implemented | Search, annotation ownership, rejection gating, responsive fit and keyboard workflows | Partial |
| H4 / F4 — Change baseline | Numerical differences, thresholding and candidate boxes | Edge handling, quality exclusions, saved maps/masks, corrected source proposal and evaluation | Exploratory prototype |
| H5 / F5 — Annotations | Browser editing and separate SQLite CRUD/history adapter | Connect durable storage; fix validation, conflicts, identity and permissions; finish geometry editing | Partial |
| H6 — Integration | Callable local dispatcher and component tests | Runnable service, real consumer connection, reproducible setup/CI and complete browser verification | Incomplete |

- [x] Three original browse-image checksums verified locally.
- [x] Local source and pair diagnostic evidence retained with limitations.
- [x] Non-browser test run and independent audit findings recorded.
- [ ] Scientific metadata, quality handling and source suitability accepted.
- [ ] Comparison ownership, gating, search and accessibility verified end to end.
- [ ] Baseline edge behavior, quality exclusions and saved analysis artifacts verified.
- [ ] Annotation save/restart/reload, imports and conflict handling verified through the application.
- [ ] Image-scoped authorization and collaboration boundaries verified.
- [ ] Actual consumers accept the interfaces and integration.
- [ ] Full browser workflows and clean setup/CI checks pass reproducibly.
- [ ] Implementation publication and integration into `main` accepted by the owner/admin.

The audit’s 96-test result applies to the unpublished local prototype. The published
scaffold has a smaller test suite; neither count establishes scientific accuracy.
Documentation validation checks structure and links only.

Use [github.md](github.md) for repository policy and current protection limitations.

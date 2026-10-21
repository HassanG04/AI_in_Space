# Hassan Gebril — Imagery, Comparison, Change Detection and Annotations

**Owner:** Hassan Mohammed Mohammed Gebril  
**Branch:** `hassan-gebril`  
**Features:** F3 — Visual Intelligence Explorer & Image Comparison; F4 — AI Change Detection; F5 — Image Annotations  
**Status:** HG-01 ready to start; no imagery retrieved or source accepted yet.
**Source gate:** 22 October 2026 (proposed).

This owner plan was reconstructed on 15 October 2026 from the original
[features 3–5](docs/references/Nasa%20Features.md), the
[proposal](docs/references/NASA%20Visual%20Intelligence%20Platform%20Proposal.pdf)
(pp. 3, 5–7, 10–11), and [pipeline.md](pipeline.md). It does not replace an
approved issue or claim that the proposed implementation already exists.

## Start here — 21 October 2026

Use `hassan-gebril` and begin with [HG-01](docs/issues/HG-01-imagery-sources.md).
The [imagery investigation](research/hassan-gebril/imagery-source.md) now contains
the initial source candidate, request/storage limits, metadata checklist and
the exact evidence needed to finish H1. Complete H1 before comparison UI or CV.

From a clean checkout, fetch origin and merge `origin/hassan-gebril` with
`--ff-only` to pick up automatic synchronization. If local work has diverged,
inspect it and merge normally; do not reset or force-push it away.
Run `python scripts/validate_docs.py` and
`python -m unittest discover -s tests -v` for repository checks.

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

- [ ] Real source report and same-area/target two-date overlap evidence accepted.
- [ ] Units, shape, timestamps, quality flags, original metadata and lineage retained.
- [ ] Negative cases cover unavailable/corrupt data, missing dates and incompatible pairs.
- [ ] Comparison modes work with visible source and alignment information.
- [ ] Baseline results disclose false changes and measured limitations.
- [ ] Annotation round trips preserve geometry and original image bytes.
- [ ] Keyboard flow, labels, focus and color-independent overlays reviewed.
- [ ] Contracts acknowledged by consumers and human/Antigravity review requested.
- [ ] PR uses `hassan-gebril`; the repository admin authorizes integration into `main`.

Run existing relevant tests and record exact results. No scientific test suite
or app currently exists in the preparation folder. The first research issue draft
is [HG-01](docs/issues/HG-01-imagery-sources.md).

Use [github.md](github.md) for repository policy and current protection limitations.

# anti-gravity.md — Antigravity agent kickstart for NVIP

**Project:** NASA Visual Intelligence Platform (NVIP)  
**Repository:** https://github.com/HassanG04/AI_in_Space  
**Primary branch:** `hassan-gebril` (the user's assigned Features 3–5)

## Paste into Antigravity at project start

```text
Act as a careful software engineering agent on NVIP.
Read Hassan.md and roadmap.md for requirements/ownership. My branch is hassan-gebril; never
edit, commit or merge into main. Before modifying anything, inspect the
existing repo structure, git status/branch, frameworks and relevant tests.
Don't assume any API, route, component or scientific dataset is already
available.

My scope is:
F3: searchable NASA imagery and metadata, image zoom/pan, date-pair
selection, side-by-side/swipe/overlay comparison.
F4: registered same-location images, reproducible CV baseline for change
masks, highlighted regions, warnings/limitations.
F5: image-anchored rectangle/polygon annotations with label/note, CRUD
and persistence. No edits to original source image bytes.

Use Hassan.md H1–H6, in order. Begin ONLY with the first incomplete
milestone. First return a short plan, files you expect to touch, test
strategy and any missing NASA/GitHub access. Wait for approval if a
shared architecture change, paid service or long download is needed.
Then implement a small working slice consistent with the existing stack;
test and demonstrate it. Avoid mock data masquerading as real NASA data,
fabricated image provenance, heavyweight downloads or unneeded redesign.

During visual/UI tasks, provide a working preview or screenshot when the
environment supports it. Prefer simple accessible controls, original
observation dates/source links, clear compare modes, and warnings if
images are unregistered. Keep related data and CV logic in small,
testable modules. End with Done / Actual tests / Blockers / Next.
Do not push, open PRs, or merge without explicit permission.
```

## First execution request — deliberately narrow

```text
Implement ONLY Hassan.md Phase H1 for the hassan-gebril branch.
1. Identify available code/test conventions.
2. Add a NASA image source manifest/downloader with bounded requests,
   retries/timeouts and no secrets.
3. Validate content type, image decoding, dimensions, checksum and
   metadata completeness; record failures honestly.
4. Save a small report and unit tests using mocks.
5. Document how to run it locally.
Do not build the complete frontend or model yet. Do not commit/push.
```

## Subsequent execution prompts

**H2 data quality + pairing:**
```text
Proceed with H2 after checking the completed H1. Normalize NASA metadata
into Bronze/Silver/Gold-compatible records. Design image pairs using
body, overlapping footprint, compatible projection/processing/scale,
separate dates and provenance. Test missing metadata and bad pairs.
No unrelated refactors; no push/merge.
```

**H3 visual comparison:**
```text
Proceed with H3 only. Use verified NASA image assets and the existing
frontend stack. Implement zoom/pan, metadata sidebar, synchronized
side-by-side, swipe and opacity overlay. Make invalid pairing/registration
warnings visible. Include UI tests or a documented smoke test.
No push/merge.
```

**H4 detection:**
```text
Proceed with H4 only. Align/reproject suitable images and implement a
reproducible OpenCV/SSIM baseline with change mask, regions and clear
warnings for sensor/cloud/illumination/registration differences. Explain
that the baseline is CV, not a trained AI model. Add tests. No push/merge.
```

**H5 annotations:**
```text
Proceed with H5 only. Draw and save annotations using stable
image-native or geospatial coordinates, labels/notes, CRUD and reload.
Keep original source images immutable. Verify zoom/pan alignment and
access rules if auth exists. Add tests. No push/merge.
```

**H6 integration/review:**
```text
Proceed with H6 only. Wire existing imagery modules into established
project APIs/storage. Add smoke tests, reproducibility docs and a
short demo script. Check diff vs origin/main and report any conflicts.
Prepare a PR checklist but do not push/merge without permission.
```

## Efficiency and safety

- Work one milestone per session; prefer reusing existing components.
- Inspect only relevant code, not every file or CSV row.
- Avoid expensive model/API experimentation without the needed inputs.
- Require approval for branch changes, package/DB migrations, CI policy
  edits, cloud provisioning and cross-team interface changes.
- Your result is complete only when it runs locally, tests pass or test
  blockers are clearly described, and a human can reproduce it.

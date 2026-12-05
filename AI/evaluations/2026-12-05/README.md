# AI release evidence · 5 December 2026

The model selection used held-out observations and the criteria agreed before testing. The previous branch commit is `879ff49ad444e499f23da06135f9c4eb21905781`.

| Feature | Status | Evidence |
|---|---|---|
| Student learning and mission calculator | Ready for the supported educational topics | Intended card first on 12/12 original questions, 12/12 audited rewordings and 35/36 additional frozen rewordings. Every selected card had a citation. |
| Explorer retrieval and answering | Experimental | 30/30 expected documents in the first three distinct passages, 26/30 questions with an accepted passage in the first three and 23/30 first. Target was 27/30 in the first three. All 10 unsupported questions led to abstention. |
| Satellite semantics | Experimental | The six-epoch Sentinel experiment missed all three internal promotion criteria and regressed on external water recall and dry-land false alarms. All three original ONNX files remain available. |
| Light-curve image and numeric classifiers | Experimental screening | The image classifier rejects too few real false positives on outside stars. The numeric candidate added a false alarm on fresh stars. The branch keeps the existing classifier weights. |

### Light curves and leakage

The 221-row Gold pilot reused 136 training-star rows and 43 validation-star rows in the audited candidate split. The UI examples were selected partly for correct predictions. Both can overstate performance. The candidate's split audit found zero identical rendered plots or common mission-qualified star IDs across partitions. The training script now rejects duplicated plots across partitions. Other shared properties of the observations and plot style can still influence predictions.

Independent image tests used MAST observations from stars outside both visual training cohorts. Products were selected by deterministic star-ID hash before scoring, excluding legacy sample stars. Short-period, single-target selections and standardized plots limit the scope. TESS used 24 Sector 1 products. Kepler used 21 of 24 selected Quarter 6 products. Three unavailable negative products are recorded. FITS headers and SHA-256 identify the original products. Epochs are in the mission time system. [MAST Kepler archive](https://archive.stsci.edu/kepler/search_retrieve.html) and [MAST TESS archive](https://archive.stsci.edu/missions-and-data/tess/data-products).

| Mission | Model | Planets found | Non-planets rejected | Planet precision | Planet recall | Balanced accuracy |
|---|---|---:|---:|---:|---:|---:|
| TESS | Branch | 11/12 | 5/12 | 61.1% | 91.7% | 66.7% |
| TESS | Candidate | 7/12 | 12/12 | 100% | 58.3% | 79.2% |
| Kepler | Branch | 11/12 | 3/9 | 64.7% | 91.7% | 62.5% |
| Kepler | Candidate | 2/12 | 6/9 | 40.0% | 16.7% | 41.7% |

A grayscale ink change flipped five baseline TESS calls. Contrast normalization kept every tested call stable across both renderings on all 45 stars. This repairs a presentation sensitivity while the outside false-positive rate remains high. [TESS products and margins](external-tess-s01.json) and [Kepler products and margins](external-kepler-q6.json).

The numerical threshold experiment used the audited split of 2,024 signals. At a validation-selected threshold of 0.002334595, false positives fell from 365 to 364 with 753/830 positives retained. Kepler contributed the single improvement. On 15 TESS records from stars with no labeled training records, both the candidate and branch detected 6/7 positives. The candidate flagged 4/8 negatives against 3/8 on the branch. The deployed baseline used a different 2,018-signal test split. The two internal test sets cannot directly compare its accuracy against this candidate. [Threshold experiment](numeric-threshold.json) and [fresh records](numeric-unseen.json).

### Satellite experiments

Training used DynamicEarthNet and Landsat-SCD. The six-epoch run audited source images and spatial groups across partitions, emphasized 47 training pairs with bare-soil-to-impervious transitions and no labeled water, and injected local shadow augmentations. These transitions are a construction proxy. The shadows are simulated. Real shadow-specific labels and georeferencing remain gaps. Both vegetation directions and water changes came from the reference transitions.

On 120 held-out DynamicEarthNet pairs the six-epoch model achieved **11.54% water recall**, **0.562% dry-ground false positives** and **46/120** correct vegetation directions. The respective gates were at least 18.28%, at most 0.136%, and at least 60/120. A prior two-epoch experiment achieved 7.0% water recall and 55/120 vegetation directions. The six-epoch artifact is excluded from the serving bundle. [Experiment and data fingerprint](dry-construction-candidate.json).

The external cohort contains 12 named locations from the TERRA-CD 2019/2024 test split, selected by fixed hash order before model scoring. The reference classes combine sparse and dense vegetation. These provider-derived masks are independent of our training labels and may contain errors. Full physical footprint independence could not be verified.

| Sentinel experiment | External water precision | External water recall | External dry-ground false positives |
|---|---:|---:|---:|
| Existing branch | 4.45% | 14.69% | 0.62% |
| Previously proposed replacement | 0.79% | 0.85% | 0.21% |
| Two-epoch retrain | 0.02% | 0.07% | 0.51% |
| Six-epoch retrain | 0.80% | 6.98% | 1.69% |

On the identical external pairs, the other serving choices found 11.62% of directional water changes (ImageNet) and 0% (YOLO). [All three serving models](terra-serving-models.json).

Results pool pixel counts. Local HTTP benchmarks used 20 warm comparisons per model at 605 × 680 and 598 × 665 including upload decoding, inference and both overlays. Median / p95 milliseconds were 228 / 247 for Sentinel, 231 / 261 for ImageNet and 233 / 248 for YOLO. Azure latency was outside this measurement. The branch default still marked 0.60% of the earlier supplied dry-site pair as water gain and 0.31% as water loss. These are unverified model outputs. The screenshots lack ground-truth masks. [Dry-site replay](dry-site-replay.json). The colleague's separate failed inputs were unavailable. [TERRA-CD revision](https://huggingface.co/datasets/omkarsoak/TERRA-CD/tree/594292967d250b2e8e7fa577f2ec4b730e40819f), [product hashes](terra-products.json), [per-location counts](terra-scores.json) and [timings](api-latency.json).

### Explorer and student NLP

The passage reference IDs were annotated from the local source texts after the questions were frozen. This is an internal review, without external adjudication. The 30-question panel produced 29 answers with verifiable source quotes. A valid quote can still omit the requested detail. Examples included the relationship between star temperature and habitable-zone width, and a response about water recovery to a question about the station's combined air and water system. On the existing held-out and challenge suites, 13/25 supported answers met both the source and content checks, and all 13 unsupported questions led to abstention. The passage retrieval target and answer quality remain open. [Passage ranks](explorer-source-check.json) and [answer-level results](../../models/research-rag-v1/evaluation.json).

The student calculator uses shared validation for chat and structured requests. The same mission of three crew for seven days returned 18.795 kg baseline oxygen and 23.4938 kg with a 25% reserve through both endpoints. A nine-day follow-up retained the crew size. [Audited student questions](student-audited-questions.json).

### Reproduce

From the repository root, run `python scripts/evaluate_explorer_release.py explorer-results.json` after installing the pinned model assets. To replay the FITS cohort, install Astropy and run `python scripts/evaluate_external_transits.py AI/evaluations/2026-12-05/external-tess-s01.json <fits-directory> results.json`. The Kepler JSON uses the same command. Keep the manifest and the downloaded products separate from training inputs. For satellite replay, pass a release folder, directory of TERRA-CD images and masks, and `terra-products.json` to `scripts/evaluate_external_change.py`. The expected filenames and checksums are in the manifest. These panels have now been used for model selection. Further promotion decisions need additional untouched stars and regions.

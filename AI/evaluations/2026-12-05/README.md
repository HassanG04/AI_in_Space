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

## Targeted error fixes

The city vegetation model uses paired natural-color observations and a per-date forest trained on 48 named TERRA-CD cities. Ten other cities determined the thresholds. Twenty more provided the final comparison. Training tiles, validation tiles, the final tiles and the earlier review cities were selected by city name before fitting. Image file hashes were disjoint across the new partitions. Source labels are the provider's land-cover masks. Actual map footprints across differently named cities have not been independently surveyed.

| Model on the same 20 cities | Vegetation precision | Vegetation recall |
|---|---:|---:|
| Existing Sentinel-2 ResNet18 | 18.23% | 28.42% |
| Existing ImageNet ResNet18 | 20.93% | 30.84% |
| Existing YOLO | 20.74% | 28.99% |
| Urban vegetation forest | 67.93% | 33.65% |

Metrics pool pixels and score gain and loss separately before pooling. This was the first urban vegetation model. The gallery now uses the paired model evaluated below. Its ability to transfer to other resolutions, landscapes and sensors remains unverified. The default visible-difference overlay measures image appearance and can respond to lighting or alignment.

Three attempts to reduce water errors had distinct failure modes. A DynamicEarthNet-trained color filter retained zero true water changes on the 12 new TERRA-CD locations. The city forest improved water precision to 21.35% on the 20-city comparison but detected only 0.75% of labeled water changes. A separate directional classifier trained on paired dates, including dry construction and persistent water as negatives, found 53.58% of labeled changes on another 20 cities, with 2.61% precision and 13.30% of dry cells falsely flagged. None of these water candidates qualified for use. The public-facing API marks water inconclusive and exposes raw masks for review.

For canonical light-curve plots a positive margin now requires a central dip deeper than the median on both sides by at least two robust noise scales and one downsampled plot row. Otherwise it returns inconclusive. On fresh stars, false positive calls fell from 9/12 to 5/12 on TESS and from 8/10 to 1/10 on Kepler. Planet-like calls on real planets fell from 10/12 to 8/12 and from 11/11 to 4/11 respectively. Overall 20/45 results were inconclusive. This measures the trade-off from abstention. Three of 48 selected FITS products were unavailable. The numeric nonlinear candidate traded one fewer false alarm for one extra missed planet on the 15 outside TESS stars, so the numeric weights were retained.

[Per-cohort scores, source hashes and predictions](targeted-error-tests.json) · [Training dataset](https://huggingface.co/datasets/omkarsoak/TERRA-CD/tree/594292967d250b2e8e7fa577f2ec4b730e40819f)

To reproduce the vegetation fit, run the following commands. The two prior selection files list the city filenames excluded from training and evaluation. The frozen per-partition filenames and source hashes are also recorded in the evidence file.

```sh
python scripts/collect_city_cover_cases.py city-cases previous-12/selection.json next-12/selection.json
python scripts/train_city_cover.py city-cases urban-vegetation-v1.npz city-cover-metrics.json
```

## Recall follow-up

For urban RGB, loosening the original model's thresholds recovered some missed vegetation but reduced precision. On a fresh 20-city panel, recall rose from 30.19% to 33.61% while precision fell from 60.24% to 55.57%. The gallery uses a separately trained paired classifier. It learns change directly from both dates, including their differences in color and texture. Each training example is also presented in reverse time with its corresponding label. Training covered 137 tiles from 48 cities. Ten other cities set the decision threshold, maximizing recall among settings with at least 60% validation precision.

| On the final 20 previously unscored cities | Correct vegetation flags | Labeled changes found | F1 |
|---|---:|---:|---:|
| Earlier urban vegetation model | 64.34% | 42.64% | 51.29% |
| Paired urban vegetation model used by the branch | 59.72% | 53.51% | 56.44% |

The earlier 33.65% vegetation recall came from a different panel. Gains and losses are scored as distinct events, pooled over cells. The exported gallery overlay matched the measured counts exactly. It recovered 12,309 additional correct changes at a cost of 14,118 additional incorrect flags. Individual city recall ranged from 17.8% to 88.1%. This model is scoped to aligned urban Sentinel-2 RGB images. [City-level results](urban-paired.json) and [threshold comparison](urban-recovery.json).

### Water and infrared

A matched experiment compared RGB and RGB plus near-infrared on DynamicEarthNet. Both models used the same training samples and held-out pixels. Input JPEG pixel intensities are compressed sensor data. The split used distinct locations, with 512 sampled usable cells per training pair and 4,096 per validation or test pair. The 120 test pairs represent 10 locations and 491,520 paired samples. The same locations may recur across months. The research models selected thresholds using validation F1. Neither experiment used the outside cities to train or tune.

| Per-date water model | Validation precision | Validation recall | Test precision | Test recall |
|---|---:|---:|---:|---:|
| RGB | 12.91% | 3.87% | 54.27% | 13.50% |
| RGB plus infrared | 20.71% | 11.69% | 70.82% | 62.27% |

One test location accounted for 4,458 of 6,620 correctly identified water changes. A separate paired infrared experiment recovered 70.40% at 30.58% precision on test and 27.29% at 13.17% precision on validation. This spread prevents a general water claim for ordinary RGB uploads. Water remains inconclusive in the gallery. The earlier 0.75% water recall was measured on TERRA-CD urban RGB, so it cannot be compared directly with infrared recall. [Matched sensor results by location](infrared-matched.json) and [directional infrared experiment](infrared-paired.json).

The following commands reproduce and replay the research-only per-date model. Use paired, coregistered 1024 × 1024 DynamicEarthNet RGB and single-channel infrared JPEG files. Supply a writable experiment directory for the cache, produced weights, and output mask. Mask values are 4 for gain, 8 for loss, 0 for no flag, and 255 for excluded cells. Cloud, shadow and registration quality still require review.

```sh
python scripts/evaluate_infrared_change.py DATA_ROOT data/Imagery_Data/gold/catalogs/dynamic-earthnet-pairs-v1.jsonl EXPERIMENT/samples.npz EXPERIMENT/results.json
python scripts/screen_infrared_water.py EXPERIMENT/per-date-nir.npz EXPERIMENT/results.json earlier_rgb.jpeg earlier_infra.jpeg later_rgb.jpeg later_infra.jpeg EXPERIMENT/water.png
```

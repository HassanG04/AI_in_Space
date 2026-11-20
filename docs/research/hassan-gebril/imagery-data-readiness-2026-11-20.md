# Imagery data layers and model readiness — 20 November 2026

## Current assessment

The collected benchmark samples have preserved source bytes, validated derived
representations and experimental model-ready outputs. We have already trained
baseline computer-vision models and saved their weights locally. We have not
accepted a model for researcher-facing use or integrated a trained predictor into
the website. Training can continue now; gold is a data-product contract, not a
requirement to finish all science review before running an experiment.

The [project layer contract](../../pipeline.md#3-medallion-layer-contracts) calls
curated image pairs, change masks, features, model results and reports gold
products. Some of these exist experimentally. Calling all work merely silver
would miss those outputs; calling gold complete would overstate their acceptance.

## Physical paths and logical layers

Paths below are relative to the Git checkout. Large local data stays ignored.
There are no literal bronze/silver/gold subfolders under `data/Imagery_Data`.
The [local layout decision](../../adr/001-local-data-layout.md) permits the domain
layout; do not move multi-GB files just to change their layer names.

| Logical layer | Existing imagery location | Actual status |
|---|---|---|
| Bronze — collected source | `data/Imagery_Data/raw/{hg-01,landsat-scd,dynamic-earthnet,landsat-c2-delta}/` | Source archives/images and provenance retained locally. DynamicEarthNet is an already compressed third-party release; the original calibrated satellite release was not collected. Delta files are native-value spatial windows, not whole source scenes. |
| Silver — validated representation | `data/Imagery_Data/processed/` and source/quality indexes in `data/Imagery_Data/catalogs/` | Decode, shape, type, label, padding/quality and split checks; uint16 Delta storage corrected. Only sampled alignment/overlap diagnostics, not comprehensive geographic certification. |
| Experimental gold — task-specific products | Versioned pair catalogues; `processed/dynamic-earthnet-v1/{transitions,gain-loss}/`; local `output/*` experiment results | Labelled benchmark pairs, derived masks, fixed splits and measured baselines exist. Acceptance, independent local reference labels and a released serving bundle remain incomplete. |

These are logical roles, not a strict one-folder-to-one-layer mapping. A raw
directory does not certify sensor-original radiometry, and a gold directory does
not certify model accuracy. Index records preserve parent paths and hashes.

## What was prepared and trained

- DynamicEarthNet: 1,800 monthly four-band observations and 900 annual pairs;
  660 training, 120 validation, 120 reserved test. Inputs are converted from
  uint8 0–255 to float32 0–1 at loading, without rewriting originals. The derived
  reference masks distinguish vegetation gain/loss and water gain/loss.
- Landsat-SCD: 2,385 original pairs; 6,083 augmented copies excluded. The corrected
  split has 606 training, 567 validation, 606 test and 606 excluded overlapping
  pairs. RGB inputs are scaled to 0–1; extra difference channels span -1 to 1.
- Delta: four 2018/2026 calibrated-band pairs, with 64 paired annotation tasks
  and 128 label templates. Zero tasks have accepted independent reference labels.

Saved local model bundles include
`output/dynamic-earthnet-baseline-v1/best-model.pt` and
`output/landsat-scd-spatial/best-model.pt`, with configurations and metrics.
The [DynamicEarthNet report](dynamic-earthnet-preparation-2026-11-19.md) records
11.98% mean IoU across four gain/loss types, including 4.34% water-gain precision.
The [Landsat report](imagery-spatial-experiment-2026-11-19.md) records 16.68% mean
class IoU and water-transition IoUs below 1%. Metrics have different classes and
sampling; they are not directly comparable. Reserved test sets remain unscored.

Fixed-range scaling is not radiometric harmonization or evidence of clean clouds.
DynamicEarthNet JPEGs lack provider quality masks and calibrated reflectance.
Of 225 sampled annual pairs, alignment was supported for 168 and unverified for
57. The Landsat padding heuristic also excludes some labelled-change pixels.
These limitations must accompany further experiments.

## Next gates toward the website

1. Freeze one model input contract: band order, datatype/scaling, image size,
   valid-pixel mask and label definition. A three-band RGB dataset, four-band
   compressed benchmark and six calibrated spectral bands are not interchangeable.
2. Improve training on the already available labelled benchmarks: compare paired
   change learning, rare-class sampling and pretrained spatial representations.
   Keep geographic splits fixed and tune only with training/validation data.
3. Review reference labels and alignment for the intended application, especially
   the Delta pairs. Assess cross-region/sensor transfer before claiming performance
   on arbitrary uploads or another country. Broader imagery alone cannot prove it.
4. Choose explicit per-class quality and failure criteria, then evaluate the
   selected model once on the reserved test set and independently labelled examples.
5. Export a versioned inference bundle including weights, preprocessing, classes,
   model/data hashes and evaluation limits. Test that exported inference matches
   the evaluated model. A `.pt` file by itself is not a website integration.
6. Connect a backend prediction endpoint to before/after overlays and descriptions
   derived from measured class changes. Test rejection of incompatible inputs,
   uncertainty handling, latency and the browser-to-model journey. Physical area
   requires verified pixel scale; water area is not water volume.

## Zeina's separate layer work

`data/lightcurves/bronze/snapshot_note.txt` reports 17,594 combined catalogue
targets from the new bronze notebook. `targets.parquet` is ignored and was not
present in the fetched checkout, so its presence is not claimed here. The notebook
maps/filters catalogue fields; it is not an untouched raw imagery collection.
`notebooks/lightcurves/lightcurvers_silver.ipynb` and
`lightcurvers_gold.ipynb` are empty placeholders, not completed processing.
The shared 200 Kepler and six TESS curve files remain in `data/Light_Curve_Data/`.

The repository-organization repair updates dependency paths, documentation links,
owner/scaffold validation, relocated profiling defaults and notebook working
directories. It also fixes the imagery service's manifest/report lookup; the old
paths returned an empty image registry and rejected existing annotation workflows.
Source data and historical evidence snapshots retain their bytes.

Local repair verification: all 155 Python tests passed, including five browser
tests and three new layout regressions; both Node tests passed. The 305-file
historical data inventory, 79 AI-data checks and documentation links passed.
Both relocated profiling scripts ran successfully with their default source
paths and an ignored output directory. Populated notebook setup cells were
tested from both root and nested folders without running network collection or
overwriting scientific datasets. No new model training was performed in this
repository-repair task.

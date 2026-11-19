# Imagery experiment evidence

The JSON files preserve measured local experiment results and hashes linking
them to the original metrics. Paths inside the repository are made relative for
portability. Model binaries, raw images and full galleries remain local and
ignored by Git. Results from different datasets, class definitions or sampling
schemes are not directly comparable.

- `landsat-pixel-forest-v1.json`: historical first forest run. Its split was later
  found to contain overlapping train/test strips. Do not score that model on
  the v2 test set as an unseen evaluation.
- `landsat-context-control-v2.json`: pixel/context forest comparison on the
  corrected split and matched sampled validation pixels.
- `landsat-spatial-v2.json`: small U-Net, corrected split, full and matched-sample
  validation metrics. Water-transition performance remains weak.
- `dynamic-earthnet-baseline-v1.json`: four-band land-cover baseline with annual
  change metrics, evaluated on fixed crops from 10 validation locations. It is
  not accurate enough for researcher-facing conclusions; test locations remain
  unscored. `dynamic-earthnet-learning-history-v1.json` preserves all six rounds.

`dynamic-earthnet-reference-examples.png` is a **derived reference illustration**,
not a model prediction. It uses selected training images and supplied labels
from [DynamicEarthNet](https://mediatum.ub.tum.de/1650201), Toker et al. (CVPR 2022),
as compressed by the [SitsSCD authors](https://github.com/ElliotVincent/SitsSCD),
Vincent et al. The preview has been resized, arranged into a contact sheet and
overlaid with vegetation/water transition masks. It is distributed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), retaining the
source attribution. This asset's data licence is separate from repository code
licensing. See the [preparation report](../dynamic-earthnet-preparation-2026-11-19.md)
for label definitions and interpretation limits.

# Earth Observation

The three routes share the protected workspace layout and contextual navigation. Discovery uses the credited Landsat 7 Yukon Delta educational image. Satellite Gallery contains one analysis-ready example from the project demo, the compressed RGB DynamicEarthNet pair dated April 1, 2018 and April 1, 2019. The frontend copies the original model inputs byte for byte and does not attach a mask. The demo files do not establish an exact product ID, site name, or sensor for this pair. See [asset credits](ASSET_ATTRIBUTION.md).

## Local preview

In a PowerShell terminal at the repository root with the project Python environment and dependencies installed:

```powershell
python -m pip install -r AI/runtime-requirements.txt
$env:NVIP_ENABLE_SATELLITE_CHANGE = '1'
$env:PORT = '8000'
python -m AI.app
```

If the scientific service is already running with satellite enabled, reuse it. In another terminal:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Choose either development preview at /login. Open Earth Observation from the Hub, then Satellite Gallery or Change Detection Lab. The direct example route is /earth/change-detection?pair=dynamic-earthnet-april-2018-2019.

## Access

Sign in to use the catalog, scientific tools and assistant. Role and membership checks apply. The site uses same-origin requests and limits request rates and response sizes.

## Interpretation and outputs

The evaluation panel reports the selected CPU release's measurements on 120 DynamicEarthNet pairs across ten test locations. These are repeated annual observations. The project's earlier experiments used the same test locations. Scores for a particular upload require independent labels. See the [model comparison and regional check](../docs/research/hassan-gebril/water-change-benchmark.md).

One cell can be in multiple directional classes. Percentages use jointly valid analysis cells, and net change is gain percentage minus loss percentage in points. Excluded cells are the full grid minus comparable cells. No calculation converts cells to geographic area. The returned overlay uses green vegetation gain, orange vegetation loss, blue water gain, purple water loss, and gray excluded cells. Overlaps are striped and cells with no predicted transition are transparent. The returned grid PNG encodes bits 1, 2, 4, 8 respectively, 0 for no predicted transition, and 255 for excluded. Display uses the later prepared JPEG preview with adjustable opacity. Separate original rasters and prepared previews remain selectable.

The JSON export includes source and runtime hashes, submitted metadata, units, estimates and limitations, with no image bytes. CSV is a numerical summary with denominators. Model overlay and raw bitmask PNGs download separately. The immutable reference files load only in Earth routes. No additional charting dependency is required.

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

## Existing service contract

- GET /api/health reports satellite_change and satellite_upload_policy. Enable with NVIP_ENABLE_SATELLITE_CHANGE=1. The service loads the checked ONNX artifact at startup. Startup can fail if the artifact or runtime is missing. A running service with the feature disabled reports false and rejects inference with HTTP 503.
- POST /api/v1/images/predict-change?previews=1 takes multipart before and after files, in chronological order, and optional valid_mask. Dates remain in frontend metadata because the service has no date fields. The frontend sends original bytes and leaves boundary generation to the browser. The service caps the whole request at 16 MiB, including framing, and each decoded side at 4,096 px. The frontend accepts browser-decodable still JPEG, PNG and WebP and reserves 8 KiB of the budget for framing. Other backend-supported raster formats are outside the frontend preview contract.
- The server applies orientation metadata, converts inputs to RGB, excludes nonopaque and exact-black gaps, and resizes the earlier raster to the later raster size with Lanczos when needed. The model uses a letterboxed 512 × 512 input and 256 × 256 output grid. Resampling cannot establish geographic registration. Users must supply the same footprint, orientation and alignment. Matching dimensions alone carry no geographic meaning.
- valid_mask is an opaque grayscale black-and-white PNG on either original grid. White 255 includes jointly usable coverage. Black 0 excludes cells from both dates. Resampling uses nearest neighbor if required. Masking excludes display and statistical cells without guaranteeing that masked surroundings have no effect on nearby predictions.
- The result includes model_id, two artifact hashes, benchmark, source_dimensions, grid_size, valid_pixels, quality_mask_applied, changes, net, description, mask_png, overlay_png, input_geometry, input_formats, and prepared JPEG previews when requested. The API does not supply absolute class coverage for either date, a separate inference method identifier, product-level georeferencing, or class-specific IoU. A remaining backend need for those views is authoritative per-date class coverage and provenance with georeferencing where physical area is required.
- The API returns 400 for invalid pairs or jointly empty coverage, 408 for upload timeout, 413 for size, 415 for content type, 429 when the single comparison slot is busy, and 503 when disabled. The frontend has a 90-second request deadline, cancellation and stale-response guards. Canceling a browser request does not necessarily cancel an in-flight inference on the server.

## Interpretation and outputs

For the verified ONNX runtime of paired-land-cover-v1, the response benchmark includes 120 held-out DynamicEarthNet compressed-RGB pairs across 10 locations. Mean change-mask IoU is 13.81%. Net directions are correct on 60/120 vegetation and 76/120 water pairs. IoU measures spatial overlap rather than overall model accuracy. Direction does not establish magnitude or location. The release benchmark was measured using TorchScript and the release documentation records parity testing against the deployed ONNX artifact.

One cell can be in multiple directional classes. Percentages use jointly valid analysis cells, and net change is gain percentage minus loss percentage in points. Excluded cells are the full grid minus comparable cells. No calculation converts cells to geographic area. The returned overlay uses green vegetation gain, orange vegetation loss, blue water gain, purple water loss, and gray excluded cells. Overlaps are striped and cells with no predicted transition are transparent. The returned grid PNG encodes bits 1, 2, 4, 8 respectively, 0 for no predicted transition, and 255 for excluded. Display uses the later prepared JPEG preview with adjustable opacity. Separate original rasters and prepared previews remain selectable.

The JSON export includes source and runtime hashes, submitted metadata, units, estimates and limitations, with no image bytes. CSV is a numerical summary with denominators. Model overlay and raw bitmask PNGs download separately. The immutable reference files load only in Earth routes. No additional charting dependency is required.

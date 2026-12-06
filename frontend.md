# Frontend handoff · 6 December 2026

## What is live

The public host is https://ai-in-space.azurewebsites.net. The release candidate is local. The production health check reported commit `879ff49ad444e499f23da06135f9c4eb21905781`. Discover model choices from health each time. A cached choice may have been retired.

| Operation | Request | What the UI should read |
|---|---|---|
| Service status | GET `/api/health` | `deployment_commit`, `models`, `satellite_change`, `satellite_models` (objects containing `id` and `label`), `satellite_default_model`, `urban_vegetation` when supplied |
| Catalog | GET `/api/catalog?mission=Kepler&limit=1&offset=0` | `results`, `source`, `limit`, `offset`, `next_offset`. A production database read has `source: "azure-sql"`. Optional filters include `q`, `mission` and `priority`. |
| Compare | POST `/api/v1/images/predict-change?previews=1` | Send multipart file parts `before` and `after`, plus optional `valid_mask`. A binary grayscale PNG uses 255 for comparable cells. The complete multipart body is limited to 16 MiB. The optional `model` query accepts a backend identifier. |
| Tabular light curve | POST `/api/classify/tabular` | JSON input sample and measured reply below. `decision_score` is an uncalibrated margin. |
| Plotted light curve | POST `/api/classify/image` | JSON object with `image` containing a base64-encoded standardized PNG plot. |
| Research assistant | POST `/api/research/ask` | JSON such as `{"question":"What is a planetary transit?"}`. Read the answer status and citations. The live probe returned an answered result with one citation. |

### Request and response examples

```sh
curl -F "before=@earlier.jpg" -F "after=@later.jpg" \
  "https://ai-in-space.azurewebsites.net/api/v1/images/predict-change?previews=1"
```

The deployed service returned these fields for the repository's two gallery images (excerpt).

```json
{"grid_size":256,"valid_pixels":65536,"source_dimensions":[1024,1024]}
```

Keep the full response for display and export. Read `changes.vegetation_gain` and `changes.vegetation_loss` (pixels and percent), `net.vegetation`, `description`, `input_geometry`, `mask_png`, `overlay_png`, `previews.before` and `previews.after`. The structural difference overlay includes differences caused by lighting. The model and runtime hashes identify the actual inference artifacts. In the frozen client, arbitrary additional fields are ignored, but the requested and returned model IDs must match. The registered-response validator accepts zero comparable pixels only for its recognized identifiers. The owner approved a compatibility ID in responses.

```json
{"mission":"Kepler","period_days":12,"duration_hr":4,"depth_ppm":500}
```

Observed tabular response:

```json
{"classification":"planet-like transit","decision_score":1.2077,"model":"rbf_svm","score_type":"uncalibrated decision margin"}
```

### Messages and recovery

| State or reason | Suggested message |
|---|---|
| Answered (`inconclusive_reason` absent or null on supported releases) | Show the vegetation overlay, comparable area and the two observations. |
| `global_color_transform`, `smooth_exposure`, `spatial_lighting` | Lighting or color can explain the difference. Vegetation change is inconclusive. |
| `grid_translation`, `local_warp_and_lighting` | A shift or local distortion can explain the difference. |
| `insufficient_alignment_evidence`, `unreliable_alignment`, `translation_below_confidence` | The observations could not be aligned confidently. |
| Water assessment is inconclusive | These RGB observations cannot establish water gain or loss. A count of zero does not establish stable water. |
| 400 or 415 | Check file decoding, mask and the pair’s comparable coverage. |
| 408 or 413 | Retry with a smaller pair. |
| 429 | A comparison is already running. Keep the selected pair available for retry. |
| 500 or 503 | Report the unavailable operation. Keep the previous result tied to its original images. |

Errors use an object such as `{"error":"The catalog database is unavailable."}`. In the integration backend, transient catalog login failures receive bounded retries. An unavailable database still returns 503. Connection diagnostics expose only the error class and SQL state to server logs.

### Priorities for the next frontend pass

1. Give inconclusive results a distinct heading. Show the backend reason and keep water inconclusive wherever the backend says so. Avoid presenting zero comparable cells as zero change.
2. Place alignment details behind a disclosure. Shift is the later observation’s displacement on the 256-cell grid in x and y. Residual measures mismatch in grid pixels. An unavailable estimate is null.
3. In “About these models”, report the number of image pairs, conditional coverage and all-pairs scores. The 24 Rennes tiles come from one previously examined region. They do not establish worldwide accuracy.
4. Keep the input pair intact across loading, timeout and retry. Announce completion and errors to assistive technology. Test toggle, download and slider with the keyboard. Check the mobile viewport for overflow.

### Verification and smoke checklist

On initial main and after each integration merge the frontend build and lint passed in an isolated copy. The unit suite had 99 passes and one inherited failure: the analytics snapshot expects an older checksum for `AI/README.md`. The checked-in frontend tree and its snapshots were preserved. The existing deployment workflow runs that test as a mandatory step. The owner requested a publication hold while it fails.

- Verify the homepage and primary navigation at desktop and mobile widths.
- Confirm health shows the intended commit and model, then request Kepler and TESS records and check `source`.
- Sign in, open the Earth gallery and run the built-in pair. Exercise an inconclusive pair, mask, upload error and download. Compare a legacy request against the same deployed weights.
- Submit one exoplanet example and a cited research question. Verify water interpretation and focus after inference.

### Integration measurements

The selected model found 26.72% of annotated changes on the 20 city pairs. It answered 3 of the 24 Rennes tiles and scored 18.21% directional F1 over all 24. Measured on the local CPU, the first result took 1.08 s, warm median 266 ms and p95 293 ms. Peak process memory was 255.1 MiB. Azure cold-start and network time require a live release measurement. [Evaluation and limits](AI/evaluations/2026-12-06/release-selection.md)

The integration response includes `status` (answered or inconclusive) and `inconclusive_reason` (a reason code or null). With a test identity and real local inference the frozen gallery offered one model and rendered the result at widths of 1366 and 390 pixels. Both runs returned water inconclusive and had zero page errors or horizontal overflow. The signed-out public browser reached sign-in. The production prediction API was tested separately.

### Frontend changes held back

Each entry below is a path relative to the repository root. The protected subtree has Git tree ID `979a4ab0c25b021be3cd4b5773b859b1308baa9b`.


#### Shahd (frontend-only branch integrated, changes withheld)

- `frontend/e2e-live/research-assistant.spec.js` — Test coverage for research-assistant.
- `frontend/e2e/ambient-motion.spec.js` — Test coverage for ambient-motion.
- `frontend/e2e/brand.spec.js` — Test coverage for brand.
- `frontend/e2e/celestial-scenes.spec.js` — Test coverage for celestial-scenes.
- `frontend/e2e/inclusive-design.spec.js` — Test coverage for inclusive-design.
- `frontend/e2e/landing-motion.spec.js` — Test coverage for landing-motion.
- `frontend/e2e/methodology.spec.js` — Test coverage for methodology.
- `frontend/e2e/navigation.spec.js` — Test coverage for navigation.
- `frontend/public/imagery/2k_jupiter.jpg` — Planet surface texture used by the alternate visual design.
- `frontend/public/imagery/2k_sun.jpg` — Planet surface texture used by the alternate visual design.
- `frontend/src/components/navigation/PublicNavbar.jsx` — Alternate PublicNavbar component, content or interaction behavior.
- `frontend/src/components/navigation/WorkspaceNavigation.jsx` — Alternate WorkspaceNavigation component, content or interaction behavior.
- `frontend/src/destinations.js` — Navigation destination registry.
- `frontend/src/features/accessibility/ThemeToggle.jsx` — Alternate ThemeToggle component, content or interaction behavior.
- `frontend/src/features/ambient/ambientSky.js` — Alternate ambientSky component, content or interaction behavior.
- `frontend/src/hooks/scrollSection.js` — Alternate scrollSection component, content or interaction behavior.
- `frontend/src/layouts/AuthLayout.jsx` — Alternate AuthLayout component, content or interaction behavior.
- `frontend/src/pages/account/AuthPage.jsx` — Alternate AuthPage component, content or interaction behavior.
- `frontend/src/pages/account/accretionExit.js` — Transition when leaving account pages.
- `frontend/src/pages/account/auth.css` — Visual layout, colors or interaction styling for auth.
- `frontend/src/pages/analytics/AnalyticsChart.jsx` — Alternate AnalyticsChart component, content or interaction behavior.
- `frontend/src/pages/analytics/builder/GeneratedChart.jsx` — Alternate GeneratedChart component, content or interaction behavior.
- `frontend/src/pages/exoplanets/lightCurves/ScientificPlot.jsx` — Alternate ScientificPlot component, content or interaction behavior.
- `frontend/src/pages/exploration/ExplorationPages.jsx` — Alternate ExplorationPages component, content or interaction behavior.
- `frontend/src/pages/exploration/Hub.jsx` — Alternate Hub component, content or interaction behavior.
- `frontend/src/pages/exploration/hubContent.js` — Alternate hubContent component, content or interaction behavior.
- `frontend/src/pages/exploration/methodology/MethodologyMethods.jsx` — Methodology page evidence or descriptive content.
- `frontend/src/pages/exploration/methodology/evidence.js` — Methodology page evidence or descriptive content.
- `frontend/src/pages/exploration/methodology/systems.js` — Methodology page evidence or descriptive content.
- `frontend/src/pages/public/Landing.jsx` — Alternate Landing component, content or interaction behavior.
- `frontend/src/pages/public/PlanetViewer.jsx` — Alternate PlanetViewer component, content or interaction behavior.
- `frontend/src/pages/public/globe.js` — Alternate globe component, content or interaction behavior.
- `frontend/src/pages/public/landing.css` — Visual layout, colors or interaction styling for landing.
- `frontend/src/pages/public/planet.css` — Visual layout, colors or interaction styling for planet.
- `frontend/src/pages/workspace/WorkspacePages.jsx` — Alternate WorkspacePages component, content or interaction behavior.
- `frontend/src/styles/interface.css` — Visual layout, colors or interaction styling for interface.
- `frontend/src/styles/observatory.css` — Visual layout, colors or interaction styling for observatory.
- `frontend/src/styles/tokens.css` — Visual layout, colors or interaction styling for tokens.

#### Hassan (local work integrated, snapshot withheld)

- `frontend/src/pages/analytics/snapshot.json` — Refresh generated analytics evidence.

#### Zeina (whole branch skipped because it changes deployment settings)

- `frontend/e2e/ambient-motion.spec.js` — Test coverage for ambient-motion.
- `frontend/e2e/ask-nvip.spec.js` — Test coverage for ask-nvip.
- `frontend/e2e/auth-refinement.spec.js` — Test coverage for auth-refinement.
- `frontend/e2e/celestial-scenes.spec.js` — Test coverage for celestial-scenes.
- `frontend/e2e/cinematic-landing.spec.js` — Test coverage for cinematic-landing.
- `frontend/e2e/inclusive-design.spec.js` — Test coverage for inclusive-design.
- `frontend/e2e/route-transition.spec.js` — Test coverage for route-transition.
- `frontend/public/imagery/hub-blue-marble.webp` — Alternate hub-blue-marble component, content or interaction behavior.
- `frontend/public/imagery/hub-lunar-mosaic.webp` — Alternate hub-lunar-mosaic component, content or interaction behavior.
- `frontend/public/imagery/hub-rocky-world.webp` — Alternate hub-rocky-world component, content or interaction behavior.
- `frontend/public/imagery/lhs-475-b-small.webp` — Alternate lhs-475-b-small component, content or interaction behavior.
- `frontend/public/imagery/lhs-475-b.webp` — Alternate lhs-475-b component, content or interaction behavior.
- `frontend/public/imagery/nvip-companion.webp` — Alternate nvip-companion component, content or interaction behavior.
- `frontend/public/imagery/sdo-active-sun.webp` — Alternate sdo-active-sun component, content or interaction behavior.
- `frontend/public/imagery/webb-einstein-ring.webp` — Alternate webb-einstein-ring component, content or interaction behavior.
- `frontend/src/App.jsx` — Alternate App component, content or interaction behavior.
- `frontend/src/components/common/HeroSection.jsx` — Alternate HeroSection component, content or interaction behavior.
- `frontend/src/components/common/ImageCredits.jsx` — Alternate ImageCredits component, content or interaction behavior.
- `frontend/src/components/common/ReferenceLink.jsx` — Alternate ReferenceLink component, content or interaction behavior.
- `frontend/src/components/navigation/Footer.jsx` — Alternate Footer component, content or interaction behavior.
- `frontend/src/components/navigation/PublicNavbar.jsx` — Alternate PublicNavbar component, content or interaction behavior.
- `frontend/src/components/navigation/RouteTransition.jsx` — Alternate RouteTransition component, content or interaction behavior.
- `frontend/src/components/navigation/routeTransition.css` — Visual layout, colors or interaction styling for routeTransition.
- `frontend/src/features/accessibility/AccessibilitySettings.jsx` — Alternate AccessibilitySettings component, content or interaction behavior.
- `frontend/src/features/ambient/AmbientMotionControl.jsx` — Alternate AmbientMotionControl component, content or interaction behavior.
- `frontend/src/features/ambient/ambient.css` — Visual layout, colors or interaction styling for ambient.
- `frontend/src/features/audio/AudioProvider.jsx` — Playback preferences or interface sound behavior.
- `frontend/src/features/audio/SoundSettings.jsx` — Playback preferences or interface sound behavior.
- `frontend/src/features/audio/engine.js` — Playback preferences or interface sound behavior.
- `frontend/src/features/audio/preferences.js` — Playback preferences or interface sound behavior.
- `frontend/src/features/audio/tones.js` — Playback preferences or interface sound behavior.
- `frontend/src/layouts/AuthLayout.jsx` — Alternate AuthLayout component, content or interaction behavior.
- `frontend/src/pages/account/AuthPage.jsx` — Alternate AuthPage component, content or interaction behavior.
- `frontend/src/pages/account/accretionExit.js` — Transition when leaving account pages.
- `frontend/src/pages/analytics/snapshot.json` — Refresh generated analytics evidence.
- `frontend/src/pages/earth/ChangeDetectionLab.jsx` — Alternate ChangeDetectionLab component, content or interaction behavior.
- `frontend/src/pages/earth/EarthDiscovery.jsx` — Alternate EarthDiscovery component, content or interaction behavior.
- `frontend/src/pages/earth/SatelliteGallery.jsx` — Alternate SatelliteGallery component, content or interaction behavior.
- `frontend/src/pages/earth/earth.css` — Visual layout, colors or interaction styling for earth.
- `frontend/src/pages/exoplanets/ExoplanetDiscovery.jsx` — Alternate ExoplanetDiscovery component, content or interaction behavior.
- `frontend/src/pages/exploration/ExplorationPages.jsx` — Alternate ExplorationPages component, content or interaction behavior.
- `frontend/src/pages/exploration/Hub.jsx` — Alternate Hub component, content or interaction behavior.
- `frontend/src/pages/exploration/hub.css` — Visual layout, colors or interaction styling for hub.
- `frontend/src/pages/public/Landing.jsx` — Alternate Landing component, content or interaction behavior.
- `frontend/src/pages/public/LandingTransit.jsx` — Alternate LandingTransit component, content or interaction behavior.
- `frontend/src/pages/public/StardustHeadline.jsx` — Alternate StardustHeadline component, content or interaction behavior.
- `frontend/src/pages/public/VoicesEncounter.jsx` — Alternate VoicesEncounter component, content or interaction behavior.
- `frontend/src/pages/public/cinematic.css` — Visual layout, colors or interaction styling for cinematic.
- `frontend/src/pages/public/imagery.js` — Alternate imagery component, content or interaction behavior.
- `frontend/src/pages/public/landing.css` — Visual layout, colors or interaction styling for landing.
- `frontend/src/pages/public/narrationEnvelope.json` — Alternate narrationEnvelope component, content or interaction behavior.
- `frontend/src/pages/research/ResearchDiscovery.jsx` — Alternate ResearchDiscovery component, content or interaction behavior.
- `frontend/src/pages/research/assistant/AskNvip.jsx` — Alternate AskNvip component, content or interaction behavior.
- `frontend/src/pages/research/assistant/EvidencePanel.jsx` — Alternate EvidencePanel component, content or interaction behavior.
- `frontend/src/pages/research/assistant/assistant.css` — Visual layout, colors or interaction styling for assistant.
- `frontend/src/pages/research/literature/LiteratureSource.jsx` — Alternate LiteratureSource component, content or interaction behavior.
- `frontend/src/pages/research/research.css` — Visual layout, colors or interaction styling for research.
- `frontend/src/styles/accessibility.css` — Visual layout, colors or interaction styling for accessibility.
- `frontend/src/styles/interface.css` — Visual layout, colors or interaction styling for interface.
- `frontend/src/styles/navigation.css` — Visual layout, colors or interaction styling for navigation.
- `frontend/src/styles/tokens.css` — Visual layout, colors or interaction styling for tokens.
- `frontend/tests/audio.test.js` — Test coverage for audio.

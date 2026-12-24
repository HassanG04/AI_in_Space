# NVIP engineering reference

[Project README](../README.md) · [Data engineering evidence](nvip-data-engineering.md)

## Local, preview and hosted operation

The [README quick start](../README.md#run-on-windows) runs the local Python service and Vite separately. Match deployment CI with Python 3.12 and Node.js 24. The service defaults to port 8000. With a local build in `frontend/dist`, the backend can serve the app and its same-origin APIs together. The opt-in satellite route uses the checked-in ONNX files. The research assistant requires a first-time download of pinned model assets before CPU inference. Training dependencies and bulk imagery are separate from the runtime. [Runtime requirements](../AI/runtime-requirements.txt) · [RAG asset installer](../AI/rag/assets.py) · [Vegetation release](../AI/evaluations/2026-12-06/release-selection.md)

| Configuration | Purpose |
| --- | --- |
| `PORT` | Python service port. Defaults to 8000. |
| API proxy | For local development, point the Vite server at the local Python service. |
| Hosted access | Use an active session for data, models and workspaces. Keep credentials on the server. |

## Access

Sign in to use the catalog, scientific tools and assistant. Role and membership checks apply. The site uses same-origin requests and limits request rates and response sizes.

## Testing and reproducibility

From the repository root, install scoped dependencies for the selected checks. Start with the read-only documentation and source checks before running workflows that prepare or write artifacts.

```powershell
python scripts/validate_docs.py
python scripts/validate_project_data.py
python scripts/validate_shahd_ai_data.py --data data/AI_Data
python -m unittest discover -s tests -v
node --test tests/test_imagery_client.cjs
```

From `frontend/`, use `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd exec playwright install chromium`, `npm.cmd run test:e2e` and `npm.cmd run test:a11y`. Real hosted and authenticated checks are conditional and described in the test docs. [Browser tests and fixtures](../frontend/TESTING.md) · [Release checklist](../frontend/RELEASE_VERIFICATION.md) · [Accessibility baseline](../frontend/ACCESSIBILITY_BASELINE.md)

The [docs CI workflow](../.github/workflows/docs-ci.yml) checks repository documentation, collected data and selected implementation tests. The [deployment workflow](../.github/workflows/deploy-exoplanet-demo.yml) packages the frontend, scientific backend and relevant model assets, deploys to App Service, compares the health revision with the build commit and exercises selected API paths. Provisioning and grants for Azure SQL are covered by [Azure connection setup](setup/azure-connection.md) and [research and accounts setup](setup/research-communication.md). Run reproducibility checks against the declared corpus, checksums, splits and artifact versions. [Catalog and transit reproduction](../AI/README.md) · [RAG reproduction](../AI/models/research-rag-v1/README.md) · [Imagery data](../data/Imagery_Data/README.md)

The Python static handler serves `/audio/narration/` as well as `/audio/music/`. The deployment workflow compares all three packaged narration clips to their source assets, then checks that the deployed URLs return `audio/mpeg` and the same bytes. The final hosted browser pass should exercise playback and captions. [Narration control](../frontend/src/pages/public/VoicesEncounter.jsx) · [Python static routes](../AI/app.py) · [Deployment workflow](../.github/workflows/deploy-exoplanet-demo.yml)

Profile and password editing require the [account migration](setup/account-management.md). The database administrator applies and verifies it separately from the website deployment.

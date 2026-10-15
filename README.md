# NASA Visual Intelligence Platform (NVIP)

> **From Raw NASA Data to Research Intelligence**  
> A proposed cloud-native, reproducible research platform for exploring NASA imagery, investigating exoplanet candidates, and learning from scientific datasets.

![Status](https://img.shields.io/badge/status-planning%20%26%20source%20validation-2563eb) ![Project](https://img.shields.io/badge/project-academic%20MVP-64748b) ![Features](https://img.shields.io/badge/features-13-0f766e) ![Data](https://img.shields.io/badge/data-NASA%20%2F%20MAST-475569)

**Project status:** documentation and source-validation stage. Models, integrations, data access, deployments, and accuracy claims are **not yet verified or implemented**. The proposed architecture and timelines below are design targets, not completed work.

**Repository:** [HassanG04/AI_in_Space](https://github.com/HassanG04/AI_in_Space).
The repository already has an initial history and sample catalog files. The current
local preparation, verified state, validation commands and publication steps are
recorded in [the repository setup report](docs/setup/repository-readiness.md).
The [existing data folder](https://github.com/HassanG04/AI_in_Space/tree/main/data)
contains `Kepler_OoI.csv`, `TESS_OoI.csv`, `K2_Planets.csv` and `data_links.docx`.
These supplied samples still need source, units and suitability checks before use.

## Why NVIP?

NASA science data is spread across imagery archives, mission catalogs, and telescope observations, with different identifiers, formats, metadata and processing needs. NVIP aims to make selected data discoverable, comparable, traceable, and explainable in one workflow. It has **two main research experiences** supported by a **shared lakehouse and ML infrastructure**.

| Visual Intelligence Explorer | Exoplanet Candidate Explorer |
|---|---|
| Browse NASA observations by mission, instrument, location and date. | Explore Kepler/TESS planet candidates and host-star metadata. |
| Zoom, pan, compare images across time, and annotate regions. | Visualize light curves and evaluate planet-like transit signals. |
| Use computer vision to flag *possible* changes for review. | Show **candidate confidence** separately from **research priority**, with evidence and limitations. |

For learners and research teams, the concept also includes dataset preparation, a source-grounded assistant, guided education, collaborative workspaces, exports, accessibility, and a lunar mission simulation.

## System at a glance

```mermaid
flowchart LR
    A[Selected NASA / MAST sources] --> B[Azure Data Factory ingestion]
    B --> C[(ADLS Gen2 Bronze: raw + provenance)]
    C --> D[Databricks / PySpark validation & preparation]
    D --> E[(ADLS Gen2 Silver: standardized)]
    E --> F[Feature engineering + metadata catalog]
    F --> G[(ADLS Gen2 Gold / Delta: analysis-ready)]
    G --> H[MLflow-tracked CV / exoplanet models]
    G --> I[SQL / Synapse analytical serving]
    H --> I
    I --> J[Unified NVIP web app / API]
    I --> K[Power BI dashboards]
    J --> L[Visual Explorer]
    J --> M[Candidate Explorer]
    J --> N[Student & research tools]
```

This is the **target** Azure architecture described in the proposal, not a claim that infrastructure has been provisioned. See [pipeline.md](pipeline.md) for the local-first validation path, contracts and testing gates.

## The 13 features and owners

The **13 feature IDs** below come from the team's detailed feature notes. The proposal uses a different, higher-level numbering system for its two primary modules; these IDs are the canonical IDs for implementation planning.

| # | Feature | Owner | MVP treatment |
|---|---|---|---|
| 1 | Data Discovery & Profiling | **Fares Hesham** | Core |
| 2 | Automatic Data Preparation & Visualization | **Fares Hesham** | Core, controlled datasets |
| 3 | Visual Intelligence Explorer & Image Comparison | **Hassan Gebril** | Core |
| 4 | AI Change Detection | **Hassan Gebril** | Baseline + review disclaimer |
| 5 | Image Annotations | **Hassan Gebril** | Core |
| 6 | Exoplanet Candidate Explorer | **Fares Ahmed** | Core |
| 7 | Light Curve Analysis & Candidate Confidence | **Zeina Emad** | Core, measured baseline |
| 8 | Research Priority Scoring | **Fares Ahmed** | Core, transparent prototype |
| 9 | AI Research Assistant | **Shahd Usama** | Limited, grounded prototype |
| 10 | Student Experience + Lunar Mission Simulator | **Shahd Usama** | Guided learning first; simulator stretch |
| 11 | Research Workspace | **Shahd Usama** | Basic save/reopen first |
| 12 | Reports & Export | **Shahd Usama** | Basic CSV/JSON/PDF design; advanced later |
| 13 | Accessibility | **Shahd Usama** | Baseline requirement from day one |

**Owner instructions:** [FaresAhmed.md](FaresAhmed.md) · [Fareshesham.md](Fareshesham.md) · [Hassan.md](Hassan.md) · [Zeina.md](Zeina.md) · [Shahd.md](Shahd.md)

## Team and branch ownership

| Engineer | Git branch | Focus |
|---|---|---|
| Fares Ahmed | `fares-ahmed` | Exoplanet candidate metadata, ranking |
| Fares Hesham | `fares-hesham` | General NASA datasets, profiling, preparation |
| Hassan Gebril | `hassan-gebril` | Imagery sources, comparison, changes, annotations |
| Shahd Usama | `shahd-usama` | AI knowledge, student UX, workspace, exports, accessibility |
| Zeina Emad | `zeina-emad` | Kepler/TESS light curves, labels, confidence model |

There are **five engineer branches plus the protected `main` branch** (six branches total). Every engineer uses **their own branch** and opens pull requests; **the repository administrator alone authorizes and completes merges to `main`**. Branch protections/repository rules must be configured in GitHub to enforce this; simply writing the policy here does not enforce access control. See [github.md](github.md).

## MVP demonstration paths

**Visual path:** choose a trusted NASA image source → load two images of the *same area* at different dates → validate and align → compare → highlight possible changes → annotate and save with source/model provenance.

**Exoplanet path:** ingest a small Kepler/TESS sample and catalog labels → standardize light curves → train/evaluate an honest baseline → show candidate confidence (only as a probability if calibrated) → compute a **separate** explainable research-priority score → display limitations and next steps.

Both paths must reuse the core source registry, provenance model, Bronze/Silver/Gold conventions, quality checks, and serving interface. **A candidate is not a confirmed planet; a priority score is not proof of habitability.**

## Getting started (engineers)

1. Read [the proposal](docs/references/NASA%20Visual%20Intelligence%20Platform%20Proposal.pdf) and [the detailed feature notes](docs/references/Nasa%20Features.md), then your assigned `.md` file.
2. Read [roadmap.md](roadmap.md), [pipeline.md](pipeline.md), [github.md](github.md), and [AGENTS.md](AGENTS.md).
3. Ask the admin to complete GitHub branch protection and assign your GitHub username before pushing code.
4. Clone the initialized repository, then check out your assigned branch:

   ```bash
   git clone https://github.com/HassanG04/AI_in_Space.git
   cd AI_in_Space
   git fetch origin
   git switch --track origin/<YOUR_ASSIGNED_BRANCH>
   ```

5. Create a source investigation record from [the research template](docs/templates/source-investigation.md) and put it under `research/<your-branch>/`. Validate real sample downloads and metadata rather than relying on a landing-page link.
6. Commit evidence, tests and documentation to your own branch; open a **draft pull request** to `main` when ready for technical feedback.

There is **no production application to run yet**. The runtime, environment configuration, dependency locks and automated scientific tests will be added after source suitability and interface contracts are accepted; do not invent setup commands or green test badges before they exist. Documentation structure can be checked with `python scripts/validate_docs.py`.

## Proposed delivery checkpoints

| Checkpoint | Proposed deadline | Evidence |
|---|---|---|
| All members review proposal and 13 features | **16 Oct 2026** | Questions, understanding and agreed split |
| Source and schema feasibility gate | **22 Oct 2026** | Tested sample + metadata + source investigation for every lane |
| End-to-end controlled-data MVP | **3 Dec 2026** | Reproducible visual + candidate demos |
| Demo, documentation, review and freeze | **24 Dec 2026** | Admin-accepted PRs, provenance, tests and presentation |

Dates are **planning proposals** beginning 16 Oct 2026; the admin should confirm the team's availability, data access and Azure budget before freezing dates. The full week-by-week plan is in [roadmap.md](roadmap.md).

## Collaboration with Codex and Antigravity

Both agents are **assistants, not privileged maintainers**. They collaborate through versioned GitHub issues, clearly owned files, branch-specific commits, PR comments and written handoff notes. Use **Codex** for code, data contracts, tests and pipelines; use **Antigravity** for UX/flows, documentation, research evidence and integration review (roles may be changed by the admin). Never run two agents writing into the same checkout simultaneously. See [AGENTS.md](AGENTS.md), [ANTIGRAVITY.md](ANTIGRAVITY.md), and [github.md](github.md).

## Docs index

- [pipeline.md](pipeline.md) — ingestion, lakehouse, metadata, ML, QA, contracts, dependencies.
- [roadmap.md](roadmap.md) — phases, milestone dates, critical dependencies, release criteria.
- [github.md](github.md) — repo setup, five branches, security, PR and admin-only merge policy.
- [AGENTS.md](AGENTS.md) — Codex-wide executable working contract.
- [ANTIGRAVITY.md](ANTIGRAVITY.md) — Antigravity coordination and handoffs.
- [research template](docs/templates/source-investigation.md) — mandatory dataset suitability report.
- [desktop agent launch prompts](docs/agent-launch-prompts.md) — ready-to-paste Codex/Antigravity kickoff and review instructions.
- [source references](docs/references/) — user-provided academic proposal and 13-feature specification.
- [repository setup report](docs/setup/repository-readiness.md) — verified Git state, bootstrap scope and admin handoff.
- [first research issue drafts](docs/issues/README.md) — five owner-scoped source-feasibility tasks, not yet published.
- [branch synchronization and protection status](docs/setup/branch-sync.md) — automatic updates from main, conflict handling and verified protection limits.

## Scientific integrity and project scope

- Preserve observation date, coordinates/target, mission, instrument, licensing/access constraints, source URL, processing level and derived-data lineage wherever available.
- Disclose missing metadata, class imbalance, model uncertainty, image registration limitations and simulator assumptions.
- Do not present an ML score as a physical fact or claim NASA endorsement, real-time access or validated performance without evidence.
- No credentials, raw multi-GB assets or proprietary/restricted datasets in Git; reference them by manifest and reproducible download instructions instead.

**Source basis:** *NASA Visual Intelligence Platform Proposal*, especially pp. 2–11 (architecture, MVP, milestones and risks), and *Nasa Features.md* (features 1–13 and sample UX). This README is a delivery plan derived from those documents; branch names, weekly dates and agent roles are **implementation recommendations**.

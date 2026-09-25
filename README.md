# AI in Space: NASA Visual Intelligence Platform

**From raw NASA data to research intelligence.**

The NASA Visual Intelligence Platform (NVIP) is a proposed cloud-native platform that brings NASA imagery, mission metadata, astronomical catalogs, and exoplanet light curves into one scientific analysis workflow. It aims to help students and researchers explore observations, understand changes, and identify promising candidates for further investigation.

The project combines two modules, the **Visual Intelligence Explorer** and the **Exoplanet Candidate Explorer**, on a shared data and AI infrastructure.

> **Project status:** Proposal and planning stage. This repository currently contains project documentation and initial datasets. The capabilities, architecture, and deliverables below describe the planned implementation.

Read the full [NASA Visual Intelligence Platform Proposal](NASA%20Visual%20Intelligence%20Platform%20Proposal.pdf).

## Why this project?

NASA observations vary across missions, instruments, formats, resolutions, and timestamps. Large images can be expensive to process, while exoplanet light curves require careful handling of noise, missing values, instrumental effects, and rare planetary signals.

NVIP aims to connect data discovery, preparation, AI analysis, and scientific interpretation in a reproducible workflow. Its central objective is to help users understand what changed, what is scientifically interesting, and what deserves investigation next.

## Project objectives

1. **Build a reusable Azure lakehouse** that supports imagery and exoplanet analysis through shared ingestion, storage, processing, metadata, and serving services.
2. **Prepare trustworthy scientific datasets** by converting raw imagery, catalogs, and light curves into validated, standardized, analysis-ready data while preserving source lineage.
3. **Enable interactive visual exploration** with search, efficient navigation of large images, comparison across timestamps, and annotations linked to the original observations.
4. **Apply computer vision** to detect changes, segment regions, recognize features, discover similar imagery, and highlight anomalies.
5. **Identify promising exoplanet candidates** using machine learning on Kepler/TESS light curves and catalog features.
6. **Provide explainable research prioritization** by keeping candidate confidence separate from research-priority scores based on habitability proxies, observation quality, novelty, and missing evidence.
7. **Make results accessible** through a unified web application, APIs, Power BI dashboards, and a natural-language assistant grounded in source data and generated analytics.
8. **Support reproducible research** with versioned datasets, tracked experiments, registered models, and traceable inference outputs.
9. **Support education and research access** through a proposed Students (Free) and Researchers (Pro) product model.
10. **Encourage collaboration** through research communities and dedicated workspaces for universities and research centers, with institution-specific licensing.

## Planned platform modules

| Module | Purpose | Planned capabilities |
| --- | --- | --- |
| **Visual Intelligence Explorer** | Explore and analyze NASA imagery across missions and time. | Mission/date/instrument filters; tiled image navigation; side-by-side, swipe, and overlay comparisons; change detection; annotations; saved analysis sessions. |
| **Exoplanet Candidate Explorer** | Support candidate assessment and follow-up prioritization. | Searchable candidate catalog; raw and processed light curves; planetary and stellar attributes; candidate confidence; research-priority scores; explanations and missing-evidence indicators. |
| **AI Research Assistant** | Help users ask questions about observations and analysis results. | Natural-language queries, source-grounded summaries, candidate comparisons, and explanations linked to data provenance. |

Candidate confidence describes how strongly a signal appears planet-like. Research priority describes the value of further study. A high score does not establish that a candidate is a confirmed exoplanet or that it is habitable; the platform is intended to support expert review and follow-up observations.

## Proposed architecture

Both scientific modules will reuse the same platform services, with domain-specific processing where needed.

```mermaid
flowchart TD
    A["NASA / MAST sources"] --> B["Azure Data Factory: ingestion"]
    B --> C["ADLS Gen2 Bronze: raw data"]
    C --> D["Databricks / PySpark: validation and processing"]
    D --> E["ADLS Gen2 Silver: standardized data"]
    E --> F["Feature engineering and unified metadata catalog"]
    F --> G["ADLS Gen2 Gold / Delta: analysis-ready outputs"]
    G --> H["MLflow: experiments and model registry"]
    H --> I["Inference and serving"]
    I --> J["Synapse / SQL: analytical marts"]
    J --> K["Power BI and NVIP web application"]
```

The lakehouse will organize data into three layers:

| Layer | Role | Example data |
| --- | --- | --- |
| **Bronze** | Preserve immutable source products and metadata. | Original imagery, FITS files, catalogs, and light curves. |
| **Silver** | Validate, clean, and standardize scientific data. | Normalized light curves, imagery metadata, stellar attributes, and consistent identifiers. |
| **Gold** | Serve analytics, model features, and research outputs. | Image embeddings, change detections, candidate predictions, research-priority scores, and mission statistics. |

The metadata catalog will connect source identifiers, observation times, targets, processing history, dataset versions, and model outputs. Planned MLflow tracking will make training and inference reproducible.

## Minimum viable product

The initial implementation will demonstrate two complete workflows using controlled datasets:

- **Visual intelligence:** Ingest a NASA imagery subset, standardize metadata, compare an area at two timestamps, run alignment and change detection, display highlighted regions, and save an annotation with source and model lineage.
- **Exoplanet intelligence:** Ingest Kepler/TESS light curves and catalog labels, preprocess observations, create features, train and track models, score unseen candidates, and display explained research priorities in the Candidate Explorer and Power BI.

Both demonstrations will reuse the shared ingestion, lakehouse, processing, model tracking, analytics, and serving infrastructure.

## Implementation roadmap

| Phase | Planned outcome |
| --- | --- |
| **1. Foundation** | Inventory sources, define schemas, establish lakehouse storage, and build ingestion, lineage, and data-quality checks. |
| **2. Domain processing** | Standardize and tile imagery; preprocess light curves and engineer features. |
| **3. AI models** | Develop visual change detection, candidate classification, explainable priority scoring, and MLflow model tracking. |
| **4. Serving and analytics** | Build analytical marts, APIs, Power BI dashboards, and the two explorer workspaces. |
| **5. Integration and validation** | Demonstrate end-to-end lineage, test workflows, tune performance, and complete documentation and the final presentation. |

Expected deliverables include data pipelines, curated Delta tables, a unified metadata store, AI models, reproducible training and inference workflows, application interfaces, dashboards, tests, CI/CD, and operational documentation.

Evaluation will account for class imbalance in exoplanet data rather than relying on accuracy alone. Research ranking will be assessed against expert-curated judgments, with numerical targets refined after dataset profiling and baseline evaluation.

## Repository contents

- [README.md](README.md): Project overview, objectives, proposed architecture, and roadmap.
- [NASA Visual Intelligence Platform Proposal.pdf](NASA%20Visual%20Intelligence%20Platform%20Proposal.pdf): Full project proposal, including use cases, data design, product direction, and risks.
- [data/](data/): Initial CSV datasets and a document containing data links.
  - [Kepler_OoI.csv](data/OBJ_INTERESTS/Kepler_OoI.csv)
  - [TESS_OoI.csv](data/OBJ_INTERESTS/TESS_OoI.csv)
  - [K2_Planets.csv](data/PLANETS/K2_Planets.csv)
  - [data_links.docx](data/data_links.docx)

Setup and usage instructions will be added as the implementation becomes available.

## Team

- Shahd Usama Kassem Awad
- Fares Ahmed Lotfy Salem
- Fares Hesham Mohammed Taghian
- Hassan Mohammed Mohammed Gebril
- Zeina Emad Hamza Mohamed Hussein

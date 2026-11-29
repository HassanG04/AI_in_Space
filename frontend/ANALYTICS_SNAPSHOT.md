# Analytics & Insights

The protected workspace offers Discovery at `/analytics`, Scientific Analytics at `/analytics/scientific`, and a workflow preview at `/analytics/builder`.

## Reproduce the snapshot

From `frontend/` run:

```powershell
node scripts/generate-analytics-snapshot.mjs 2026-11-28
npm.cmd test
```

Pass the intended UTC generation date explicitly to reproduce the recorded file. The utility reads the local source files recorded in `src/pages/analytics/snapshot.json`, streams the canonical catalogs, reads four Parquet row counts from compact Thrift footers, and extracts the documented inventory and benchmark fields. It hashes source bytes with one documented exception. The benchmark JSON is hashed with LF line endings so Windows and Unix checkouts agree. The utility writes only the aggregate snapshot. No source is required at browser runtime. Running the tests reconciles the snapshot with the local sources and separate Task 08A audit expectations.

The dated snapshot uses original catalog rows and source labels. Distinct hosts are counted separately within each mission. Each measurement’s denominator is the full catalog cohort. Numeric checks distinguish blanks, invalid values and a short list of explicit audit flags. The checks include no imputation or physical-distribution filtering. The priority artifact has its own eligibility cohort and rubric. Its coverage values represent fractions of evidence weight.

Light-curve metadata counts describe four different entities or stages. The page presents them separately. Landsat-SCD v2 includes an excluded overlap buffer. DynamicEarthNet inventory and the released paired model benchmark use separate cohort definitions. The benchmark metadata records spatial overlap and per-pair direction on held-out pairs. Descriptive summaries apply only to the source snapshots.

## Later integration

Task 08C will introduce browser-local CSV import and processing. This builder preview has no upload control. Detailed physical distributions need reviewed cohort and quality policies. Live aggregates require an approved data contract and versioned provenance. Power BI needs approved report and semantic model artifacts, workspace/report/model identifiers, backend authorization and row-level access, licensing or capacity, refresh ownership, and a secure embedding configuration. Scientific Analytics uses the local snapshot independently of those requirements.

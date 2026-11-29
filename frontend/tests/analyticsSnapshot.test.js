import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { generateSnapshot, measurementStatus, snapshotUrl } from '../scripts/generate-analytics-snapshot.mjs';
import { barTrace, countSeries, percent } from '../src/pages/analytics/analyticsData.js';

const snapshot = JSON.parse(await readFile(snapshotUrl, 'utf8'));
const sum = (values) => Object.values(values).reduce((total, value) => total + value, 0);

test('checked-in snapshot reproduces from its original repository sources', async () => {
  assert.deepEqual(await generateSnapshot(snapshot.generatedOn), snapshot);
  assert.equal(snapshot.schemaVersion, 1);
  assert.ok(JSON.stringify(snapshot).length < 12_000);
});

test('catalog and priority cohorts reconcile independently with the Task 08A counts', () => {
  const [kepler, tess] = snapshot.catalogs;
  assert.deepEqual([kepler.records, kepler.hosts, tess.records, tess.hosts], [9564, 8214, 8148, 7826]);
  assert.deepEqual(kepler.dispositions, { CONFIRMED: 2748, CANDIDATE: 1977, 'FALSE POSITIVE': 4839 });
  assert.deepEqual(tess.dispositions, { PC: 4824, FP: 1314, CP: 814, KP: 606, APC: 488, FA: 100, Unknown: 2 });
  assert.equal(kepler.source.releaseDate, null);
  assert.equal(tess.source.releaseDate, '2026-10-01');
  for (const { records, dispositions } of snapshot.catalogs) assert.equal(sum(dispositions), records);
  assert.equal(snapshot.priority.records, 11457);
  assert.deepEqual(snapshot.priority.missions.map(({ records, categories }) => [records, ...Object.values(categories)]),
    [[4725, 69, 4548, 108], [6732, 42, 6292, 398]]);
  for (const { records, categories, coverage } of snapshot.priority.missions) {
    assert.equal(sum(categories), records);
    assert.equal(sum(coverage), records);
  }
});

test('completeness partitions each original catalog with exclusive categories and correct units', () => {
  const [kepler, tess] = snapshot.catalogs;
  assert.deepEqual(kepler.measurements.map(({ blank }) => blank), [0, 0, 363, 363, 321]);
  assert.deepEqual(tess.measurements.map(({ blank }) => blank), [112, 4, 0, 520, 184]);
  assert.deepEqual(kepler.measurements.map(({ flagged }) => flagged), [8, 0, 0, 1880, 1]);
  assert.deepEqual(tess.measurements.map(({ flagged }) => flagged), [21, 0, 0, 107, 0]);
  assert.deepEqual(kepler.measurements.map(({ invalid }) => invalid), [0, 0, 1, 0, 0]);
  assert.deepEqual(tess.measurements.map(({ invalid }) => invalid), [0, 0, 0, 0, 0]);
  for (const catalog of snapshot.catalogs) {
    assert.deepEqual(catalog.measurements.map(({ unit }) => unit), ['days', 'hours', 'ppm', 'Earth radii', 'Earth flux']);
    for (const { usable, blank, invalid, flagged } of catalog.measurements) assert.equal(usable + blank + invalid + flagged, catalog.records);
  }
  assert.equal(measurementStatus(' ', 'koi_insol'), 'blank');
  assert.equal(measurementStatus('0', 'koi_insol'), 'flagged');
  assert.equal(measurementStatus('0', 'pl_insol'), 'invalid');
  assert.equal(measurementStatus('Infinity', 'pl_rade'), 'invalid');
  assert.equal(measurementStatus('0xAB', 'koi_depth'), 'invalid');
  assert.equal(measurementStatus('2.5e1', 'pl_rade'), 'usable');
});

test('processing stages and benchmark entities keep their separate denominators', () => {
  assert.deepEqual(snapshot.lightCurves.map(({ count }) => count), [17594, 1000, 1231, 1437]);
  assert.equal(snapshot.earth.dynamicEarthNet.pairs, 900);
  assert.equal(sum(snapshot.earth.dynamicEarthNet.splits), 900);
  assert.equal(sum(snapshot.earth.landsat.splits), 2385);
  const { benchmark } = snapshot.earth;
  assert.deepEqual([benchmark.pairs, benchmark.locations, benchmark.vegetationCorrect, benchmark.waterCorrect], [120, 10, 60, 76]);
  assert.equal(percent(benchmark.meanIou, 1), '13.81%');
});

test('grouped chart data retains the actual counts and separate cohort denominators', () => {
  const traces = snapshot.priority.missions.map(({ mission, records, categories }) =>
    barTrace(countSeries(mission, Object.keys(categories), Object.values(categories), records, '--analytics'), true, '#d9b979'));
  assert.deepEqual(traces.map(({ y }) => y[2]), ['insufficient evidence', 'insufficient evidence']);
  assert.deepEqual(traces.map(({ customdata }) => customdata[2]), ['108 / 4,725', '398 / 6,732']);
  assert.deepEqual(traces.map(({ x }) => x[2].toFixed(2)), ['2.29', '5.91']);
});

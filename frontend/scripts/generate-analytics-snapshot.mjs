import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import Papa from 'papaparse';
import { parquetRowCount } from './parquet-row-count.mjs';

const repository = new URL('../../', import.meta.url);
export const snapshotUrl = new URL('../src/pages/analytics/snapshot.json', import.meta.url);
const catalogPath = 'data/Exoplanet_Data/catalogs/';
const imageryPath = 'data/Imagery_Data/gold/catalogs/';
const lightCurvePath = 'data/lightcurves/';
const metrics = [
  ['Orbital period', 'days', 'koi_period', 'pl_orbper'],
  ['Transit duration', 'hours', 'koi_duration', 'pl_trandurh'],
  ['Transit depth', 'ppm', 'koi_depth', 'pl_trandep'],
  ['Planetary radius', 'Earth radii', 'koi_prad', 'pl_rade'],
  ['Insolation', 'Earth flux', 'koi_insol', 'pl_insol'],
];

const priorities = ['high priority', 'low priority', 'insufficient evidence'];
const emptyCounts = (keys) => Object.fromEntries(keys.map((key) => [key, 0]));
const sourceUrl = (path) => new URL(path, repository);
const json = async (path) => JSON.parse(await readFile(sourceUrl(path), 'utf8'));
const numericToken = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

async function source(path, releaseDate = null, normalizeLineEndings = false) {
  const sha256 = createHash('sha256');
  if (normalizeLineEndings) {
    sha256.update((await readFile(sourceUrl(path), 'utf8')).replaceAll('\r\n', '\n'));
  } else {
    for await (const chunk of createReadStream(sourceUrl(path))) sha256.update(chunk);
  }
  return { path, sha256: sha256.digest('hex'), releaseDate,
    ...(normalizeLineEndings ? { checksumBasis: 'LF-normalized text' } : {}) };
}

export function measurementStatus(raw, field) {
  const value = raw.trim();
  if (!value) return 'blank';
  const number = Number(value);
  if (!numericToken.test(value) || !Number.isFinite(number)) return 'invalid';
  if ((field === 'koi_insol' && number === 0) ||
    (['koi_period', 'pl_orbper'].includes(field) && number > 1000) ||
    (['koi_prad', 'pl_rade'].includes(field) && number > 25)) return 'flagged';
  return number > 0 ? 'usable' : 'invalid';
}

async function catalog(mission, path, idField, hostField, dispositionField, codes, fieldIndex) {
  const measure = metrics.map(([label, unit, ...fields]) => ({
    label, unit, field: fields[fieldIndex], ...emptyCounts(['usable', 'blank', 'invalid', 'flagged']),
  }));
  const dispositions = emptyCounts(codes);
  const ids = new Set();
  const hosts = new Set();
  const dates = new Set();
  const parser = Papa.parse(Papa.NODE_STREAM_INPUT, { delimiter: ',', comments: '#', skipEmptyLines: 'greedy' });
  const input = createReadStream(sourceUrl(path));
  input.on('error', (error) => parser.destroy(error));
  input.pipe(parser);
  let header;
  for await (const row of parser) {
    if (!header) {
      header = new Map(row.map((key, index) => [key, index]));
      for (const field of [idField, hostField, dispositionField, ...measure.map(({ field }) => field)]) {
        if (!header.has(field)) throw new Error('Missing column ' + field);
      }
      continue;
    }
    if (row.length !== header.size) throw new Error('Invalid row width in ' + path);
    const id = row[header.get(idField)].trim();
    const host = row[header.get(hostField)].trim();
    if (!id || !host || ids.has(id)) throw new Error('Invalid or duplicate source identifier in ' + path);
    ids.add(id);
    hosts.add(host);
    const disposition = row[header.get(dispositionField)].trim() || 'Unknown';
    if (!Object.hasOwn(dispositions, disposition)) throw new Error('Unexpected disposition in ' + path);
    dispositions[disposition]++;
    for (const item of measure) item[measurementStatus(row[header.get(item.field)], item.field)]++;
    const date = row[header.get('release_date')]?.slice(0, 10);
    if (date) dates.add(date);
  }
  if (!ids.size) throw new Error('Empty catalog ' + path);
  return {
    mission, records: ids.size, hosts: hosts.size, idField, hostField, dispositionField,
    source: await source(path, dates.size === 1 ? [...dates][0] : null), dispositions, measurements: measure,
  };
}

async function prioritySummary() {
  const path = 'AI/models/priority_catalog.json';
  const policyPath = 'AI/models/priority_policy.json';
  const entries = await json(path);
  const policy = await json(policyPath);
  const allowed = { Kepler: ['CONFIRMED', 'CANDIDATE'], TESS: ['KP', 'CP', 'PC', 'APC'] };
  const missions = Object.entries(allowed).map(([mission, eligibleDispositions]) => ({
    mission, eligibleDispositions, records: 0, categories: emptyCounts(priorities), coverage: {},
  }));
  const ids = new Set();
  for (const entry of entries) {
    const cohort = missions.find(({ mission }) => mission === entry.mission);
    const key = entry.mission + ':' + entry.id;
    const coverage = entry.evidence_coverage;
    if (!cohort || !entry.id || ids.has(key) || entry.method !== policy.version ||
      !cohort.eligibleDispositions.includes(entry.disposition) || !priorities.includes(entry.priority) ||
      !Number.isFinite(coverage) || coverage < 0 || coverage > 1) throw new Error('Invalid priority artifact entry');
    ids.add(key);
    cohort.records++;
    cohort.categories[entry.priority]++;
    cohort.coverage[coverage] = (cohort.coverage[coverage] ?? 0) + 1;
  }
  return {
    records: entries.length, method: policy.version, weights: policy.weights,
    minimumCoverage: policy.minimum_evidence_coverage, highThreshold: policy.high_priority_threshold,
    source: await source(path), policySource: await source(policyPath), missions,
  };
}

export async function generateSnapshot(generatedOn) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(generatedOn) ||
    new Date(generatedOn).toISOString().slice(0, 10) !== generatedOn) throw new Error('Supply a valid YYYY-MM-DD generation date');
  const catalogs = await Promise.all([
    catalog('Kepler', catalogPath + 'Kepler.csv', 'kepoi_name', 'kepid', 'koi_disposition',
      ['CONFIRMED', 'CANDIDATE', 'FALSE POSITIVE'], 0),
    catalog('TESS', catalogPath + 'Tess.csv', 'toi', 'tid', 'tfopwg_disp', ['PC', 'FP', 'CP', 'KP', 'APC', 'FA', 'Unknown'], 1),
  ]);
  const lightCurves = await Promise.all([
    ['Bronze target signals', 'bronze/targets.parquet'],
    ['Planned stars', 'bronze/download_plan.parquet'],
    ['Light-curve manifest rows', 'bronze/lc_manifest.parquet'],
    ['Silver signal metadata rows', 'silver/silver_signals.parquet'],
  ].map(async ([label, name]) => {
    const path = lightCurvePath + name;
    return { label, count: await parquetRowCount(sourceUrl(path)), source: await source(path) };
  }));
  const dynamicPath = imageryPath + 'dynamic-earthnet-quality-v1.json';
  const landsatPath = imageryPath + 'landsat-scd-quality-v2.json';
  const benchmarkPath = 'docs/research/hassan-gebril/results/paired-model-benchmark.json';
  const [dynamic, landsat, benchmark] = await Promise.all([json(dynamicPath), json(landsatPath), json(benchmarkPath)]);
  const { test } = benchmark.candidates[benchmark.winner];
  return {
    schemaVersion: 1, generatedOn,
    conventions: {
      catalog: 'Count one source row per unique mission-qualified signal ID. Hosts are distinct source host identifiers within each mission.',
      completeness: 'Divide by all source records in the mission. Categories are exclusive. Blank means empty; invalid means nonnumeric, nonfinite or nonpositive; audited flags take precedence over the nonpositive rule. Usable means finite and positive without a listed flag.',
      flags: 'Flag periods above 1,000 days, radii above 25 Earth radii, and the Kepler insolation zero. Other source quality flags and measurement lineage are outside this check.',
      limitations: 'These selected catalogs differ in observations and vetting. Their distributions describe these snapshots. Underlying measurements may include fitted or estimated catalog values.',
    },
    catalogs,
    priority: await prioritySummary(),
    lightCurves,
    earth: {
      dynamicEarthNet: { pairs: dynamic.annual_pairs, observations: dynamic.monthly_observations,
        splits: dynamic.pair_counts, source: await source(dynamicPath) },
      landsat: { pairs: landsat.prepared_pairs, splits: landsat.split_pairs, source: await source(landsatPath) },
      benchmark: { model: benchmark.model_id, meanIou: test.macro_iou, pairs: test.pairs,
        locations: Object.keys(test.location_counts).length, grid: benchmark.evaluation_grid,
        vegetationCorrect: test.net_direction.vegetation.correct, waterCorrect: test.net_direction.water.correct,
        source: await source(benchmarkPath, null, true) },
    },
    references: await Promise.all([
      source('data/catalog/column_dictionary.csv'),
      source('docs/candidate-catalog.md'),
    ]),
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const generatedOn = process.argv[2] ?? new Date().toISOString().slice(0, 10);
  const result = await generateSnapshot(generatedOn);
  await writeFile(snapshotUrl, JSON.stringify(result, null, 2) + '\n');
  console.log('Wrote ' + fileURLToPath(snapshotUrl));
}

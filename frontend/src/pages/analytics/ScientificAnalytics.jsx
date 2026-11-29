import { Activity, ChartNoAxesCombined, Database, Globe2, Telescope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import AnalyticsChart from './AnalyticsChart.jsx';
import { countSeries, number, percent } from './analyticsData.js';
import snapshot from './snapshot.json';
import './analytics.css';

const { catalogs, priority, lightCurves, earth, conventions } = snapshot;
const colors = ['--analytics', '--celestial-blue'];
const dispositionCharts = catalogs.map(({ mission, records, dispositions }, index) => [
  countSeries(mission, Object.keys(dispositions), Object.values(dispositions), records, colors[index]),
]);
const priorityCharts = priority.missions.map(({ mission, records, categories }, index) =>
  countSeries(mission, Object.keys(categories), Object.values(categories), records, colors[index]));
const coverages = [...new Set(priority.missions.flatMap(({ coverage }) => Object.keys(coverage)))].sort((a, b) => Number(a) - Number(b));
const coverageCharts = priority.missions.map(({ mission, records, coverage }, index) =>
  countSeries(mission, coverages.map((value) => Math.round(100 * Number(value)) + '%'),
    coverages.map((value) => coverage[value] ?? 0), records, colors[index]));
const missingCharts = catalogs.map(({ mission, records, measurements }, index) =>
  countSeries(mission, measurements.map(({ label }) => label), measurements.map(({ blank }) => blank), records, colors[index]));
const sections = [
  ['mission-catalogs', 'Mission catalogs'], ['source-dispositions', 'Dispositions'], ['research-priority', 'Research priority'],
  ['data-completeness', 'Completeness'], ['light-curve-processing', 'Light curves'], ['earth-benchmarks', 'Earth benchmarks'],
  ['analytics-provenance', 'Provenance'],
];

function SourceLine({ sources }) {
  return <p className="analytics-source">{sources.map(({ path }) => <code key={path}>{path}</code>)}</p>;
}

function MetricStrip({ items }) {
  return <dl className="analytics-metrics">
    {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

function CompletenessTable({ catalog }) {
  const { mission, records, measurements } = catalog;
  return (
    <table className="analytics-table">
      <caption>{mission} source measurements. Each percentage uses {number(records)} records.</caption>
      <thead><tr>{['Measurement', 'Usable', 'Blank', 'Invalid', 'Flagged'].map((label) =>
        <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{measurements.map(({ label, field, unit, ...counts }) => (
        <tr key={field}>
          <th scope="row">{label}<span className="analytics-field"><code>{field}</code> · {unit}</span></th>
          {['usable', 'blank', 'invalid', 'flagged'].map((key) => <td key={key}>
            {number(counts[key])}<span className="analytics-field">{percent(counts[key], records)}</span>
          </td>)}
        </tr>
      ))}</tbody>
    </table>
  );
}

function EarthOverview() {
  const { dynamicEarthNet, landsat, benchmark } = earth;
  return (
    <section className="analytics-section" id="earth-benchmarks">
      <h2><Globe2 aria-hidden="true" size={23} /> Earth Observation benchmarks</h2>
      <div className="analytics-route-grid">
        <div className="analytics-split">
          <h3>DynamicEarthNet inventory</h3>
          <p>{number(dynamicEarthNet.observations)} monthly observations and {number(dynamicEarthNet.pairs)} annual pairs. Split by location.</p>
          <MetricStrip items={['train', 'val', 'test'].map((key) =>
            [key === 'val' ? 'Validation pairs' : key[0].toUpperCase() + key.slice(1) + ' pairs', number(dynamicEarthNet.splits[key])])} />
          <SourceLine sources={[dynamicEarthNet.source]} />
        </div>
        <div className="analytics-split">
          <h3>Landsat-SCD v2 inventory</h3>
          <p>{number(landsat.pairs)} prepared pairs, including an overlap buffer excluded from experiments.</p>
          <MetricStrip items={[
            ['Train pairs', number(landsat.splits.train)], ['Validation pairs', number(landsat.splits.validation)],
            ['Test pairs', number(landsat.splits.test)], ['Excluded pairs', number(landsat.splits.excluded_overlap_buffer)],
          ]} />
          <SourceLine sources={[landsat.source]} />
        </div>
      </div>
      <div className="analytics-release">
        <h3>Released model benchmark <code>{benchmark.model}</code></h3>
        <p>{benchmark.pairs} held-out DynamicEarthNet compressed-RGB pairs from {benchmark.locations} locations, evaluated on a {benchmark.grid} × {benchmark.grid} grid.</p>
        <MetricStrip items={[
          ['Mean change-mask IoU', percent(benchmark.meanIou, 1)],
          ['Correct vegetation net direction', benchmark.vegetationCorrect + ' / ' + benchmark.pairs],
          ['Correct water net direction', benchmark.waterCorrect + ' / ' + benchmark.pairs],
        ]} />
        <p>IoU averages spatial intersection over union across four change directions. Net direction scores the direction of change per pair. Both describe the evaluation cohort.</p>
        <SourceLine sources={[benchmark.source]} />
      </div>
    </section>
  );
}

function Provenance() {
  const sources = [
    ...catalogs.map(({ source }) => source), priority.source, priority.policySource,
    ...lightCurves.map(({ source }) => source), ...Object.values(earth).map(({ source }) => source), ...snapshot.references,
  ];
  return (
    <section className="analytics-section" id="analytics-provenance">
      <h2><Database aria-hidden="true" size={23} /> Provenance and methodology</h2>
      <p>Snapshot schema v{snapshot.schemaVersion} · generated <time dateTime={snapshot.generatedOn}>{snapshot.generatedOn}</time>.</p>
      <p>{conventions.catalog} {conventions.limitations} The snapshot is a provisional frontend selection.</p>
      <details className="analytics-provenance">
        <summary>Repository sources, releases, and SHA-256 checksums</summary>
        <dl>{sources.map(({ path, sha256, releaseDate, checksumBasis }) => <div key={path}>
          <dt><code>{path}</code></dt>
          <dd>{releaseDate ? 'Source release ' + releaseDate : 'Source release date unavailable'}<br />
            <code>{sha256}</code>{checksumBasis && <> ({checksumBasis})</>}</dd>
        </div>)}</dl>
      </details>
    </section>
  );
}

export default function ScientificAnalytics() {
  const { session, preview } = useAuth();
  const researcher = (session?.role ?? preview?.role) === 'researcher';

  return (
    <div className="analytics-workspace" data-destination="analytics">
      <header className="analytics-intro">
        <Link to="/analytics">Analytics &amp; Insights</Link>
        <h1>Scientific Analytics</h1>
        <p className="analytics-meta"><ChartNoAxesCombined aria-hidden="true" size={18} /> Repository snapshot v{snapshot.schemaVersion} · <time dateTime={snapshot.generatedOn}>{snapshot.generatedOn}</time></p>
        <p>{researcher
          ? 'Inspect versioned cohorts, source-qualified measurements, denominator rules, and evaluation provenance.'
          : 'See how scientists summarize catalog records, check which measurements are available, and evaluate satellite models.'}</p>
      </header>
      <nav className="analytics-jump" aria-label="Scientific analytics sections">
        {sections.map(([id, label]) => <a key={id} href={'#' + id}>{label}</a>)}
      </nav>

      <section className="analytics-section analytics-catalogs" id="mission-catalogs">
        <h2><Telescope aria-hidden="true" size={23} /> Mission catalog overview</h2>
        <p>Catalog records count signals selected for study. A host can have multiple records.</p>
        <div className="analytics-route-grid">{catalogs.map(({ mission, records, hosts, idField, hostField, source }) => (
          <article className="analytics-route" key={mission}>
            <h3>{mission}</h3>
            <MetricStrip items={[[mission === 'Kepler' ? 'KOI records' : 'TOI records', number(records)], ['Distinct host identifiers', number(hosts)]]} />
            {researcher && <p className="analytics-note">Unique <code>{idField}</code> records and distinct <code>{hostField}</code> values within this mission.</p>}
            <SourceLine sources={[source]} />
          </article>
        ))}</div>
      </section>

      <section className="analytics-section" id="source-dispositions">
        <h2>Source disposition distributions</h2>
        <p>Bars count the original catalog labels within each mission. Labels reflect catalog vetting. The TESS Unknown bucket contains blank source dispositions.</p>
        {researcher && <p className="analytics-note">Kepler uses <code>koi_disposition</code> and TESS uses <code>tfopwg_disp</code>. Each catalog keeps its own category vocabulary and selection process.</p>}
        <div className="analytics-route-grid">{catalogs.map(({ mission, records, source }, index) => (
          <div key={mission} className="analytics-chart-group">
            <p className="analytics-note">Source cohort of {number(records)} {mission} records</p>
            <AnalyticsChart title={mission + ' dispositions'} series={dispositionCharts[index]} axis="Catalog records" />
            <SourceLine sources={[source]} />
          </div>
        ))}</div>
      </section>

      <section className="analytics-section" id="research-priority">
        <h2>Research prioritization</h2>
        <p>{number(priority.records)} eligible artifact entries under <code>{priority.method}</code>. The rubric guides follow-up with available evidence. It does not measure habitability or confirmation probability.</p>
        <p className="analytics-note">{priority.missions.map(({ mission, records }) => mission + ' ' + number(records)).join(' · ')} eligible entries</p>
        {researcher && <p className="analytics-note">{priority.missions.map(({ mission, eligibleDispositions }) =>
          mission + ' includes ' + eligibleDispositions.join(', ')).join('. ')}. High priority starts at {priority.highThreshold} when radius, insolation, and at least {percent(priority.minimumCoverage, 1)} of rubric weight are available.</p>}
        <div className="analytics-route-grid">
          <AnalyticsChart title="Priority category" series={priorityCharts} axis="Share of eligible cohort" asPercent />
          <AnalyticsChart title="Weighted evidence coverage" series={coverageCharts} axis="Share of eligible cohort" asPercent />
        </div>
        <p className="analytics-note">Coverage is the fraction of rubric weight with available inputs. The coverage chart groups entries by that fraction.</p>
        <SourceLine sources={[priority.source, priority.policySource]} />
      </section>

      <section className="analytics-section" id="data-completeness">
        <h2>Scientific data completeness</h2>
        <p>Each share uses all {number(catalogs[0].records)} Kepler or {number(catalogs[1].records)} TESS source records. Blank cells represent missing values. The checks display invalid and flagged values separately.</p>
        <AnalyticsChart title="Blank measurement cells by mission" series={missingCharts} axis="Share of source records" asPercent />
        <div className="analytics-completeness">{catalogs.map((catalog) =>
          <CompletenessTable key={catalog.mission} catalog={catalog} />)}</div>
        <details open={researcher}>
          <summary>Inclusion and quality rules</summary>
          <p>{conventions.completeness} {conventions.flags} The checks use original catalog fields and apply no imputation.</p>
        </details>
        <SourceLine sources={catalogs.map(({ source }) => source)} />
      </section>

      <section className="analytics-section" id="light-curve-processing">
        <h2><Activity aria-hidden="true" size={23} /> Light-curve processing overview</h2>
        <p>Each count comes from a separate metadata table. Signals, planned stars, manifest rows, and Silver metadata rows describe different entities and stages.</p>
        <MetricStrip items={lightCurves.map(({ label, count }) => [label, number(count)])} />
        <SourceLine sources={lightCurves.map(({ source }) => source)} />
      </section>

      <EarthOverview />
      <section className="analytics-section analytics-bi">
        <h2>Power BI reports</h2>
        <p>Report integration is pending. NVIP needs an approved report and identifiers, an authorized embedding configuration, licensing or capacity, and a refresh owner.</p>
      </section>
      <Provenance />
    </div>
  );
}

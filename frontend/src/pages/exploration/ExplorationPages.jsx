import { scrollSection } from '../../hooks/scrollSection.js';
import { ArrowUpRight } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAudio } from '../../features/audio/context.js';
import { useAuth } from '../../hooks/useAuth.js';
import { imagery } from '../public/imagery.js';
import { number } from '../analytics/analyticsData.js';
import { lightCurveFollowUp, snapshot } from './methodology/evidence.js';
import { Architecture, DataCatalog, Pipeline } from './methodology/MethodologyExplorer.jsx';
import { MethodologyMethods } from './methodology/MethodologyMethods.jsx';
import LandingTransit from '../public/LandingTransit.jsx';
import learningCards from '../../../../data/last version chatbot/GOLD/student_learning/knowledge_cards.jsonl?raw';
import './methodology/methodology.css';

const lessons = learningCards.trim().split('\n').map(line => JSON.parse(line));

const sections = [
  ['scientific-data-catalog', 'Scientific Data Catalog', 'What do we observe?'],
  ['data-pipeline', 'Data Engineering Pipeline', 'How is data prepared?'],
  ['ai-methodology', 'AI & Methodology', 'What do models infer?'],
  ['system-architecture', 'System Architecture', 'How do results reach us?'],
  ['scientific-integrity', 'Scientific Integrity', 'How can we verify them?'],
];

export default function Methodology() {
  const { session } = useAuth();
  const { hash, search, state } = useLocation();
  const { onNavigationClick } = useAudio();
  const researcher = (session?.role) === 'researcher';
  const image = imagery.analytics;
  useEffect(() => {
    const id = hash.slice(1);
    if (id !== 'learning-cards' && !sections.some(([section]) => section === id)) return;
    const target = document.getElementById(id);
    scrollSection(target);
  }, [hash]);
  return (
    <div className={session ? 'methodology methodology--workspace' : 'frame methodology'} data-destination="methodology">
      <header className="methods-hero">
        <div>
          <h1>Behind the Science</h1>
          <p className="methods-headline">From a signal to evidence.</p>
          <p>Start with a dip in starlight. Follow the measurements through preparation, prediction and review. Compare that journey with a pair of satellite images or a cited research passage.</p>
          <dl className="methods-overview-counts">
            {snapshot.catalogs.map(({ mission, records }) => <div key={mission}>
              <dt>{mission} catalog records</dt><dd>{number(records)}</dd>
            </div>)}
            <div><dt>DynamicEarthNet annual pairs</dt><dd>{number(snapshot.earth.dynamicEarthNet.pairs)}</dd></div>
          </dl>
        </div>
        <figure className="methods-hero-image">
          <img src={image.src} width={image.width} height={image.height} alt={image.alt} />
          <figcaption><strong>WASP-39 b transit light curves</strong> · Observational illustration. <a href={image.source}>{image.credit}</a></figcaption>
        </figure>
      </header>
      <nav className="methods-nav" aria-label="Behind the Science sections">
        {sections.map(([id, title, question], index) => (
          <Link key={id} aria-current={hash === '#' + id ? 'location' : undefined}
            to={{ hash: '#' + id, search }} state={state}>
            <span aria-hidden="true">0{index + 1}</span><strong>{question}</strong><small>{title}</small>
          </Link>
        ))}
      </nav>

      <section className="methods-section" id="scientific-data-catalog" aria-labelledby="data-catalog-heading" tabIndex={-1}>
        <h2 id="data-catalog-heading">Scientific Data Catalog</h2>
        <p>Kepler and TESS record how a star’s brightness changes over time. Move the planet in this illustration to see how a crossing can produce a dip in a light curve.</p>
        <LandingTransit />
        <div className="lesson-library" id="learning-cards" tabIndex={-1}>
          <h3>Learning cards</h3>
          <p>These introductory summaries come from the NVIP learning collection. Open a question to read the explanation and check its source. Scientific review is pending.</p>
          <div>{lessons.map(({ card_id, question, answer, evidence_passages }) => {
            const source = evidence_passages[0];
            return <details key={card_id}>
              <summary>{question}</summary><p>{answer}</p>
              <a href={source.source_url}>{source.title} ↗</a>
              <details><summary>Attribution</summary><small>{source.required_notice}</small></details>
            </details>;
          })}</div>
        </div>
        <h3>Explore the dataset inventory</h3>
        <p>Search by dataset, mission, field or artifact path. Each count describes the record type shown on the entry.</p>
        <DataCatalog researcher={researcher} />
        <div className="methods-links">
          <Link to="/analytics/scientific" onClick={onNavigationClick}>Explore Scientific Analytics <ArrowUpRight aria-hidden="true" size={16} /></Link>
          <Link to="/exoplanets/catalog" onClick={onNavigationClick}>Open Exoplanet Catalog <ArrowUpRight aria-hidden="true" size={16} /></Link>
        </div>
      </section>

      <section className="methods-section" id="data-pipeline" aria-labelledby="pipeline-heading" tabIndex={-1}>
        <h2 id="pipeline-heading">Data Engineering Pipeline</h2>
        <p>Acquisition records what was obtained. Bronze preserves source artifacts. Silver validates and prepares domain data. Gold serves curated products where those products exist. Each workflow below uses the stages documented for that domain.</p>
        <Pipeline researcher={researcher} />
        <div className="methods-panel">
          <h3>Light-curve coverage by entity</h3>
          <p>Signal identifiers, stellar targets, acquisition entries, processed metadata and failure outcomes have different denominators.</p>
          <dl className="methods-values methods-coverage">
            {snapshot.lightCurves.map(({ label, count }) => <div key={label}><dt>{label}</dt><dd>{number(count)}</dd></div>)}
            <div><dt>Recoveries among historical failure records</dt><dd>{lightCurveFollowUp.recovered}</dd></div>
            <div><dt>Historical no-data outcomes</dt><dd>{lightCurveFollowUp.noData}</dd></div>
          </dl>
          <p>The failure log was reconciled with readable manifest entries using mission and star ID. That verifies metadata relationships. Photometry contents and live observation retrieval require separate verification. The light-curve Gold directory is empty.</p>
          {researcher && <p>Schema {snapshot.schemaVersion} · <code>{lightCurveFollowUp.evidence}</code>. Identifiers and row counts are sourced from the checked-in Parquet metadata.</p>}
        </div>
      </section>

      <section className="methods-section" id="ai-methodology" aria-labelledby="ai-methods-heading" tabIndex={-1}>
        <h2 id="ai-methods-heading">AI &amp; Methodology</h2>
        <p>Compare three kinds of evidence. A classifier screens a transit signal. A fixed rubric ranks follow-up targets. A retrieval model finds passages that may answer a question. Each result has its own limits.</p>
        <MethodologyMethods researcher={researcher} />
        <div className="methods-links">
          <Link to="/exoplanets/ai-lab" onClick={onNavigationClick}>Open AI Analysis Lab <ArrowUpRight aria-hidden="true" size={16} /></Link>
          <Link to="/earth/change-detection" onClick={onNavigationClick}>Open Change Detection Lab <ArrowUpRight aria-hidden="true" size={16} /></Link>
          <Link to="/research/literature" onClick={onNavigationClick}>Open Scientific Literature <ArrowUpRight aria-hidden="true" size={16} /></Link>
        </div>
      </section>

      <section className="methods-section" id="system-architecture" aria-labelledby="architecture-heading" tabIndex={-1}>
        <h2 id="architecture-heading">System Architecture</h2>
        <p>What produces the result on screen? Trace a catalog chart to a versioned snapshot, a prediction to a model, or a personal CSV to the browser worker. Select a component to inspect the evidence for that step.</p>
        <Architecture researcher={researcher} />
      </section>

      <section className="methods-section" id="scientific-integrity" aria-labelledby="integrity-heading" tabIndex={-1}>
        <h2 id="integrity-heading">Scientific Integrity</h2>
        <div className="methods-card-grid">
          <article className="methods-panel">
            <h3>Trace the source and denominator</h3>
            <p>Schema {snapshot.schemaVersion} records artifact paths, source dates and checksums so analyses can be reproduced. Its generation date, <time dateTime={snapshot.generatedOn}>{snapshot.generatedOn}</time>, describes the aggregate. Catalog rows include candidates and false positives. Distinct hosts are counted within each mission.</p>
          </article>
          <article className="methods-panel">
            <h3>Make exclusions visible</h3>
            <p>Blank values, invalid numeric tokens and provisional screening exclusions are separate categories. A radius above the 25-Earth-radius screening threshold remains in the source. Cohort tables expose which records qualify and which denominator a share uses.</p>
          </article>
          <article className="methods-panel">
            <h3>Interpret predictions cautiously</h3>
            <p>Pearson correlation describes pairwise association. Causal interpretation requires a suitable study design. Model scores and masks are predictions. Calibration, reference observations and human review determine what can be inferred from them. Offline evaluation applies to the documented test cohort.</p>
          </article>
          <article className="methods-panel">
            <h3>Keep local analyses inspectable</h3>
            <p>Dashboard Builder processes the user’s CSV in a worker in the current tab. The tested upload, analysis and export flow sent no dataset data to a service. Exact-value tables, text summaries, and keyboard controls offer alternative ways to inspect scientific information.</p>
          </article>
        </div>
        {researcher && <details className="methods-disclosure"><summary><h3>Reproduce the scientific snapshot</h3></summary>
          <p>From <code>frontend/</code>, run <code>node scripts/generate-analytics-snapshot.mjs {snapshot.generatedOn}</code> against the reviewed source artifacts. Check the declared schema, source checksums and cohort definitions before comparing releases.</p></details>}
      </section>
    </div>
  );
}

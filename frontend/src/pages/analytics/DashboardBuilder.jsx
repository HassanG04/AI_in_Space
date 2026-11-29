import { useEffect, useRef, useState } from 'react';
import { FileUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/primitives.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useAudio } from '../../features/audio/context.js';
import { audioEvents } from '../../features/audio/tones.js';
import { ColumnSchema, DatasetPreview, DatasetSummary } from './builder/DatasetInspection.jsx';
import { normalizeMissingTokens } from './builder/schema.js';
import { createWorkerController } from './builder/workerController.js';
import './analytics.css';
import './builder/builder.css';

const idle = { phase: 'idle' };

export default function DashboardBuilder() {
  const { session, preview } = useAuth();
  const researcher = (session?.role ?? preview?.role) === 'researcher';
  const { play } = useAudio();
  const [state, setState] = useState(idle);
  const [dataset, setDataset] = useState(null);
  const [metadata, setMetadata] = useState({});
  const [overrides, setOverrides] = useState({});
  const [appliedTokens, setAppliedTokens] = useState([]);
  const [tokenDraft, setTokenDraft] = useState('');
  const input = useRef(null);

  const [worker] = useState(() => createWorkerController(
    () => new Worker(new URL('./builder/dataset.worker.js', import.meta.url), { type: 'module' }),
    (update) => {
      setState(update);
      if (update.phase === 'ready') {
        setDataset({ file: update.file, profile: update.profile });
        if (update.operation === 'import') play(audioEvents.analysisComplete);
      } else if (update.phase !== 'working' || update.operation === 'import') {
        setDataset(null);
      }
    },
  ));
  useEffect(() => () => worker.dispose(), [worker]);

  function clearOptions() {
    setOverrides({});
    setMetadata({});
    setTokenDraft('');
    setAppliedTokens([]);
  }

  function chooseFile(files) {
    if (!files.length) return;
    clearOptions();
    if (files.length !== 1) worker.reject('Choose one CSV file at a time.');
    else worker.importFile(files[0]);
  }

  function reset() {
    worker.reset();
    clearOptions();
    input.current?.focus();
  }

  function changeType(id, value) {
    const next = { ...overrides };
    if (value) next[id] = value;
    else delete next[id];
    setOverrides(next);
    worker.reprofile({ overrides: next, tokens: appliedTokens });
  }

  function applyMissingPolicy(event) {
    event.preventDefault();
    const tokens = normalizeMissingTokens(tokenDraft);
    setAppliedTokens(tokens);
    worker.reprofile({ overrides, tokens });
  }

  function changeMetadata(id, field, value) {
    setMetadata((current) => ({ ...current, [id]: { ...current[id], [field]: value } }));
  }

  const busy = state.phase === 'working';
  const refreshing = busy && state.operation === 'profile';

  return (
    <div className="analytics-workspace" data-destination="analytics">
      <header className="analytics-intro">
        <Link to="/analytics">Analytics &amp; Insights</Link>
        <h1>Intelligent Dashboard Builder</h1>
        <p>{researcher ? 'Inspect CSV schema, missingness, and type compatibility before statistical analysis.' :
          'Open a CSV to see what’s in it, check for gaps, and review how each column should be interpreted.'}</p>
      </header>

      <section className="dataset-panel" aria-labelledby="dataset-import">
        <div className="dataset-section-title"><h2 id="dataset-import"><FileUp aria-hidden="true" size={23} /> Load a CSV</h2>
          <p>Your file and results stay in this browser tab and are cleared when you leave the page.</p></div>
        <div className="dataset-drop" onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files); }}>
          <label htmlFor="builder-file">{dataset ? 'Replace CSV file' : 'Choose or drop a CSV file'}</label>
          <input ref={input} id="builder-file" type="file" accept=".csv,text/csv" aria-describedby="builder-limits"
            onChange={(event) => { chooseFile(event.target.files); event.target.value = ''; }} />
          <p id="builder-limits">One UTF-8 CSV up to 3 MiB, with a header, up to 25,000 rows, 50 columns, 500,000 cells, and 8 KiB per field.</p>
        </div>
        <div className="dataset-status">
          <p role="status">{busy ? refreshing ? 'Updating the profile. The last completed results are shown below.' : 'Reading and profiling CSV…' :
            state.phase === 'ready' ? 'Dataset profile ready.' : state.phase === 'idle' ? 'Choose a file to begin.' : ''}</p>
          {state.phase === 'error' && <p role="alert">{state.message}</p>}
          {(dataset || busy) && <div className="actions"><Button variant="secondary" onClick={reset}>
            {busy ? refreshing ? 'Cancel and clear dataset' : 'Cancel import' : 'Clear dataset'}
          </Button></div>}
        </div>
      </section>

      {dataset && <div className="dataset-results">
        <DatasetSummary file={dataset.file} profile={dataset.profile} />
        <section className="dataset-panel" aria-labelledby="dataset-quality">
          <h2 id="dataset-quality">Missing-value policy</h2>
          <p>Empty and whitespace-only cells are missing. Add literal tokens only if your dataset uses them for missing values.</p>
          <form className="dataset-policy" onSubmit={applyMissingPolicy}>
            <label>Additional missing tokens, one per line
              <textarea value={tokenDraft} rows={3} onChange={(event) => setTokenDraft(event.target.value)} />
            </label>
            <Button type="submit" variant="secondary">Apply missing tokens</Button>
          </form>
          <p>Matching is case-sensitive and ignores surrounding whitespace. Active tokens {appliedTokens.length ?
            appliedTokens.map((token) => <code key={token}>{JSON.stringify(token)} </code>) : 'none'}.</p>
          {researcher && <p>Missing and invalid classifications are exclusive. Invalid values are nonmissing cells incompatible with an active typed interpretation. Distinct counts compare raw spellings, and duplicate checks compare all original fields in order.</p>}
        </section>
        <ColumnSchema columns={dataset.profile.columns} overrides={overrides} metadata={metadata} onType={changeType} onMetadata={changeMetadata} />
        <DatasetPreview profile={dataset.profile} metadata={metadata} />
      </div>}

      <aside className="analytics-builder-note">
        <h2>Dashboard generation is upcoming</h2>
        <p>Use this stage to review your data and correct its schema. Statistics and automatic chart recommendations are planned for the next stage.</p>
      </aside>
    </div>
  );
}

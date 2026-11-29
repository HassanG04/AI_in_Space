import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../../components/common/primitives.jsx';
import { chartModel, plotText } from './chartPresentation.js';
import { downloadLocal } from './exports.js';

export function ResultTable({ caption, headers, rows, pageSize = 20 }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const shown = Math.min(page, pages - 1);
  return (
    <>
      <div className="dataset-table-scroll" role="region" aria-label={caption} tabIndex={0}>
        <table className="analytics-table">
          <caption>{caption}</caption>
          <thead><tr>{headers.map((header, i) => <th scope="col" key={i}>{header}</th>)}</tr></thead>
          <tbody>{rows.slice(shown * pageSize, (shown + 1) * pageSize).map((row, i) =>
            <tr key={i}>{row.map((cell, j) => j === 0 ? <th scope="row" key={j}>{cell}</th> : <td key={j}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {pages > 1 && <div className="actions dashboard-pagination">
        <Button variant="secondary" disabled={!shown} onClick={() => setPage(shown - 1)}>Previous</Button>
        <span role="status">Page {shown + 1} of {pages}</span>
        <Button variant="secondary" disabled={shown >= pages - 1} onClick={() => setPage(shown + 1)}>Next</Button>
      </div>}
    </>
  );
}

export default function GeneratedChart({ spec, config, names }) {
  const graph = useRef(null);
  const queue = useRef(Promise.resolve());
  const [failed, setFailed] = useState(false);
  const [rendered, setRendered] = useState(null);
  const [exportModel, setExportModel] = useState(null);
  const [exportError, setExportError] = useState('');
  const exportRequest = useRef(null);
  const model = useMemo(() => chartModel(spec, names, config), [spec, names, config]);
  const exporting = exportModel === model;
  const title = config?.title?.trim() || model.title;

  useEffect(() => {
    let live = true;
    let plotly, observer;
    const node = graph.current;
    queue.current = queue.current.then(async () => {
      try {
        if (!live) return;
        ({ default: plotly } = await import('plotly.js-basic-dist-min'));
        if (!live) return;
        const tokens = getComputedStyle(node);
        const color = (key) => tokens.getPropertyValue(key).trim();
        const palette = ['--analytics', '--celestial-blue', '--research'];
        const traces = model.traces.map((trace, i) => ({ ...trace, marker: { color: color(palette[i]), size: 6 } }));
        await plotly.newPlot(node, traces, {
          autosize: true, height: 320, margin: { l: 55, r: 12, t: 16, b: 58 },
          paper_bgcolor: color('--midnight'), plot_bgcolor: color('--midnight'),
          font: { color: color('--starlight'), family: color('--font-mono'), size: 11 },
          barmode: 'group', showlegend: Boolean(model.legend), dragmode: 'zoom',
          xaxis: { title: { text: plotText(model.x) }, automargin: true, type: model.date ? 'date' : undefined,
            tickformat: model.dateOnly ? '%Y-%m-%d' : undefined },
          yaxis: { title: { text: plotText(model.y) }, automargin: true, gridcolor: color('--orbital-border') },
        }, { displayModeBar: false, displaylogo: false, scrollZoom: false });
        if (!live) return;
        if (typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(() => { if (node.clientWidth) plotly.Plots.resize(node).catch(() => {}); });
          observer.observe(node);
        }
        setFailed(false);
        setRendered(model);
      } catch {
        if (live) setFailed(true);
      }
    });
    return () => {
      live = false;
      exportRequest.current = null;
      observer?.disconnect();
      queue.current = queue.current.then(() => { if (plotly) plotly.purge(node); }).catch(() => {});
    };
  }, [model]);

  async function resetView() {
    try {
      const { default: plotly } = await import('plotly.js-basic-dist-min');
      if (graph.current) await plotly.relayout(graph.current, { 'xaxis.autorange': true, 'yaxis.autorange': true });
    } catch {
      // Chart data remains available in the table.
    }
  }

  async function exportPng() {
    if (rendered !== model || failed || exporting) return;
    setExportError('');
    setExportModel(model);
    const node = graph.current;
    const request = {};
    exportRequest.current = request;
    try {
      const figure = { data: node.data, layout: { ...node.layout, title: { text: plotText(title) },
        margin: { ...node.layout.margin, t: 60 } } };
      const { default: plotly } = await import('plotly.js-basic-dist-min');
      const image = await plotly.toImage(figure, { format: 'png', width: Math.min(1200, Math.max(640, node.clientWidth)), height: 420 });
      if (exportRequest.current !== request || !node.isConnected) return;
      const bytes = Uint8Array.from(atob(image.slice(image.indexOf(',') + 1)), (char) => char.charCodeAt(0));
      downloadLocal(new Blob([bytes], { type: 'image/png' }), 'nvip-chart.png');
    } catch {
      if (exportRequest.current === request) setExportError('The chart image could not be downloaded. Try again after the chart finishes rendering.');
    } finally {
      if (exportRequest.current === request) {
        exportRequest.current = null;
        setExportModel(null);
      }
    }
  }

  return (
    <figure className="analytics-chart generated-chart">
      <figcaption><h3>{title}</h3></figcaption>
      <p>{spec.reason}</p>
      <p>{spec.points ? 'Showing ' + spec.points.length.toLocaleString() + ' of ' + spec.count.toLocaleString() + ' paired observations.' :
        'Cohort: ' + spec.count.toLocaleString() + ' observations.'}</p>
      {spec.omitted > 0 && <p>{spec.omitted} {spec.kind === 'quality' ? 'columns' : 'categories'} {spec.kind === 'frequency' ? 'combined in the remainder.' : 'omitted from the display cap.'}</p>}
      {failed && <p>The plot is unavailable. Its values remain available below.</p>}
      <div className="analytics-plot" ref={graph} aria-hidden="true" hidden={failed} />
      <div className="actions">
        <Button variant="secondary" disabled={failed || rendered !== model} onClick={resetView}>Reset view</Button>
        <Button variant="secondary" disabled={failed || rendered !== model || exporting} onClick={exportPng}>{exporting ? 'Preparing PNG…' : 'Download chart PNG'}</Button>
      </div>
      {exportError && <p role="alert">{exportError}</p>}
      <details className="analytics-chart-table">
        <summary>{spec.points ? 'View displayed observations' : 'View exact chart values'}</summary>
        <ResultTable caption={title} headers={model.headers} rows={model.rows} />
      </details>
    </figure>
  );
}

import { useEffect, useRef, useState } from 'react';
import { barTrace, number, percent } from './analyticsData.js';

export default function AnalyticsChart({ title, series, axis, asPercent = false, description }) {
  const graph = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = graph.current;
    let active = true;
    let cleanup;
    async function render() {
      try {
        const { default: plotly } = await import('plotly.js-basic-dist-min');
        if (!active) return;
        const style = getComputedStyle(node);
        const token = (key) => style.getPropertyValue(key).trim();
        const traces = series.map((item, index) => {
          const trace = barTrace(item, asPercent, token(item.color));
          if (index === 1) trace.marker.pattern = { shape: '/', fgcolor: token('--midnight') };
          return trace;
        });
        const longest = Math.max(...series[0].points.map(({ label }) => label.length));
        const draw = plotly.newPlot(node, traces, {
          height: Math.max(210, 70 + series[0].points.length * (series.length > 1 ? 37 : 25)),
          margin: { l: Math.max(62, longest * 6.5), r: 17, t: 12, b: 56 },
          paper_bgcolor: token('--midnight'), plot_bgcolor: token('--midnight'),
          font: { color: token('--starlight'), family: token('--font-mono'), size: 11 },
          barmode: 'group', showlegend: false,
          xaxis: { title: { text: axis }, rangemode: 'tozero', gridcolor: token('--orbital-border'), fixedrange: true,
            ticksuffix: asPercent ? '%' : '', zeroline: false },
          yaxis: { autorange: 'reversed', type: 'category', fixedrange: true, automargin: true },
        }, { staticPlot: false, displayModeBar: false, displaylogo: false, scrollZoom: false });
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
          if (node.clientWidth) plotly.Plots.resize(node).catch(() => {});
        }) : null;
        cleanup = () => {
          observer?.disconnect();
          Promise.resolve(draw).catch(() => {}).then(() => plotly.purge(node));
        };
        // Rendered SVG is supplementary. The table exposes every value and denominator.
        await draw;
        if (active) observer?.observe(node);
      } catch {
        if (active) setFailed(true);
      }
    }
    void render();
    return () => { active = false; cleanup?.(); };
  }, [series, axis, asPercent]);

  return (
    <figure className="analytics-chart">
      <figcaption><h3>{title}</h3></figcaption>
      <p>{description ?? series.map(({ name, points }) => {
        const peak = Math.max(...points.map(({ count }) => count));
        const leading = points.filter(({ count }) => count === peak);
        return name + ' · ' + number(points[0].denominator) + ' source records. Largest displayed ' +
          (leading.length === 1 ? 'category: ' : 'categories: ') + leading.map(({ label }) => label).join(', ') +
          ' (' + number(peak) + ' each).';
      }).join(' ')}</p>
      {series.length > 1 && <ul className="analytics-legend">{series.map(({ name, color }) =>
        <li key={name}><span style={{ backgroundColor: 'var(' + color + ')' }} aria-hidden="true" />{name}</li>)}</ul>}
      {failed && <p>The plot is unavailable. Exact values are in the table.</p>}
      <div className="analytics-plot" ref={graph} hidden={failed} aria-hidden="true" />
      <details className="analytics-chart-table">
        <summary>View exact values</summary>
        <div className="analytics-table-scroll" tabIndex={0} role="region" aria-label={title + ' exact values'}>
        <table className="analytics-table">
          <caption>{title}</caption>
          <thead><tr><th scope="col">Category</th><th scope="col">Series</th><th scope="col">Count</th><th scope="col">Total</th>
            {asPercent && <th scope="col">Share</th>}</tr></thead>
          <tbody>{series.flatMap(({ name, points }) => points.map(({ label, count, denominator }) =>
            <tr key={name + ':' + label}><th scope="row">{label}</th><td>{name}</td><td>{number(count)}</td>
              <td>{number(denominator)}</td>{asPercent && <td>{percent(count, denominator)}</td>}</tr>))}</tbody>
        </table>
        </div>
      </details>
    </figure>
  );
}

const formatted = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 8 });
export const displayNumber = (value) => value === null ? 'Unavailable' :
  value !== 0 && (Math.abs(value) < 1e-4 || Math.abs(value) >= 1e9) ? value.toExponential(6) : formatted.format(value);

// Plotly supports a subset of HTML in chart text. Escape user text before it reaches Plotly.
export const plotText = (value) => String(value).replace(/[\r\n\t]/g, ' ').replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function chartModel(spec, names) {
  const [first, second] = spec.columns.map((id) => names.get(id));
  const label = (entry, index) => (index + 1) + '. ' + entry.label;
  const bar = (x, y, name, customdata, hovertemplate) => ({ type: 'bar', x, y, name, customdata, hovertemplate });
  const name = (id) => names.get(id);
  const categoryBar = (entries, metrics) => metrics.map(([key, title]) => {
    const x = entries.map(label).map(plotText);
    return bar(x, entries.map((entry) => entry[key]), title, entries.map((entry) => entry.count ?? spec.count),
      '%{x}<br>%{y:.8g}<br>Contributing rows: %{customdata}<extra>%{fullData.name}</extra>');
  });
  if (spec.kind === 'histogram') {
    const bins = spec.bins.map(({ lower, upper, inclusive }) => lower === upper ? String(lower) : '[' + lower + ', ' + upper + (inclusive ? ']' : ')'));
    return {
      title: 'Distribution of ' + first, x: first + ' bins', y: 'Observations',
      traces: [bar(bins.map((_, i) => 'Bin ' + (i + 1)), spec.bins.map(({ count }) => count), 'Count',
        bins, '%{x}<br>%{customdata}<br>%{y} observations<extra></extra>')],
      headers: ['Bin boundaries', 'Count'], rows: spec.bins.map(({ count }, i) => [bins[i], count]),
    };
  }
  if (spec.kind === 'frequency') return {
    title: 'Frequency of ' + first, x: first, y: 'Observations',
    traces: [bar(spec.entries.map(label).map(plotText), spec.entries.map(({ count }) => count), 'Count',
      spec.entries.map(({ share }) => (100 * share).toFixed(2) + '%'), '%{x}<br>%{y} observations<br>%{customdata} of valid rows<extra></extra>')],
    headers: ['Category', 'Kind', 'Count', 'Share of valid'], rows: spec.entries.map(({ id, label: value, count, share }) =>
      [value, id === 'remainder' ? 'Remainder' : 'Source category', count, (100 * share).toFixed(2) + '%']),
  };
  if (spec.kind === 'grouped') return {
    title: second + ' by ' + first, x: first, y: second, legend: true,
    traces: categoryBar(spec.entries, [['mean', 'Mean'], ['median', 'Median']]),
    headers: ['Group', 'Paired rows', 'Mean', 'Median'],
    rows: spec.entries.map(({ label: value, count, mean, median }) => [value, count, mean ?? 'Unavailable', median ?? 'Unavailable']),
  };
  if (spec.kind === 'quality') return {
    title: 'Missing and invalid cells', x: 'Column', y: 'Cells', legend: true,
    traces: categoryBar(spec.entries.map((entry) => ({ ...entry, label: name(entry.id) })), [['missing', 'Missing'], ['invalid', 'Invalid']]),
    headers: ['Column', 'Missing', 'Invalid'], rows: spec.entries.map(({ id, missing, invalid }) => [name(id), missing, invalid]),
  };
  const temporal = spec.kind === 'temporal';
  return {
    title: temporal ? second + ' over ' + first : second + ' versus ' + first,
    x: first + (temporal && !spec.dateOnly ? ' (UTC)' : ''), y: second, date: temporal, dateOnly: spec.dateOnly,
    traces: [{
      type: 'scatter', mode: 'markers', x: spec.points.map(({ x }) => x), y: spec.points.map(({ y }) => y),
      customdata: spec.points.map(({ row, sourceTime }) => temporal ? [row, plotText(sourceTime)] : [row]),
      hovertemplate: (temporal ? '%{customdata[1]}' : '%{x:.8g}') + '<br>%{y:.8g}<br>Source row %{customdata[0]}<extra></extra>',
    }],
    headers: ['Source row', first, second], rows: spec.points.map(({ row, x, y, sourceTime }) => [row, sourceTime ?? x, y]),
  };
}

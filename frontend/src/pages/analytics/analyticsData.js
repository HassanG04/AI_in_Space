export const number = (value) => value.toLocaleString('en-US');
export const percent = (count, total) => (100 * count / total).toFixed(2) + '%';

export function countSeries(name, labels, counts, denominator, color) {
  return {
    name, color,
    points: labels.map((label, index) => ({ label, count: counts[index], denominator })),
  };
}

export function barTrace(series, asPercent, color) {
  return {
    name: series.name, type: 'bar', orientation: 'h',
    x: series.points.map(({ count, denominator }) => asPercent ? 100 * count / denominator : count),
    y: series.points.map(({ label }) => label),
    customdata: series.points.map(({ count, denominator }) => number(count) + ' / ' + number(denominator)),
    marker: { color },
    hovertemplate: '%{y}<br>%{customdata}' + (asPercent ? ' (%{x:.2f}%)' : '') + '<extra>%{fullData.name}</extra>',
  };
}

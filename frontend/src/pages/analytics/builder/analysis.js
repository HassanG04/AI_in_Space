import { prepareChart, frequency } from './chartPreparation.js';
import { interpretNonmissing, isMissing } from './profiling.js';
import { recommendCharts } from './recommendations.js';
import { describeNumbers, pearson } from './statistics.js';

const analysisTypes = new Set(['number', 'boolean', 'category', 'date', 'datetime']);

export function analyzeDataset(dataset, profile, { tokens = [] } = {}) {
  const missing = new Set(tokens);
  const numeric = [], categories = [], temporal = [];
  for (const [index, column] of profile.columns.entries()) {
    const { activeType } = column;
    if (!analysisTypes.has(activeType)) continue;
    const typed = dataset.rows.map((row) => isMissing(row[index], missing) ? null : interpretNonmissing(row[index], activeType));
    if (activeType === 'number') {
      const values = Float64Array.from(typed, (value) => value ?? NaN);
      const sorted = typed.filter(Number.isFinite).sort((a, b) => a - b);
      const stats = describeNumbers(sorted);
      numeric.push({ ...column, index, values, sorted, stats });
    } else if (activeType === 'category' || activeType === 'boolean') {
      categories.push({ ...column, index, values: typed, frequency: frequency(typed) });
    } else {
      temporal.push({ ...column, index, values: typed });
    }
  }
  const pairs = [];
  for (const [i, x] of numeric.entries()) {
    for (let j = i; j < numeric.length; j++) {
      const y = numeric[j];
      const { n, r } = pearson(x.values, y.values);
      pairs.push([i, j, n, i === j && r !== null ? 1 : r]);
    }
  }
  const cohort = ({ id, observations, valid, missing, invalid }) => ({ id, observations, valid, missing, invalid });
  return {
    numeric: numeric.map((column) => ({ ...cohort(column), ...column.stats })),
    categories: categories.map((column) => ({ ...cohort(column), ...column.frequency })),
    correlations: { keys: numeric.map(({ id }) => id), pairs },
    charts: recommendCharts({ numeric, categories, temporal, profile, pairs }).map(prepareChart),
  };
}

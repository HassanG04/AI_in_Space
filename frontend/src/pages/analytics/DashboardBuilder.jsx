import { ChartNoAxesCombined, FileUp, ListChecks, SlidersHorizontal, TableProperties } from 'lucide-react';
import { Link } from 'react-router-dom';
import './analytics.css';

const stages = [
  { title: 'Upload a dataset', icon: FileUp, detail: 'CSV will be the first supported format. Processing is planned to run in your browser.' },
  { title: 'Preview rows and review column types', icon: TableProperties, detail: 'Check the original values, review inferred types, and correct ambiguous columns.' },
  { title: 'Inspect data quality', icon: ListChecks, detail: 'Review missing values, invalid cells, and duplicate rows.' },
  { title: 'Generate a dashboard', icon: ChartNoAxesCombined, detail: 'Use descriptive statistics and rule-based chart recommendations to build a dashboard.' },
  { title: 'Explore, customize, and export', icon: SlidersHorizontal, detail: 'Adjust filters and visualizations, then export selected results.' },
];

export default function DashboardBuilder() {
  return (
    <div className="analytics-workspace" data-destination="analytics">
      <header className="analytics-intro">
        <Link to="/analytics">Analytics &amp; Insights</Link>
        <h1>Intelligent Dashboard Builder</h1>
        <p>Preview the workflow for turning your own tabular data into an interactive dashboard.</p>
      </header>
      <div className="analytics-builder-grid">
        <section className="analytics-stage-panel" aria-labelledby="builder-stages">
          <h2 id="builder-stages">Dataset to dashboard</h2>
          <ol className="analytics-stages">
            {stages.map(({ title, detail, icon: Icon }) => (
              <li key={title}><Icon size={23} aria-hidden="true" /><div><h3>{title}</h3><p>{detail}</p></div></li>
            ))}
          </ol>
        </section>
        <aside className="analytics-builder-note">
          <h2>Dataset processing is upcoming</h2>
          <p>Upload, profiling, and dashboard generation are unavailable in this preview. The first implementation will focus on local CSV processing.</p>
          <Link to="/analytics/scientific">Explore the scientific snapshot</Link>
        </aside>
      </div>
    </div>
  );
}

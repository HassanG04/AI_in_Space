# Task 08T accessibility baseline

The suite scans representative Chromium states against the installed axe rules tagged WCAG 2.0, 2.1, and 2.2 A/AA. The table counts affected nodes per scan, so a shared element can appear in more than one row. The HTML report and `test-results/**/axe-baseline.json` retain the exact selectors, markup, impact, and rule help for each scan. “Review” counts axe `color-contrast` results that require human judgment, commonly on gradients or image backgrounds. Automated scans cover only the tested states.

| Route and state | Serious nodes | Contrast review |
| --- | ---: | ---: |
| `/` public landing, desktop | 8 | 11 |
| `/` public landing with menu open, 390 px | 7 | 7 |
| `/login` | 0 | 4 |
| `/register` | 0 | 4 |
| `/hub` Explorer | 4 | 18 |
| `/hub` Researcher | 4 | 18 |
| `/exoplanets` | 0 | 2 |
| `/exoplanets/catalog` synthetic results | 0 | 0 |
| `/exoplanets/catalog/SYNTHETIC-08T` synthetic profile | 0 | 0 |
| `/exoplanets/light-curves` | 0 | 0 |
| `/exoplanets/ai-lab` with mocked unavailable services | 0 | 0 |
| `/earth` | 0 | 7 |
| `/earth/gallery` | 0 | 0 |
| `/earth/change-detection` local controls | 0 | 0 |
| `/research` | 0 | 7 |
| `/research/assistant` availability state | 0 | 0 |
| `/research/literature` availability state | 0 | 0 |
| `/analytics` | 0 | 0 |
| `/analytics/scientific` | 0 | 49 |
| `/analytics/builder` before upload | 0 | 0 |
| `/analytics/builder` profiled | 0 | 0 |
| `/analytics/builder` generated | 0 | 67 |
| `/analytics/builder` filters and chart controls open | 0 | 67 |
| `/analytics/builder` generated, 390 px | 0 | 67 |
| `/account` with sound enabled | 0 | 0 |
| **Total across scan states** | **23** | **328** |

## Remediation order

1. **Visible text in accessible names (`label-content-name-mismatch`, serious).** The landing scroll cue (`.landing-scroll`), the four landing destination links (`portal-exoplanets`, `portal-earth`, `portal-research`, `portal-analytics`), and the four Hub links (`hub-*-title`) can be difficult to activate by speaking their visible text. Preserve the visible action text in the accessible name. Give destination cards consistent link boundaries, with supporting descriptions associated separately where needed. Check both landing and Hub templates together.
2. **Image-credit targets (`target-size`, serious).** The planet, Earth, and research credit links on desktop and the planet and research credits on mobile are too small and too close to neighboring targets. Increase their target dimensions to at least 24 × 24 CSS pixels or provide the required spacing. Verify wrapping and focus at narrow viewport sizes.
3. **Unresolved contrast (`color-contrast`, manual review).** Measure the rendered foreground against its lightest and darkest relevant background. Prioritize scientific and dashboard charts and the Hub and public hero text, then review the shared panels and image overlays listed in the JSON reports. Adjust shared design tokens or provide a solid background where necessary.

During the initial scan, the Dashboard Builder also flagged the two reorder controls for `label-content-name-mismatch`. The controls now use “Move up chart 1” and “Move down chart 1” style names, preserving their visible text and adding the chart position. The browser tests verify those controls by their updated accessible names.

Keyboard checks cover navigation, focus outlines, the native file chooser trigger, named filter and chart controls, and Escape and focus return for the public and workspace mobile menus. The scanned app states contain no app-managed modal dialogs. Follow-up manual checks should cover browser and screen-reader combinations, speech input, contrast, focus order and visibility at zoom, and legibility of representative chart exports.

## Task 08F Scientific Analytics regression

| State | Confirmed violations | Contrast review |
| --- | ---: | ---: |
| Default catalog cohort with all six plots rendered | 0 | 64 |
| Researcher preview, screened TESS CP radius, exact table and methodology open | 0 | 65 |

The scans retain the full page and all established rules. The new cohort controls announce changes through one polite status, and the tables expose chart values and denominators. Keyboard selection, focus visibility, and page overflow were also checked at 390 px. Review the remaining Plotly contrast cases against actual chart backgrounds. The landing and Hub backlog above remains active.

## Task 09 Behind the Science regression

| State | Confirmed violations | Contrast review |
| --- | ---: | ---: |
| Desktop architecture with text alternative open | 0 | 0 |
| 390 px filtered catalog with Light Curve Gold detail | 0 | 11 |

The mobile contrast cases are the caption and cells partly obscured in the horizontally scrollable satellite evaluation table. A separate built-page check verified keyboard scrolling and measured a minimum computed text-to-panel contrast ratio of 8.22:1 across the table. The axe cases remain visible for manual review. Keyboard selection, focus visibility, fragment navigation, and page overflow passed. The earlier findings remain in the baseline.

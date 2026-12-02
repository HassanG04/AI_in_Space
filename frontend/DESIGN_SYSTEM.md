# NVIP visual design

NVIP stands for NASA Visual Intelligence Platform. **Beyond observation. Into discovery.** is the public tagline. The footer identifies NVIP as an independent academic project. Keep the mark distinct from NASA insignia and retain the project disclosure in public materials.

## Orbital monogram

The mark combines a geometric N, a diagonal orbit, and one celestial body. Use the shared `Logo` component for app surfaces.

| Variant | Use |
| --- | --- |
| Primary | Symbol, NVIP wordmark, and expanded name on account pages and footers. |
| Compact | Symbol and wordmark in the public navigation and workspace sidebar. |
| Symbol | Standalone mark. The wrapper provides the accessible NVIP name. |
| Monochrome and high contrast | The orbit and monogram use one foreground color. NVIP high contrast uses text tokens, and forced-colors mode uses the system canvas text color. |
| Favicon | Self-contained SVG in `public/favicon.svg` with a simpler orbit, a thicker monogram, and a midnight backing for small tab sizes. |

The lockups expose the brand name as text and hide the SVG details from assistive technology. Use the signature off-white and muted blue on midnight surfaces. Keep clear space around the orbit and preserve its proportions.

## Color and type

| Role | Base tokens |
| --- | --- |
| Canvas, panel, elevated surface | `--deep-space` #070B14, `--midnight` #0E1625, `--observatory` #172334 |
| Surface rule and control boundary | `--orbital-border` #2B394D, `--control-border` #647A98 |
| Primary and secondary text | `--starlight` #F0F4FA, `--cosmic-dust` #A1B0C5 |
| Exoplanets, Earth, Research | `--exoplanets` #8CB9F5, `--earth` #72C5B2, `--research` #B9A6E9 |
| Analytics, Behind the Science | `--analytics` #D9B979, `--methodology` #9BB4C9 |
| Success, warning, error | `--success` #57BFA1, `--warning` #E6B86A, `--error` #EF8C8C |

Use `data-destination` to select the local accent. Inherit surface, focus, and text tokens so [high contrast](ACCESSIBILITY.md) can replace the base combinations. Keep visible text and shape cues for active routes, selection, errors, and availability.

Space Grotesk is the display face. Inter carries explanations, controls, and tables. IBM Plex Mono identifies short metadata, sources, and scientific identifiers. Use `--type-page` and `--type-section` for the shared heading scale and `--type-caption` for supporting text. Use the reading-width token for continuous prose. Measurements and tables use tabular numerals while keeping each view’s scientific precision.

## Layout and components

- Use the recurring spacing tokens for control groups, panel padding, and section breaks. Public pages use the editorial frame and generous section margins. The workspace uses a narrower gutter and a compact toolbar. Inputs, results, units, and provenance should remain easy to distinguish.
- Reuse `Button`, `Card`, `FormField`, `DataTable`, and the feedback components. Use the primary accent for the main action, a bordered secondary button for alternate actions, and an underlined tertiary button for a quieter link. Destructive actions use the error token with an explicit verb. Icon controls need an accessible name and a generous target. Disabled and busy treatments retain the control label.
- Use the control boundary for interactive outlines and the quieter surface rule for grouping. Keep validation and service feedback in text. Pair an indeterminate loading indicator with a meaningful status.
- Keep table headings, row rules, and numeric alignment. Wide measurements and charts belong in named, keyboard-reachable scroll regions. Maintain a visible text or table alternative for chart content.
- Use the compact lockup in navigation. Identify the current route with a highlighted surface and an inset accent rail where available. Keep visible keyboard focus and hover feedback, and underline inline links, scientific citations, and image credits. Retain the native skip link and preserve Escape and focus return on disclosures. The workspace Accessibility disclosure keeps the current analysis open.

## Public imagery, motion, and reflow

Use the existing credited JunoCam Jupiter, Webb Cosmic Cliffs, and ISS horizon imagery. Preserve image descriptions, links to sources, and the distinction between observations, artist concepts, and illustrations. Use scene-wide gradients to keep hero text legible, with opaque local backings in high-contrast mode. Verify text contrast against the rendered image at each layout. The Hub places destination text below its imagery for predictable contrast. Gold remains a proposed Azure SQL serving layer in the landing explanation.

Use 120 ms for button feedback, 160 ms for selection, 180 ms for card feedback, and up to 280 ms for a short entrance. Keep captions and controls in the document flow at narrow widths. Navigation and content must wrap when text grows, including at 200% NVIP scaling. Respect both system and NVIP reduced motion. The chart palette, screen-reader alternatives, and audio preferences continue to use their existing controls.

## Review

Local Chromium captures are under `frontend/playwright/.cache/task11-visual/`. The set includes landing, login, and Hub at 1440, 1024, 390, and 320 CSS pixels. It includes before-and-after views, a scientific workspace and chart, the combined high-contrast and 200% text state, and the mark and favicon at 16, 24, 32, 48, and 160 px. The folder is ignored by Git.

Task 11B.1 captures are under `frontend/playwright/.cache/task11b1-visual/`. Pixel samples taken from the rendered hero backgrounds gave a minimum measured text contrast of 5.61:1 in the default theme across 320, 390, 1024, and 1440 CSS pixels. The sampled high-contrast heroes at 320 CSS pixels and 200% text reached at least 12.88:1.

For Task 11C, apply the section and control conventions within individual scientific routes. Prioritize dense input and result groups, captions and units, and rendered and exported chart-label contrast. Keep using the accessibility checks and scientific data alternatives as each workspace evolves.

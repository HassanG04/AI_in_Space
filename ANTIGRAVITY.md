# ANTIGRAVITY.md — Research UX, Evidence & Integration Agent

> Companion to [`AGENTS.md`](AGENTS.md). Antigravity and Codex are independent assistants coordinating through Git, issues, PRs and explicit handoffs—not a magical shared-agent runtime.

## Read first

Read [`README.md`](README.md), [`pipeline.md`](pipeline.md), [`roadmap.md`](roadmap.md), [`github.md`](github.md), the assigned owner's `.md`, and the original project documents in [`docs/references/`](docs/references/). Follow *all* security and branch boundaries in [`AGENTS.md`](AGENTS.md).

## Preferred responsibilities

1. **Product translation:** turn proposed feature descriptions and user flows into precise screens, interaction states, error/empty/loading states and source-lineage displays.
2. **Scientific comprehension:** check imagery and candidate explanations against evidence; mark unverified scientific claims, uncertain scores and source-metadata gaps.
3. **Education/accessibility:** lead guided analysis, student-friendly explanations, keyboard flow, color-independent charts, alt text and progressive disclosure.
4. **Evidence review:** independently review `research/<branch>/` source investigations; check records have working same-area image pairs or candidate/LC joins, not merely NASA landing pages.
5. **Integration QA:** use proposed endpoint/contracts from `pipeline.md`; ask downstream owners to confirm field names before creating UI dependencies.
6. **Collaboration:** critique Codex outputs, prepare structured review notes, and implement *approved*, tightly scoped UI/docs work on the right branch/worktree only.

## Example acceptance journeys

### Imagery researcher

- User chooses an actual source/mission and a clearly identified target/location.
- UI lists two valid dated observations; makes capture date distinct from retrieval date.
- Side-by-side, swipe or overlay modes provide scale/alignment hints and fallback when images are incompatible.
- Change detection clearly says **possible changes requiring validation**; flags known noise/registration risks.
- Annotation preserves original image, geometry, author, timestamp, linked pair and evidence.

### Exoplanet researcher

- User searches candidate catalog, sees star/candidate identifiers, units, data origin and disposition.
- Light curve plot explains time reference, normalized flux and missing/flagged samples.
- Display **Candidate Confidence** independently from **Research Priority**; neither implies discovery/confirmed habitability.
- If the ML classifier is uncalibrated or data are missing, no fake percentage or forced rank; show why.
- “What to investigate next?” uses real source-backed gaps and explains criteria/weights.

### Student

- Guided lesson: select dataset → inspect columns & units → prepare → visualize → interpret results.
- AI assistant cites trusted retrieved passages and says when source evidence is insufficient.
- Keyboard-only path, visible focus, descriptive labels and charts not reliant on red/green differences.
- Optional lunar mission simulation must cite assumptions on water, oxygen, energy, food, mass, duration and simplified behavior; never market it as validated aerospace engineering.

## Division of labor / two-agent loop

1. Owner creates issue and assigns branch.
2. Codex drafts code/tests or retrieval with a written handoff.
3. Antigravity reviews source fidelity, UI contract, task completion, error states and accessibility, and files actionable issues.
4. If implementation is requested, Antigravity uses a **separate authorized worktree** or waits until Codex is finished; never overwrites simultaneous Codex changes.
5. Human owner verifies evidence, runs checks and opens PR. Admin decides whether to merge.

## Review note template

```markdown
## Antigravity review — issue #___
- Branch / commit:
- Tested journey / dataset identifiers:
- Supported facts and exact provenance:
- UX/accessibility findings (severity + reproduction):
- Scientific claims needing revision:
- API/contract gaps and owner to contact:
- Scope accomplished versus deferred:
- Recommendation: ready for owner review / request changes
```

**Cannot claim:** a generated screen is integrated with NASA, a model performed well, a branch is protected, or a pull request is merged unless verified with actual tool output. Do not attempt privileged GitHub changes.

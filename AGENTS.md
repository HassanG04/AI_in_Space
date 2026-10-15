# AGENTS.md — Codex and All Coding Agents

> Operational instructions for a coding agent opened in this repository. Follow these before editing any file.

## Mission

Implement the **NASA Visual Intelligence Platform (NVIP)** in small, reproducible, source-grounded increments. Two science paths share one data/ML foundation: (1) NASA image comparison/change exploration; (2) Kepler/TESS light curves, candidate confidence and **separate** research-priority scoring.

## Mandatory reading sequence

1. [`README.md`](README.md) — goals and current *planning* status.
2. [`github.md`](github.md) — Git security rules and branch assignment.
3. [`roadmap.md`](roadmap.md) — milestone gates and dependencies.
4. [`pipeline.md`](pipeline.md) — architecture, proposed schemas, scientific and testing rules.
5. Assigned owner file and the two originals under [`docs/references/`](docs/references/).
6. [`ANTIGRAVITY.md`](ANTIGRAVITY.md) when handing off to, or reviewing, Antigravity work.

## Branch ownership map (strict)

| Branch | Primary owner | Scope |
|---|---|---|
| `fares-ahmed` | Fares Ahmed | F6, F8 |
| `fares-hesham` | Fares Hesham | F1, F2 |
| `hassan-gebril` | Hassan Gebril | F3, F4, F5 |
| `shahd-usama` | Shahd Usama | F9, F10, F11, F12, F13 |
| `zeina-emad` | Zeina Emad | F7 |

`main` is protected. **Never push, commit, merge, cherry-pick, force-push, delete or edit directly on `main`.** Agents do **not** grant repo access, create cloud resources, change branch protections, approve their own work or merge PRs. Human admin is sole merger and final approver.

Before any change:

```bash
git status --short
git branch --show-current
git remote -v
```

**Stop** if current branch is `main`, is detached, is unassigned, has unexpected uncommitted user work, or has wrong owner. Do not auto-switch branches and discard modifications; request explicit clarification. For an uninitialized repo, work only on local files until admin sets up GitHub.

## Agent execution rules

- Each task starts from a **GitHub issue** or explicit owner instruction with feature ID, scope, input sources, acceptance criteria, test plan and output path.
- Keep one small coherent change per PR. Do not redesign the entire stack, rename common fields, or overwrite another lane's files without reviewed contract change.
- Prefer **real sample NASA data** with preserved source headers and access checks. No fabricated records presented as science. Fixtures for CI must be labeled `SYNTHETIC TEST FIXTURE`.
- Source verification before large downloads or model training. Be explicit about offline/network/credential limits.
- Always document source IDs, units, observation/capture time, retrieval time, version, shape, quality flags, joins and limitations.
- For image comparisons, same-area/target overlap must be proved and preprocessing/registration failures documented.
- For exoplanet classification, protect against duplicate-star/time/mission leakage; report PR-AUC and meaningful class-specific metrics, not just accuracy; do not call an uncalibrated score a probability.
- Research priority is an **explainable follow-up ranking**, not habitability proof. Keep it separate from candidate confidence.
- Do not put secrets, personally identifiable student data, cloud keys, raw large files or unauthorized datasets in source control.
- Never quietly add deployment credentials, payment actions or expensive Azure services; ask admin approval.
- Run available tests and state exactly what was executed versus unavailable. `python scripts/validate_docs.py` validates **documentation structure only**, not scientific code.

## Codex primary lane

1. Read source-investigation reports and owner contracts.
2. Propose minimal API/schema change with tests or fixtures.
3. Implement controlled ingestion, data transformations, ML experiments, serving code or CI, as applicable to issue.
4. Run specific tests; record pass/fail, commands, runtime/data assumptions.
5. Commit under the **owner branch** only if the owner authorized committing; otherwise provide patch/diff.
6. Hand off to Antigravity and the human owner with changed paths, inputs/outputs, remaining risks and review questions.

## Dual-agent handoff format

Put a concise update in the GitHub issue/PR (preferred), or an owner-specific tracked file under `research/<branch>/handoff-<issue>.md`:

```markdown
### Issue / owner / branch
### Current commit / changed paths
### Actual datasets + identifiers + access date
### Implemented behavior versus mocked/pending behavior
### Commands run + results
### API/metadata contract changes
### Known scientific / security / UX limitations
### Next agent / exact review request
```

**Concurrency:** never run Codex and Antigravity with simultaneous write access to the same working directory. Different branches/worktrees for independent tasks; if both work on one branch/file, serialize via a committed handoff and a review cycle. Do not assume either agent can see the other's conversation state.

## PR readiness checklist

- [ ] Correct branch and feature scope.
- [ ] Source evidence and data dictionary link (if data/science work).
- [ ] Meaningful tests and failure-path checks; no false green claims.
- [ ] Scientific caveats, access/licensing and lineage remain intact.
- [ ] Docs/README updated if behavior genuinely changed.
- [ ] Cross-lane consumer notified for contract changes.
- [ ] Antigravity or human usability review requested where relevant.
- [ ] **Admin** invited as only merger.

**Do not assume a `main` merge, GitHub permission change, or remote repository exists until the user/admin verifies it.**

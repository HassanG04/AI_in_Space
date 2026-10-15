### Issue / owner / branch

REPO-02: explicit user request to update owner branches, keep them current when
main changes, and check protection. Repository-maintenance scope supporting F1–F13;
Hassan / `hassan-gebril`. No external issue number assigned.

### Current commit / changed paths

Baseline: human-merged main `7a110a1f4ca2a2d45c2f945fcc159c5104686cd4`.
Changed: sync workflow/helper/tests, branch-sync runbook, README/GitHub guidance
and this handoff. The PR records the resulting owner-branch commit.

### Actual datasets + identifiers + access date

No science data accessed. On 16 October 2026, inspected PR #1 merge status,
branch refs, classic protection, rulesets and active branch rules using GitHub's
authenticated API. Official GitHub endpoint/workflow documentation informed the
implementation; see the [runbook](../../docs/setup/branch-sync.md).

### Implemented behavior versus mocked/pending behavior

All five owner branches were fast-forwarded to the baseline main SHA with a
single atomic non-force push, preserving every existing commit. Proposed workflow
automatically merges main into existing owner branches and reports conflicts or
access failures. Its real write-token run remains pending human merge into main.
Tests model writes with synthetic responses; a live dry run was read-only.

### Commands run + results

- `python -m unittest discover -s tests -v`: 27 tests passed in 0.071 seconds.
- Live helper dry run: all five branches current at the baseline SHA, no writes.
- Initial branch update: ancestry checks passed; all six heads verified at the
  baseline SHA afterward. Main itself was not modified.
- Protection audit: all six branches report unprotected; protection and ruleset
  endpoints return HTTP 403 requiring Pro or public visibility.
- Documentation/YAML checks and GitHub CI results are recorded in the PR.

### API/metadata contract changes

None to science/API data. Adds an internal GitHub synchronization helper and
workflow with a job-scoped repository contents-write token.

### Known scientific / security / UX limitations

No protection is enforced; the documented policy and inactive CODEOWNERS example
are not access controls. No settings or billing changes were made. Branch sync
does not validate merged code or science, and bot-generated pushes do not trigger
normal push workflows. Conflicts require owner resolution; missing/blocked branches
are reported without bypasses. Changes to main during a run queue another run.

### Next agent / exact review request

Human admin: review and merge the sync PR, then inspect its first Actions summary.
Review repository plan and branch-rule support separately. Lane owners: inspect
conflict notices and complete normal PR checks before requesting main integration.

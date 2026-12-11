# RUN36 — CREATE_OFFER runner signal-cleanup characterization

Date: 2026-12-12 (KST)

## Starting point

- PR #26 was fetched directly from GitHub: OPEN, DRAFT, not merged, base `main`, head branch `fix/create-offer-status-contract`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, mergeable=true.
- QIMA CI run #2036 and CodeQL run #1962 are completed SUCCESS for that exact HEAD.
- The canonical function register was fetched at blob `62402d582cf9f60b229b5214745d62507448fed7`. Its historical QA484 closeout remains the last recorded functional checkpoint; it does not establish current Supabase Production state.
- The repository's recent commit search is dominated by the 2026-10-20 main-branch automation commit `0d35c13d` and earlier October commits. The PR body contains later QA484 history through 2026-11-27.

## TESTS change

Added `tests/ci/test-qima-runner-term-child-cleanup.sh`.

The test creates a disposable parent shell and a long-running child, sends TERM to the parent, and asserts:
- the parent exits with status 143;
- the cleanup records status 143;
- the child is no longer running (a transient zombie state is accepted because it is not executing).

Local validation on the committed script content:
- `bash -n`: PASS.
- `bash tests/ci/test-qima-runner-term-child-cleanup.sh`: PASS; output confirmed status 143 and child no longer active.

This is a synthetic characterization of a proposed cleanup pattern. It does not execute `run-create-offer-integration.sh`, does not prove that the production runner leaks children, and is not yet wired into GitHub Actions. INT coverage remains pending: the first exploratory INT variant did not complete reliably in the background-shell invocation and was deliberately excluded rather than reported as passing.

## Other missions

- SECURITY: no code or policy changes. Effective Supabase ACL/RLS inspection remains blocked because no live project read-only evidence was obtained.
- PERFORMANCE: no optimization. Existing QA486 numbers are historical isolated lookup measurements and do not establish multi-session contention.
- QUALITY: no refactor. No dead-code or accessibility claim was established in this cycle.

## Safety

Only a synthetic shell test was added on the TESTS branch. No Supabase Production data, migrations, secrets, grants, or persistent RLS policies were accessed or changed. No Production deployment, PR merge, force-push, or branch-protection change occurred.

## Next step

Wire this focused TERM test into the CI Verify job on a later isolated TESTS commit, then extend the harness with a reliable INT delivery model and verify the actual CREATE_OFFER runner in an ephemeral PostgreSQL CI service before modifying its cleanup behavior.

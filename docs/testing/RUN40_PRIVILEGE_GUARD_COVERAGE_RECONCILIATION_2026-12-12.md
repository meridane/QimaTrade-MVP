# RUN40 — privilege-guard coverage reconciliation

Date: 2026-12-12 (KST)
Repository: meridane/QimaTrade-MVP
Verified base: `61002cb21aaa738a7f018794ab84bff41a2c6eb2` (PR #26 HEAD)

## PR and repository state

PR #26 is OPEN, DRAFT, not merged. Its head is `fix/create-offer-status-contract` at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base is `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`. GitHub reports mergeable=true.

The PR head has 12 check runs: 10 successful, 2 expected-failure scenario jobs, and one skipped job; the enclosing assertion checks are successful. CodeQL and Vercel are successful. QIMA CI #2036 and CodeQL #1962 are completed successfully for this head.

The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was fetched from the PR branch. Its latest recorded verification is 2026-11-24 and its historical QA484 closeout remains intact. It is not evidence of current live Supabase state.

## Important TESTS finding: avoid duplicate privilege coverage

The previous TESTS branch `work/qima-tests-20261212-0649` exists and is exactly two commits ahead of the verified PR head, with no divergence. It adds `tests/sql/test-create-offer-runner-privilege-guard.sh` and RUN39 documentation.

A direct review of the current PR branch shows that the same underlying contract is already covered by:
- `tests/sql/test-create-offer-runner-privilege-contract.sh` (Verify-level static contract);
- `tests/sql/test-create-offer-runner-privilege-runtime.sh` (runtime characterization);
- the Verify step “Verify full CREATE_OFFER runner write-privilege contract”;
- PostgreSQL 16 and PostgreSQL 17.6 runtime steps “Characterize full CREATE_OFFER runner write privileges”.

The runner itself performs a read-only privilege-state query before bootstrap preflight and before fixture/migration SQL. It rejects unsupported roles with exit code 4. The existing runtime test coverage is materially broader than a mock that returns `insufficient_privileges` for a single query.

Therefore RUN39 should be treated as supplemental/unvalidated, not as a new security finding or a confirmed missing control. Do not add another equivalent Verify step until RUN39 is compared against the existing contract/runtime tests and shown to cover a distinct regression.

## SECURITY classification

The SQL privilege preflight and its disposable PostgreSQL tests are present in the repository. This proves repository-level test coverage only. It does not prove the current effective grants, RLS policies, or role membership on Supabase Production. No live production access was used; no production data, migrations, grants, secrets, or policies were changed.

No vulnerability is confirmed by this review.

## Validation performed

- GitHub PR metadata fetched directly: OPEN / DRAFT / not merged; exact head SHA confirmed.
- PR head branch ref independently fetched and matched.
- GitHub check-runs fetched: 12 records; expected negative test jobs distinguished from enclosing successful assertions.
- Actions runs for the PR branch fetched: QIMA CI #2036 and CodeQL #1962 SUCCESS.
- Canonical function register fetched.
- Previous RUN39 branch compared with PR HEAD: 2 commits ahead, 0 behind; two added files.
- Existing privilege contract/runtime test and workflow wiring inspected on PR HEAD.

No shell/runtime test was executed in this run. No application or workflow code was changed.

## Next action

On TESTS, compare RUN39 assertions line-by-line with the existing static and runtime privilege contract tests. Keep only genuinely distinct coverage; otherwise mark RUN39 redundant rather than wiring duplicate tests into CI. Then execute the existing focused PostgreSQL 16/17.6 checks in CI when an eligible run is available.

Other missions remain isolated:
- SECURITY: read-only effective ACL/RLS audit requires authorized live access.
- PERFORMANCE: collect reproducible multi-session lock/latency measurements before proposing optimization.
- QUALITY: continue route/action/error-handler dependency mapping without speculative refactoring.

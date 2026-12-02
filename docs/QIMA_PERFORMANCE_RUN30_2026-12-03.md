# QIMA PERFORMANCE — Run 30 (2026-12-03)

## Scope

Correct one stale PostgreSQL CI step label after the SECURITY ACL fixture expanded from seven to eight functions. This is a workflow-label correction only; no benchmark, query, application code, or business contract changed.

- Repository: `meridane/QimaTrade-MVP`
- Branch: `work/qima-performance-baseline-20261127-0441`
- PR #31 base: `ci/qima-mission-validation-base-20261127`
- Source PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Initial verification

PR #26 was re-read: OPEN / DRAFT / not merged / mergeable=true, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits ahead / 0 behind main, 312 changed files. Its last five commits are `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, and `8108adac`.

The canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from PR #26: blob `62402d582cf9f60b229b5214745d62507448fed7`, 15,930 lines / 2,979,982 characters, last recorded verification 2026-11-24. No canonical-register change was made.

## Evidence for the corrected label

QIMA CI [#2520](https://github.com/meridane/QimaTrade-MVP/actions/runs/46939947092) on SECURITY PR #27 completed SUCCESS.

- PostgreSQL 16 job `143671482462`: SUCCESS; log contains `function EXECUTE ACL regression PASS` and `covered functions: 8; SECURITY DEFINER owner membership checks: 7`.
- PostgreSQL 17.6 job `143671483741`: SUCCESS; log contains the same eight-function/seven-DEFINER result.
- Verify: SUCCESS, 487/487 Playwright.
- CodeQL [#2441](https://github.com/meridane/QimaTrade-MVP/actions/runs/46939947037): SUCCESS.
- Vercel Preview for SECURITY HEAD `b2059176`: SUCCESS.

The PostgreSQL 17.6 job display name still said “Run seven-function EXECUTE ACL regression on PostgreSQL 17”, despite the log proving the eight-function fixture had passed. This was a stale step label, not a test failure.

## Change

Commit [`143e02a4`](https://github.com/meridane/QimaTrade-MVP/commit/143e02a4236946dac3365eff8b8616e5c0be2941) changes exactly one occurrence in `.github/workflows/ci.yml`:

- Before: `Run seven-function EXECUTE ACL regression on PostgreSQL 17`
- After: `Run eight-function EXECUTE ACL regression on PostgreSQL 17`

The updated file was fetched again from the PERFORMANCE branch. Its blob is `017047c84cb275b6ca34e111df0b93e49df91c32`; the new label is present and the old label is absent.

This file already belongs to the PERFORMANCE branch's workflow-trigger changes. No other mission branch was edited. SECURITY and PERFORMANCE changed-file lists remain disjoint.

## Validation and limits

- The label-only change has no SQL or runtime effect.
- Vercel Preview for `143e02a4` is SUCCESS.
- No GitHub Actions run is currently associated with `143e02a4`; therefore no CI result is claimed for the updated workflow file itself.
- The eight-function SQL fixture is independently validated by QIMA CI #2520 on PostgreSQL 16 and 17.6, but that run used the prior display label.
- The previous PERFORMANCE baseline remains QIMA CI [#2471](https://github.com/meridane/QimaTrade-MVP/actions/runs/46721601572), 441/441 Playwright, TypeScript/build/npm audit and both PostgreSQL jobs SUCCESS. It is a historical baseline, not validation of this label commit.
- Real application/API latency, PostgREST p50/p95/p99, CPU, memory and allocations remain unmeasured; an authorized non-production staging environment is still required before optimization.

## Isolation and safety

- SECURITY / PERFORMANCE changed-file intersection: empty.
- TESTS / QUALITY / PERFORMANCE remain on their own branches; no rebase, cherry-pick or cross-branch merge was performed.
- No Supabase Production data, migration, secret, grant, membership, RLS policy or persistent configuration was modified.
- No Production deployment, PR merge, force-push or branch-protection change was performed.

## Next step

When the shared validation-base workflow is next updated through its own coordinated change, confirm the corrected step label appears in the PostgreSQL 17.6 job. Keep PERFORMANCE profiling blocked until an approved staging environment is available; do not optimize from CI timing samples alone.


## QIMA CI #2521 progress checkpoint

[QIMA CI #2521](https://github.com/meridane/QimaTrade-MVP/actions/runs/46952191097) was triggered for workflow commit `143e02a4236946dac3365eff8b8616e5c0be2941` and is **IN PROGRESS** at this checkpoint.

- The PostgreSQL 17.6 job now displays the corrected step name **“Run eight-function EXECUTE ACL regression on PostgreSQL 17”**.
- PostgreSQL 16 job `143716358961`: the new **“Profile CREATE_OFFER idempotency lookup on PostgreSQL 16”** step is SUCCESS. The overall PostgreSQL 16 job remains IN PROGRESS.
- PostgreSQL 17.6 job `143716358122`: the profile step is still IN PROGRESS; no PostgreSQL 17.6 benchmark numbers are claimed.
- Verify job `143716358767`: npm audit and TypeScript are SUCCESS; production build and remaining browser/fixture checks are still in progress.
- Code/test CI #2521 has not completed; no final Playwright count, full PostgreSQL conclusion, or benchmark comparison is claimed.
- Vercel Preview for code commit `143e02a4` is SUCCESS.

The profile is a disposable PostgreSQL benchmark only. Until both version jobs finish, retain the previous baseline as historical and do not infer a performance trend or apply an optimization.

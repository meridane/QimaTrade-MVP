# RUN13 — Current PR HEAD check-run semantics

Date: 2026-12-12 (KST)  
Repository: `meridane/QimaTrade-MVP`  
PR: [#26](https://github.com/meridane/QimaTrade-MVP/pull/26)  
Verified head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Work branch: `work/qima-tests-20261212-1149`

## Scope

Read-only reconciliation of the current PR metadata, commit checks, QIMA CI job conclusions, and the canonical function-register snapshot. No application or test implementation was changed.

## PR and reference state

- PR #26 is OPEN, DRAFT, and not merged.
- Head branch: `fix/create-offer-status-contract`; base: `main`.
- Head SHA: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Base SHA: `0d35c13db81019867fe9929420b0a6916285fbf6`.
- GitHub reports mergeable=true and 312 changed files.
- The last eight PR commits inspected are documentation/CI-register updates dated through 2026-12-08; the latest is `ed0abaf69113` (post-push CI 1861 status).
- The repository's latest main commit is `0d35c13db81019867fe9929420b0a6916285fbf6`.

## Current HEAD checks

GitHub's check-runs endpoint for the exact head SHA returned 13 checks:

- CodeQL: SUCCESS.
- Vercel Preview Comments: SUCCESS; combined Vercel commit status: SUCCESS.
- QIMA CI run [#2036](https://github.com/meridane/QimaTrade-MVP/actions/runs/45874542998): SUCCESS.
- The two PostgreSQL integration jobs both concluded SUCCESS:
  - [PostgreSQL integration tests](https://github.com/meridane/QimaTrade-MVP/actions/runs/45874542998/job/140084750624) — PostgreSQL 16, 48/48 steps.
  - [PostgreSQL 17.6 compatibility](https://github.com/meridane/QimaTrade-MVP/actions/runs/45874542998/job/140084750793) — 33/33 steps.
- Typecheck, audit, build and browser tests: SUCCESS.
- Three prepared-transaction assertion jobs: SUCCESS.
- One prepared-transaction skipped-result job: SKIPPED, as designed.

## Important interpretation of negative harness jobs

Two jobs in the same successful CI run have conclusion FAILURE:

1. `Prepared-transaction always-cleanup runtime contract (expected setup failure)`
2. `Prepared-transaction always-cleanup failure propagation contract (expected cleanup failure)`

The job logs identify the injected failure steps by name. Their separate assertion jobs both concluded SUCCESS:
- `Assert prepared-transaction always-cleanup runtime contract`
- `Assert prepared-transaction cleanup failures remain blocking`

The skipped-result harness job is SKIPPED, while `Assert skipped cleanup harness cannot be treated as success` is SUCCESS.

These job-level FAILURE/SKIPPED conclusions are deliberate negative-test mechanics. They must not be reported as unexpected product regressions when the dedicated assertions and overall workflow are successful. Conversely, the assertions do not prove behavior outside their synthetic harness.

## Canonical register

The current branch's `docs/QIMA_V1_FUNCTION_REGISTER.md` was fetched successfully:
- Blob SHA: `62402d582cf9f60b229b5214745d62507448fed7`.
- Content length: 2,979,982 characters.
- The visible latest QA closeout remains QA484 (2026-11-27); later PR commits include CI/register documentation updates, but the canonical register content itself still carries that historical QA closeout. This discrepancy is recorded here rather than silently rewriting the large canonical file.

## Test execution and limitations

- No local shell, SQL, Playwright, or PostgreSQL test was executed in this documentation-only reconciliation.
- GitHub Actions evidence above is tied to the exact PR head SHA, not inferred from older runs.
- No production database access was attempted.
- No Production data/schema, migration, secret, grant, RLS policy, deployment, merge, force-push, or branch protection was changed.

## Next steps

1. Keep the expected-failure harnesses paired with their assertion jobs; do not rename or invert them merely to make every job green.
2. Review whether the stale canonical register closeout should receive a carefully preserved append-only update on a dedicated documentation change after verifying the current blob and complete content.
3. Continue the separate SECURITY, PERFORMANCE, and QUALITY tracks without mixing their diffs into this TESTS branch.

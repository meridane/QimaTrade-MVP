# QIMA TESTS — Run15 closeout

Date: 2026-12-05 (KST)

## Verified starting references

- PR #26: OPEN / DRAFT / not merged; head
  `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `0d35c13db81019867fe9929420b0a6916285fbf6`.
- TESTS branch parent before this documentation commit:
  `c9e6ac092627fe09dc6d8aeea7cd62e53fe4827d`.
- TESTS branch comparison against PR #26: 191 commits ahead, 0 behind;
  merge-base is the PR #26 head.

## GitHub Actions evidence

QIMA CI [#2563](https://github.com/meridane/QimaTrade-MVP/actions/runs/47473679902)
on the parent commit completed SUCCESS.

The `Typecheck, audit, build and browser tests` job completed SUCCESS. Its logs report:

- Playwright: **486 passed (36.5s)**.
- Dependency audit: success.
- TypeScript: success.
- Production build: success.
- Chromium/browser tests: success.
- Isolated QIMA security-contract fixture: success.

The PostgreSQL integration job completed SUCCESS on PostgreSQL 16. The
PostgreSQL 17.6 compatibility job also completed SUCCESS. The job logs show the
CREATE_OFFER replay, numeric boundary, idempotency, concurrency, ACL, and runner
privilege checks completed successfully on their disposable databases.

CodeQL [#2482](https://github.com/meridane/QimaTrade-MVP/actions/runs/47473679922)
completed SUCCESS for the same parent.

The prepared-transaction harness includes two jobs whose injected setup/cleanup
failures are expected negative outcomes. Their dedicated assertion jobs completed
SUCCESS and verify that these failures are not silently treated as success. The
skipped harness is likewise paired with a successful assertion. These are not
unexpected CI regressions.

## Scope and limitations

This commit records CI evidence only; it does not change application code, tests,
SQL, migrations, or the canonical function register. The 486 Playwright results
belong to parent `c9e6ac09`, not to this documentation-only commit. No local tests
were run for this report.

The PostgreSQL checks use disposable CI databases and do not establish the state of
Supabase Production. No production data, schema, migration, secret, grant, RLS policy,
or persistent configuration was changed. No Production deployment, PR merge,
force-push, or branch-protection change was performed.

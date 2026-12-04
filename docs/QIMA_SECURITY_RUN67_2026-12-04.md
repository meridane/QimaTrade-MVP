# SECURITY Run67 — diagnostic QIMA CI #2551

Date: 2026-12-04 (KST)

## Verified checkpoint

- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`
- Branch HEAD was compared with `4487f615df63681b2a3cb0ca207824b3494d171c`: identical (0 ahead / 0 behind).
- QIMA CI run [#2551](https://github.com/meridane/QimaTrade-MVP/actions/runs/47203340796): FAILURE.
- CodeQL run [#2471](https://github.com/meridane/QimaTrade-MVP/actions/runs/47203340805): SUCCESS.

## Job-level result

- Typecheck, audit, build and browser tests: SUCCESS.
- PostgreSQL 17.6 compatibility: SUCCESS, including the CREATE_OFFER integration, replay, membership, wrapper-owner and eight-function EXECUTE ACL steps.
- PostgreSQL 16 integration: FAILURE in the main CREATE_OFFER integration/concurrency script.
- The prepared-transaction failure-propagation harnesses report their injected failures by design; their assertion jobs are SUCCESS. The skipped-result harness is expected SKIPPED and its assertion is SUCCESS.

## Failure evidence

The PostgreSQL 16 job log shows QA288 expected one granted and one waiting advisory lock for the same tenant/key, but observed `0|0|0|0`. The subsequent second invocation returned the first successful result for transaction A, while transaction B raised `IDEMPOTENCY_KEY_REUSE`; the script exited with code 1.

This establishes a failed concurrency-test expectation on the disposable PostgreSQL 16 fixture. It does **not** by itself establish a production race or vulnerability. PostgreSQL 17.6 passed the corresponding job, which makes a version/timing-sensitive test-harness behavior a plausible hypothesis, not a confirmed root cause.

## Next diagnostic steps

1. Locate the QA288 scenario definition and its synchronization/barrier logic in the exact checked-out workflow source.
2. Determine why the test observed no granted/waiting lock at its sampling point before the competing invocation.
3. Compare the PostgreSQL 16 and 17.6 execution paths and timing without weakening the assertion.
4. Reproduce on disposable PostgreSQL 16 and 17.6 before changing the harness or SQL.
5. Keep the failure visible until a deterministic reproduction and targeted regression pass.

## Safety and scope

- No application code, SQL migration, fixture, test, database data, secret, grant, RLS policy or persistent configuration was changed in this diagnostic checkpoint.
- No Supabase Production access or mutation was performed.
- No merge, rebase, force-push, Production deployment or branch-protection change was performed.
- No vulnerability is declared confirmed from this synthetic CI failure.

## Validation interpretation

CodeQL #2471 is SUCCESS. QIMA CI #2551 is FAILURE because the PostgreSQL 16 integration job failed at QA288; PostgreSQL 17.6 and Verify passed. This journal is documentation-only and is not itself covered by those prior checks.

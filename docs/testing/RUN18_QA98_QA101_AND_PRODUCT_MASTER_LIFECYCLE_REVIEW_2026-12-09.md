# CREATE_OFFER QA98–QA101 coverage review — 2026-12-09

## Scope and source

Reviewed on branch `fix/create-offer-status-contract` at the verified PR reference `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

- Runtime SQL: `tests/sql/create-offer-runtime.sql`, blob `05bede66e4850e50378f6b546bb3a03420d9993a`, 19,507 lines.
- Integration runner: `tests/sql/run-create-offer-integration.sh`, blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`.
- Migration: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`, blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- CI workflow invokes the integration runner in both PostgreSQL 16 and PostgreSQL 17.6 jobs.

## Newly confirmed coverage

The runtime SQL contains QA98, QA99, QA100 and QA101 (not merely QA87–QA97):

| Case | Injected failure | Assertions |
|---|---|---|
| QA98 | CHECK rejects `idempotency_keys.status = COMPLETED` | SQLSTATE 23514; no key, execution, offer or event remains; temporary constraint removed |
| QA99 | CHECK rejects `action_executions.status = COMPLETED` | SQLSTATE 23514; no partial writes; temporary constraint removed |
| QA100 | Execution completion fails, then constraint is removed | First attempt rolls back; same key/payload succeeds once; identical replay adds no duplicate rows |
| QA101 | Idempotency completion fails, then constraint is removed | First attempt rolls back; same key/payload succeeds once; identical replay adds no duplicate rows |

Approximate source ranges:
- QA98: lines 12,884–13,023.
- QA99: lines 13,033–13,183.
- QA100: lines 13,190–13,560.
- QA101: lines 13,561–13,919.

The runner executes the complete `create-offer-runtime.sql` file before the additional focused SQL contracts. Thus these cases are wired into the PostgreSQL integration runner on both configured major versions.

## Product Master lifecycle gap

A complete scan of this runtime file found no `UPDATE public.product_masters` statement and no transition of a seeded Product Master from `active` to `draft`. The only status update matching the scan is QA87's temporary unpublication of the CREATE_OFFER action definition.

Therefore, the temporal scenario remains distinct and not covered in this file:

1. Successfully create an offer using Product Master X while active.
2. Change that same Product Master X to `draft` in the disposable fixture.
3. Replay the exact same effective request and idempotency key.
4. Verify the observed result and unchanged persistence counts.
5. Restore the fixture status and ensure failure paths roll back the entire test transaction.

The migration currently checks Product Master activity before hashing/locking and looking up the idempotency record (migration lines 68–121). This makes `PRODUCT_MASTER_NOT_FOUND` the source-derived prediction, not a runtime observation or an approved business decision.

## Validation and limitations

- Source review and line-range inspection completed.
- No SQL was executed in this run.
- No test result is inferred from source inspection.
- No application, migration, fixture, Supabase data, grants, policies or secrets were changed.
- No Production access or deployment occurred.

## Next step

Add the lifecycle characterization only on the disposable PostgreSQL runner after reviewing fixture update privileges and guaranteed restoration. Run the targeted script on PostgreSQL 16 and 17.6, then record actual outputs. Do not change the RPC contract until the observed behavior and intended replay policy are reviewed.

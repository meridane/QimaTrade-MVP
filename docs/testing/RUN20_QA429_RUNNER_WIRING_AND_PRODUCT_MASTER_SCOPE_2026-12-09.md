# RUN20 — QA429 runner wiring and Product Master lifecycle scope

Date: 2026-12-09 (KST)
Base: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Mission: TESTS

## Verified source artifacts

- `tests/sql/create-offer-runtime.sql`, blob `05bede66e4850e50378f6b546bb3a03420d9993a`, 19,507 lines.
- `tests/sql/test-create-offer-concurrent-identical-success-contract.sh`, blob `e33eb33f4dc2e23eb9c1ae05ee3c381010f716aa`.
- `.github/workflows/ci.yml`, blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.
- CREATE_OFFER RPC migration `20261027090000_fix_create_offer_action_status_contract.sql`, blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.

## QA429: what is actually verified

The QA429 shell contract checks that the harness defines first, second and replay SQL calls with the same tenant/key and effective payload, compares the two concurrent outputs and the stored/replayed result, and checks persisted-row cardinalities across idempotency_keys, action_executions, offers and action_events.

The static harness explicitly rejects direct DML/DDL in the QA429 block. It also asserts that:
- Verify runs the static QA429 contract once;
- PostgreSQL 16 invokes the shared runtime runner once;
- PostgreSQL 17.6 invokes the shared runtime runner once.

The shared runtime runner is wired into both database jobs. This proves CI wiring and the intended runtime contract, not a fresh benchmark measurement. No p50/p95/p99, throughput or lock-wait profile is produced by this static contract.

## Product Master lifecycle scope

The inspected runtime SQL contains references to `public.product_masters` for fixture setup and read-only precondition checks. The earlier source inspection found no `UPDATE public.product_masters` in this one file. That is a file-scoped observation only; it does not establish absence across every SQL fixture or migration.

The RPC migration checks `product_masters.status = 'active'` before advisory locking and idempotency lookup. Therefore, a same-key replay after changing the original Product Master to `draft` is predicted to fail with `PRODUCT_MASTER_NOT_FOUND`. This remains a source-derived prediction, not an executed PostgreSQL result or a business decision.

## Results and limits

- Source/wiring review: PASS (static inspection).
- Runtime execution newly performed in this run: none.
- Performance measurements: pending.
- QA102 duplicate search across all SQL files: pending.
- No application code, SQL, migrations, Supabase data, grants, policies, secrets or production configuration changed.
- No confirmed vulnerability or runtime defect is claimed.
- No production deployment, PR merge, PR-branch commit, force-push or protection-rule change.

## Next actions

1. Search all SQL fixtures and scripts for Product Master status transitions before adding a lifecycle test.
2. If no equivalent exists, add an isolated PostgreSQL test using a transaction-safe fixture and guaranteed rollback.
3. Execute the runtime suite on PostgreSQL 16 and 17.6.
4. Keep performance benchmarking separate from QA429 functional assertions; collect p50/p95/p99, throughput and lock waits under controlled repeated runs.

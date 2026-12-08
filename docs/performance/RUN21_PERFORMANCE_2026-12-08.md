# PERFORMANCE checkpoint — 2026-12-08 22:10 KST

## Reference
- Repository: `meridane/QimaTrade-MVP`
- PR #26 head used as branch base: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Fixture: `tests/sql/fixtures/create-offer-schema.sql`
- Migration: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`

## Verified observations
- The disposable fixture deliberately calls `pg_sleep(0.5)` for ordinary offer inserts and `pg_sleep(1.5)` for the inter-tenant concurrency case.
- Those artificial waits widen test overlap and must not be included in latency baselines.
- The migration uses `pg_advisory_xact_lock(hashtextextended(tenant_id || ':' || idempotency_key, 0))`, then a tenant/key lookup with `FOR UPDATE`.
- QA428/QA429 are concurrency contract tests, not end-to-end latency benchmarks.
- Existing QA486 indexed lookup figures are not a measurement of the complete CREATE_OFFER RPC.

## Benchmark plan (disposable PostgreSQL only)
1. Single-session lookup baseline with warm-up and repeated samples.
2. Same-tenant/same-key concurrent requests, measuring lock wait separately from transaction duration.
3. Same-tenant/different-key and cross-tenant/same-key controls.
4. Report p50/p95/p99, throughput, errors, lock waits, PostgreSQL version/settings, and EXPLAIN (ANALYZE, BUFFERS).

## Validation
No benchmark was run in this checkpoint; no performance number is claimed. PR-head CI #2036 passed, but it is not a benchmark result.

## Next action
Build a disposable multi-session harness that does not invoke the fixture's artificial sleeps in measured sections. Do not optimize until comparable baselines exist.
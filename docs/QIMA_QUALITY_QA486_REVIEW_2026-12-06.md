# QUALITY — QA486 benchmark review (2026-12-06)

## Reviewed artifacts
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/sql/run-create-offer-idempotency-benchmark.sh`
- QIMA CI [#2521](https://github.com/meridane/QimaTrade-MVP/actions/runs/46952191097)

## Positive checks
- The benchmark table is temporary and transaction-scoped.
- A composite UNIQUE (tenant_id, key) is declared in the fixture.
- It explicitly verifies one key shared across 100 tenants and exactly one tenant/key result.
- The plan guard checks Index Scan, the expected index name, and Actual Rows = 1.
- It records planner settings and 200 samples for execution/planning percentiles.
- The runner validates a loopback-only qima_test URL before invoking psql.
- The SQL ends with ROLLBACK.

## Quality boundary
The temporary fixture's uniqueness constraint is self-defined. It does not prove the same constraint exists in the authoritative Supabase schema. The benchmark measures a deliberately narrow SELECT ... FOR UPDATE lookup, not the complete RPC or route.

No refactor, schema change, workflow edit, or application change was made.

## Validation
PostgreSQL 16 and 17.6 benchmark steps both completed SUCCESS in CI #2521. This branch's documentation-only commit is not itself covered by a new application CI run.

## Next step
Keep the SQL fixture as a narrow microbenchmark. Separately verify authoritative schema constraints and obtain end-to-end staging timings before changing code.

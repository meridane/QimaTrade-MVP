# QimaTrade PERFORMANCE — Run 15 (2026-11-29)

## Starting point
- Main PR #26 HEAD verified before work: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- PERFORMANCE branch: `work/qima-performance-baseline-20261127-0441`.
- Parent HEAD verified before commit: `5eaf4cb0ceed849bdefd4e2dcf363337851a44cb`.
- Mission PR #31 remains separate from PR #26.

## QA487 — exercise tenant-local idempotency-key collisions

### Finding
The previous QA486 fixture generated a globally unique key (`key-<row>`) even though the lookup predicate used both `tenant_id` and `key`. That fixture could demonstrate an index scan, but it did not exercise the important case where the same idempotency key is legitimately reused by different tenants.

### Change
- Generate 100 tenant IDs by `series.g % 100`.
- Reuse each key across all 100 tenants using integer buckets of 100 rows.
- Keep the composite unique constraint `(tenant_id, key)`.
- For each of 1,000, 10,000 and 100,000 rows, assert that the target key occurs in exactly 100 tenants and the selected tenant/key pair matches exactly one row.
- Preserve the existing 5 warm-ups, 30 measured samples, p50/p95, EXPLAIN ANALYZE/BUFFERS, environment fingerprint and rollback.
- Extend the static regression guard to require the cross-tenant key reuse and exact composite cardinality assertions.

### Files changed
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/e2e/offer-context-query-budget.spec.ts`

### Validation
- Static replacement checks: PASS (each intended source anchor matched exactly once).
- PostgreSQL 16/17.6 execution: pending CI for this commit.
- Playwright query-budget guard: pending CI for this commit.
- No performance result is claimed until the new benchmark finishes on both PostgreSQL versions.

### Scope and safety
- The benchmark still creates only a temporary table in the disposable loopback `qima_test` runner and ends with ROLLBACK.
- No application query, index, migration, production setting or business contract was changed.
- This is a stronger synthetic tenant-cardinality fixture, not a live Supabase or API-latency measurement.
- No Production data, schema, secret, grant, RLS policy, deployment, PR merge or branch-protection setting was touched.

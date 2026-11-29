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


## Partial CI checkpoint — 2026-11-29 17:53 KST

- QIMA CI [#2318](https://github.com/meridane/QimaTrade-MVP/actions/runs/46244954826) is **IN PROGRESS** on code commit `176b8eba3f4736e81c2dfbc1294fe8cbf4b5e930`.
- Verify completed **439 Playwright tests passed (36.8s)**. The static `offer-context-query-budget.spec.ts` test passed, including the new tenant-collision assertions. TypeScript, npm audit and Next.js production build completed successfully.
- The dedicated QA486 profile step completed **SUCCESS** on both PostgreSQL 16 and 17.6. The final full-runner write-privilege characterization is still running on both versions; no final benchmark output or latency figures are claimed yet.
- CodeQL [#2241](https://github.com/meridane/QimaTrade-MVP/actions/runs/46244954807) completed **SUCCESS**. Vercel Preview for code HEAD `176b8eba` is **SUCCESS**.
- Prepared-transaction setup/cleanup jobs have their expected injected FAILURE conclusions; their independent assertions are SUCCESS. The skipped-result harness is SKIPPED as designed and its assertion is SUCCESS.
- The job logs are not yet available while the two PostgreSQL jobs remain active. Final QA487 cardinality and QA486 timing output will be recorded only after both jobs finish.
- This is a documentation-only checkpoint; the code/test commit remains `176b8eba`. No Production database, migration, data, secret, grant, RLS policy, deployment, PR merge or protection change was made.

# QimaTrade — PERFORMANCE Run19: static query-shape inventory

Date: 2026-11-30 (Asia/Seoul)

## Scope and verified source snapshots

- Repository: meridane/QimaTrade-MVP
- PERFORMANCE branch: work/qima-performance-baseline-20261127-0441
- Mission PR: #31 PERFORMANCE
- PR #26 base code checkpoint: 61002cb21aaa738a7f018794ab84bff41a2c6eb2
- Reviewed app/offers/actions.ts (blob e08d40b3f19bf331fdc493d7e302c939162d6a25)
- Reviewed tests/e2e/offer-context-query-budget.spec.ts (blob ab77d7537dde0e4e49648aa37dd7514928424ab6)
- Reviewed tests/sql/benchmark-create-offer-idempotency-lookup.sql (blob 76439049e4fcf04bc2ed6ec18249a79151a05582)

This is a static query-shape review. It is not an application latency profile and does not claim a Production performance measurement.

## Query inventory

### getCurrentProfile

- Resolves the authenticated user once with supabase.auth.getUser().
- Reads profiles.actor_id by auth_user_id.
- Reads dt_memberships.tenant_id by user_id.
- Both projections are narrow; no SELECT * was found.
- No Supabase read or RPC is nested inside array map callbacks.

The current code has two bounded table reads after authentication. The review did not change their sequencing because no staging latency evidence shows that parallelizing them would materially improve the request.

### getOfferContext

The query graph is bounded and uses three waves:

1. Read the demand scope.
2. In one Promise.all, read product_masters and product_master_attributes.
3. In a second Promise.all, read attribute_definitions, attribute_options and attribute_units using bounded IN filters.

The returned attribute rows are mapped with in-memory Maps. No Supabase table read or RPC is nested inside the per-attribute map callback. No N+1 query pattern was found in this function.

The selected projections are explicit and narrow. The current static test asserts the six table sources, their projections, the two parallel waves, the three IN lookups, and the absence of nested reads/RPCs in map callbacks.

### createOffer

- Performs one demand lookup with projection id, target_market, scope.
- Dispatches executeUniversalAction once.
- Attribute normalization and object construction are in-memory operations.
- No Supabase read, RPC or action dispatch is nested inside a per-attribute map callback.

The existing query-budget test asserts one demand read and one action dispatch, independent of attribute count.

## Interpretation

- No N+1 database access was observed in the reviewed CREATE_OFFER context or submission functions.
- Query counts are structurally bounded by the current code.
- A bounded query count does not prove low latency: row counts, indexes, network round trips, PostgREST planning and cache state still affect runtime.
- No allocation hotspot was measured. The Map construction and attribute mapping are linear in the returned attribute rows, but no profile demonstrates that they are material.
- No query, index, batching strategy or business contract was changed.

## Existing validation

The query-budget assertions were included in QIMA CI #2338:
- Verify / Playwright: 439 passed.
- PostgreSQL 16: SUCCESS.
- PostgreSQL 17.6: SUCCESS.
- CodeQL #2261: SUCCESS.

The QA486 disposable benchmark remains a separate planner/index baseline. Its timings are not application or Supabase Production latency.

## Blocker and next step

Supabase project QIMA (yyulzlnrfcbaxovzjbnh) was rechecked on 2026-11-30 and remains INACTIVE. There is no authorized active staging database for production-like traces.

Next:
1. Obtain an explicitly authorized staging environment.
2. Capture request-level p50/p95 and query timings for getCurrentProfile, getOfferContext and createOffer.
3. Record representative row counts and cache conditions.
4. Compare query plans and API round trips before proposing any optimization.

## Safety

No Supabase Production data, schema, migration, index, secret, grant, RLS policy or persistent configuration was changed. No Production deployment or PR merge was performed.


---

## QA PERFORMANCE Run20 — captured QA486 disposable benchmark baseline (2026-11-30)

- Captured from [QIMA CI #2338](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261628566), PostgreSQL 16 job `141342411387` and PostgreSQL 17.6 job `141342411134`. These are completed GitHub Actions job logs, not inferred values.
- The benchmark uses a temporary table, 1,000 / 10,000 / 100,000 rows, 100 tenants, five warm-up executions and 30 measured `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` samples per row count. The target tenant/key pair returns exactly one row while the same key exists in 100 tenants.
- Both environments report: PostgreSQL 16.16 / 17.6; block size 8192; shared_buffers 128MB; work_mem 4MB; effective_cache_size 4GB; random_page_cost 4; seq_page_cost 1; effective_io_concurrency 1; JIT on; track_io_timing off.

| PostgreSQL | Rows | Execution p50 (ms) | Execution p95 (ms) | Planning p50 (ms) | Planning p95 (ms) | Local hits | Plan guard |
|---|---:|---:|---:|---:|---:|---:|---|
| 16.16 | 1,000 | 0.0060 | 0.0080 | 0.0110 | 0.0136 | 4 | PASS |
| 16.16 | 10,000 | 0.0070 | 0.0096 | 0.0130 | 0.0206 | 4 | PASS |
| 16.16 | 100,000 | 0.0070 | 0.0086 | 0.0110 | 0.0126 | 5 | PASS |
| 17.6 | 1,000 | 0.0030 | 0.0082 | 0.0070 | 0.0106 | 4 | PASS |
| 17.6 | 10,000 | 0.0030 | 0.0050 | 0.0070 | 0.0116 | 4 | PASS |
| 17.6 | 100,000 | 0.0040 | 0.0056 | 0.0070 | 0.0101 | 5 | PASS |

- All six measurements used `Index Scan` on `qima_idempotency_bench_tenant_key`, exactly one actual row, zero shared hits/reads, and zero local reads. The temporary table accounts for the reported local-buffer hits.
- Interpretation: this is a repeatable **disposable PostgreSQL query-shape microbenchmark** under the stated GitHub runner settings. It is not CREATE_OFFER request latency, PostgREST latency, production performance, or evidence that PostgreSQL 17 is generally faster than PostgreSQL 16. Separate runner scheduling/cache state can affect these small sub-millisecond values.
- No query, index, schema, application code, or business contract was changed. No optimization is justified from this microbenchmark alone.

### Next step

Use an explicitly authorized staging database and representative request traces before making any latency or capacity claim. Keep the QA486 disposable baseline separate from application-level p50/p95.

### Safety

No Supabase Production data/schema, migration, index, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment or PR merge was performed.

# PERFORMANCE checkpoint — 2026-12-06 06:02 KST

## Reference
- Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Existing validation-only PR #31 is titled “CI validation only: offer-context query budget guard”.

## Verified scope from PR #31 description
- The guard is a TypeScript AST/source-level regression for six grouped Supabase reads in `getOfferContext`.
- It asserts that Supabase `.from()` calls are not nested inside per-attribute `.map()` callbacks.
- It checks the two existing parallel query waves and three metadata `.in()` lookups.
- This is an N+1 structural regression guard only. It does not measure database latency, query plans, buffers, CPU, memory, or production behavior.

## Measurement boundary
No numerical p50/p95 benchmark, EXPLAIN ANALYZE profile, BUFFERS profile, or SQL/PostgREST timing was verified in this run. The AST guard must not be represented as a performance benchmark.

## Next action
- Re-read PR #31's exact HEAD and CI checks.
- Preserve the static N+1 guard if its current CI is green.
- Locate an existing QA486 benchmark artifact/runner before creating a new one.
- If no artifact exists, design a disposable PostgreSQL benchmark with fixed dataset, warm-up, repetitions, p50/p95, EXPLAIN ANALYZE and BUFFERS; keep SQL and PostgREST timings separate.
- Do not optimize until repeatable measurements identify a bottleneck.

## Safety
No application query, business contract, Supabase Production data/schema, migration, secret, grant, persistent RLS policy, Production deployment, merge, force-push, or branch protection was changed.
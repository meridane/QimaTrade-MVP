# QimaTrade — PERFORMANCE Run17: enforce the measured query-plan contract

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31)
- Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-performance-baseline-20261127-0441`
- SQL benchmark commit: `ee7615ddfd2005f9801c52cbedcbc587faeaba06`
- Static contract test commit: `b65eb3fab02d2c5dffd9f96d1f2a9a55cadf5211`

## Change

The disposable QA486 benchmark already reported the scan node, index name, actual row count, shared buffers and local buffers. It previously reported the final sample's plan but did not fail if the measured query stopped using the expected composite index.

The benchmark now checks every measured sample (30 per dataset size) and fails unless:
- scan node is `Index Scan`;
- index is `qima_idempotency_bench_tenant_key`;
- actual rows is exactly 1.

The notice includes `plan_guard=PASS`. The query-budget static test requires all three guards and the notice marker.

No application query, production index, schema, or business contract was changed.

## Validation status

- Previous benchmark baseline [CI #2323](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252830062): **SUCCESS**, 439 Playwright passed; PostgreSQL 16 and 17.6 benchmark/integration jobs passed.
- New validation [CI #2333](https://github.com/meridane/QimaTrade-MVP/actions/runs/46258251853): **PENDING**, with no jobs published at this checkpoint.
- CodeQL #2256: **SUCCESS**.
- No new p50/p95 measurements are claimed until CI #2333 completes.

## Interpretation

This is a plan-regression guard for a controlled temporary-table fixture. It does not prove the same plan or latency on Supabase Production. The strict node/index expectation is intentionally scoped to the supported PostgreSQL 16 and 17.6 CI profiles.

## Next step

Complete CI #2333 on the new HEAD and inspect both PostgreSQL logs for the per-sample plan guard. Obtain an authorized staging environment before making any production-query performance claim or optimization.

No Supabase Production data, schema, migration, secret, grant, RLS policy or persistent configuration was modified. No Production deployment, PR merge, force-push or branch-protection change was performed.

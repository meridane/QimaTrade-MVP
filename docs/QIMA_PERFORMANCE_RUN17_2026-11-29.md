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
 
## Follow-up — per-sample plan-guard placement

- Added a static regression assertion proving the Index Scan / composite-index / one-row guard remains inside the 30-sample measured loop and runs after each sample's EXPLAIN.
- Code/test commit: 1035b7469bc9cd290848c95dd7ebe1427271b1dd.
- Prior benchmark plan-shape CI #2333: SUCCESS on PostgreSQL 16 and 17.6; CodeQL #2256: SUCCESS.
- New validation [QIMA CI #2338](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261628566): IN PROGRESS at checkpoint. Verify was through dependency audit; TypeScript/build/browser and both PostgreSQL jobs were still running. CodeQL #2261: IN PROGRESS.
- No new p50/p95 result is claimed for this static placement guard. No application query, index, or business contract was changed.
- No Supabase Production data/schema, migration, secret, grant, RLS policy, deployment, merge, force-push, or protection setting was changed.

## CI progress update — QIMA CI #2338

- Verify job is now **SUCCESS**: static query-budget/plan-guard assertions, dependency audit, TypeScript, Next.js production build, Chromium/browser suite, and the isolated QIMA security-contract fixture completed successfully.
- CodeQL #2261 is **SUCCESS**.
- PostgreSQL 16 and PostgreSQL 17.6 jobs remain **IN PROGRESS**, both at the final full CREATE_OFFER runner write-privilege characterization. The benchmark guard's SQL execution is not yet attributed a final result for this new commit; the overall QIMA CI run remains in progress.


## Final CI #2338 closeout — 2026-11-29

- QIMA CI [#2338](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261628566) completed **SUCCESS**. Verify, PostgreSQL 16 integration, and PostgreSQL 17.6 compatibility jobs all completed successfully; the benchmark's SQL guard therefore executed in both disposable PostgreSQL environments.
- The prepared-transaction harness failures were the injected expected outcomes; their separate assertions succeeded. The skipped harness was expected and its assertion succeeded.
- CodeQL #2261 (run 46261628524) completed **SUCCESS**. Vercel Preview reported the provider's build-rate-limit failure; this is separate from the successful GitHub Actions CI.
- This run validates the plan-shape guard, not production latency. No new p50/p95 values or production performance conclusion is claimed.

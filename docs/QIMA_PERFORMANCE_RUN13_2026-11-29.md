# QimaTrade PERFORMANCE — run 13 (2026-11-29)

## Scope and isolation
- Source PR #26 was re-verified at HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- PERFORMANCE branch: `work/qima-performance-baseline-20261127-0441`, parent before this change `b812dd0332993ca6548248effeff704e01354c0a`.
- This run adds an isolated PostgreSQL query-plan baseline only. It does not modify the CREATE_OFFER function, its request/status contract, any migration, or the application request path.

## QA486 — reproducible idempotency lookup profile
- Added `tests/sql/benchmark-create-offer-idempotency-lookup.sql`.
- The benchmark creates one temporary table with the fixture's composite unique key shape `(tenant_id, key)`, then profiles the same equality predicate and `FOR UPDATE` lookup shape used by `execute_create_offer_v1`.
- Dataset sizes: 1,000; 10,000; and 100,000 synthetic rows. Each size is analyzed; five warm-up runs precede 30 measured EXPLAIN ANALYZE samples.
- Output records execution and planning p50/p95, plan node/index name, and shared buffer hit/read counters. No latency threshold is imposed because CI hardware and cache state vary.
- The SQL transaction rolls back; the table is temporary and `ON COMMIT DROP`. No public table, Supabase project, Production data, or persistent schema is touched.
- The include is appended to `tests/sql/create-offer-runtime.sql`, which is already executed by the PostgreSQL 16 and 17.6 CREATE_OFFER CI jobs.
- A Playwright source-contract test verifies the benchmark remains wired into the runner, uses only a temporary table, emits EXPLAIN/buffer/percentile metrics, and rolls back.

## Interpretation limits
- This is a fixture-level query-plan microbenchmark, not end-to-end application latency and not a measurement of Supabase Production.
- The plan and timings must be read separately for PostgreSQL 16 and 17.6. No optimization is justified until these measurements and an authorized staging trace are compared.
- The existing AST query-budget guard remains unchanged.

## Validation
- Fresh QIMA CI, PostgreSQL 16, PostgreSQL 17.6, and CodeQL are pending for the new commit. Record exact outcomes and QA486 notices after the run completes.
- No local PostgreSQL client/server is available in the current execution environment; SQL execution is delegated to the repository's disposable CI services.

## Safety
- No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration changed.
- No Production deployment, PR merge, force-push, or branch-protection change was made.


## Harness syntax correction — 2026-11-29

- Before accepting the benchmark run, source review caught two generated-text escaping mistakes: the psql include line had been emitted with a literal newline escape, and the benchmark header contained a doubled backslash. Both were corrected; the benchmark relies on the parent runner's existing `ON_ERROR_STOP` setting.
- The source-contract test now checks absence of the literal `INSERT INTO public.` text instead of an over-escaped regular expression.
- The earlier commit `7572c029` is superseded for validation purposes. Only a fresh CI run for the corrected head will be used.


## Benchmark plan reporting refinement — 2026-11-29

- The first benchmark draft reported the root node of `SELECT ... FOR UPDATE`, which is commonly the `LockRows` wrapper rather than the underlying index/heap scan.
- The harness now reports the first child scan node and its index name/actual row count, while retaining root buffer counters. This makes the captured plan useful for identifying the access path without adding a brittle plan-type assertion.
- No query, schema, or threshold changed; validation remains pending on the corrected branch head.


## Runner isolation refinement — 2026-11-29

- The first wiring placed the benchmark include inside `create-offer-runtime.sql`. Inspection of the QA373 runner-privilege characterization showed that it invokes the full CREATE_OFFER runner multiple times under disposable role variants; embedding the benchmark there would repeat the 100k-row profile in each invocation and distort CI duration.
- Removed the include from the shared runtime script and restored that file byte-for-byte to the PR #26 version.
- Added a separate guarded runner, `tests/sql/run-create-offer-idempotency-benchmark.sh`, and two dedicated workflow steps so the benchmark runs exactly once in the PostgreSQL 16 job and once in the PostgreSQL 17.6 job.
- The benchmark runner rejects control characters and any DATABASE_URL outside loopback `qima_test`; the SQL still uses only a temporary table and rolls back.
- Compared the performance branch workflow files with `ci/qima-mission-validation-base-20261127`: the base had only two workflow-filter changes relative to PR #26 (one in `ci.yml`, one in `codeql.yml`). Copied those exact base versions before adding the two benchmark steps. No other mission branch was merged or copied.
- The prior CI run on `ce4bf862` remains in progress against the earlier repeated-run wiring and is superseded; only the fresh CI for this isolated workflow-step design will be used.


## Runner source assertion simplification — 2026-11-29

- The shell guard was manually checked with both `localhost` and `127.0.0.1` disposable URLs. The Playwright source assertion now checks the loopback alternative prefix and exact `qima_test` port suffix separately, avoiding an unnecessary second layer of backslash escaping.
- The benchmark runner and workflow behavior are unchanged. The fresh CI run for this corrected source assertion will be the validation source.

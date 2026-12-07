# PERFORMANCE checkpoint — 2026-12-07 14:10 KST

## Baseline
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Canonical register blob: `62402d582cf9f60b229b5214745d62507448fed7`.
- QIMA CI #2036 and CodeQL #1962: SUCCESS on baseline.

## Runtime/fixture inspection
The disposable fixture's low-level `public.create_offer_v1` deliberately sleeps:
- 1.5 seconds when the offer name begins `Concurrent Intertenant Offer `;
- 0.5 seconds for other calls.

The comment says these delays widen the overlap window for concurrency assertions. They are test instrumentation, not production RPC latency. Any benchmark using this fixture unchanged would be materially contaminated.

The wrapper serializes same-tenant/same-key attempts using `pg_advisory_xact_lock(hashtextextended(tenant_id || ':' || idempotency_key, 0))`, then reads the matching idempotency row FOR UPDATE. Existing concurrency tests are correctness tests, not latency benchmarks.

## Benchmark constraints
- Do not report fixture timings as production-like performance.
- For latency measurement, use an isolated disposable environment with the test-only sleep removed in a separate benchmark-only fixture variant, while keeping the production migration/function body unchanged.
- Record PostgreSQL version, CPU/memory, connection count, warm-up, sample count, transaction mode and concurrent clients.
- Measure creation, exact replay, changed-payload rejection, same-key concurrency and distinct-key concurrency separately; report p50/p95/p99, throughput, SQLSTATE/error counts and lock wait.
- Compare identical datasets and run at least three repetitions before any optimization.

## Result
No performance measurements were taken and no optimization is justified yet. The sleep contamination is a confirmed property of the test fixture, not a production performance defect.

## Validation
Documentation-only; no benchmark or database connection executed. Baseline CI #2036 / CodeQL #1962 remain the only test evidence.

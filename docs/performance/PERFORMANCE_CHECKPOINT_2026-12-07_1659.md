# PERFORMANCE checkpoint — 2026-12-07 16:59 KST

Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Source evidence

The disposable fixture `tests/sql/fixtures/create-offer-schema.sql` deliberately sleeps inside the low-level `create_offer_v1` implementation:

- 1.5 seconds for names matching `Concurrent Intertenant Offer %`.
- 0.5 seconds for other fixture offers.

The runner uses this delay to widen the lock-observation window. It is test instrumentation, not a measurement of application or database latency.

## Benchmark implications

Do not derive RPC p50/p95/p99 from the existing concurrency scenarios. A useful baseline must separate:
1. fixture/setup and connection time;
2. wrapper/server execution time;
3. client-observed round-trip time;
4. lock-wait time for concurrent calls.

Keep the existing concurrency assertions unchanged. If a benchmark harness is later added, use an isolated disposable database and a benchmark-specific fixture without artificial sleeps, while preserving the production migration/function body under test.

## Status

- Existing concurrency and replay CI jobs: successful in QIMA CI #2036.
- Reproducible latency samples: not collected.
- Optimization: none proposed or applied.

No Production endpoint or database was measured.
# PERFORMANCE checkpoint — 2026-12-09 00:50 KST

## Baseline integrity
The inspected disposable fixture deliberately sleeps 0.5 seconds for ordinary calls and 1.5 seconds for an inter-tenant overlap scenario. Those delays are concurrency-test instrumentation and must not be counted as RPC latency.

## Benchmark plan
Use isolated PostgreSQL 16 and 17.6 instances with synthetic data and a benchmark-only fixture variant in which artificial sleeps are disabled. Preserve the original CI fixture unchanged.

Run separate cohorts:
1. Same tenant/key, identical payload.
2. Same tenant/key, mismatched payload.
3. Same tenant, independent keys.
4. Different tenants, independent keys.

Record exact commands, PostgreSQL configuration/version, warm-up, repetitions, concurrency, throughput, error rate, transaction duration, lock waits, and p50/p95/p99. Retain raw output.

## Status
No benchmark was executed and no latency claim is made. No optimization is justified by current evidence.

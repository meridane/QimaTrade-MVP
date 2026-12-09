# RUN14 — QA429 runtime measurement gap

Date: 2026-12-10 (KST)
Repository: `meridane/QimaTrade-MVP`
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Mission: PERFORMANCE

## Evidence inspected

- `tests/sql/test-create-offer-concurrent-identical-success-contract.sh` (blob `e33eb33f4dc2e23eb9c1ae05ee3c381010f716aa`).
- `tests/sql/run-create-offer-integration.sh` (blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`).
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`).

## What QA429 actually verifies

The runtime block launches two independent `psql` clients using the same tenant, idempotency key and effective payload. It waits until the first transaction exposes its granted advisory lock, starts the second client, and checks for the expected lock snapshot `2|1|1|1` (one granted lock, one waiter, one shared lock identity).

It then verifies:

1. Both calls exit successfully and return byte-identical results.
2. The returned result matches the persisted completed idempotency result.
3. Exactly one idempotency row exists for the tenant/key.
4. Exactly one completed execution matches the canonical request hash and result.
5. Exactly one offer matches the resulting object ID and effective payload.
6. Exactly one later exact replay returns the original result.

The static companion also checks that the runtime block is wired into PostgreSQL 16 and PostgreSQL 17.6 CI jobs.

## Measurement gap

QA429 is a strong concurrency/idempotency correctness test, but it does **not** currently produce a reproducible latency benchmark:

- It does not record per-request start/end timestamps.
- It does not report latency distributions (p50/p95/p99).
- It does not report throughput across repeated samples.
- Its polling loop sleeps in 25 ms increments (up to 200 attempts per phase), but the observed wait duration is not emitted as a metric.
- It captures lock-state correctness, not a stable lock-wait duration distribution.

Therefore no performance regression, bottleneck, or latency improvement can be claimed from QA429's current PASS alone.

## Safe next measurement design

Before changing the existing correctness contract, add a separate opt-in benchmark harness on disposable PostgreSQL only:

- Preserve the existing QA429 assertions unchanged.
- Use a fixed, documented sample count and concurrency level.
- Record monotonic client-side elapsed time per call, plus total wall-clock duration.
- Separate cold/setup time from measured calls.
- Report p50, p95, p99, min, max and completed calls/second.
- Record PostgreSQL version, runner/container resources and connection count.
- Emit raw samples as a CI artifact; avoid thresholds until repeated baseline runs establish variance.
- Keep benchmark data synthetic and roll back/reset the disposable fixture between independent runs.

No optimization should be attempted until a repeatable baseline identifies a measurable cost.

## Validation and limitations

- Static inspection only in this run; the benchmark was not executed.
- No application code, SQL, migration, fixture, workflow, or business contract was changed.
- No Supabase Production data, schema, grants, secrets or policies were accessed or modified.
- No vulnerability or performance defect is confirmed by this report.

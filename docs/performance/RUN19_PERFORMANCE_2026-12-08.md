# PERFORMANCE — run 19 (2026-12-08 20:05 KST)

## Verified baseline
- PR #26 HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
- QIMA CI #2036 and CodeQL #1962: success.
- Previously recorded QA486 numbers describe an indexed fixture lookup, not end-to-end CREATE_OFFER latency.

## Next reproducible experiment
Use a disposable local PostgreSQL instance only. Compare:
1. single-session indexed lookup;
2. two or more sessions contending on the same tenant/key;
3. sessions using independent keys.

Record PostgreSQL version/configuration, warm-up count, sample count, transaction boundaries, p50/p95/p99, throughput, errors, lock wait time and query plans. Keep artificial fixture delays out of timed sections. Repeat each case and retain raw output.

## Status
No benchmark was run in this cycle and no latency result is asserted. No optimization is justified yet.
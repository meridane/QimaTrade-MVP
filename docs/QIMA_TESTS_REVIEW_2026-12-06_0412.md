# QimaTrade TESTS review — 2026-12-06 04:12 KST

## Reference
- PR #26 branch HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Baseline QIMA CI #2036: SUCCESS; CodeQL #1962: SUCCESS.
- Canonical register blob: `62402d582cf9f60b229b5214745d62507448fed7`.

## Existing coverage confirmed
- `tests/e2e/create-offer-route-contract.spec.ts` already contains the route-level request validation and transport/replay helper. The helper supports a simulated post-commit transport failure and persisted replay state.
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` checks parameter order, tenant+key advisory-lock composition, lock-before-lookup ordering, schema-qualified idempotency lookup, `FOR UPDATE`, request-hash mismatch rejection, and tenant persistence.
- `tests/sql/test-create-offer-request-hash-contract.sh` checks the complete effective business payload mapping and ensures tenant/key are not folded into that payload hash.
- `tests/sql/create-offer-runtime.sql` validates public result shape, persisted execution, idempotency row, event correspondence and replay behavior.
- `tests/sql/run-create-offer-integration.sh` has a fail-closed loopback-only `qima_test` DATABASE_URL guard before fixture DDL/DML; it rejects non-loopback, wrong database and non-empty fixture states.

## Important distinction
The shell contract scripts are static source-contract checks. The disposable PostgreSQL integration runner provides runtime characterization. Neither alone proves live Production state. The register's QA484 closeout records 435/435 Playwright, PostgreSQL 16 48/48 and PostgreSQL 17.6 33/33 on the recorded CI run.

## Gap decision
No new QA485 is proposed in this pass. The inspected code and scripts already cover same-tenant concurrency, same-key replay, changed-payload rejection, cross-tenant key scope, persisted result/event consistency, and transport retry. Adding another test without a distinct uncovered contract would duplicate existing coverage.

## Next test work
1. Retrieve the current CI #2036 job logs and isolate individual route test names before asserting per-case outcomes.
2. Review runtime fixture assertions for demand ownership and Product Master ownership only after the intended global-vs-tenant catalogue contract is documented.
3. Keep any new concurrency test in disposable PostgreSQL and ensure it has deterministic lock observation and cleanup.

## Validation
- Source inspection only; no local Playwright or PostgreSQL runner executed.
- No test failure is inferred.
- No Production database or data changed.

# TESTS — Run12 (2026-12-06 08:19 KST)

## Baseline
PR #26 code HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
QIMA CI #2036 and CodeQL #1962 are SUCCESS on that exact SHA. The canonical register is read from PR branch `fix/create-offer-status-contract`, blob `62402d582cf9f60b229b5214745d62507448fed7`.

## Existing regression reviewed
`tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` already statically checks:
- exact CREATE_OFFER parameter order;
- one advisory transaction lock, including tenant and key, before lookup;
- schema-qualified idempotency lookup matching tenant and key, with `FOR UPDATE`;
- request-hash mismatch rejection;
- tenant-scoped persistence and completion update;
- presence of the two-tenant same-key runtime characterization;
- invocation of the contract script by the Verify workflow.

The SQL runtime block is explicitly a disposable characterization. The script's shell assertions are source-shape checks; they do not substitute for executing the PostgreSQL runtime block.

## Decision
No duplicate QA case added. The existing 435-test Playwright result and PostgreSQL 16 (48/48) / 17.6 (33/33) results are historical CI evidence for the baseline HEAD, not tests run on this documentation branch.

## Pending validation
- Execute the tenant/key shell contract script in a clean checkout.
- Execute the SQL runtime block under the repository's guarded disposable runner on PostgreSQL 16 and 17.6.
- Capture the individual job logs and distinguish intentional injected failures from unexpected failures.

No tests were executed in this documentation-only commit. No Production database was accessed or changed.

# QIMA TESTS checkpoint — 2026-12-07 04:57 KST

## Evidence reviewed
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- CREATE_OFFER migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- QA409 fixture blob: `0ef5289e3b302dfb75845beb6eaf902b5975399b`.
- ACL regression fixture blob: `b3d5721d9756b036d1a515d1788d017efad8f01e`.

## Exact CREATE_OFFER ordering observed
The SQL validates the Product Master as active, validates Demand existence, resolves the published Action Definition and computes the request hash before taking the tenant/key advisory lock and looking up the idempotency row. A completed exact replay therefore still passes through those dependency checks first.

QA409 creates a successful offer with an active Product Master, then changes only `p_product_master_id` to a second active Product Master and expects `IDEMPOTENCY_KEY_REUSE`; it verifies persisted counts and original records remain unchanged. It does not mutate the original Product Master's status.

## Candidate distinct characterization
Same Product Master ID; first call succeeds while active; the same fixture row is then changed to inactive; identical parameters and idempotency key are replayed. The currently inspected function body predicts `PRODUCT_MASTER_NOT_FOUND` before idempotency lookup. This is a code-path prediction, not an executed test or an approved business contract.

## Test status
- New tests executed in this run: none.
- Existing CI evidence for PR HEAD: QIMA CI #2036 SUCCESS; CodeQL #1962 SUCCESS.
- New regression status: pending isolated fixture implementation and business-contract decision.
- Do not duplicate QA405 documentation-status, QA406 lifecycle, or QA409 Product Master ID mismatch coverage.

## Next safe step
In a disposable PostgreSQL database only, construct the status-transition scenario and assert the current behavior without changing the function. Record the observation as characterization. Ask product owner to decide whether replay should return the original completed result or revalidate current dependencies; only then convert characterization into a normative regression.

No Production data or schema was accessed or changed.

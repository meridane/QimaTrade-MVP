# TESTS scope reconciliation — 2026-12-06 02:35 KST

## Verified baseline
- PR #26 HEAD: `1cdbaf78c94dad528d6874a55efc51748cfe96f6`.
- QIMA CI #1656: SUCCESS; Verify reports 393 Playwright passed, PostgreSQL 16 and 17.6 SUCCESS.
- CodeQL #1588: SUCCESS.
- Canonical register read through its final QA1658 entry.

## Existing CREATE_OFFER coverage — do not duplicate
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` verifies signature/order, tenant+key advisory lock before lookup, tenant+key row lookup/update, request-hash comparison, and presence of a disposable two-tenant same-key runtime characterization.
- `tests/sql/test-create-offer-request-hash-contract.sh` verifies all 16 business inputs occur exactly once in the hash and tenant/key remain outside that hash.
- Register entries record explicit tenant selection (HTTP 409 `TENANT_SELECTION_REQUIRED`) for multiple memberships, including exact response and request-order assertions.
- QA304/QA305 and FAILED-result replay are already recorded as covered; avoid re-adding those scenarios.

## Parallel TESTS work already in flight
PR #28 is an open draft for PUBLISH_PRODUCT_REQUEST non-redirect SQL/PostgREST errors, malformed success payloads, alias normalization, no-retry behavior, and upstream 5xx cases (500/502/503/504). Its latest documented HEAD `8dcd02f5` has QIMA CI pending without jobs and CodeQL SUCCESS; that matrix is not yet validated on that HEAD. Do not create a competing test for the same publish route/error matrix.

## Result and next step
No test code was changed here. The next non-duplicative task is to inspect CI job logs for PR #28's current test HEAD and close its pending validation; only after that, map uncovered business flows from the function register. A pending workflow is not a test failure, and earlier successful commits do not validate a later HEAD.

No production data/schema or persistent policy was changed.

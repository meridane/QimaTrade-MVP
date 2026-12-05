# TESTS — CREATE_OFFER regression inventory

Date: 2026-12-05 (KST)  
Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Purpose: map existing coverage before adding tests; this is an inventory, not a new test result.

## Existing end-to-end suites

The `tests/e2e` directory on the baseline contains:

- `create-offer-route-contract.spec.ts`
- `offer-creation-confirmation.spec.ts`
- `legacy-offers-route-contract.spec.ts`
- `action-engine.spec.ts`
- `action-engine-symbol-metadata.spec.ts`
- `action-runtime-publish-product-request.spec.ts`

## Existing SQL/integration coverage

The `tests/sql` directory contains focused CREATE_OFFER scenarios for:

- concurrent identical requests and concurrent payload mismatch;
- numeric domain, null numeric, NaN, positive infinity, negative price and quantity;
- supported currency and currency rejection without writes;
- defaults/replay for attributes, conditions, geography and market;
- payload mismatch/replay for demand, product master, name, lifecycle and offer type;
- wrapper ownership, function execute ACL, bootstrap/preflight and runner isolation;
- terminal FAILED/NULL-result characterization.

The integration runner is `tests/sql/run-create-offer-integration.sh`.

## Non-duplication decision

The inventory already shows dedicated coverage for idempotent concurrency, numeric boundaries, authorization/ACL, and terminal replay. Do not add another generic test for those same cases. The next useful test change should be driven by a specific uncovered branch found by reading the relevant SQL and route test, not by test-count growth.

## Execution status

No tests were executed by this documentation-only inventory commit. The historical PR HEAD checks recorded separately for baseline `61002cb2` are QIMA CI #2036 and CodeQL #1962 SUCCESS; those results do not validate this new documentation commit.

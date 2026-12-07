# TESTS checkpoint — 2026-12-07 15:02 KST

Base reviewed: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Existing coverage inspected

File: `tests/sql/create-offer-runtime.sql`.

The inspected runtime scenario checks that the initial RPC result is an object with the public fields `status`, `executionId`, `objectType`, and `objectId`; that identifiers are UUID strings; and that persisted execution, idempotency, success-event, and offer records agree with the returned result. It then replays the same request and checks that the result is identical and that execution/idempotency/offer counts remain one.

The same file includes QA191 temporary-relation shadow preflight. The file also seeds alternate Product Master and Demand references for one-field idempotency-reuse cases.

## Avoiding duplicate tests

Before adding a new case, map the remaining assertions in this file and the runner's actual invocation order. The current inspection is not sufficient to claim complete coverage of all later cases.

A candidate distinct characterization remains: create with an active Product Master, deactivate that same row in the disposable fixture, then replay the exact request/key. Expected current control flow is `PRODUCT_MASTER_NOT_FOUND` because the active-product check precedes idempotency lookup. This is a code-order prediction, not an executed test result or an approved business contract.

## Validation

No test was executed in this run. GitHub CI evidence on the PR HEAD remains QIMA CI #2036 SUCCESS and CodeQL #1962 SUCCESS; those runs predate this documentation-only branch commit and are not evidence for a newly added test.

## Next step

Inspect the remainder of `create-offer-runtime.sql` and `tests/sql/run-create-offer-integration.sh` to ensure a status-flip case is not already covered under another QA identifier. If distinct, add it only to the disposable PostgreSQL fixture and run the targeted PostgreSQL 16/17.6 runner.

# TESTS review — 2026-12-06 04:07 KST

## Reference
Verified common HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
PR #26: `fix/create-offer-status-contract`

## Existing coverage confirmed
The migration and `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` already characterize:
- advisory transaction locking by tenant + idempotency key;
- existing-row lookup and row locking;
- request-hash mismatch rejection;
- tenant-scoped insert and completion update;
- two tenants independently using the same key and replaying independently.

Earlier PR register evidence also records the FAILED-result replay route test and its successful Verify run. QA304/QA305 (post-commit response loss and changed-payload retry) were previously identified as covered; do not duplicate them.

## Concurrent work / overlap control
PR #28 already covers PUBLISH_PRODUCT_REQUEST runtime errors, HTTP 500/502/503/504, no-retry/no-redirect behavior, malformed success payloads and diagnostic masking. Its latest snapshot in the PR description says the expanded matrix is not yet validated on HEAD `8dcd02f52d66b3e979375d2fd8572088ad4970b5`; QIMA CI was PENDING without jobs and CodeQL SUCCESS. This is a stale snapshot, not a fresh check result.

Do not create another PUBLISH_PRODUCT_REQUEST matrix until PR #28's current head and checks are re-read.

## Candidate gap requiring proof
A potentially distinct test area is the validation boundary between a syntactically valid Product Master ID and the authoritative catalogue/tenant eligibility rules. This is not yet a test task because the catalogue ownership contract is unresolved. Avoid asserting tenant rejection until product ownership semantics are documented.

## Validation
- Inspected SQL migration and tenant-scoping contract script.
- Inspected PR #28's recorded scope and validation snapshot.
- No test was run or added in this documentation-only task.
- No claim is made that PR #28's current HEAD is validated.

## Next step
First retrieve the current PR #28 HEAD and run logs. Then map existing publish-error cases against that exact HEAD. For CREATE_OFFER, wait for the Product Master ownership decision before adding eligibility assertions.

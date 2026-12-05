# TESTS checkpoint — 2026-12-05 21:29 KST

Base: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Important correction
The earlier statement that the post-commit response-loss fixture had no E2E invocation is stale for the current PR HEAD.

In `tests/e2e/create-offer-route-contract.spec.ts` (blob `cfec2192c14f4bfeb67048b138550d81beff31ea`) both QA304 and QA305 are present:
- QA304 simulates ECONNRESET after the mock durable idempotency record is committed, expects a sanitized HTTP 500, then retries with the same key and payload and asserts replay with `createCount === 1`.
- QA305 repeats the lost-response setup, changes the payload, expects HTTP 400 `IDEMPOTENCY_KEY_REUSE`, and asserts the original committed result remains unchanged.

The fixture flag has three occurrences and there are two actual test invocations. These are synthetic route-contract tests, not evidence of Production behavior.

## Validation
The PR HEAD's recorded QIMA CI #2036 and CodeQL #1962 are SUCCESS. The retrieved CI evidence does not separately identify QA304/QA305 by test name, so their execution within that run is not independently asserted here. No test was run in this documentation-only checkpoint.

## Next
Inspect the exact CI job log for QA304/QA305 and confirm they are included in the successful Playwright run. Avoid adding duplicate tests unless that evidence reveals a gap.
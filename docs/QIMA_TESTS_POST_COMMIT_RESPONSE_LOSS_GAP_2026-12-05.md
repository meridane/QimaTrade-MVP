# CREATE_OFFER post-commit response-loss test gap — 2026-12-05

Base verified before investigation: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. This report is isolated on `work/qima-tests-20261205-1932`.

## Source inspected

`tests/e2e/create-offer-route-contract.spec.ts` at the verified PR ref.

The fixture parameter `createOfferRpcTransportFailureAfterCommit` is declared and its behavior is implemented: with replay state present, it records the committed RPC result and then throws a synthetic ECONNRESET sentinel. In the inspected file, the identifier occurs only in its parameter declaration and the fixture's internal guards/throw path; no invocation enabling the option was found.

This is a candidate coverage gap, not proof of a production defect. Existing idempotency tests may cover adjacent database replay behavior, but do not by themselves demonstrate the route-level lost-response retry.

## Proposed focused test

- Enable the post-commit transport-failure fixture with explicit replay state.
- Assert the first HTTP response contract without exposing the private sentinel.
- Retry using the same idempotency key and identical payload.
- Assert the committed result is replayed and no second offer is created.
- Retry with a changed payload and assert the already-defined key-reuse contract.

Before implementation, inspect the route's exact response mapping and existing replay-state assertions to avoid duplicating a scenario under another name.

No test code was changed or executed in this documentation-only commit.

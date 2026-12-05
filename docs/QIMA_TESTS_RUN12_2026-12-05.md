# TESTS — Run12 (2026-12-05)

Reference: PR #26 head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Reviewed source

`tests/e2e/create-offer-route-contract.spec.ts` contains a `postCreateOffer` fixture with:
- `createOfferRpcTransportFailureAfterCommit`
- `createOfferReplayState` tracking committed state, result, create/replay counts, and RPC inputs.

The mocked RPC persists the replay state before throwing a synthetic ECONNRESET when the response-loss flag is enabled. A subsequent call with committed replay state compares the RPC input and returns the stored result, or returns an idempotency-key-reuse error for changed input.

The available excerpt confirms the mechanism. It does not by itself establish the public HTTP contract or prove a real transport failure occurred.

## Test decision

Before adding an E2E case, inspect the remainder of this exact suite and the route's error mapping to establish:
1. expected first-response status/body after post-commit transport loss;
2. whether the client retry reuses the same idempotency key and canonical payload;
3. expected replay response and single-create invariant;
4. changed-payload behavior for the same key.

Avoid duplicating the existing SQL concurrency and replay cases. The most useful addition is a route-level recovery test only if no equivalent invocation exists in the complete suite.

## Validation

Source inspection only; no test execution or test-file modification in this run. The documentation path is ignored by the current push/pull_request CI path filter, so no CI result is claimed for this commit.

## Next

Fetch the full route and complete spec, verify the fixture invocation count, then add the smallest targeted test and run that Playwright file before broader CI.
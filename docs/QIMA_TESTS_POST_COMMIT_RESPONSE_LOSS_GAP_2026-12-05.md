# CREATE_OFFER route: post-commit response-loss coverage review

Date: 2026-12-05 (KST)  
Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Scope: read-only review of `tests/e2e/create-offer-route-contract.spec.ts` and `tests/sql/create-offer-runtime.sql`.

## Finding

The E2E helper `postCreateOffer` exposes the option `createOfferRpcTransportFailureAfterCommit`. Its mock records a durable replay result, then throws a synthetic ECONNRESET to model a response lost after the RPC has committed.

A search of the complete E2E file found only the option declaration and its helper implementation; no test invocation passes this option as true. The helper also explicitly rejects this mode without a replay-state fixture. Thus the post-commit response-loss branch appears prepared but is not exercised by this E2E suite.

The SQL suite already covers late database-event failure, transaction rollback, retry, and replay (including OFFER-QA-97). Those cases do not simulate a network response disappearing after a successful commit. They should not be treated as equivalent.

## Proposed non-production regression

Add one focused E2E case when the route's intended public contract is confirmed:

1. First request: the mock commits exactly one synthetic offer/idempotency result, then throws a transport error before returning the response.
2. Assert the route's documented error response and that private transport details are not exposed.
3. Retry with the same effective payload and idempotency key.
4. Assert the replay returns the stored result, does not create a second offer/execution, and uses the same RPC input.
5. Retry with a different effective payload and assert the existing idempotency-reuse contract.

Use only in-memory mocks and synthetic identifiers. Do not connect to Supabase or change persistent data.

## Validation status

- Source inspection: completed against PR #26 HEAD.
- Existing E2E execution: not run in this documentation-only change.
- PostgreSQL / Playwright CI for this report commit: pending / not triggered.
- No application code, SQL, migration, Supabase data, grants, policies, secrets, or production configuration changed.

## Decision boundary

Before adding the test, verify the route's intended behavior after an ambiguous transport failure (HTTP status/body and retry semantics). The mock demonstrates a test opportunity, not a production defect or confirmed idempotency failure.

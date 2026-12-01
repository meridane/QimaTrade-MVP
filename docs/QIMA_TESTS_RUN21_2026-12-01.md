# QimaTrade TESTS — Run21: publish runtime retry and replay coverage map

Date: 2026-12-01 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-tests-publish-runtime-20261127-0441`  
Verified branch HEAD: `61c3eac037fbb270538087b8c94b71e4a7993a94`  
Related PR: [#28 TESTS](https://github.com/meridane/QimaTrade-MVP/pull/28)

## Existing publish-runtime coverage reviewed

File: `tests/e2e/action-runtime-publish-product-request.spec.ts`

The current suite already covers:
- publish RPC HTTP 500, 502, 503 and 504 as a parameterized no-retry matrix;
- publish RPC HTTP 401, 403, 408 and 429 without retry or diagnostic leakage;
- publish transport failure without retry;
- action-definition lookup failures (including 408/429 and transport/malformed responses) without publishing;
- no redirect-following for both action-definition and publish RPC calls;
- malformed, empty, truncated and inconsistent successful RPC payloads;
- exact request body, authenticated actor identity, call count, and generic public error behavior.

The 5xx matrix expects `UPSTREAM_TEMPORARILY_UNAVAILABLE`, exactly one publish RPC attempt, no redirect-target hit, and no raw database details/hints in the public error.

## QA340 overlap check

The inherited PR #26 route-contract suite already characterizes CREATE_OFFER lost-response replay:
- same idempotency key + same payload returns the persisted result without a second creation;
- same key + changed payload is rejected as `IDEMPOTENCY_KEY_REUSE`.

Those cases are not duplicated in this mission. The PUBLISH_PRODUCT_REQUEST runtime tests above cover a different route and its no-retry boundary.

## Remaining decision boundary

The server-side retry contract is covered. A client-side retry policy, key retention across refresh/navigation, or user-visible recovery behavior should only be added when a product decision defines the expected UX and idempotency-key lifetime. No new runtime behavior is inferred here.

## Validation

- Code/test reference commit: [`2b9de4f4`](https://github.com/meridane/QimaTrade-MVP/commit/2b9de4f4cccc34f4f79f92dd09ceebe2cc7439e1).
- QIMA CI [#2385](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354651495): **SUCCESS**, 480/480 Playwright, TypeScript, dependency audit, build, isolated fixture, PostgreSQL 16 and 17.6 successful.
- CodeQL [#2307](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354651521): **SUCCESS**.
- This journal-only commit is under `docs/**`, which both CI and CodeQL workflows ignore for push/pull-request path filters. No application test result is attributed to this documentation commit.

## Safety boundary

No application/runtime code, SQL migration, Supabase Production data/schema, secret, grant, RLS policy, persistent configuration, Production deployment, PR merge, force-push, or protection rule was changed. No local tests were run for this documentation-only update.


## PUBLISH_PRODUCT_REQUEST idempotency boundary — static contract review — 2026-12-01

- The publish route constructs an `ActionContext.idempotencyKey` from a supplied nonblank `body.idempotencyKey`, or generates a UUID when absent.
- The `PUBLISH_PRODUCT_REQUEST` runtime handler does not forward that key to `dt_publish_product_request`. Its RPC payload contains only `p_request_id` and `p_user_id`; the branch-only SQL fixture defines the same two-argument signature.
- The current same-request idempotency mechanism is therefore the locked `product_requests` row and its `demand_id` state: after the first publish, a subsequent call for the same request returns the existing demand instead of inserting another one. The generic action-context key is not persisted by this RPC path.
- The handler also shapes `executionId` from `actionContext.correlationId`; the publish RPC response itself supplies request/demand identifiers and status, not a persisted action-execution ID.
- Existing tests prove request-ID validation, one RPC attempt, no automatic retry, authenticated actor binding, and response validation. They do not prove durable idempotency-key storage or cross-request key-reuse semantics.
- This is a contract/observability ambiguity, not a confirmed vulnerability. No behavior was changed: deciding whether PUBLISH_PRODUCT_REQUEST needs the generic idempotency-key ledger or request-row idempotency as its sole mechanism requires an architecture/product decision.
- No Supabase Production data/schema, migration application, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or protection-rule change was performed.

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


---

## Follow-up — Decision Tree session write-boundary source regression (2026-12-01 23:35 KST)

Reviewed the complete Decision Tree application path set on PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

- `lib/decision-tree/server.ts`: one direct `dt_sessions` INSERT in `createDecisionSession`, one direct SELECT in `loadSession`; answer and product-selection writes use `dt_submit_answer` and `dt_select_product_master`.
- `lib/decision-tree/session-tree.ts`: SELECT only.
- `app/api/decision-tree/session/route.ts` and `app/api/decision-tree/service-provider/session/route.ts`: call `createDecisionSession`.
- `app/api/decision-tree/answer/route.ts`: calls `submitAnswer`.
- `app/api/decision-tree/select-product/route.ts`: calls `selectProductMaster`.
- Both Decision Tree pages and the remaining `lib/decision-tree` helpers were inspected; no direct `dt_sessions` write was found in those paths.

Added `tests/e2e/decision-tree-session-write-boundary.spec.ts` on the TESTS branch. It guards the reviewed application boundary: one centralized session INSERT, SELECT-only session reads, no direct UPDATE/DELETE/UPSERT in the central helpers, and answer/product state changes routed through the existing RPCs. This is a source-level regression guard only; it does not enforce database ACL/RLS and does not replace the SECURITY fixture.

### Commit and validation history

- Initial attempt `7e53c5d606b34f9b7fa2372004f03295458fc450` had an over-escaped regular-expression matcher. QIMA CI [#46669906979](https://github.com/meridane/QimaTrade-MVP/actions/runs/46669906979) reported TypeScript TS1005 in the new test file. This was a test-code syntax failure, not an application failure.
- Follow-up `546604c7563e61313fc4b1bc2723b2bc355c874e` replaced the matcher with a regex form. QIMA CI [#46669965834](https://github.com/meridane/QimaTrade-MVP/actions/runs/46669965834) was cancelled before jobs were published, so no syntax or test result is attributed to that commit; it was superseded before validation.
- Current simplified source-chain matcher commit: `e6af76993e524b6c704c3d44a7a7e6fcebebe1ae`. It uses string-based query-chain extraction rather than regex literals.
- Current QIMA CI [#46670198137](https://github.com/meridane/QimaTrade-MVP/actions/runs/46670198137): **PENDING** at this checkpoint; no jobs published yet.
- Current CodeQL [#46670198354](https://github.com/meridane/QimaTrade-MVP/actions/runs/46670198354): **IN PROGRESS**.
- Vercel Preview for the current code/test HEAD: **PENDING**.

No PASS is claimed for the new source-level regression until the Verify job completes. The first failed attempt is retained in the record rather than hidden.

### Related SECURITY result (separate branch)

The SECURITY fixture on code/test commit `a5c75bbdb229ef78bbedb70d7fdb67d9ff906c6d` completed QIMA CI [#46657046685](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046685) **SUCCESS**: 476 Playwright passed, the fixture completed, PostgreSQL 16 and 17.6 passed, and CodeQL [#46657046628](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046628) succeeded. The fixture characterized two accepted cross-tenant session-reference INSERT patterns for both synthetic users. This is a repository/fixture behavior, not evidence of live Production exposure.

### Safety

- No application runtime, migration, grant, or policy was changed by this TESTS addition.
- No Supabase Production data/schema/migration, secret, grant, or persistent RLS policy was modified.
- No Production deployment, merge, force-push, or branch-protection change was performed.

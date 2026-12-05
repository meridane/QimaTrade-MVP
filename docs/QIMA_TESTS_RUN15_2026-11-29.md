# QimaTrade — TESTS Run15: publish runtime connection resets

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#28 TESTS](https://github.com/meridane/QimaTrade-MVP/pull/28)
- Parent investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-tests-publish-runtime-20261127-0441`
- Test commit: `0785d82f45c0780d5ddab0301215a1e0f0848ffd`
- File: `tests/e2e/action-runtime-publish-product-request.spec.ts`

## Change

Added two tests using the existing local HTTP fixture's connection-reset injection:

1. Reset during `get_action_definition_v1`: the runtime returns `ACTION_DEFINITION_LOOKUP_FAILED`, issues exactly one definition request, and never calls the publish RPC.
2. Reset during `dt_publish_product_request`: the runtime makes exactly one publish request after the definition lookup, does not retry, does not follow a redirect, and does not include the fixture access token or anon key in the error message.

The fixture already supported connection destruction; the change adds coverage without changing runtime behavior.

## Validation

- Baseline: [CI #2316](https://github.com/meridane/QimaTrade-MVP/actions/runs/46239628794) passed 471 Playwright tests, PostgreSQL 16 and 17.6, TypeScript, npm audit, build, CodeQL, and Vercel.
- New run: [CI #2322](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252825652) browser job: SUCCESS, **473 Playwright passed in 36.6 seconds**. The two new connection-reset tests passed as test cases 287 and 288. PostgreSQL 16 and 17.6 both completed the full integration, replay/default/validation, write-privilege, RLS, wrapper-owner, and seven-function EXECUTE ACL checks successfully. CI #2322 is **SUCCESS**; no unexpected job failures remain.
- CodeQL #2245: SUCCESS.
- Vercel Preview on the current PR head: FAILURE due provider `build-rate-limit`.

## Interpretation

This adds regression coverage for transport-level connection resets. It does not establish an upstream outage or a Production defect.

## Next step

The transport-reset regression is closed. Keep QA340 blocked until the product owner decides whether a retry after a lost POST response reuses the same idempotency key or creates a new draft; do not encode either behavior without that decision.

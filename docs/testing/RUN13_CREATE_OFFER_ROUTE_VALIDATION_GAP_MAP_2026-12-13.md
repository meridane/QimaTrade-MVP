# RUN13 — CREATE_OFFER route validation gap map

Date: 2026-12-13 KST  
Base snapshot: 61002cb21aaa738a7f018794ab84bff41a2c6eb2

## Evidence inspected

- `app/api/actions/create-offer/route.ts`, blob `fea405fe02de3dae5ebd3fc01736d63a8ea79319`
- `tests/e2e/create-offer-route-contract.spec.ts`, blob `cfec2192c14f4bfeb67048b138550d81beff31ea`
- `docs/MKT-1.3_IDEMPOTENCY_NUMERIC_CANONICALIZATION.md`, blob `13d1cd516d5f9edf4f560db78137be3e5baa3e5e`

## Existing coverage visible in the test harness

The route test helper already supports synthetic Auth failures, malformed/null Auth payloads, invalid user IDs, profile and membership failures, RPC transport failures, RPC status/error details, and replay state including post-commit response loss. The route source uses an allowlist for public domain errors and keeps upstream diagnostic details out of public responses.

## Candidate validation contract cases — not confirmed defects

The route currently:
- converts non-object/array `attributes` values to an empty object;
- converts non-null `pricingModel`, `conditions`, `market`, `geography`, `documentationStatus` and `offerType` values with `String(...)`;
- accepts quantity/price as either numbers or non-empty strings converted with Number().

These behaviors are source-confirmed. Whether they are wrong depends on the intended API contract. Add table-driven tests only after deciding whether malformed structured values should be rejected or normalized.

## Non-duplicate next tests

1. `attributes: []`, string, number and null — explicitly assert the approved behavior.
2. Object/array supplied for each scalar enum/text field — reject or normalize according to a written contract.
3. Whitespace and exponent-form numeric strings — preserve or reject according to the approved numeric input contract.
4. Verify rejected inputs cause no profile-independent RPC invocation and no persisted writes (use disposable fixtures only).

MKT-1.3 remains NOT APPROVED. Do not alter numeric hashing or assert equivalence for 1 / 1.0 / 1.00 without the product decision.

## Validation status

This was a source/test-harness review, not a test execution. No new runtime tests were run. Existing CI evidence belongs only to PR HEAD 61002cb2. Next: choose one approved validation rule, add a narrowly scoped regression to the existing Playwright suite, then run targeted Playwright and CI.
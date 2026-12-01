# SECURITY Run24 — scalar validation for product-request quantity

Date: 2026-12-01 (KST)

## Verified starting point

- PR #26 remains OPEN / DRAFT / not merged at HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- SECURITY branch before this change: `9444f1d1d09c36c74107d7f946d2575d1cd0d0d2`.
- The previous SECURITY workflow on that HEAD, QIMA CI #2408, completed SUCCESS with 471/471 Playwright tests; PostgreSQL 16 and 17.6 jobs completed SUCCESS. CodeQL #2330 and Vercel Preview also completed SUCCESS.
- The #2408 log explicitly records `product-request create route validates JSON shape and hides internal errors` as PASS.

## Finding

The create route converted arbitrary JSON values with `Number(body.quantity)`. JavaScript coercion means values such as `true` and a one-element array such as `[1]` can become a positive number. The route contract expects an optional positive numeric quantity, not arbitrary coercible JSON values.

This is an input-validation inconsistency. No exploit, cross-tenant access, or Production exposure was observed or established.

## Change

- Commit [`445ba018`](https://github.com/meridane/QimaTrade-MVP/commit/445ba018d240dce2304014f433b17bfe018c63a1) adds `lib/product-requests/create-request-input.ts`.
- `parseOptionalPositiveQuantity` accepts only:
  - `undefined`, `null`, and the empty string as an absent quantity;
  - finite positive JSON numbers;
  - numeric strings that convert to finite positive numbers.
- It rejects booleans, arrays, objects, zero, negative values, whitespace-only strings, non-numeric strings, and non-finite numbers.
- `app/api/product-requests/route.ts` now runs this validation before creating the Supabase client, so invalid quantity shapes return HTTP 400 without authentication or database access.
- `tests/e2e/product-request-create-route-contract.spec.ts` now includes direct table-driven tests of the pure parser and checks that the route invokes it before Supabase access.

## Validation status

- Previous HEAD validation: QIMA CI #2408 SUCCESS, 471/471 Playwright; PostgreSQL 16 and 17.6 SUCCESS; CodeQL #2330 SUCCESS.
- New code/test HEAD `445ba018`: QIMA CI [#2410](https://github.com/meridane/QimaTrade-MVP/actions/runs/46548141656) was IN PROGRESS at the time of this snapshot. The Typecheck/audit/build/browser job and both PostgreSQL jobs were still running; the new quantity parser test is not yet claimed as passing.
- CodeQL #2332: SUCCESS.
- Vercel Preview for the code/test HEAD: SUCCESS.
- The new test is a unit-level pure-function regression plus a source-contract check; it is not an end-to-end live Supabase test.

## Remaining security/product questions

- The create route still selects one membership using `.limit(1).maybeSingle()`, while the publish route fails closed when multiple tenant memberships exist. This is an ambiguous tenant-selection contract, not proof of cross-tenant access. Do not change it until the intended selected-tenant source is established.
- The product decision about deletion and republication of a linked demand remains open.
- The PUBLISH route accepts `idempotencyKey`, but the current publish handler/RPC replay behavior is based on `demand_id`; the intended client-key contract remains unresolved.
- Live RLS, grants, and deployed schema remain unverified because the Supabase project metadata last reported INACTIVE. Disposable PostgreSQL CI fixtures are not Production evidence.

## Safety

- No Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.

## Validation progress update — 2026-12-01 09:52 KST

- QIMA CI [#2410](https://github.com/meridane/QimaTrade-MVP/actions/runs/46548141656), on code/test HEAD `445ba018`, has completed the Verify job successfully: **472/472 Playwright passed (35.9s)**.
- The log explicitly records both `product-request create route validates JSON shape and hides internal errors` and `product-request quantity parser accepts only optional finite positive scalar values` as **PASS**.
- npm audit, TypeScript, production build, Chromium installation, and the isolated QIMA security-contract fixture all completed successfully in Verify.
- PostgreSQL 16 and PostgreSQL 17.6 jobs remain **IN PROGRESS**, both at the final full CREATE_OFFER runner write-privilege characterization. Their preceding integration, concurrency, replay, bootstrap, and catalog-visibility steps are **SUCCESS**.
- The two prepared-transaction harness jobs still have expected injected-failure conclusions; their independent assertion jobs are **SUCCESS**. The skipped-result harness is intentionally **SKIPPED** with its assertion **SUCCESS**.
- CodeQL #2332 and Vercel Preview are **SUCCESS**.
- The current PR #27 documentation HEAD is `a4a29168`; its Vercel Preview is **SUCCESS**. The PostgreSQL final results are not yet claimed.


## Final validation closeout — QIMA CI #2410 (2026-12-01 KST)

- GitHub reports QIMA CI [#2410](https://github.com/meridane/QimaTrade-MVP/actions/runs/46548141656) **SUCCESS** on code/test HEAD `445ba018d240dce2304014f433b17bfe018c63a1`; CodeQL [#2332](https://github.com/meridane/QimaTrade-MVP/actions/runs/46548141570) is **SUCCESS**.
- Verify job `142304209260` is **SUCCESS** with **472 Playwright tests passed (35.9 s)**. The two product-request create contract tests are included and explicitly PASS:
  - `product-request create route validates JSON shape and hides internal errors`;
  - `product-request quantity parser accepts only optional finite positive scalar values`.
- npm audit, TypeScript, production build, Chromium installation, and the isolated QIMA security-contract fixture all completed successfully.
- PostgreSQL 16 integration job `142304209072` is **SUCCESS**. PostgreSQL 17.6 compatibility job `142304208592` is **SUCCESS**. Their publish-RPC membership, replay, revocation/concurrency, and ACL checks completed successfully in disposable test environments.
- Prepared-transaction setup-failure and cleanup-failure harness jobs retain their injected **FAILURE** conclusions by design; their independent assertion jobs `142304271065` and `142304254631` are **SUCCESS**. The skipped-result harness is **SKIPPED** as expected and its assertion job `142304209417` is **SUCCESS**. No unexpected failing job remains; the overall QIMA CI run is **SUCCESS**.
- Vercel Preview for code/test HEAD `445ba018` is **SUCCESS**. The current documentation HEAD before this closeout, `f60797ba`, also had Vercel **SUCCESS**.
- The new quantity parser rejects booleans, arrays, objects, non-finite values, zero, and negative values before Supabase client initialization. This establishes the tested input contract only; it does not prove an exploitable production vulnerability.
- Current SECURITY PR #27 remains OPEN / DRAFT / not merged, targeting `ci/qima-mission-validation-base-20261127`. Product decisions remain open for multi-tenant creation selection, deletion/republication semantics, and PUBLISH_PRODUCT_REQUEST idempotency.
- No Supabase Production data/schema, migration, secret, grant, persistent RLS policy, or configuration was changed. No Production deployment, merge, force-push, or branch-protection change was performed. The current Supabase Production RLS state remains unverified.

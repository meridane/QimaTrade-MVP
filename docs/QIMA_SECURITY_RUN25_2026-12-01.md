# SECURITY Run25 — fail-closed tenant selection for product-request creation

Date: 2026-12-01 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-security-error-boundary-20261127-0441`  
Starting branch HEAD: `4b3a9cd0a3826b90a509c763293b3d2efc56b84e`  
Related PR: [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)

## Finding and rationale

- The create route previously selected one `dt_memberships` row with `.limit(1).maybeSingle()`. When an authenticated user has more than one tenant membership, the selected tenant is not explicit and the query has no ordering.
- The sibling product-request publish route already fails closed with `TENANT_SELECTION_REQUIRED` when more than one unique tenant is present. The legacy offer server action also requires exactly one tenant.
- This is a confirmed code-level inconsistency and an ambiguous tenant-binding behavior. It is **not** evidence that cross-tenant access occurred or that a Production vulnerability is confirmed.
- The conservative correction is to use the same fail-closed rule for product-request creation: no membership returns HTTP 403 `TENANT_MEMBERSHIP_REQUIRED`; more than one unique tenant returns HTTP 409 `TENANT_SELECTION_REQUIRED`; exactly one unique tenant is used for both decision-session scoping and insertion.
- No active-tenant selector exists in this route's request contract, so the route does not guess which tenant to use.

## Change

- Added `lib/product-requests/tenant-selection.ts` with a pure `resolveSingleTenantSelection` helper.
- Updated `app/api/product-requests/route.ts` to read all memberships for the authenticated user, deduplicate tenant IDs, and fail closed before session lookup or persistence when selection is missing or ambiguous.
- Updated `tests/e2e/product-request-create-route-contract.spec.ts` with synthetic helper cases for missing, duplicate, and multiple tenant memberships, plus a source-order contract that ensures tenant resolution precedes session lookup and insertion.
- The existing publish route and its multi-tenant behavior were not modified.

## Validation

- Targeted Playwright and full QIMA CI are **PENDING** for the new commit; no test result is claimed before GitHub Actions completes.
- The helper tests are synthetic and characterize only the resolver's behavior. The source-order test does not exercise a live Supabase request.
- The existing QIMA CI #2410 baseline remains **SUCCESS** on the previous code/test commit, with 472/472 Playwright and PostgreSQL 16/17.6 passing. That result does not validate this new change.

## Safety

- No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
- The change is confined to the SECURITY mission branch; PR #26 was not modified.


## QIMA CI #2415 closeout and HTTP status contract follow-up — 2026-12-01

### Completed tenant-selection correction

- Commit [`ff0427df`](https://github.com/meridane/QimaTrade-MVP/commit/ff0427df207f259d93b79ee179020d339c236f6c) requires exactly one unique tenant for product-request creation and rejects missing/multiple memberships before session lookup or insertion.
- QIMA CI [#2415](https://github.com/meridane/QimaTrade-MVP/actions/runs/46560460544) completed **SUCCESS** on that code HEAD. The Verify job passed **474/474 Playwright tests (36.1 s)**; npm audit, TypeScript, Next.js build, Chromium, and the isolated QIMA security-contract fixture succeeded.
- PostgreSQL 16 integration job `142346301037` and PostgreSQL 17.6 compatibility job `142346301029` both completed **SUCCESS**. The disposable fixtures covered CREATE_OFFER integration/concurrency, replay and membership-lock regressions, function EXECUTE ACL characterization, legacy-message RLS, and participant self-enrollment RLS.
- CodeQL [#2337](https://github.com/meridane/QimaTrade-MVP/actions/runs/46560460528) completed **SUCCESS**. Vercel Preview for `ff0427df` was **SUCCESS**.
- Prepared-transaction setup/cleanup harness jobs retained injected FAILURE conclusions by design; their separate assertion jobs were SUCCESS. The expected skipped-result job was SKIPPED and its blocking assertion was SUCCESS. No unexpected failing job remained.

### Additional focused test assertion

- Commit [`53229438`](https://github.com/meridane/QimaTrade-MVP/commit/532294380b7bdbb3937109a5ba6e193b9044de78) updates only `tests/e2e/product-request-create-route-contract.spec.ts`.
- The existing source-contract test now explicitly requires HTTP 403 for `TENANT_MEMBERSHIP_REQUIRED`, HTTP 409 for `TENANT_SELECTION_REQUIRED`, and the stable public multiple-tenant message before the decision-session lookup.
- QIMA CI [#46569996169](https://github.com/meridane/QimaTrade-MVP/actions/runs/46569996169) on `53229438` is **IN PROGRESS** at the latest read: browser tests and PostgreSQL 16/17.6 jobs are still running. No result is attributed to the new assertions yet.
- CodeQL [#46569996164](https://github.com/meridane/QimaTrade-MVP/actions/runs/46569996164) on `53229438` is **SUCCESS**. Vercel Preview was **PENDING** at the latest status read.

### Interpretation and safety

- The tenant-selection inconsistency is confirmed in the prior route code and corrected fail-closed. The new tests are synthetic/source-contract checks; they do not prove a Production cross-tenant access incident or a Production vulnerability.
- No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.


## CREATE_OFFER server-action quantity validation — 2026-12-01

- Commit [`a532c429`](https://github.com/meridane/QimaTrade-MVP/commit/a532c429ddcb41e5d34a7254572a2bebda30326f) adds `lib/offers/create-offer-input.ts` and changes `app/offers/actions.ts` to parse the raw quantity as a string before profile lookup, demand read, or action dispatch.
- The previous `Number(input.quantity)` conversion accepted non-string runtime values such as boolean `true` (which becomes numeric 1), despite the TypeScript-only `string` annotation. The server action is an untrusted boundary, so its runtime input must be checked explicitly. This is a confirmed input-validation gap in source code; no Production misuse or security incident is established.
- New test file `tests/e2e/create-offer-server-action-input.spec.ts` covers valid decimal/scientific numeric strings, rejects booleans, arrays, objects, null/undefined, blank, zero, negative and non-finite values, and asserts validation precedes profile lookup and action dispatch.
- The previous focused route-status test commit [`53229438`](https://github.com/meridane/QimaTrade-MVP/commit/532294380b7bdbb3937109a5ba6e193b9044de78) completed its Verify job in QIMA CI [#46569996169](https://github.com/meridane/QimaTrade-MVP/actions/runs/46569996169): **474/474 Playwright passed (37.2 s)**. PostgreSQL 16 and 17.6 jobs were still **IN PROGRESS** at the latest read. CodeQL [#46569996164](https://github.com/meridane/QimaTrade-MVP/actions/runs/46569996164) was **SUCCESS**.
- For the new quantity guard commit `a532c429`, QIMA CI [#46570464260](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570464260) was **PENDING**, CodeQL [#46570464263](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570464263) **IN PROGRESS**, and Vercel Preview **SUCCESS**. No test result is claimed for the new helper until its own Verify job runs.
- No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.


## Final CI closeout — tenant contract and CREATE_OFFER quantity guard — 2026-12-01

- The previously pending QIMA CI [#46569996169](https://github.com/meridane/QimaTrade-MVP/actions/runs/46569996169), on the focused tenant-status test commit `53229438`, is now fully complete. Verify job `142378479224` reports **474 Playwright passed (37.2 s)**. PostgreSQL 16 integration job `142378478888` and PostgreSQL 17.6 compatibility job `142378479112` both completed **SUCCESS**. CodeQL [#46569996164](https://github.com/meridane/QimaTrade-MVP/actions/runs/46569996164) completed **SUCCESS**.
- QIMA CI [#46570464260](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570464260), for code/test commit [`a532c429`](https://github.com/meridane/QimaTrade-MVP/commit/a532c429ddcb41e5d34a7254572a2bebda30326f), is also fully complete. Verify job `142381782035` reports **476 Playwright passed (37.7 s)**. The two new cases in `tests/e2e/create-offer-server-action-input.spec.ts` are explicitly PASS: the quantity parser rejects non-string/non-positive runtime inputs, and `createOffer` validates the raw quantity before profile lookup and action dispatch.
- In #46570464260, the configured high-severity npm audit gate, TypeScript, Next.js production build, Chromium installation, browser suite, and isolated QIMA security-contract fixture all completed successfully. PostgreSQL 16 integration job `142381782168` and PostgreSQL 17.6 compatibility job `142381781717` both completed **SUCCESS**. CodeQL [#46570464263](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570464263) completed **SUCCESS**.
- The prepared-transaction setup/cleanup harnesses retain their deliberately injected FAILURE conclusions, and the skipped-result harness remains SKIPPED. Their independent assertion jobs completed SUCCESS; no unexpected failing job remains in either run.
- The current SECURITY branch documentation HEAD `31ae994b` has a successful Vercel status. The Playwright result above is attributed to code/test commit `a532c429`, not to this later documentation-only HEAD.
- These results validate the branch code and disposable CI fixtures. They do not prove that malformed runtime quantity values were submitted in Production or that a Production security incident occurred.
- No Supabase Production data/schema, migration application, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.

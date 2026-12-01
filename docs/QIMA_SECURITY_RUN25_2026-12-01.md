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

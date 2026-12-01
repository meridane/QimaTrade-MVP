# QimaTrade SECURITY — Run22: publish-demand deletion lifecycle

Date: 2026-12-01 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-security-error-boundary-20261127-0441`  
Starting HEAD: `1e7de5bea3b9d67cbe8e1564a06404f47ec3767c`  
Related PR: [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)

## Evidence reviewed

- `supabase/migrations/20260829110000_product_request_to_demand_bridge_v1.sql`
- `supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql`
- `supabase/fixtures/qima_product_request_publish_rpc_tests.sql`
- The isolated PostgreSQL publish-replay test added in commit [`30c2ff35`](https://github.com/meridane/QimaTrade-MVP/commit/30c2ff355f2ceae96ad4c2debd8481fcd549dd4b).

## Observed lifecycle

The bridge migration defines `product_requests.demand_id` as a foreign key to `demands(id)` with `ON DELETE SET NULL`.

The current `dt_publish_product_request` RPC locks the request row, checks the caller's exact-tenant membership (including a `FOR KEY SHARE` membership lock), and then:
1. returns the linked demand when `demand_id` is non-NULL; or
2. follows the create path when `demand_id` is NULL.

Consequently, deleting a linked demand can clear the request's pointer. A later publish call may then take the create path again. This is a source-level consequence of the current foreign-key and RPC branches, not an observed Production event.

## Existing regression coverage

The disposable PostgreSQL fixture verifies repeated publication while the original demand remains linked: two RPC calls return the same demand, preserve `published`, and leave one demand row. The test passed in QIMA CI #2396 and again in the full PostgreSQL jobs of #2397.

That test does not characterize deletion of the linked demand followed by republication.

## Open product decision — do not encode an assumption

Before adding a deletion/republication regression or changing the RPC, the product owner must decide:
- whether a published demand may be deleted while its product request remains published;
- whether republication after such deletion should create a replacement demand, reject the request, or restore/retain a tombstone/reference;
- what audit/history semantics are required for the original demand.

No behavior was changed and no synthetic test was added to lock in one of these alternatives. The current evidence does not establish a Production vulnerability or a Production data inconsistency.

## Validation and safety boundary

- Starting code/test HEAD `30c2ff35`: QIMA CI #2396 **SUCCESS**, 470 Playwright passed, PostgreSQL 16 and 17.6 jobs successful, CodeQL #2318 **SUCCESS**.
- Starting documentation HEAD `1e7de5be`: QIMA CI #2397 **SUCCESS**, PostgreSQL 16 and 17.6 jobs successful, CodeQL #2319 **SUCCESS**.
- Both CI workflows declare `docs/**` in `paths-ignore`; this journal-only commit does not require rerunning the application/SQL test suites. Vercel status, if emitted, is tracked separately.
- The Supabase project metadata was read without database or mutation calls: project `yyulzlnrfcbaxovzjbnh`, status `INACTIVE`, PostgreSQL 17.11.0.003, region `ap-southeast-1`, checked 2026-12-01 04:50 KST. Live RLS/grants/schema behavior therefore remains unverified.
- No Production data, schema, migration, secret, grant, RLS policy, persistent configuration, deployment, PR merge, force-push, or protection rule was changed.


## Run23 — product-request create route error boundary (2026-12-01 09:10 KST)

### Source finding

- Reviewed `app/api/product-requests/route.ts` on the SECURITY branch.
- Before this change, the outer catch returned `error.message` to the caller. Supabase/PostgREST and parsing failures could therefore expose implementation-specific error text in the HTTP 500 body. This is a source-level disclosure path; no exploit or Production exposure was observed.
- The route also accessed `body.title` immediately after `request.json()` without first rejecting malformed JSON, arrays, null, or primitive JSON values. Such inputs could fall into the same 500 catch instead of receiving a stable client error.

### Change

- Code commit [`b89e06f8`](https://github.com/meridane/QimaTrade-MVP/commit/b89e06f8da9204b9b5b9db0716bdf585ec5db570) changes only `app/api/product-requests/route.ts`.
- JSON parse failures now return HTTP 400 `INVALID_REQUEST_BODY`.
- Non-object JSON values and arrays are rejected with the same stable HTTP 400 response before field access.
- Unexpected outer failures now return a fixed generic HTTP 500 message; the caught internal error text is no longer returned to the client.
- Test commit [`94bee129`](https://github.com/meridane/QimaTrade-MVP/commit/94bee12963118a6adfdb51579f16e8bf7fc6c595) adds `tests/e2e/product-request-create-route-contract.spec.ts`, a static source-contract regression checking validation order and generic error handling. This is not a runtime integration test and does not by itself prove exploitability or production exposure.

### Separate tenant-selection observation

- The create route still selects one membership with `.limit(1).maybeSingle()`, while the publish route rejects multiple tenant memberships with `TENANT_SELECTION_REQUIRED`.
- With multiple memberships, the create route's selected tenant is not explicitly user-selected or ordered. This is a tenant-association ambiguity, not proof of cross-tenant access. No behavior change was made because the desired create-route tenant-selection contract needs product confirmation.

### Validation status

- The new static regression test and TypeScript/build/Playwright checks are awaiting the PR-triggered GitHub Actions run on the updated SECURITY branch.
- Existing SECURITY CI #2397 remains the last completed full-suite evidence for the prior HEAD; it is not attributed to these new commits.
- Live Supabase RLS/grants remain unverified because the project metadata previously reported `INACTIVE`. No live database query or reactivation was attempted.

### Safety boundary

- No SQL migration, Supabase Production data/schema, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.

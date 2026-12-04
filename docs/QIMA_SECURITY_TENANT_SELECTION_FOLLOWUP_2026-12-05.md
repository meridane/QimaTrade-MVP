# SECURITY follow-up — Decision Tree tenant context
Date: 2026-12-05

## Verified source snapshot

Repository: `meridane/QimaTrade-MVP`
Reference branch: `fix/create-offer-status-contract`
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

This note supplements `QIMA_SECURITY_TENANT_SELECTION_AUDIT_2026-12-05.md`. It narrows the finding to what the checked-in source and migration actually establish.

## Source-level facts

1. `lib/decision-tree/server.ts:getTenantForUser` queries `dt_memberships` by `user_id`, applies `.limit(1).maybeSingle()`, and has no explicit ordering or tenant argument.
2. The migration `supabase/migrations/20260829090000_create_decision_tree_v1.sql` defines `dt_memberships` with primary key `(tenant_id, user_id)`. The schema therefore permits one user to have memberships in multiple tenants.
3. `app/api/decision-tree/session/route.ts` calls `getTenantForUser` and passes the returned tenant ID to both `loadPublishedTree` and `createDecisionSession`.
4. `app/api/decision-tree/products/route.ts` and `app/api/decision-tree/answer/route.ts` call `getProductMastersForNode`. That helper resolves the user and calls `getTenantForUser` as a membership-presence check, then queries the node and product masters.
5. The migration's `dt_has_tenant_access` predicate returns true when `auth.uid()` has a membership for the supplied tenant. The table policies use this predicate for tenant-scoped rows.

## Security interpretation

- **Confirmed design ambiguity:** session creation implicitly chooses one of a user's memberships. The caller cannot express which tenant context is intended through this helper.
- **Not established:** that the selected tenant is unauthorized. A row returned from `dt_memberships` for that user is, by definition, a membership row; the RLS predicate also checks membership for the target tenant.
- **Not established:** cross-tenant disclosure to a user who has no membership in the affected tenant, a Production exploit, or an incident.
- **Important nuance:** a multi-tenant user is authorized by the current membership predicate for every tenant in which they are a member. Choosing the wrong one among those memberships can still produce incorrect business context, even without crossing an authorization boundary.

## Correction to the earlier comparison

The earlier note mentioned `lib/product-requests/tenant-selection.ts` and `resolveSingleTenantSelection()` as an existing analogue. A direct fetch of that exact path at the verified reference branch returned 404. That comparison is therefore **unverified and withdrawn**; do not rely on it until the actual path and implementation are found in this repository snapshot.

## Safe next steps

1. Ask the product owner to define how a multi-tenant user chooses the active tenant (explicit request parameter, persisted active-tenant preference, or a single-membership-only rule).
2. Once that contract is approved, add unit and route tests for zero, one, and multiple memberships, including a tenant the user does not belong to.
3. Ensure the chosen tenant is passed consistently to tree loading and session creation, and that the database still independently enforces membership.
4. Do not change grants, RLS policies, migrations, or Production data as part of this investigation.

## Validation and limits

- Source inspection only; no database or live Supabase query was performed.
- No synthetic test was interpreted as proof of a Production vulnerability.
- No application code, SQL, migration, grant, policy, secret, or data was changed.
- The audit commit `20f47ff1f9fc8ec3205b785c3039be245581b773` has no PR-triggered workflow runs at the time of this follow-up. CI for this documentation-only addition must be checked after publication; no test pass is claimed here.

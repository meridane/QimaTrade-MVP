# SECURITY — Decision Tree tenant and Product Master read boundary

Date: 2026-12-05 (KST)  
Audit base: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Scope: static review of the checked-in TypeScript path only. No live Supabase access.

## Evidence inspected

- `lib/decision-tree/server.ts` (blob `649cdb02028aa1bbd1c81def5d2da623feaa18e4`)
- `docs/QIMA_V1_FUNCTION_REGISTER.md` (blob `62402d582cf9f60b229b5214745d62507448fed7`)
- PR #26 metadata and its current check runs.

## Confirmed code observations

1. `getTenantForUser(userId)` queries `dt_memberships` by `user_id`, applies `limit(1)`, and calls `maybeSingle()`. It does not specify an ordering or reject multiple distinct memberships.
2. `loadPublishedTree()` and `createDecisionSession()` accept an optional `DecisionContext`. When context is absent, both select the tenant through `getTenantForUser()`. When context is supplied, this helper does not itself prove that the supplied user/tenant pair is a valid membership; enforcement may exist at its callers or database boundary and must be traced before changing it.
3. `getProductMastersForNode(nodeId)` checks that the caller is authenticated and that a membership row exists, then reads `product_masters` by `subcategory_id` and `status = active`, ordered by `code`, limited to 24. The query contains no explicit `tenant_id` predicate.
4. The same function reads the node by `id` without an explicit tree-version or tenant predicate in this query. Whether this is constrained by RLS and the schema relationships is not established by this file alone.

## Risk classification

- **Confirmed:** ambiguous application-level membership selection when more than one row is returned; no deterministic ordering is declared.
- **Confirmed:** the Product Master query has no explicit tenant predicate in application code.
- **Not established:** whether multiple memberships actually exist for a user.
- **Not established:** whether Product Masters are global, shared, or tenant-owned.
- **Not established:** effective Production RLS, grants, caller identity, or whether a cross-tenant row can be returned.
- **Not established:** an exploitable vulnerability or a data disclosure.

A synthetic fixture or this static review alone cannot establish a Production vulnerability.

## Safe next checks

1. Locate the authoritative migration/schema definition for `public.product_masters` and the relevant RLS policies on the exact deployment lineage.
2. Trace every caller of `loadPublishedTree` and `createDecisionSession` to establish how optional `DecisionContext` is constructed and validated.
3. Inspect the Decision Tree membership uniqueness constraints and the intended multiple-membership UX contract.
4. Only after the contract is established, add isolated synthetic cases for zero, one, and multiple memberships and verify row visibility under the intended roles.

## Change decision

No application code, SQL, migrations, grants, policies, secrets, or data were changed. No Production query or deployment was performed. This report deliberately records evidence and unresolved questions rather than prescribing a speculative RLS policy.

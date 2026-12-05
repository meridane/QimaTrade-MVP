# QIMA SECURITY — Product Masters schema discovery

Date: 2026-12-05 (KST)
Repository: `meridane/QimaTrade-MVP`
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Investigation branch: `work/qima-security-schema-discovery-20261205-1714`

## Scope and evidence

This is a read-only source investigation. No Supabase connection, production data, migration, grant, RLS policy, secret, or persistent configuration was changed.

The PR-branch source `lib/decision-tree/server.ts` was fetched directly. It declares:

- `DecisionContext = { userId: string; tenantId: string }`.
- `loadPublishedTree(..., context?)` and `createDecisionSession(..., context?)` accept that optional context.
- When context is supplied, these helpers use its `userId` and `tenantId` directly; the helpers themselves do not perform a membership lookup for that supplied pair.
- When context is absent, they obtain the authenticated user and call `getTenantForUser`.
- `getTenantForUser` queries `dt_memberships` by `user_id`, with `limit(1)` and no explicit ordering.
- `getProductMastersForNode` requires an authenticated user and at least one membership, then reads active Product Masters by `subcategory_id`; the query does not add an application-level `tenant_id` predicate.

These are source-level observations about this helper. They do not establish whether callers validate a supplied context, whether database RLS constrains the rows, or whether any cross-tenant access is possible.

## Schema discovery attempted

GitHub code searches on the repository's default branch for the following terms returned no matches:

- `product_masters CREATE TABLE migration RLS policy`
- `dt_memberships tenant_id user_id migration CREATE TABLE`
- `product_masters subcategory_id status migration`

The searches cover GitHub's code-search index/default branch and are not proof that the schema or migrations do not exist in another branch, history, or an external Supabase project.

## What is still required

Before proposing an authorization or query change, obtain one of these authoritative, non-production artifacts:

1. The migration(s) defining `public.product_masters`, `public.dt_memberships`, relevant foreign keys, and RLS policies; or
2. A read-only schema-only export from an approved disposable/staging database, including table definitions, constraints, indexes, policies, and function definitions.

Also trace every caller of `loadPublishedTree` and `createDecisionSession` on the PR branch and verify where a supplied `DecisionContext` originates and how its user/tenant pair is authorized.

## Risk classification

- **Confirmed in inspected source:** optional context is trusted by these helpers without a local membership lookup; the fallback membership query is unordered and limited to one row; the Product Masters read has no explicit tenant predicate.
- **Not established:** caller-level authorization failure, RLS bypass, cross-tenant disclosure, production RLS state, or exploitable vulnerability.
- **No synthetic test result is treated as proof of a production vulnerability.**

## Safe next step

Continue with caller tracing and request the authoritative migration/schema artifact. Do not modify RLS, grants, production data, or business behavior until the ownership model (global/shared versus tenant-scoped) and active-tenant contract are established.

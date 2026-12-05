# SECURITY — Run12 (2026-12-05)

Reference: PR #26 head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Reviewed source

`lib/decision-tree/server.ts` was fetched at the reference SHA.

- `getTenantForUser(userId)` filters `dt_memberships` by `user_id`, then uses `limit(1).maybeSingle()` without an explicit ordering or a multiple-membership outcome.
- `loadPublishedTree()` and `createDecisionSession()` accept an optional `DecisionContext`. If supplied, its `userId` and `tenantId` are consumed directly by these helpers; this file does not itself revalidate that pair against a membership.
- `getProductMastersForNode()` authenticates the user and checks that a membership exists, then selects active `product_masters` by `subcategory_id`. The query contains no explicit `tenant_id` predicate.

## Interpretation

These are source-level observations about this helper, not proof of an authorization bypass. The effective database RLS, table ownership model, and callers that construct `DecisionContext` must be traced before deciding whether the behavior is unsafe.

No authoritative `product_masters` table definition or effective policy was established in this review. Do not infer global or tenant-scoped ownership from the application query alone.

## Safety and validation

- Read-only GitHub source inspection; no application, SQL, migration, data, secret, grant, or policy changes.
- No production database access or synthetic claim of a confirmed vulnerability.
- This documentation-only commit is excluded by the observed CI `paths-ignore: docs/**`; no CI result is claimed for this commit.

## Next

Trace every caller that supplies `DecisionContext`; obtain an authoritative non-production schema/policy snapshot; then design isolated tests for missing, single, and multiple memberships.
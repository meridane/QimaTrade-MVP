# Decision Tree tenant-boundary review — 2026-12-05

Base verified before investigation: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. This report is isolated on `work/qima-security-20261205-1932`.

## Source inspected

`lib/decision-tree/server.ts` at the verified PR ref.

- `getTenantForUser(userId)` selects `tenant_id, role`, filters by `user_id`, then applies `limit(1).maybeSingle()` without an explicit ordering or an explicit multiple-membership outcome.
- `loadPublishedTree` and `createDecisionSession` accept an optional `DecisionContext`; when supplied, its `userId` and `tenantId` are used directly by these helpers. This file alone does not establish whether callers validate that pair.
- `getProductMastersForNode` checks the current user and existence of a membership, then queries active Product Masters by subcategory. That query has no explicit tenant predicate.

## Assessment

These are code-level observations, not proof of an authorization bypass. Effective RLS, table ownership semantics, and caller-side validation remain unverified. No cross-tenant exposure or Production vulnerability is declared.

## Next evidence required

1. Trace every caller supplying `DecisionContext` and record its validation path.
2. Obtain an authoritative non-Production schema/migration snapshot for `product_masters` and its RLS policies.
3. Only then design synthetic multi-tenant tests that distinguish global-catalog from tenant-scoped behavior.

No database, migration, secret, grant, policy, or application code was changed. No tests were run for this documentation-only commit.

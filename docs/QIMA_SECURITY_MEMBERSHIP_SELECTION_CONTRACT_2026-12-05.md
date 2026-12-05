# Decision Tree membership selection — contract review

Date: 2026-12-05 (KST)

## Scope and evidence

This is a defensive source review only. The Decision Tree implementation was read from
`work/qima-security-error-boundary-20261127-0441` at
`8bcad858a4d3a7a4ca5e188508f20c091ecc3a92`. The report is committed separately on
`work/qima-security-tenant-selection-audit-20261205-0022`, whose reviewed parent was
`5bee69bf7335c3c1c7de2b04ecd435c032998f77`. The PR #26 comparison reference is
`61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Confirmed source behavior

In `lib/decision-tree/server.ts`, `getTenantForUser(userId)` selects
`tenant_id, role` from `dt_memberships`, filters by `user_id`, then calls
`limit(1).maybeSingle()` without an explicit order or an explicit multiple-membership
rejection.

The returned membership is used by `loadPublishedTree()` and
`createDecisionSession()` when no explicit DecisionContext is supplied. Therefore,
when more than one membership is returned by the database, this helper does not encode
which tenant should be active; it accepts one row from an unordered result.

The same file's `getProductMastersForNode()` uses the helper only as an existence
check, then queries active Product Masters by subcategory and status without passing a
tenant identifier. This report does not infer the effective database visibility policy.

A separate helper, `lib/product-requests/tenant-selection.ts`, defines
`resolveSingleTenantSelection()` and explicitly returns `{ ok: false, reason:
"multiple" }` when distinct non-empty tenant IDs are present. This demonstrates an
existing fail-closed single-tenant selection contract in the product-request domain,
but does not by itself establish that Decision Tree must share that business contract.

## Assessment

- Confirmed: Decision Tree membership selection is limited to one row without explicit
  ordering or multiple-membership handling.
- Confirmed: the product-request helper has an explicit multiple-membership outcome.
- Not established: that any user currently has multiple active memberships.
- Not established: which tenant a multi-membership user is intended to use in Decision
  Tree.
- Not established: a cross-tenant read, RLS bypass, or production data exposure.

This is a contract ambiguity and deterministic-selection concern, not a confirmed
security vulnerability.

## Safe next step

Before changing behavior, define the active-tenant contract for Decision Tree:
1. If multiple memberships are invalid for this flow, reject explicitly and test the
   multiple-membership case.
2. If users can switch tenants, require an explicit, authorized tenant context and
   verify membership for that exact tenant.
3. Do not silently choose the first database row as a business rule.

After the contract is approved, add focused tests for zero, one, and multiple
memberships, plus explicit tenant-context authorization. Keep these tests on the
SECURITY/TESTS workstreams and use disposable fixtures only.

No production data, migrations, grants, secrets, RLS policies, or Supabase configuration
were changed. No production deployment or PR merge was performed. No tests were run for
this documentation-only commit.

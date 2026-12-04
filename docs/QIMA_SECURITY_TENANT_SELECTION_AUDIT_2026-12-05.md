# SECURITY checkpoint — Decision Tree tenant selection audit

Date: 2026-12-05 (KST)  
Base: `fix/create-offer-status-contract` (branch created directly from this ref)  
Working branch: `work/qima-security-tenant-selection-audit-20261205-0022`  
Scope: source-level authorization and tenant-context review only.

## Finding: tenant selection is implicit when a user has multiple memberships

### Source evidence

The current `lib/decision-tree/server.ts` implementation of `getTenantForUser(userId)` performs:

```ts
supabase
  .from("dt_memberships")
  .select("tenant_id, role")
  .eq("user_id", userId)
  .limit(1)
  .maybeSingle();
```

The query has no explicit ordering and no tenant-selection argument. The table's primary key is `(tenant_id, user_id)`, so the schema permits one user to have memberships in multiple tenants.

The session-creation route calls `getTenantForUser(user.id)`, then loads the published tree and creates the session using the returned `membership.tenant_id`.

### What is established

- The application chooses one membership implicitly when more than one row is visible.
- No deterministic tenant-selection policy is expressed in this helper.
- The route uses the returned tenant as the context for both tree loading and session creation.
- The helper's query is still subject to the database client's authenticated access and the applicable RLS policies.

### What is not established

- This is not evidence that a user can read or write another tenant's data.
- This is not evidence of an RLS bypass or a confirmed Production vulnerability.
- The result order of an unordered query must not be treated as a stable product policy.
- No live Production membership data or catalog was queried.

### Risk characterization

This is an authorization-context ambiguity / tenant-isolation design concern, not a confirmed cross-tenant access flaw. If a user belongs to multiple tenants, the selected tenant may not be the one the user intended. RLS may still correctly constrain access to a tenant of which the user is a member, while the application nevertheless selects the wrong valid tenant.

### Safe next step

Before changing code, decide the product contract for multi-tenant users:

1. Require an explicit active-tenant selection and validate it against the authenticated user's membership; or
2. Define and document a deterministic default-tenant policy, including the behavior when zero or multiple memberships exist.

The first option avoids silently choosing a tenant. Any implementation should keep the authenticated user as the source of identity and verify membership for the explicitly selected tenant on every relevant server boundary. Do not trust a client-supplied tenant ID without that check.

### Suggested disposable regression coverage

- Zero memberships: return a stable tenant-selection-required result; do not query a tree or create a session.
- Exactly one membership: preserve the existing single-tenant flow.
- Multiple memberships: require an explicit selection or assert the approved deterministic policy.
- Selected tenant not in membership set: reject before tree/session access.
- Selected tenant in membership set: ensure both tree lookup and session insert use that same tenant.
- Membership revoked between selection and write: characterize the expected failure and ensure no session is created.

These tests are synthetic characterization only and do not prove deployed Production behavior.

## Validation and safety

- Source files reviewed: `app/api/decision-tree/session/route.ts`, `lib/decision-tree/server.ts`, and `supabase/migrations/20260829090000_create_decision_tree_v1.sql`.
- The migration defines `dt_memberships` with primary key `(tenant_id, user_id)`, which permits multiple tenant memberships per user.
- No application code, SQL, migration, fixture, data, RLS policy, grant, secret, or Production configuration was changed.
- This is a documentation-only checkpoint. GitHub Actions validation is required for this new commit; no local test result is claimed.
- No Supabase Production access, deployment, PR merge, force update, or branch-protection change was performed.

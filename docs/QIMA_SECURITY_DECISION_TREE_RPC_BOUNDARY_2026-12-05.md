# Decision Tree tenant and RPC boundary follow-up — 2026-12-05

## Scope

Read-only source review on `work/qima-security-tenant-selection-audit-20261205-0022`, derived from the verified PR #26 reference. No database connection, production data, grants, policies, secrets, or migrations were changed.

## Verified application paths

- `getTenantForUser(userId)` in `lib/decision-tree/server.ts` selects `tenant_id, role`, filters by `user_id`, then applies `limit(1).maybeSingle()` without an explicit tenant selector or deterministic ordering.
- `POST /api/decision-tree/session` resolves that membership and passes its tenant ID into both `loadPublishedTree` and `createDecisionSession`.
- `getProductMastersForNode(nodeId)` resolves a membership, but accepts a node ID independently. It then reads the node by ID and queries active Product Masters by subcategory. The source reviewed does not explicitly bind that node lookup to a session or caller-selected tenant.
- `loadSession(sessionId)` filters the session by both session ID and authenticated user ID.
- `submitAnswer` and `selectProductMaster` delegate state changes to RPCs and pass the authenticated user ID.

## Verified schema boundary

Migration `20260829090000_create_decision_tree_v1.sql` defines:

- `dt_memberships` primary key `(tenant_id, user_id)`, so multiple memberships per user are structurally possible.
- `dt_has_tenant_access(p_tenant_id)` as a SECURITY DEFINER SQL function checking `dt_memberships` against `auth.uid()`.
- RLS policies on Decision Tree tables that use the tenant membership predicate; session, observation, and transition policies additionally bind rows to `auth.uid()` through their session/user conditions.

The migration inspected does not contain the definitions of `dt_submit_answer` or `dt_select_product_master`. Their authoritative definitions and effective grants were not located in this read-only pass. Therefore no conclusion is made about their internal tenant checks or privilege configuration.

## Security interpretation

1. **Confirmed source behavior:** tenant selection in `getTenantForUser` is implicit and nondeterministic from the application's point of view.
2. **Confirmed source behavior:** the product-master lookup is keyed by a caller-supplied node ID and does not visibly constrain that lookup by a session tenant in the TypeScript function.
3. **Not established:** cross-tenant data disclosure, RLS bypass, unauthorized RPC execution, or any exploitable Production vulnerability. RLS may constrain the underlying rows, and Product Master may be intentionally shared/global.
4. **Not established:** the RPC implementations are safe or unsafe; their definitions were not found in the inspected migration.

## Safe next verification

- Locate the authoritative migration(s) defining `dt_submit_answer` and `dt_select_product_master`, then inspect function bodies, SECURITY INVOKER/DEFINER mode, fixed search_path, caller identity derivation, session ownership, tenant membership checks, and grants.
- In a disposable PostgreSQL fixture, characterize a user with two memberships and two trees, then verify that session creation requires an explicit active tenant or rejects ambiguity.
- Characterize `getProductMastersForNode` with a node from another tenant the user does not belong to, and separately with a second tenant the user does belong to. Treat results as synthetic contract evidence only.
- Before changing behavior, define whether Product Masters are global or tenant-scoped and how the active tenant is selected.

## Validation and restrictions

- Source files were fetched from the named GitHub branch and reviewed; no code was modified.
- No local tests or database tests were run in this execution.
- No Production data/schema, Supabase migration, secret, grant, RLS policy, deployment, PR merge, force-push, or branch-protection setting was changed.

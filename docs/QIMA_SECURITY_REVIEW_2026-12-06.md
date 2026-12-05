# QimaTrade SECURITY review — 2026-12-06

## Scope and baseline

- Repository: `meridane/QimaTrade-MVP`
- Source branch: `fix/create-offer-status-contract`
- Verified source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Review is static and defensive. No Production database, data, secret, grant, policy, or migration was changed.

## Confirmed source observations

1. `lib/decision-tree/server.ts:getTenantForUser` filters `dt_memberships` by `user_id`, then uses `limit(1).maybeSingle()` without an explicit ordering or an explicit multiple-membership result.
2. `loadPublishedTree` and `createDecisionSession` accept an optional `DecisionContext`; when supplied, its tenant identifier is used by the helper. The complete caller chain and trust boundary still require review.
3. `getProductMastersForNode` authenticates the user and resolves a Decision Tree node, then selects active `product_masters` by canonical subcategory. This query has no explicit tenant predicate.
4. Migration `supabase/migrations/20260829090000_create_decision_tree_v1.sql` enables RLS on the nine `dt_*` tables and defines `dt_has_tenant_access(uuid)` plus tenant-scoped policies. This establishes what the repository migration declares, not what is currently applied in Production.
5. `dt_memberships` uses a composite `(tenant_id, user_id)` primary key; multiple tenant memberships per user are structurally possible.

## Evidence boundaries

- The repository search did not identify an authoritative `product_masters` table migration or policy definition in the inspected sources.
- No cross-tenant read, RLS bypass, or Production policy drift has been demonstrated.
- A missing tenant predicate in this application query is an observation requiring classification of the product catalog as global or tenant-scoped; it is not by itself proof of unauthorized access.

## Next safe actions

1. Trace every caller that constructs or passes `DecisionContext` and record whether tenant selection is server-derived or caller-controlled.
2. Locate the authoritative Product Masters schema and policy source (including migration history or approved non-Production schema export).
3. Use disposable synthetic fixtures to characterize zero, one, and multiple memberships. Treat outcomes as contract evidence, not proof of a Production vulnerability.

## Validation

- Source files and migration were fetched from the verified PR branch.
- Documentation-only commit; no application tests are claimed.
- GitHub Actions may skip this path because the workflow excludes `docs/**`.

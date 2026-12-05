# Decision Tree Product Master read-path note — 2026-12-05

## Scope and source
Read-only review of `lib/decision-tree/server.ts` on
`work/qima-security-error-boundary-20261127-0441`. This note supplements
`QIMA_SECURITY_PRODUCT_MASTER_RLS_COVERAGE_2026-12-05.md`; it does not assert
a Production vulnerability.

## Observed application behavior
`getProductMastersForNode(nodeId)`:
1. obtains the authenticated user with `getCurrentUser()`;
2. obtains one membership through `getTenantForUser(user.id)`;
3. loads `canonical_subcategory_id` from `dt_nodes` by `id`;
4. returns active `product_masters` rows for that subcategory, ordered by
   `code`, limited to 24.

The Product Master query selects the product fields used by the UI and filters
by `subcategory_id` and `status = active`; it does not add an application
`tenant_id` predicate. The membership lookup itself uses `limit(1)` without
an explicit ordering or a caller-selected tenant.

## Interpretation
These are confirmed properties of the inspected TypeScript read path. They do
not establish whether the catalog is intentionally global, shared, hybrid, or
tenant-scoped. They also do not establish the effective RLS policy, grants, or
anonymous visibility of the authoritative database.

The earlier disposable-fixture coverage gap remains valid: the inspected
Decision Tree tenant-visibility fixture covers nine Decision Tree tables but
not `product_masters`. A synthetic preflight table without RLS is not evidence
about the deployed schema.

## Safe follow-up
- Locate and review the authoritative schema/migration for `product_masters`
  and any policy definitions before changing the query or adding policies.
- Establish the product ownership contract from repository evidence or an
  approved product decision.
- Then add isolated PostgreSQL fixture tests for member, unrelated tenant,
  anonymous, inactive-product, and classification cases.
- Keep session/membership authorization tests distinct from catalog visibility.

## Validation and safety
- Source inspection only; no local database tests were run for this note.
- No Production data, schema, migration, grants, policies, secrets, or
  persistent configuration were read or changed.
- No application code, PR #26 branch, deployment, merge, force-push, or
  branch-protection setting was changed.

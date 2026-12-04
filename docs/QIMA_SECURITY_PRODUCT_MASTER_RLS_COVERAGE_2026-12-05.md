# Product Master RLS coverage gap — 2026-12-05

## Scope

Read-only review of the SECURITY mission branch
`work/qima-security-error-boundary-20261127-0441` and its disposable Decision Tree fixtures.
This report does not assert a Production vulnerability.

## Evidence inspected

- `supabase/fixtures/qima_dt_select_product_master_preflight.sql` creates a minimal synthetic
  `public.product_masters` table with `id`, `subcategory_id`, `status`, and `code`.
  The fixture does not enable RLS or define a Product Master policy.
- `supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql` verifies the RPC and
  membership-helper execution contract. It does not assert Product Master row visibility.
- `supabase/fixtures/qima_dt_tenant_rls_visibility.sql` tests tenant isolation for the nine
  Decision Tree tables listed in the fixture. `product_masters` is not among those tables.
- The RPC behavior fixture tests active status and subcategory classification for synthetic
  Product Masters, but that behavior test alone does not establish a cross-tenant read boundary.

## Finding

**Confirmed test-coverage gap:** the inspected disposable fixtures do not establish whether
`product_masters` is global/shared catalog data or tenant-scoped data, and they do not test
its RLS visibility boundary.

This is not evidence that RLS is disabled in the authoritative schema, nor evidence of
unauthorized Production disclosure. The actual policy may be defined in another migration
or managed configuration that was not available in this review.

## Safe next steps

1. Locate the authoritative migration(s) or schema snapshot defining
   `product_masters`, its grants, RLS enablement, and policies.
2. Record the intended ownership contract: global catalog, tenant-scoped catalog, or a
   documented hybrid.
3. Only then add disposable tests for:
   - authenticated member reading an allowed catalog row;
   - unrelated tenant member reading the same row;
   - anonymous access;
   - inactive product behavior;
   - classification filtering independent of RLS.
4. Keep the RPC's session/membership checks separate from the catalog's row-visibility
   contract. Do not add a tenant predicate or policy until the ownership model is established.

## Validation and safety

- Source review only; no local PostgreSQL execution in this run.
- No Production data, schema, migration, grant, policy, secret, or persistent configuration
  was read or changed.
- No deployment, PR merge, force-push, or branch-protection change was performed.

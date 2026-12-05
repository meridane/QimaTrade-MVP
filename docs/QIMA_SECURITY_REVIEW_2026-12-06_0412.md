# QimaTrade SECURITY review — 2026-12-06 04:12 KST

## Reference
- Repository: `meridane/QimaTrade-MVP`
- PR branch HEAD verified by GitHub compare: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Baseline: QIMA CI #2036 and CodeQL #1962 SUCCESS; Vercel status SUCCESS.
- Scope: source and disposable-fixture inspection only. No Production access or changes.

## Evidence inspected
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`)
- `tests/sql/fixtures/create-offer-schema.sql` (blob `11713167df7dc314a818a784530520f21b892444`)
- `tests/sql/function-execute-acl-regression.sql` (blob `b3d5721d9756b036d1a515d1788d017efad8f01e`)
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`

## Confirmed source properties
1. `execute_create_offer_v1` is declared `SECURITY DEFINER` and pins `search_path` to `public`.
2. It checks `auth.uid()`, requires a tenant and idempotency key, and verifies a membership row matching both `tenant_id` and `user_id`.
3. The idempotency advisory transaction lock hashes tenant ID plus caller key; the row lookup filters both columns and uses `FOR UPDATE`.
4. A changed request hash raises `IDEMPOTENCY_KEY_REUSE`; a terminal matching row replays the persisted result.
5. The fixture defines `idempotency_keys` with `UNIQUE (tenant_id, key)`. This is fixture DDL, not proof of the live Production constraint.
6. The ACL regression creates synthetic functions, establishes PUBLIC and direct anon EXECUTE grants, then applies two ACL migrations twice and checks the resulting privileges, SECURITY mode and pinned search path. It is explicitly a disposable PostgreSQL characterization.

## Security boundary / unresolved evidence
- The RPC's Product Master lookup checks ID and active status, but has no explicit tenant predicate. The fixture's Product Master table has no tenant column. This is consistent with a possible global catalogue model; ownership cannot be inferred.
- Demand lookup is by ID only. Demand ownership/publication authorization is not established by this function excerpt.
- The function's profile actor lookup uses `LIMIT 1`; the fixture makes `auth_user_id` UNIQUE, but the authoritative live constraint was not established by this inspection.
- The migration and fixture do not prove the currently deployed Production function body, table constraints, grants or policies.

## Assessment
Confirmed: source-level membership check, tenant-scoped idempotency lock/lookup, request-hash mismatch rejection, SECURITY DEFINER declaration, pinned search path.
Not confirmed: cross-tenant data exposure, Production ACL weakness, Product Master tenant isolation defect, or demand authorization defect.

## Next safe step
Obtain authoritative non-Production DDL/catalog evidence for `public.product_masters`, `public.demands`, `public.idempotency_keys`, and the deployed function ACL. Until then, do not change tenant predicates, grants, policies or migrations.

## Validation
- Source files fetched from the verified PR branch and blob SHAs recorded above.
- No SQL was executed in this run.
- No Production data/schema, migrations, secrets, grants or policies changed.

# SECURITY review — 2026-12-06 04:07 KST

## Reference
Repository: `meridane/QimaTrade-MVP`
PR branch reference: `fix/create-offer-status-contract`
Verified common HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Scope: static review only; no Production access or mutation.

## Evidence inspected
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`
- `docs/QIMA_V1_FUNCTION_REGISTER.md` (opening section; blob SHA `62402d582cf9f60b229b5214745d62507448fed7`)

## Confirmed in source
- `execute_create_offer_v1` rejects a null `auth.uid()`, a missing tenant, an empty idempotency key and a null input.
- Membership is checked using both `tenant_id = p_tenant_id` and `user_id = auth.uid()`.
- The transaction advisory lock key is derived from tenant ID plus idempotency key and is acquired before looking up the existing row.
- Existing idempotency rows are selected by tenant and key and locked `FOR UPDATE`.
- A changed request hash raises `IDEMPOTENCY_KEY_REUSE`; completed/failed results are replayed.
- The SQL contract script asserts tenant+key lock, lookup, insert and completion-update scoping, and includes a disposable two-tenant same-key characterization.

## Important boundary / unresolved evidence
The RPC checks that a Product Master is active by ID, but this function body does not visibly constrain that Product Master by tenant. This is not proof of unauthorized access: the catalogue may intentionally be global, and the underlying `create_offer_v1`, table constraints, grants and effective RLS must be examined before drawing a conclusion.

The migration declares `SECURITY DEFINER` and `search_path = public`. Review of the complete dependency chain, ownership and effective execute grants remains necessary. Source migration content alone does not establish deployed Production state.

## Risk classification
- Tenant+key idempotency scoping in this RPC: confirmed in source.
- Product Master tenant ownership mismatch: hypothesis, not confirmed.
- RLS/grant weakness in Production: not assessed.
- Cross-tenant data exposure: not demonstrated.

## Validation
- GitHub source files fetched and inspected.
- No synthetic test was treated as proof of a vulnerability.
- No test was run in this documentation-only task.
- No database, migration, data, secret, grant or policy was changed.

## Next step
Locate the authoritative Product Master DDL and the full `create_offer_v1` definition; inspect table ownership, RLS and execute grants in a disposable/non-Production environment before proposing any change.

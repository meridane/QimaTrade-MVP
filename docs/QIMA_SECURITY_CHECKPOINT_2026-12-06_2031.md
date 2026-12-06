# SECURITY checkpoint — 2026-12-06 20:31 KST

## Verified source
- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- Function: `public.execute_create_offer_v1`.

## Observations
- The function is `SECURITY DEFINER` with `search_path TO 'public'`.
- It checks `auth.uid()`, tenant membership, profile actor equality, numeric domains and currency allowlist.
- Product Master active-state, Demand existence and published action-definition checks occur before the idempotency lock and lookup.
- The idempotency lookup is scoped by tenant and key and uses `FOR UPDATE`; the request hash is compared before returning a completed result.
- The action-definition selection uses `LIMIT 1` without an ordering clause. Whether this is ambiguous depends on an authoritative uniqueness constraint not established by this migration alone.

## Risk classification
- Confirmed code behavior: dependency validation precedes idempotency replay lookup.
- Not established: a Production authorization bypass, cross-tenant disclosure, or effective Production ACL/RLS state.
- No synthetic test is treated as proof of an exploitable vulnerability.

## Pending
Obtain authoritative schema/ACL evidence from a disposable or read-only non-Production environment. Do not change Production data, migrations, grants, secrets or policies.
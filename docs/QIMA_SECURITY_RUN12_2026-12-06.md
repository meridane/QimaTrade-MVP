# SECURITY — Run12 (2026-12-06 08:19 KST)

## Baseline
- PR #26: OPEN, DRAFT, not merged; branch `fix/create-offer-status-contract`.
- Verified code HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- QIMA CI #2036 and CodeQL #1962: SUCCESS for that exact SHA.
- Canonical register: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob `62402d582cf9f60b229b5214745d62507448fed7`; its opening section identifies the Supabase inventory as a 24-November snapshot, not current live evidence.

## Evidence reviewed
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`

The RPC validates `auth.uid()`, membership for `(tenant_id,user_id)`, and that the supplied provider actor matches the authenticated profile actor. Its advisory transaction lock and idempotency-row lookup use tenant plus key; the lookup is `FOR UPDATE`. The request hash covers the effective business parameters and a changed hash raises `IDEMPOTENCY_KEY_REUSE`.

The RPC checks Product Master and Demand existence by ID. The migration excerpt alone does not establish whether ownership is global, tenant-scoped, or enforced downstream by `create_offer_v1()`. Do not label this a cross-tenant exposure without the authoritative DDL, constraints, policies, and downstream function definition.

## Risk classification
- Confirmed in source: membership check and tenant/key-scoped idempotency protocol.
- Unresolved: ownership semantics for `product_masters` and `demands`; effective Production grants/RLS.
- Not demonstrated: cross-tenant data disclosure or authorization bypass.

## Validation and safety
Static source inspection only; no synthetic test was interpreted as proof of an exploitable vulnerability. No database connection, data, migration, secret, grant, RLS policy, or Production configuration was changed. No tests were run in this documentation-only commit.

## Next step
Trace the definition of `create_offer_v1()` and the authoritative DDL for Product Masters and Demands in the repository, then characterize tenant boundaries only in a disposable PostgreSQL fixture.

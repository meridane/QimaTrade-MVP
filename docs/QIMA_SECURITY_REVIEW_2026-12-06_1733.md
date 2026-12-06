# SECURITY review — 2026-12-06 17:33 KST

## Reference
PR #26 was read before this work. Its head is `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; this work branch was created directly from that SHA. PR #26 was not modified.

Reviewed:
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `tests/sql/fixtures/create-offer-schema.sql`
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`

## Evidence in the migration
- The RPC is `SECURITY DEFINER` with `search_path TO 'public'`.
- It requires `auth.uid()`, a matching `dt_memberships(tenant_id,user_id)` row, and a profile actor equal to `p_provider_actor_id`.
- Numeric quantity/price reject NULL, NaN and infinities; currency is allow-listed.
- Idempotency serialization uses an advisory transaction lock derived from tenant ID and key, then a tenant/key lookup with `FOR UPDATE`.
- A different request hash raises `IDEMPOTENCY_KEY_REUSE`.

## Boundary / unresolved evidence
The disposable fixture defines `UNIQUE(tenant_id,key)` on `idempotency_keys`, `UNIQUE(auth_user_id)` on `profiles`, and no tenant columns on its Product Master or Demand tables. These are fixture facts only. They do not establish the authoritative deployed schema, grants, RLS policies, or data ownership in Supabase Production.

The migration performs Product Master, Demand, profile and published-action checks before the idempotency lookup. This creates a replay-behavior question when a dependency changes after a successful request; it is not, by itself, evidence of an authorization bypass.

## Tests and safety
No live database was queried or changed. No production data, migration, secret, grant, RLS policy, or persistent configuration was touched. No vulnerability is confirmed by this static review. No dedicated security test was run in this documentation-only commit.

## Next step
Obtain authoritative schema and ACL definitions from an approved non-Production source, then compare them with the fixture and function assumptions.
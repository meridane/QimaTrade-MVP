# QimaTrade SECURITY review — 2026-12-06 18:59 KST

## Reference
- PR #26: OPEN, DRAFT, not merged; head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Reviewed migration: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`.
- This is a static source review, not a Production authorization test.

## Observed controls in execute_create_offer_v1
- Rejects missing `auth.uid()`, tenant ID, idempotency key, and action input.
- Requires a matching `public.dt_memberships(tenant_id,user_id)` row.
- Resolves `profiles.actor_id` by authenticated user and requires the supplied provider actor to match.
- Rejects NULL, non-finite, and out-of-domain quantity/price values; restricts currency to USD/EUR/KRW/MAD/CNY.
- Serializes attempts with a transaction advisory lock derived from tenant + idempotency key.
- Reads the existing key with tenant predicate and `FOR UPDATE`; rejects hash mismatch and in-progress attempts.
- Function is SECURITY DEFINER with search_path fixed to public.

## Scope and caveats
The function's Product Master and Demand existence checks use IDs without an explicit tenant predicate. The fixture/schema context must establish whether these are intentionally global reference entities or tenant-owned records. This source observation alone does not prove cross-tenant exposure. The profile lookup uses LIMIT 1; uniqueness of profiles.auth_user_id must be established from authoritative DDL.

## Risks
- Confirmed: these source-level validation and locking controls exist.
- Hypotheses requiring evidence: Production RLS/ACL differs from fixtures; reference rows are tenant-owned; profile lookup can be ambiguous.
- No confirmed Production vulnerability.

## Next safe work
Obtain authoritative non-Production DDL and effective grants/RLS for dt_memberships, profiles, product_masters, demands, action_definitions, and idempotency_keys. Do not alter Production policies, grants, secrets, or data.

# QimaTrade SECURITY checkpoint — 2026-12-06 16:35 KST

## Scope and evidence
Reviewed PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, migration `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`, and the disposable integration runner/fixture references.

## Observed controls
- `auth.uid()` is required; tenant membership is checked against `dt_memberships`.
- Provider actor is compared with the authenticated profile actor.
- Quantity and price reject NULL, NaN and infinities; currency is allowlisted.
- The function is SECURITY DEFINER with `search_path TO 'public'`.
- Idempotency is serialized with a transaction advisory lock derived from tenant ID and key, followed by a tenant/key-scoped `FOR UPDATE` lookup and request-hash comparison.
- The integration runner refuses non-loopback databases and requires the dedicated `qima_test` database before fixture DDL/DML.

## Review boundary / unresolved risks
Product Master, Demand, profile and action-definition checks occur before the idempotency lookup. This is a real code-order observation; whether it causes an authorization or information-disclosure issue depends on authoritative table ownership, RLS, grants and intended replay semantics, none of which is established by synthetic fixtures alone.

The migration selects a published action definition with `LIMIT 1` and no explicit ordering. Do not classify this as a defect until the authoritative uniqueness constraints and publication model are verified.

## Result
No confirmed production vulnerability. No production data, migration, secret, grant or policy was accessed or changed. No live Supabase query was run.

## Next
Obtain authoritative non-production DDL/catalog evidence for the referenced tables, function ownership, effective grants and RLS; then review `create_offer_v1()` and its table writes. Keep synthetic test findings separate from production claims.

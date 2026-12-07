# SECURITY checkpoint — 2026-12-07 15:02 KST

Base reviewed: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Evidence inspected

- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql`
- `tests/sql/create-offer-runtime.sql`

## Confirmed in repository source

1. The wrapper requires `auth.uid()`, a non-null tenant and idempotency key, and a membership row matching both `tenant_id` and `user_id`.
2. The wrapper verifies that the supplied provider actor matches the actor associated with the authenticated profile.
3. It rejects non-finite/non-positive quantities, negative/non-finite prices, and currencies outside the explicit allowlist.
4. The separate hardening migration revokes direct EXECUTE on `create_offer_v1` from `PUBLIC`, `anon`, and `authenticated`; it grants EXECUTE to the trusted wrapper owner only after checking the wrapper's SECURITY DEFINER property and owner-role membership.
5. The SQL fixture creates empty temporary shadow relations and checks relation resolution before exercising the SECURITY DEFINER path (QA191).

## Open questions — not confirmed vulnerabilities

- The wrapper looks up Product Master by ID/status and Demand by ID without an explicit tenant predicate. The inspected migration does not establish whether these records are intentionally global or governed by downstream constraints/triggers.
- The authoritative live grants, RLS policies, ownership, and schema are not available from this repository-only review.
- The migration's comments say it is branch-only; repository presence does not prove deployment to any Supabase environment.

## Validation and safety

Static source review only. No database query, exploit test, data mutation, grant/policy change, secret access, or Production operation was performed. No vulnerability is confirmed by this review.

## Next step

Trace the complete `create_offer_v1` definition, foreign keys, triggers, and ownership model in repository migrations. Then compare with an authorized staging catalog snapshot before drawing a tenant-isolation conclusion.

# SECURITY checkpoint — 2026-12-07 03:42 KST

Base reviewed: `61002cb21aaa738a7f018794ab84bff41a2c6eb2` (verified equal to `fix/create-offer-status-contract` by GitHub compare: identical, 0 ahead / 0 behind).

## Evidence inspected
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql` (prior ACL audit reference)
- `tests/sql/function-execute-acl-regression.sql`
- `tests/sql/fixtures/create-offer-schema.sql`

The CREATE_OFFER RPC is SECURITY DEFINER with a pinned public search_path. It checks auth.uid(), tenant membership, provider actor identity, finite numeric values, currency, Product Master active status, Demand existence, and published Action Definition before the tenant/key advisory lock and idempotency lookup. The existing-row lookup uses FOR UPDATE and compares the request hash.

The fixture models UNIQUE(tenant_id,key) on idempotency_keys. The fixture's action_definitions table has only its id primary key; this does not establish the deployed Production constraints.

## Security conclusion
No Production exploit or effective Production ACL failure is demonstrated. Synthetic fixture assertions are not evidence of deployed grants/RLS. No data, grants, policies, secrets, or migrations were changed.

## Next safe step
Read-only catalog inspection on an authorized non-Production staging database: function owner, proconfig/search_path, proacl, table constraints and indexes. Do not infer Production state from fixture DDL.

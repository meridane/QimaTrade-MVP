# RUN15 — RPC ACL source evidence

Date: 2026-12-13 (KST)  
Repository: meridane/QimaTrade-MVP  
Baseline: `61002cb21aaa738a7f018794ab84bff41a2c6eb2` (PR #26 HEAD observed at run start)

## Scope

Read-only review of the two branch migrations and the canonical function register. No Supabase connection or Production catalog snapshot was available in this run.

## Source evidence

Reviewed:

- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql`
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql`

The migrations express authenticated-only EXECUTE intent for seven functions:

1. `current_profile_actor_id()`
2. `dt_select_product_master(uuid, uuid, uuid)`
3. `execute_create_offer_v1(...)`
4. `dt_has_tenant_access(uuid)`
5. `dt_submit_answer(uuid, uuid, integer, uuid, text, text, uuid)`
6. `dt_publish_product_request(uuid, uuid)`
7. `is_message_participant(uuid, uuid, uuid)`

Each statement revokes privileges from `PUBLIC` and `anon`, then grants EXECUTE to `authenticated`. Both files explicitly state that these are branch migrations and have not been applied to Supabase Production.

## Evidence boundary

- Confirmed: the source migrations encode the intended grants/revokes.
- Not confirmed: Production migration history, effective ACLs, function owners, SECURITY DEFINER settings, search_path configuration, or effective RLS policies.
- No vulnerability is declared from synthetic fixtures or source intent alone.

## Next safe action

Obtain an approved read-only catalog export for the seven signatures and relevant RLS policies. Compare exact identity arguments and effective role privileges with the source migrations. Do not apply migrations or alter grants/policies as part of this audit.

## Safety

No Production data, migration, secret, grant, policy, or deployment was changed. No runtime security test was executed in this run.

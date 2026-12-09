# RUN13 — RPC ACL migration intent review

Date: 2026-12-09 (KST)  
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Sources inspected

- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql` (blob `827ec2ff583534a7c22c3be748982740e7c8349f`).
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql` (blob `0e315a0a0444281c64b58a64318fe00422a21262`).
- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql`.

## Static findings

The first migration explicitly revokes EXECUTE from PUBLIC and anon and grants it to authenticated for `current_profile_actor_id()`, `dt_select_product_master(uuid, uuid, uuid)`, and `execute_create_offer_v1(...)`.

The second applies the same intended authenticated-only pattern to `dt_has_tenant_access`, `dt_submit_answer`, `dt_publish_product_request`, and `is_message_participant`.

The direct-RPC restriction migration additionally checks the wrapper owner, SECURITY DEFINER property and role-membership reachability before granting the wrapper owner access to the lower-level RPC.

## Limits

These files establish migration intent only. They do not prove that the migrations were applied successfully to any live database or that effective ACLs/RLS match the source. No vulnerability is confirmed by this static review.

## Next safe check

On an approved staging database, inspect `pg_proc.proacl`, `pg_roles`, `pg_auth_members`, `pg_policies` and function owners using read-only queries. Do not change grants or policies as part of that audit.

## Validation

Documentation-only. No grants, policies, secrets, database rows or migrations were changed. No runtime security test was run. CI #2036 and CodeQL #1962 are reference results for the PR parent only.

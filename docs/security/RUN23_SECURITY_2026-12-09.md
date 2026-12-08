# SECURITY checkpoint — 2026-12-09 00:50 KST

## Reference
PR #26 source HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
Reviewed migration: `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql`.
CREATE_OFFER implementation: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`.

## Source-level observations
- The RPC is SECURITY DEFINER with a fixed `search_path`.
- It derives the caller from `auth.uid()`, checks tenant membership and resolves the profile actor before processing the request.
- The ACL migration describes restricted EXECUTE access for the wrapper and helper functions.
- These source declarations do not establish the effective deployed role memberships, ownership, grants, or RLS behavior.

## Finding
No new exploitable vulnerability is confirmed. Staging catalog evidence is unavailable; production must not be queried or changed as a workaround.

## Pending verification
On explicitly authorized staging, read-only inspect `pg_proc`, `pg_roles`, `pg_auth_members`, routine/table privileges, and `pg_policies` for the wrapper, helper RPCs, and accessed tables. Preserve query text and sanitized results.

## Safety
No database connection, data mutation, migration, grant, policy, secret, or deployment was used or changed.

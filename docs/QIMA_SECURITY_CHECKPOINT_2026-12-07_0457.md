# QIMA SECURITY checkpoint — 2026-12-07 04:57 KST

## Evidence reviewed
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; branch `fix/create-offer-status-contract`; OPEN, DRAFT, not merged, mergeable.
- CREATE_OFFER migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- ACL migration 20261110070000 blob: `827ec2ff583534a7c22c3be748982740e7c8349f`.
- ACL migration 20261110080000 blob: `0e315a0a0444281c64b58a64318fe00422a21262`.
- ACL regression fixture blob: `b3d5721d9756b036d1a515d1788d017efad8f01e`.

## Findings
1. The CREATE_OFFER RPC is SECURITY DEFINER with pinned `search_path=public`, and checks `auth.uid()`, tenant membership, profile actor equality, numeric values, currency, active Product Master, Demand existence and published Action Definition.
2. The RPC serializes a tenant/key attempt with `pg_advisory_xact_lock`, then selects the idempotency row `FOR UPDATE` and compares the complete effective-request hash.
3. The two ACL migrations explicitly revoke EXECUTE from PUBLIC and anon for seven named RPC/helper functions and grant EXECUTE to authenticated. Their comments state they are branch-only and not applied to Production.
4. The ACL fixture creates synthetic functions, establishes default PUBLIC and direct anon EXECUTE, snapshots owners, reapplies migrations, and checks resulting privileges. This validates migration behavior in the fixture, not live Supabase ACL state.
5. The canonical register's initial audit records 31 public tables with RLS enabled but no policies and broad client-role table privileges in an earlier audit note. That historical observation is a priority for table-by-table revalidation; it is not proof of current exposure or exploitability.

## Risk classification
- Confirmed repository facts: the above SQL checks and migration statements exist.
- Not confirmed: current Production grants, current policies, actual accessibility of any table, or exploitable data exposure.
- No vulnerability is declared from the synthetic fixture alone.

## Next safe step
Obtain an explicitly authorized non-Production, read-only catalog snapshot for `pg_class`, `pg_policies`, `information_schema.role_table_grants`, schema privileges, and function ACLs. Compare every finding to current migrations and application references before proposing changes.

## Safety
No database connection, data mutation, migration, grant, policy, secret, deployment, or Production action was performed in this checkpoint. Documentation only.

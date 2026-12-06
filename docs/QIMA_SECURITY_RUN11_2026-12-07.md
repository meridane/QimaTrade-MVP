# QimaTrade SECURITY — Run 11 evidence checkpoint

Date: 2026-12-07 (KST)  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Scope: repository source and completed CI evidence only. No live database connection was attempted in this run.

## 1. Message-participant authorization: repository fix and CI evidence

Reviewed:
- `supabase/migrations/20261028180000_fix_message_participant_authorization.sql` — blob `8709476e4d9cc3369e36cda7ed8e68fcf00c0832`.
- `tests/sql/legacy-messages-rls-regression.sql` — blob `d58900b3b924221a444585ec926eccc479761fc2`.
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql` — blob `0e315a0a0444281c64b58a64318fe00422a21262`.

The branch migration replaces the former sender-actor shortcut with a participant check tied to the authenticated profile and the exact demand/offer pair. The regression fixture first reproduces the unsafe baseline in an isolated schema, then verifies denial of foreign-demand, mismatched-pair and sender-spoof inserts, denial of a foreign conversation read, and legitimate requester/provider paths.

The ACL migration explicitly revokes PUBLIC and anon EXECUTE on `is_message_participant(uuid,uuid,uuid)`, then grants EXECUTE to authenticated.

## 2. Completed validation

QIMA CI #2035, run `45870613897`, is SUCCESS on the reference HEAD. PostgreSQL 16 job `140084750624` and PostgreSQL 17.6 job `140084750793` both completed SUCCESS. Their step lists explicitly show **Run isolated legacy messages RLS regression tests — success**. The full CREATE_OFFER integration and concurrency steps also succeeded.

This proves the repository migration/fixture contract on disposable PostgreSQL 16 and 17.6. It does not establish that the migration was applied to the live Supabase project or that the live catalog has the same state.

## 3. Remaining table-grant concern — historical evidence only

The canonical register records an earlier read-only audit finding: 31 public tables had RLS enabled but no policies, and some historical grants to anon/authenticated included broad table privileges such as TRUNCATE. The 2026-10-28 security audit separately records broad grants on examples including demands, offers, profiles, messages, dt_sessions and product_requests.

Important: RLS does not filter TRUNCATE. However, the current run did not obtain a fresh live catalog snapshot. The earlier SECURITY DEFINER audit records that read-only catalog access failed with PostgreSQL 28P01. Therefore these are historical configuration observations requiring revalidation, not a claim of a current exploitable Production exposure.

## 4. Next safe gate

On an authorized non-Production staging connection, obtain read-only catalog output for:
- `pg_class.relrowsecurity` and `pg_policies`;
- `information_schema.role_table_grants` for anon/authenticated;
- ownership and privileges of views/functions touching the 31 named tables;
- effective EXECUTE and schema CREATE/USAGE privileges.

Classify each table as active V1, legacy but referenced, or apparently unused before proposing any revoke. Do not bulk-revoke, add permissive policies, or infer Production state from the CI fixture.

## Safety and verdict

- Confirmed: the repository contains the message-participant fix, its negative/positive synthetic RLS tests, and authenticated-only helper ACL migration; the relevant CI steps passed on both PostgreSQL versions.
- Not confirmed: current live table grants, current live RLS policies, Production exploitability or incident.
- No Production data, schema, migration, secret, grant, policy, deployment or protection rule was changed.
- No live database query was performed in this run.

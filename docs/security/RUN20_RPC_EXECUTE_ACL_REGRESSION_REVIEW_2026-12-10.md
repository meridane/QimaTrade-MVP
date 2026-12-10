# RUN20 — RPC EXECUTE ACL regression review
Date: 2026-12-10 (KST)
Repository: meridane/QimaTrade-MVP
Base: fix/create-offer-status-contract @ 61002cb21aaa738a7f018794ab84bff41a2c6eb2
Mission: SECURITY

## Scope reviewed
Read-only review of:
- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql`
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql`
- `tests/sql/function-execute-acl-regression.sql`
- `tests/sql/run-function-execute-acl-regression.sh`

No database was connected and no migration was executed.

## Findings
1. The first migration revokes all privileges from `PUBLIC` and `anon`, then grants EXECUTE to `authenticated` for three exact function signatures: `current_profile_actor_id()`, `dt_select_product_master(uuid, uuid, uuid)`, and `execute_create_offer_v1(...)`.
2. The second migration applies the same intended ACL shape to four helper signatures: `dt_has_tenant_access(uuid)`, `dt_submit_answer(...)`, `dt_publish_product_request(uuid, uuid)`, and `is_message_participant(uuid, uuid, uuid)`.
3. The synthetic regression creates seven stub functions, establishes both default PUBLIC EXECUTE and direct anon grants, snapshots owners, applies both migrations twice, and asserts: anon cannot EXECUTE; authenticated can EXECUTE explicitly; PUBLIC/direct anon ACL entries are absent; ownership and expected SECURITY DEFINER/INVOKER modes remain unchanged; `search_path=public` remains pinned; and anon/authenticated do not gain CREATE on public.
4. The runner fails closed unless DATABASE_URL targets loopback port 5432 database qima_test, rejects control characters, refuses to reuse an existing disposable ACL database, and cleans up the temporary database and any roles it created.

## Limits and risk classification
- Confirmed from source: the two migrations and the regression test express the ACL contract described above.
- Not confirmed: the effective ACLs, owners, function definitions, RLS behavior, or schema state on Supabase staging or Production. Stub functions do not validate the real function bodies or their dependency graph.
- No vulnerability is established by this source review or by synthetic ACL assertions.
- The runner's cleanup and database isolation behavior were inspected, not executed in this run.

## Next safe verification
Obtain an approved read-only staging catalog snapshot for the seven exact function signatures (owner, prosecdef, proconfig, proacl/effective EXECUTE for PUBLIC/anon/authenticated) and compare it with this fixture contract. Do not apply migrations or alter grants/policies as part of that verification.

## Integrity
Documentation-only change on the SECURITY work branch. No Supabase Production data, schema, migration, secret, grant, policy, deployment, PR state, or branch protection was changed. No runtime tests were run for this report.

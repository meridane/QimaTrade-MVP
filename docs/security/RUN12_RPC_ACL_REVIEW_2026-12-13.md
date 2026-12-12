# RUN12 — RPC ACL source review

Date: 2026-12-13 (KST)  
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Scope reviewed

Read-only review of:

- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql`
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql`
- `supabase/fixtures/qima_security_contract_tests.sql`

The two migrations enumerate seven function signatures. The first restricts EXECUTE on `current_profile_actor_id()`, `dt_select_product_master(uuid, uuid, uuid)`, and `execute_create_offer_v1(...)` to `authenticated`. The second does the same for `dt_has_tenant_access(uuid)`, `dt_submit_answer(...)`, `dt_publish_product_request(uuid, uuid)`, and `is_message_participant(uuid, uuid, uuid)`.

The fixture checks JWT subject precedence, synthetic tenant isolation, client-role attributes and memberships, fixture schema/table privileges, and rollback-scoped assertions.

## Evidence boundary

- Confirmed: these source migrations express the intended ACL contract.
- Confirmed: the fixture is explicitly local/disposable and wraps assertions in a transaction.
- Not established: whether either migration has been applied to Supabase Production, current effective function ACLs, live RLS policies, SECURITY DEFINER owners/search_path, or production data exposure.
- No vulnerability is declared from synthetic tests.
- No Production query, data change, migration, grant, policy, secret, or deployment was performed.

## Next read-only verification

Obtain an authorized catalog-only snapshot (no writes) of the seven signatures: owner, prosecdef, proconfig/search_path, ACL expansion including PUBLIC/anon/authenticated, and migration history. Separately inventory relevant table RLS enabled/forced flags and policy expressions. Compare results against the two migration contracts; report mismatches only when observed in the live snapshot.

## Validation

Source files were fetched from the reference commit and reviewed. No runtime test was run in this documentation-only change. Production state remains unverified.

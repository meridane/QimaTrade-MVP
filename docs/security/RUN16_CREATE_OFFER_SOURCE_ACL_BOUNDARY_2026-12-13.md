# RUN16 — CREATE_OFFER RPC ACL evidence boundary

Date: 2026-12-13  
Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source reviewed

- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql`
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql`
- `supabase/fixtures/qima_security_contract_tests.sql`

The two source migrations explicitly revoke EXECUTE from `PUBLIC` and `anon`, then grant EXECUTE to `authenticated`, for seven functions:

1. `current_profile_actor_id()`
2. `dt_select_product_master(uuid, uuid, uuid)`
3. `execute_create_offer_v1(...)`
4. `dt_has_tenant_access(uuid)`
5. `dt_submit_answer(uuid, uuid, integer, uuid, text, text, uuid)`
6. `dt_publish_product_request(uuid, uuid)`
7. `is_message_participant(uuid, uuid, uuid)`

The fixture is explicitly local/disposable and ends with ROLLBACK. It checks JWT subject-source precedence, synthetic tenant boundaries, client-role attributes and membership, schema/table privileges, and actual denied operations under fixture roles.

## Evidence boundary

Confirmed from source: the migrations declare the above ACL contract; the fixture contains synthetic assertions for its isolated schema.

Not established: whether either migration was applied to Supabase Production, current effective ACLs, function owners/SECURITY DEFINER settings, or live RLS policy expressions. The migration comments themselves say they have not been applied to Production.

No live database was queried. No data, migration, secret, grant, policy, or persistent configuration was changed. Synthetic fixture assertions are not proof of a Production vulnerability or of current Production permissions.

## Next safe step

Obtain an authorized read-only catalog snapshot (function identity arguments, owner, prosecdef, proacl, effective EXECUTE for PUBLIC/anon/authenticated; plus pg_policies for the relevant tables). Compare it with the source contract without applying changes.

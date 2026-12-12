# RUN12 — RPC ACL source audit

Date: 2026-12-12 (KST)
Reference PR head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Scope and evidence

Read-only source review of:
- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql`
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql`
- `supabase/fixtures/qima_security_contract_tests.sql`

The two migrations declare authenticated-only EXECUTE for seven functions:
1. `current_profile_actor_id()`
2. `dt_select_product_master(uuid, uuid, uuid)`
3. `execute_create_offer_v1(uuid, text, jsonb, text, uuid, uuid, uuid, numeric, numeric, text, text, text, text, jsonb, text, text, text, text)`
4. `dt_has_tenant_access(uuid)`
5. `dt_submit_answer(uuid, uuid, integer, uuid, text, text, uuid)`
6. `dt_publish_product_request(uuid, uuid)`
7. `is_message_participant(uuid, uuid, uuid)`

The fixture asserts client-role attributes, role membership, schema/table ownership, fixture schema privileges, and auth.uid() claim precedence. CI #2036 executes the disposable PostgreSQL integration and security fixture successfully on the referenced HEAD.

## Finding boundary

These are source and disposable-fixture results only. The migrations' comments explicitly say they are branch-only and have not been applied to Supabase Production. No live ACL, owner, SECURITY DEFINER setting, RLS policy, or migration-history snapshot was available in this run. Therefore no Production permission defect or vulnerability is confirmed.

## Safe next step

Obtain an approved read-only Production catalog export for the seven exact signatures and relevant RLS policies, then compare it with the migration declarations. Do not apply migrations or alter grants/policies as part of this audit.

## Validation

- Source files fetched from PR branch and blob SHAs recorded in run notes.
- CI reference: QIMA CI #2036 SUCCESS; PostgreSQL 16 and 17.6 jobs SUCCESS; CodeQL #1962 SUCCESS.
- No Production connection, data change, migration, secret, grant, or policy modification.
- No runtime tests executed by this documentation-only commit.

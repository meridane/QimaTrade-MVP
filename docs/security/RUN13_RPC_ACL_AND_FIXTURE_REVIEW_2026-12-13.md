# RUN13 — RPC ACL source review

Date: 2026-12-13 KST  
Repository: meridane/QimaTrade-MVP  
PR reference: #26  
Base snapshot: 61002cb21aaa738a7f018794ab84bff41a2c6eb2

## Evidence inspected

- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql` (blob `827ec2ff583534a7c22c3be748982740e7c8349f`)
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql` (blob `0e315a0a0444281c64b58a64318fe00422a21262`)
- `supabase/fixtures/qima_security_contract_tests.sql` (blob `4993e289e43451c20750ee6a1aea951554c9dc90`)

## Source-level result

The two additive migrations explicitly revoke privileges from PUBLIC and anon, then grant EXECUTE to authenticated, for seven signatures:

1. current_profile_actor_id()
2. dt_select_product_master(uuid, uuid, uuid)
3. execute_create_offer_v1(...)
4. dt_has_tenant_access(uuid)
5. dt_submit_answer(uuid, uuid, integer, uuid, text, text, uuid)
6. dt_publish_product_request(uuid, uuid)
7. is_message_participant(uuid, uuid, uuid)

The fixture is explicitly local/disposable and begins a transaction. It characterizes JWT subject precedence, malformed fallback short-circuiting, empty/missing claims, role attributes and synthetic tenant membership. Its comments state that changes are rolled back.

## Boundaries and unresolved questions

- Source proves the intended migration statements, not that the migrations ran in Production.
- A direct catalog snapshot is still required for effective proacl, owners, SECURITY DEFINER/search_path, schema USAGE/CREATE and policy state.
- The historical source audit at reviewed HEAD a1152a88 records failed read-only connections (28P01). This run did not retry credentials or query Production.
- The fixture is synthetic evidence only; it cannot confirm an exploitable Production vulnerability.

## Result

No Production vulnerability confirmed. No database, migration, secret, grant or policy was changed. Next: obtain an authorized read-only catalog export and compare it with these seven signatures.
# RUN11 — ACL source evidence versus Production state

Date: 2026-12-12 (KST)  
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source files inspected

- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql` (blob `827ec2ff583534a7c22c3be748982740e7c8349f`): revokes EXECUTE from `PUBLIC` and `anon`, then grants it to `authenticated`, for `current_profile_actor_id()`, `dt_select_product_master(uuid, uuid, uuid)`, and `execute_create_offer_v1(...)`.
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql` (blob `0e315a0a0444281c64b58a64318fe00422a21262`): applies the same intended role boundary to `dt_has_tenant_access(uuid)`, `dt_submit_answer(...)`, `dt_publish_product_request(uuid, uuid)`, and `is_message_participant(uuid, uuid, uuid)`.
- `supabase/fixtures/qima_security_contract_tests.sql` (blob `4993e289e43451c20750ee6a1aea951554c9dc90`): disposable fixture assertions for JWT claim handling and tenant isolation; transaction ends with ROLLBACK.

## Findings

1. The two migration files explicitly state they have **not** been applied to Supabase Production.
2. Their SQL expresses intended ACL state; source inspection cannot establish installed ACLs, function owners, SECURITY DEFINER settings, RLS policies, or migration history in Production.
3. Fixture assertions are synthetic and rollback. They are not evidence of a Production exploit or of the current Production catalog state.
4. No Production connection or live catalog query was performed in this run.

## Safe next verification

With approved read-only Production access, capture (without changing anything): function identity/signature, owner, prosecdef, proconfig, and effective EXECUTE privileges for the seven signatures; applicable RLS policy definitions and role scope; and migration-history presence for the two migration versions. Redact credentials and avoid selecting application rows.

## Result

- Confirmed: the branch contains the two ACL-hardening migrations and a disposable security fixture.
- Not confirmed: whether either migration is installed in Production or whether any live privilege is over-broad.
- No vulnerability is declared.
- No data, migration, secret, grant, policy, or Production setting was changed.

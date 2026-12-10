# RUN14 — CREATE_OFFER RPC privilege-boundary review

Date: 2026-12-10 (KST)
Repository: `meridane/QimaTrade-MVP`
Reference commit: `1c3495ba8bf3870105d98d45813d757159720ade`
Mission: SECURITY

## Scope inspected

- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql`
  - Blob: `fd834071a8291de548eec756b9b72d250e287d64`
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
  - Blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`
- `tests/sql/fixtures/create-offer-schema.sql`
  - Blob: `11713167df7dc314a818a784530520f21b892444`

## Observed defensive controls in source

The direct-RPC restriction migration revokes EXECUTE on the low-level `create_offer_v1` function from PUBLIC, anon and authenticated. It then resolves the supported `execute_create_offer_v1` wrapper and fails closed unless the wrapper exists, is SECURITY DEFINER, and is owned by a non-client role. It also rejects a wrapper owner that is a member of either client-facing role, grants that owner USAGE on schema public and EXECUTE on the low-level function, and grants authenticated EXECUTE on the supported wrapper.

The wrapper source checks `auth.uid()`, tenant membership, profile-to-actor correspondence, provider actor equality, finite positive quantity, finite non-negative price, allowed currency, active Product Master status, demand existence and a published CREATE_OFFER action. It serializes same-tenant/key calls with a transaction-scoped advisory lock and validates the complete effective request hash before replay.

## Limits and open verification

- This is source-level review only. It does not establish the effective ACLs or role memberships in any deployed database.
- The fixture creates synthetic roles and schema objects; passing fixture tests would not prove Production configuration.
- No RLS policy inventory or live catalog snapshot was available in this run.
- The `idempotency_keys` authoritative schema remains unresolved in the canonical register.
- No exploit or confirmed vulnerability is identified by this review.

## Next safe checks

1. On a read-only staging connection, inspect `pg_proc.proacl`, `pg_proc.proowner`, `pg_proc.prosecdef`, `pg_namespace.nspacl`, role membership paths, and relevant `pg_policies` rows for the CREATE_OFFER objects.
2. Compare effective privileges for anon/authenticated against the intended wrapper-only entry point.
3. Keep Production untouched; do not apply migrations, change grants/policies, or inspect/write business rows for this review.

## Validation and safety

- Static source inspection completed for the three files listed above.
- No database test was run in this documentation-only change.
- No Supabase Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was changed.
- No deployment, merge, force-push, or branch-protection change was performed.

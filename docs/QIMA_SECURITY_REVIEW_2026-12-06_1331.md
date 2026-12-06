# QIMA SECURITY review — 2026-12-06 13:31 KST

## Reference and scope

- Repository: `meridane/QimaTrade-MVP`
- PR #26: OPEN, DRAFT, not merged; mergeable=true at read time.
- PR branch HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Base HEAD: `0d35c13db81019867fe9929420b0a6916285fbf6`
- Reviewed the current branch migration `20261027090000_fix_create_offer_action_status_contract.sql`, disposable fixture `tests/sql/fixtures/create-offer-schema.sql`, and wrapper ACL migration `20261027100000_restrict_direct_create_offer_rpc.sql`.

## Confirmed in repository code

1. `execute_create_offer_v1` is SECURITY DEFINER with fixed `search_path = public`.
2. It requires `auth.uid()`, a matching `dt_memberships(tenant_id,user_id)` row, and provider actor equality with the authenticated profile.
3. It validates positive finite quantity, non-negative finite price, and an allowlisted currency.
4. It serializes a tenant/key attempt with `pg_advisory_xact_lock` before reading `idempotency_keys`; the lookup is tenant-scoped and uses `FOR UPDATE`.
5. A different request hash for an existing tenant/key is rejected as `IDEMPOTENCY_KEY_REUSE`.
6. The additive ACL migration revokes direct low-level RPC execution from PUBLIC/anon/authenticated and grants execution to the trusted wrapper owner after checking SECURITY DEFINER and role-membership conditions.

## Important evidence boundary

The disposable fixture defines:
- `profiles.auth_user_id UNIQUE`;
- `idempotency_keys UNIQUE (tenant_id,key)`;
- `product_masters` and `demands` without tenant columns;
- `action_definitions` without a uniqueness constraint on the published CREATE_OFFER key/version.

These are fixture constraints, not proof of the authoritative deployed schema. The fixture deliberately models a global product/demand catalogue and therefore cannot establish whether production ownership is global or tenant-scoped.

The wrapper checks Product Master and Demand existence by ID, not tenant ownership. This is an observed property of the wrapper; it is not a confirmed exposure because the business ownership model and downstream `create_offer_v1` contract have not been established.

## Risk classification

- Tenant/key idempotency in the wrapper: confirmed in source.
- Trusted wrapper-owner ACL intent: confirmed in migration source.
- Cross-tenant data exposure: not demonstrated.
- Production RLS/grants: not inspected and not inferred from fixtures.
- Duplicate published action definitions: hypothesis only; authoritative unique indexes still need inspection.

## Validation

- Exact PR HEAD QIMA CI #2036: SUCCESS.
- Exact PR HEAD CodeQL #1962: SUCCESS.
- PostgreSQL 16/17.6 integration jobs and ACL regression steps: SUCCESS.
- No new security test executed in this run; this is a source/fixture review only.

No Production data, migration, secret, grant, policy, deployment, PR branch, or protection rule was changed.

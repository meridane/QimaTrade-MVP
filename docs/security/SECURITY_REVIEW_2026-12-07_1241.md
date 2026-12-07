# QimaTrade SECURITY review — 2026-12-07 12:41 KST

## Reference

- Repository: `meridane/QimaTrade-MVP`
- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Reviewed migration: `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql`
- Reviewed wrapper migration: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- Reviewed tenant-scope contract: `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`

## Evidence from source

The direct low-level `public.create_offer_v1(...)` EXECUTE grant is revoked from `PUBLIC`, `anon`, and `authenticated`. The migration discovers the owner of `execute_create_offer_v1`, requires that wrapper to be SECURITY DEFINER, rejects client-facing owners and owners reachable through client-role membership, grants that owner schema USAGE and low-level function EXECUTE, and grants the supported wrapper to `authenticated`.

The wrapper pins `search_path` to `public`, checks `auth.uid()`, and verifies membership for the supplied tenant. Its visible Product Master and Demand existence checks are by ID (and Product Master active status), not explicitly by tenant. This alone is not proof of cross-tenant access: Product Master may be a shared catalogue, and the downstream function, foreign keys, triggers, or data model may enforce the intended Demand relationship.

The tenant-idempotency contract script statically verifies tenant+key advisory locking and lookup. The runtime fixture contains a same-key/two-tenant isolation characterization. These establish the intended idempotency partition, not authorization of every referenced business object.

## Risk classification

- Confirmed source fact: direct client EXECUTE on the low-level function is revoked by the reviewed migration.
- Confirmed source fact: wrapper membership is tenant-scoped.
- Open hypothesis: referenced Demand/Product Master tenant ownership may need an additional invariant. No exploit or production exposure is established.
- Deployment state: migration application on Supabase Production is not verified.

## Safe next steps

1. Inspect the authoritative `create_offer_v1` definition and Demand/Product Master ownership model.
2. Inspect FK constraints and triggers on `offers`, `demands`, and `product_masters`.
3. If staging becomes available, read effective grants/policies only; do not infer Production state from CI fixtures.
4. Add a disposable negative cross-tenant Demand test only after the expected ownership contract is established.

No database was contacted. No data, migration, secret, grant, policy, or production configuration was changed. No vulnerability is declared confirmed.

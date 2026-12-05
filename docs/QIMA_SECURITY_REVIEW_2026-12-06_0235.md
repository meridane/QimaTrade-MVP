# SECURITY review — 2026-12-06 02:35 KST

## Verified baseline
- PR #26 branch HEAD used for this work: `1cdbaf78c94dad528d6874a55efc51748cfe96f6`.
- PR #26 remains open and draft; no merge or PR-branch write was performed.
- Source migration inspected: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`.
- Existing contract check inspected: `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`.

## Confirmed source-level behavior
- `execute_create_offer_v1` checks `auth.uid()`, requires a tenant ID, and checks a matching `dt_memberships(tenant_id,user_id)` row before proceeding.
- Its idempotency advisory lock hashes the pair `tenant_id || ':' || idempotency_key`.
- Existing-row lookup, insert, and completion update are scoped by tenant plus key.
- Request hash covers the 16 business inputs; tenant and idempotency key remain outside that business-payload hash.
- The SQL contract script checks these properties and requires the disposable runtime characterization to exercise the same key in two tenants, independent results/replays, and changed-payload rejection.

## Important limitation
The inspected migration replaces the RPC function body; it does not define the authoritative table DDL or effective deployed grants/policies for `public.idempotency_keys`. GitHub code search for its CREATE TABLE definition and for `product_masters` returned no indexed matches. This is not proof that definitions do not exist elsewhere in repository history or Supabase.

The Decision Tree route's explicit multi-membership selection behavior is documented in the canonical register: when multiple memberships exist, it requires explicit tenant selection and returns HTTP 409 `TENANT_SELECTION_REQUIRED`; a client-supplied tenant ID does not arbitrarily select one. The earlier helper-level `limit(1)` observation must not be generalized into a confirmed route bypass.

## Risk classification
- Tenant/key scoping in the inspected CREATE_OFFER function: confirmed in source.
- Disposable cross-tenant same-key characterization: present as a test contract; not a production exploit proof.
- Product Masters ownership model / RLS: unresolved.
- Production grants and deployed policies: not inspected.
- Cross-tenant data exposure: not demonstrated.

## Safety and next step
No production data, migrations, secrets, grants, or policies changed. Next: obtain an authoritative non-production schema snapshot or migration defining `idempotency_keys` and `product_masters`, then compare effective RLS/grants separately from source intent.

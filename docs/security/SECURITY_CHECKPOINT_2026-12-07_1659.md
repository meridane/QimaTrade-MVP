# SECURITY checkpoint — 2026-12-07 16:59 KST

Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Evidence reviewed

- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql`
- `tests/sql/fixtures/create-offer-schema.sql`

The wrapper is `SECURITY DEFINER`, pins `search_path=public`, rejects unauthenticated calls, checks membership using both `p_tenant_id` and `auth.uid()`, and checks that the supplied provider actor matches the authenticated profile actor. The companion migration revokes direct execution of the low-level `create_offer_v1` from `PUBLIC`, `anon`, and `authenticated`, then grants it to the trusted wrapper owner after checking ownership and role membership.

## Ordering observation

In the wrapper, Product Master active-state and Demand existence checks occur before the idempotency lookup. Consequently, an exact replay can be rejected with `PRODUCT_MASTER_NOT_FOUND` if the original Product Master has since become inactive. This is an observable authorization/business-contract ordering, not evidence of an authorization bypass.

The fixture defines Product Masters and Demands without tenant columns. That fixture cannot prove whether production objects are global or tenant-owned. No cross-tenant vulnerability is confirmed.

## Risk and next evidence

- Confirmed: the source-level checks and ACL migration described above exist at the referenced PR HEAD.
- Hypothesis: the replay precondition may conflict with a desired immutable idempotency-replay contract.
- Not established: production tenant ownership semantics, live grants/policies, or any exploitable data exposure.

Next: obtain the authoritative non-production schema and product/demand sharing rules; do not infer them from this simplified fixture.

No database was connected. No data, grants, policies, secrets, or migrations were changed.
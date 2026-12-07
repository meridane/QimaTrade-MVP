# SECURITY review — 2026-12-07 10:28 KST

## Baseline
Reviewed PR #26 HEAD `1cdbaf78c94dad528d6874a55efc51748cfe96f6`, migration `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`). PR remains OPEN/DRAFT/not merged. This branch is based directly on that HEAD.

## Review observation requiring trace
The SECURITY DEFINER RPC checks membership for `p_tenant_id`, then checks:
- `product_masters` by `id` and `status = 'active'`;
- `demands` by `id` only.

Those two predicates do not visibly include `p_tenant_id`. This is **not a confirmed tenant-isolation defect**: Product Masters may intentionally be global, and downstream `create_offer_v1` may enforce demand ownership/visibility. The table definitions, tenant model, downstream function body, and RLS bypass implications must be inspected before drawing a conclusion.

## Safe next checks
1. Trace `create_offer_v1` and all constraints/triggers on `offers` and `demands`.
2. Determine whether `demands` has tenant ownership or a separate publication/visibility contract.
3. In a disposable PostgreSQL fixture, attempt a cross-tenant demand identifier using two synthetic tenants and assert no write occurs.
4. Inspect effective EXECUTE/table privileges and SECURITY DEFINER owners on the authorized QIMA staging project.

No live database was queried. No data, migration, grant, secret, policy, or Production configuration was changed. Synthetic tests alone must not be reported as proof of an exploitable Production vulnerability.

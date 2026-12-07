# SECURITY review — 2026-12-07 10:28 KST

## Verified baseline
PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2` (OPEN/DRAFT/not merged). Reviewed migration `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`, blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.

## Observation requiring trace
The SECURITY DEFINER RPC checks membership for `p_tenant_id`, then checks Product Master by `id/status='active'` and Demand by `id` only. Those predicates do not visibly include `p_tenant_id`.

This is **not a confirmed tenant-isolation defect**: Product Masters may be intentionally global, and downstream `create_offer_v1`, constraints, or a separate publication model may enforce Demand visibility. Inspect table ownership, function body, triggers, and the domain contract before concluding.

## Safe next checks
1. Trace `create_offer_v1` and constraints/triggers on `offers` and `demands`.
2. Establish whether Demand is tenant-owned, globally published, or access-controlled through another relation.
3. In the disposable `qima_test` fixture, use two synthetic tenants and verify that an unauthorized cross-tenant Demand cannot cause a write.
4. On authorized QIMA staging, inspect effective EXECUTE/table privileges and SECURITY DEFINER owners.

No live database was queried. No data, migration, grant, secret, policy, or Production configuration was changed. Synthetic tests alone do not prove a Production vulnerability.

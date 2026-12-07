# SECURITY checkpoint — 2026-12-07 14:10 KST

## Baseline
- PR #26 was re-read: OPEN, DRAFT, not merged, mergeable; head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`.
- Canonical register read from that head: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob `62402d582cf9f60b229b5214745d62507448fed7`.
- PR-head workflows: QIMA CI #2036 and CodeQL #1962 both completed SUCCESS. Vercel combined status SUCCESS.

## Evidence inspected
- Migration `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` defines the SECURITY DEFINER wrapper `execute_create_offer_v1` with fixed `search_path = public`.
- The wrapper checks authenticated user, non-null tenant, membership for (tenant_id, user_id), profile actor, provider actor equality, finite quantity/price and currency allowlist.
- Product Master lookup checks id + active status; Demand lookup checks id. Neither query includes an explicit tenant predicate.
- The test fixture `tests/sql/fixtures/create-offer-schema.sql` defines `product_masters` and `demands` without tenant_id. Its low-level `create_offer_v1` also performs ID/existence checks without tenant predicates, then inserts an offer referencing the global fixture entities.
- The fixture therefore models these two reference objects as global. It cannot prove that production demands/products are tenant-owned or that a cross-tenant authorization defect exists.

## Assessment
- Confirmed repository facts: wrapper membership check is tenant-scoped; Product Master and Demand checks are identifier/status checks; test fixture models both as global.
- Unconfirmed hypothesis: if production Demand is tenant-private and has no separate authorization/relationship guard, the wrapper may rely on a missing tenant boundary. The current fixture does not represent that model.
- No production vulnerability is confirmed. Synthetic schema observations are not production evidence.

## Safe next step
Obtain the authoritative production/staging DDL and approved product/demand sharing model. Then design a disposable cross-tenant negative test only if the model says either entity is tenant-private. Do not change grants, policies, data, migrations or production settings as part of this checkpoint.

## Validation
Documentation-only. File publication and branch comparison are the applicable checks; no SQL or application tests were run. No Supabase connection was attempted.

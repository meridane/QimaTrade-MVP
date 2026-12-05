# SECURITY boundary review — 2026-12-06

## Verified baseline
- PR #26 code/test baseline: `1c3495ba8bf3870105d98d45813d757159720ade`.
- The canonical function register at this ref has blob SHA `62402d582cf9f60b229b5214745d62507448fed7`.
- Its QA484 closeout records 435 passing Playwright tests, PostgreSQL 16 (48/48), PostgreSQL 17.6 (33/33), CodeQL #1961 SUCCESS, and QIMA CI #2035 SUCCESS.

## Findings retained for follow-up
- Decision Tree membership is keyed by (tenant_id, user_id), so multiple tenant memberships are structurally possible.
- The reviewed helper selects one membership with limit(1) and no explicit ordering.
- The reviewed Product Masters query filters by subcategory but does not add an explicit tenant_id predicate.
- The Decision Tree migration defines RLS for its dt_* tables. That migration evidence does not establish the currently applied Production policy state or Product Masters ownership model.

## Search and limitation
Repository code search for an authoritative `product_masters CREATE TABLE` definition and `idempotency_keys CREATE TABLE` definition returned no usable matches in the default-branch index. This is not proof that the definitions do not exist in another ref, generated schema, or connected Supabase project.

## Decision
Do not change authorization logic, grants, policies, migrations, or data until the authoritative non-Production DDL and intended catalog ownership (global vs tenant-scoped) are established. No cross-tenant exposure is confirmed by these observations.

## Validation
Documentation-only branch created from the verified PR code/test baseline. No tests were run; no Production resources were accessed or changed.

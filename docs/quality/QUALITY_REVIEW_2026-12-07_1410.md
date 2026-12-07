# QUALITY checkpoint — 2026-12-07 14:10 KST

## Baseline
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Canonical register blob: `62402d582cf9f60b229b5214745d62507448fed7`.
- QIMA CI #2036 and CodeQL #1962: SUCCESS on baseline.

## Schema evidence
In `tests/sql/fixtures/create-offer-schema.sql`:
- `idempotency_keys` declares `UNIQUE (tenant_id, key)`.
- `action_definitions` declares no uniqueness constraint or index in the fixture DDL for (action_key, version, status).
- The wrapper migration selects the published CREATE_OFFER v1 row with `LIMIT 1` and no ORDER BY.

## Interpretation
- Tenant/key idempotency uniqueness is explicit in the disposable fixture.
- The fixture does not prove uniqueness of the published action definition. Consequently, `LIMIT 1` could select an arbitrary matching row if multiple published rows exist in a database with the same unconstrained schema.
- This is a fixture/schema coverage gap, not proof that the authoritative Supabase schema lacks the necessary unique index. Other migrations, indexes or deployment constraints may supply it.

## Next step
Inspect the complete migration/index history and authoritative non-production catalog for a unique or partial unique index covering the published CREATE_OFFER definition. If absent, request a schema/business decision before proposing a constraint. Do not infer or add an index from this fixture alone.

## Validation
Documentation-only; no DDL changed and no database query executed. No refactor is justified by this evidence alone.

# RUN13 — CREATE_OFFER fixture schema provenance

Date: 2026-12-09 (KST)  
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Evidence

The disposable fixture `tests/sql/fixtures/create-offer-schema.sql` (blob `11713167df7dc314a818a784530520f21b892444`) defines `public.idempotency_keys` with columns `key`, `action_id`, `actor_id`, `request_hash`, `execution_id`, `status`, `result`, timestamps and `tenant_id`, plus `UNIQUE (tenant_id, key)`.

The PR tree contains 19 SQL migrations. The CREATE_OFFER contract migration consumes this relation but does not define its table DDL. No authoritative table-creation migration was found in that migration set.

## Quality assessment

The fixture is internally explicit, but its equivalence to the deployed schema is not established by repository evidence. This is a documentation/provenance limitation, not proof of schema drift. Do not refactor or change constraints until the authoritative baseline or staging catalog is available.

## Next step

Compare a read-only staging catalog snapshot (columns, nullability, constraints, indexes, defaults, ownership and grants) against the fixture. Record differences without applying changes.

## Validation

Documentation-only; no runtime tests, schema changes, migrations, data changes or refactors performed. CI #2036 remains the parent code validation reference.

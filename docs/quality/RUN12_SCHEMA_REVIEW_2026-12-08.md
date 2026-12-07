# Run 12 — CREATE_OFFER schema and test-fixture review

Date: 2026-12-08 (KST)  
Reference PR HEAD: `1c3495ba8bf3870105d98d45813d757159720ade`

## Confirmed in disposable fixture

`public.idempotency_keys` declares `UNIQUE (tenant_id, key)`. The runtime wrapper scopes its lookup to those two columns and takes an advisory transaction lock derived from tenant plus key before selecting the row `FOR UPDATE`.

The fixture inserts one published CREATE_OFFER v1 action definition. It does not prove the authoritative schema's uniqueness constraint for published action definitions.

The wrapper selects the published definition with `LIMIT 1`; absent an authoritative unique constraint or a deterministic ordering, multiple matching rows would make the chosen row unspecified. No evidence in this review establishes that such duplicates exist.

## Existing static/runtime controls

The CI already runs QA371–QA381 runner privilege contracts on PostgreSQL 16 and 17.6. Those controls focus on safe test-runner privileges, catalog visibility, memberships, and object ACL isolation. They are not a substitute for inspecting application table indexes/constraints or wrapper function ACLs.

## Next read-only schema inventory

On an explicitly authorized staging export (not Production), capture:
- `pg_constraint` and `pg_index` for `idempotency_keys` and `action_definitions`;
- unique/partial index predicates and key columns;
- function owner, `prosecdef`, `proconfig`, and effective ACL;
- applicable default privileges.

Do not infer live schema from the fixture. No SQL refactor or index migration is justified yet.

## Validation

- Fixture and migration source inspection: completed.
- Authoritative staging catalog comparison: blocked (no authorized export supplied).
- Schema changes: none.

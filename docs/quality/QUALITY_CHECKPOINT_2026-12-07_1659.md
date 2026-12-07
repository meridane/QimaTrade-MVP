# QUALITY checkpoint — 2026-12-07 16:59 KST

Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Schema review

The disposable fixture `tests/sql/fixtures/create-offer-schema.sql` declares:
- `idempotency_keys`: `UNIQUE (tenant_id, key)`;
- `action_definitions`: primary key on `id`, but no fixture-level unique constraint for one published `CREATE_OFFER` row per version.

The wrapper selects a published `CREATE_OFFER` version 1 row using `LIMIT 1` without `ORDER BY`.

This means the fixture alone does not guarantee deterministic selection if duplicate published definitions are inserted. It does not establish that the authoritative application schema permits duplicates: other migrations, indexes, or data constraints may supply that guarantee.

## Safe conclusion

- Confirmed: tenant/key idempotency uniqueness is explicit in the fixture.
- Confirmed: no matching action-definition uniqueness constraint is declared in this fixture excerpt.
- Not established: absence of a partial unique index or equivalent constraint in the complete authoritative schema.
- No refactor or SQL constraint change is justified yet.

Next: inspect the complete migration/catalog definition before changing the query or adding an index.
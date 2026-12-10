# RUN12 — CREATE_OFFER bootstrap preflight: deferred catalog characterization

Date: 2026-12-11 (KST)

## Scope

Read-only source review of `tests/sql/create-offer-bootstrap-preflight.sql` and
`tests/sql/run-create-offer-integration.sh` on
`fix/create-offer-status-contract`. No database was contacted and no SQL was
executed in this review.

## Verified source facts

- The preflight returns only `empty`, `wrong_database`, or `not_empty`.
- It checks database-local objects and selected cluster-wide objects whose
  catalog rows can be scoped to the current database.
- It intentionally does not use `pg_parameter_acl` as a database-local
  predicate because those ACLs are cluster-wide and have no database ownership
  key.
- Its comments explicitly leave extension configuration relations placed in
  `pg_catalog` or `information_schema` uncharacterized. Public extension
  configuration relations are covered by the public relation check; non-default
  application schemas are covered by the namespace check.
- The runner performs loopback/database-name validation before invoking psql,
  then performs a privilege inspection and this read-only preflight before
  fixture DDL/DML.

## Assessment

These are documented scope boundaries, not demonstrated defects. In particular,
a cluster-wide ACL must not be treated as residue belonging to one disposable
database. Likewise, the current source does not establish that an extension
configuration table can safely or legitimately be created in the system
schemas excluded by the preflight.

No confirmed security issue or false-acceptance case is claimed.

## Next targeted experiment

On disposable PostgreSQL 16 and 17 instances only:

1. Record the baseline result on a fresh `qima_test`.
2. Inspect `pg_parameter_acl` availability and semantics on each supported
   server version without changing cluster settings or ACLs.
3. Enumerate installed extension `extconfig` relations and their namespaces;
   do not read extension configuration row contents.
4. Determine whether a supported extension can place an `extconfig` relation
   in `pg_catalog` or `information_schema` under the CI role.
5. If a safe fixture is possible, create it only in the disposable instance,
   verify the preflight result, then destroy the instance. Otherwise record
   the case as unsupported rather than inventing a synthetic production risk.

## Validation and safety

- Source inspection: completed.
- PostgreSQL 16/17 runtime experiment: pending.
- TypeScript/build/Playwright: not applicable; no application code changed.
- No production database, data, migration, secret, grant, RLS policy, workflow,
  or branch-protection setting was accessed or modified.

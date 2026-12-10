# RUN11 — CREATE_OFFER bootstrap preflight catalog coverage review

Date: 2026-12-11 (KST)
Base: `fix/create-offer-status-contract` at the branch reference used to create this work branch.
Mission: TESTS
Scope: static review only; no database connection was made.

## Files reviewed

- `tests/sql/create-offer-bootstrap-preflight.sql` (blob `2cdad30a327a3fef1081b9cb9a614aa1be39de44`)
- `tests/sql/run-create-offer-integration.sh` (blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`)

## Confirmed source-level behavior

The preflight returns `wrong_database` before catalog checks when the connected database name differs from the supplied expected name. It then rejects non-default schemas (excluding PostgreSQL temporary and TOAST namespaces), application relations in `public`, non-extension functions/types/operators/opclasses/opfamilies/collations, publications, text-search dictionaries/configurations, conversions, large objects, foreign-data wrappers/servers, user mappings, subscriptions for the current database, logical replication slots for the current database, and database-local default ACLs.

The runner checks the URL's control characters and loopback/port/database allowlist before invoking psql. It reads runner role/database privileges and runs the catalog preflight before fixture DDL/DML. These are source observations, not a runtime proof.

## Explicitly documented boundary / open coverage

The SQL itself says `pg_parameter_acl` is shared cluster-wide and is not a database-local preflight predicate. It also documents that extension configuration relations placed in `pg_catalog` or `information_schema` are not characterized by the current extconfig comment. These are explicit scope boundaries, not confirmed bypasses: whether either object class should make a disposable database non-pristine requires a compatibility decision and a reproducible PostgreSQL 16/17 fixture.

The preflight also relies on catalog visibility of the runner role. The runner's current privilege gate admits a superuser or the owner of `qima_test` with CREATEROLE and sufficient role-membership administration. A runtime matrix should confirm the intended visibility and fail-closed behavior for both supported PostgreSQL versions.

## Validation

- Static source review: completed.
- PostgreSQL execution: not run in this cycle.
- CI: no new run was triggered by this documentation-only commit.
- Supabase staging/Production: not accessed.
- No schema, data, grants, policies, secrets, or migrations changed.

## Next non-blocking step

On a disposable PostgreSQL 16 and 17 matrix, add isolated fixtures for (1) database-local `pg_parameter_acl` applicability (if the server version exposes a database-scoped representation; otherwise record why it is inapplicable), and (2) extension configuration relations in non-public system schemas. First establish the expected pristine-database contract; do not change the preflight predicate until compatibility and ownership semantics are proven. Keep any fixture transaction isolated and clean up explicitly.

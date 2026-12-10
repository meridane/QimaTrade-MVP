# RUN13 — CREATE_OFFER preflight and runner static review

Date: 2026-12-11 03:49 KST  
Base: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Scope: read-only review of the PR #26 SQL bootstrap preflight and integration runner.

## Sources inspected

- `tests/sql/create-offer-bootstrap-preflight.sql` — blob `2cdad30a327a3fef1081b9cb9a614aa1be39de44`
- `tests/sql/run-create-offer-integration.sh` — blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`
- `tests/sql/function-execute-acl-regression.sql` — blob `b3d5721d9756b036d1a515d1788d017efad8f01e`

## Findings

1. The runner rejects control characters in the complete DATABASE_URL before invoking psql.
2. Its URL allowlist is limited to loopback, port 5432, and database qima_test. This is a string-level guard, not proof of the identity of the PostgreSQL server reached.
3. Before fixture DDL/DML, it performs a read-only privilege query and requires either superuser or database ownership plus CREATEROLE and sufficient role administration/SET ability for existing anon/authenticated roles.
4. The bootstrap preflight is a read-only CASE expression. It checks the database name, non-default schemas, public relations and numerous database-scoped catalog objects before any fixture is installed.
5. The preflight explicitly leaves cluster-wide pg_parameter_acl outside its database-local predicate. This is a documented scope choice, not evidence of a defect.
6. Extension configuration relations in public are rejected through the public relation predicate; non-default application schemas are rejected by the namespace predicate. Placements in pg_catalog/information_schema remain explicitly uncharacterized.
7. The ACL regression fixture creates seven synthetic functions, establishes PUBLIC and direct anon EXECUTE grants, applies the two ACL migrations twice, then checks effective and explicit grants, ownership, SECURITY mode and pinned search_path. It is a disposable-fixture contract test, not evidence of live staging/production ACL state.

## Test inventory and gaps

- Existing integration coverage already exercises two independent psql sessions contending on the same advisory lock, compares their results, and asserts one idempotency row, execution, offer and success event. Do not duplicate this functional race test.
- QA486 is a separate sequential lookup microbenchmark; it does not provide concurrent latency/throughput distributions.
- No PostgreSQL 16/17 runtime experiment was run in this cycle. The pg_parameter_acl and extconfig edge cases remain uncharacterized experimentally.
- No authoritative staging catalog was queried.

## Next safe experiment

On fresh, disposable PostgreSQL 16 and 17 databases only, characterize extension/configuration catalog behavior and verify that each intended residue case causes the expected preflight result. Keep test setup and teardown isolated; do not read extension configuration row contents or connect to Supabase Production. Change the preflight only after a reproducible failing or false-negative case is demonstrated.

## Validation and safety

This commit is documentation-only. Static source review completed; SQL execution, shell execution, PostgreSQL 16/17 runtime checks and GitHub Actions for this new commit are pending. No vulnerability is confirmed by this review. No database data, migration, secret, grant, RLS policy, deployment, PR #26 branch or protection rule was changed.

# RUN15 — CREATE_OFFER preflight scope decision

Date: 2026-12-11 (KST)
Reference: PR #26 head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Branch: `work/qima-tests-run12-20261211-0549`

## Scope inspected

Read directly from the PR head:

- `tests/sql/create-offer-bootstrap-preflight.sql` — blob `2cdad30a327a3fef1081b9cb9a614aa1be39de44`
- `tests/sql/run-create-offer-integration.sh` — blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`
- `tests/sql/function-execute-acl-regression.sql` — blob `b3d5721d`
- `tests/sql/create-offer-runtime.sql` — blob `05bede66e4850e50378f6b546bb3a03420d9993a`

## Evidence-based findings

1. The runner checks the full DATABASE_URL for control characters before invoking psql.
2. It then applies a strict URL pattern for PostgreSQL loopback hosts, port 5432 and database `qima_test`.
3. The first psql connection is a read-only role/database privilege inspection. Fixture DDL/DML follows only after that check succeeds.
4. The bootstrap preflight rejects non-default application schemas and application objects in `public`, and separately inspects database-scoped publications, foreign objects, subscriptions, logical replication slots, database role settings, default ACLs and large objects.
5. The SQL explicitly documents that `pg_parameter_acl` is cluster-scoped and excluded from the database-local predicate.
6. The SQL explicitly leaves extension configuration-table placements in `pg_catalog` and `information_schema` uncharacterized. Public extension configuration relations are already rejected by the earlier public-relation predicate.
7. The integration runner already has a true two-process same-tenant idempotency race. It observes one granted and one waiting advisory lock, then checks identical responses and a single persisted idempotency row, execution, offer and success event.

## Decision

No preflight SQL change is justified by static inspection alone. In particular, treating a cluster-wide catalog as database-local could make unrelated disposable databases fail for state they do not own. Likewise, broadening extension-table detection without a reproducible extension fixture risks false positives.

The next useful test is a disposable PostgreSQL 16/17 matrix with a known extension configuration relation in a non-default schema, recording only catalog identity/namespace and never configuration-row contents. A separate cluster-level characterization should establish whether `pg_parameter_acl` can be queried under the CI runner role and whether its rows can be attributed to the current database (the catalog design indicates they cannot).

## Validation and limitations

- Static source inspection: completed.
- PostgreSQL 16/17 runtime characterization: not run in this cycle.
- Existing CI evidence on PR head: QIMA CI and CodeQL both completed successfully; this is historical evidence for the PR head, not execution of the proposed experiment.
- No new runtime test is claimed.
- No Supabase Production data, migration, secret, grant, RLS policy or persistent configuration was accessed or changed.
- No application code or SQL was modified.
- This report does not establish a vulnerability or a defect in the current preflight.

## Next step

Implement the matrix only in an ephemeral PostgreSQL test harness after confirming the CI service image/extension availability. Keep the experiment read-only with respect to Production and avoid duplicating the existing concurrency regression.

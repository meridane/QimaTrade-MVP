# RUN14 — CREATE_OFFER bootstrap preflight catalog scope

Date: 2026-12-11 04:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Work branch: `work/qima-tests-run11-20261211-0449`

## Scope and evidence

This is a source-only review of the exact PR HEAD. No PostgreSQL instance was connected and no SQL was executed.

Files read from the PR HEAD:

- `tests/sql/create-offer-bootstrap-preflight.sql` — blob `2cdad30a327a3fef1081b9cb9a614aa1be39de44`.
- `tests/sql/run-create-offer-integration.sh` — blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`.
- `tests/sql/function-execute-acl-regression.sql` — blob `b3d5721d9756b036d1a515d1788d017efad8f01e`.

The canonical function register was also read from the PR branch (blob `62402d582cf9f60b229b5214745d62507448fed7)); its latest recorded validation is QA484.

## Findings confirmed in source

1. The runner rejects control characters in the complete `DATABASE_URL` before invoking `psql`.
2. The accepted URL is constrained to PostgreSQL on `localhost`, `127.0.0.1`, or `[::1]`, port `5432`, database `qima_test`.
3. Before fixture DDL/DML, the runner queries the connected role/database privilege state and runs the read-only bootstrap preflight. It fails closed on query errors, insufficient privileges, wrong database, non-empty catalog, or an unexpected preflight result.
4. The preflight checks non-default schemas, public relations and many database-local object classes. It also checks database-owned subscriptions, logical replication slots, database-specific role settings, default ACLs and large-object metadata.
5. The SQL comments explicitly leave two areas uncharacterized: cluster-wide `pg_parameter_acl`, and extension configuration relations placed in `pg_catalog` or `information_schema`. Public configuration relations and relations in non-default application schemas are already covered by earlier predicates.
6. The runner invokes the terminal-null-result characterization, numeric lexical characterization and two-session same-key concurrency scenario. These are disposable integration tests, not evidence about live Supabase data.

## Important scope correction

The path `tests/sql/benchmark-create-offer-idempotency-lookup.sql` returned HTTP 404 when requested at this PR HEAD. Therefore this run does not attribute QA486's benchmark to PR #26 and does not claim that a repeatable benchmark file exists in this branch. The two-session concurrency regression is present in the runner; it is a correctness test, not a latency/throughput benchmark.

## Next non-blocking experiment

On isolated disposable PostgreSQL 16 and 17 instances only:

- Record baseline preflight result on a newly created empty `qima_test`.
- Characterize `pg_parameter_acl` without changing cluster privileges; document why its cluster scope prevents a database-local predicate.
- Inspect `pg_extension.extconfig` metadata only (not configuration row contents) and establish whether supported PostgreSQL versions permit relevant placements in the excluded schemas.
- Keep the existing preflight unchanged unless a reproducible false-acceptance or false-rejection is demonstrated.

No Production connection, data, migration, secret, grant, RLS policy, or persistent database setting was accessed or changed.

## Validation status

- Source retrieval: successful for all three files above.
- Static review: completed.
- SQL execution: not run.
- PostgreSQL 16/17 experiment: pending.
- Application tests and CI for this documentation-only commit: pending GitHub Actions publication.
- Security conclusion: no vulnerability confirmed; this review establishes source-level behavior and remaining characterization gaps only.

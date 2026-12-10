# QIMA TESTS — QA371–QA381 inventory correction

Date: 2026-12-11
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Canonical register blob: `62402d582cf9f60b229b5214745d62507448fed7`

## Purpose

This note corrects the recent RUN11–RUN15 follow-up descriptions. Those reports treated the PostgreSQL preflight boundaries as still awaiting implementation/characterization. The PR HEAD already contains the corresponding static and runtime suites, workflow wiring, appendices, and historical CI evidence. Repeating those experiments as new coverage would duplicate existing work.

## Verified source inventory on the PR HEAD

| Area | Existing source | Workflow wiring |
|---|---|---|
| QA370 database-local role settings/default ACL | `test-create-offer-database-settings-acl-preflight.sh` and `test-create-offer-database-settings-acl-runtime.sh` | Static Verify once; runtime on PostgreSQL 16 and 17.6 |
| QA371 cluster-wide parameter ACL and extension config | `test-create-offer-parameter-acl-extension-config-preflight.sh`, `test-create-offer-extension-config-runtime.sh` | Static Verify once; runtime on PostgreSQL 16 and 17.6 |
| QA372 non-superuser catalogue visibility | `test-create-offer-preflight-privilege-visibility.sh` and `test-create-offer-preflight-privilege-visibility-runtime.sh` | Static Verify once; runtime on PostgreSQL 16 and 17.6 |
| QA373 full runner write privileges | `test-create-offer-runner-privilege-contract.sh` and `test-create-offer-runner-privilege-runtime.sh` | Static Verify; runtime on PostgreSQL 16 and 17.6 |
| QA374–QA381 role-membership and CREATEROLE boundaries | Runtime assertions in the runner-privilege suite and canonical register | Historical PostgreSQL 16/17.6 CI evidence |

The workflow file `.github/workflows/ci.yml` explicitly invokes the QA371, QA372, and QA373 runtime scripts once for PostgreSQL 16 and once for PostgreSQL 17.6. The QA371 static contract verifies that cluster-wide `pg_parameter_acl` is not incorrectly treated as database-local residue and that extension-config metadata is handled without evaluating `extcondition` dynamically.

## Existing validation evidence

The canonical register records, among others:

- QA371: CI #1336 and #1337 passed; PostgreSQL 16 and 17.6 extension-config characterization passed.
- QA372/QA369: CI #1346 and #1347 passed; non-superuser visibility and slot characterization passed on both versions.
- QA373: CI #1356 and #1357 passed; full non-superuser runner characterization passed on both versions.
- QA374: CI #1361 passed; ADMIN OPTION-only membership path passed on both versions.
- QA375–QA380: final runtime evidence is recorded in the canonical register.
- QA381: CI #1386 passed; all four `createrole_self_grant` settings, effective membership, isolated SELECT/SET ROLE probes, and cleanup passed on PostgreSQL 16 and 17.6.

These are historical CI results for the commits named in the register. They are not new executions on the current PR HEAD and do not establish the state of any live Supabase project.

## Additional static observations

- The preflight reads `pg_user_mappings`, joins `pg_depend` via `umid`, and does not select credential-bearing `umoptions`.
- The non-superuser runtime explicitly checks that direct reads of `pg_user_mapping` and `pg_subscription.subconninfo` are denied, while safe identity/ownership metadata remains visible.
- The full runner has a separate privilege preflight before fixture DDL/DML. Its positive candidate is a non-superuser database owner with CREATEROLE and suitable SET/ADMIN capability for both existing client roles.
- The QA371 extension runtime uses a disposable Docker PostgreSQL container, a bounded host-side `SELECT 1` readiness probe, failure diagnostics before container removal, and an EXIT cleanup trap.
- The main integration runner restricts its URL to loopback `qima_test`, checks role capabilities and catalogue cleanliness before fixture DDL/DML, and contains independent-session concurrency assertions for identical and mismatched requests.

## Current evidence boundary and blocker

At this run, the connected Supabase project inventory contains a project named `QIMA` with status `INACTIVE`. No database query, reactivation, or write was attempted. Other active projects in the account are not substitutes for QIMA and were not queried.

Therefore the authoritative live schema/ACL contract for `public.idempotency_keys` remains unavailable. Disposable PostgreSQL fixtures and historical CI cannot be represented as evidence of the live QIMA schema. Do not reactivate the project or change access without explicit authorization.

## Corrected next priorities

1. Keep QA370–QA381 closed as existing disposable-runtime characterizations; do not duplicate them.
2. When QIMA staging is available and authorized, perform a strictly read-only catalogue comparison for `public.idempotency_keys` and the seven RPC EXECUTE ACLs. Do not reactivate an inactive project autonomously.
3. PERFORMANCE: use the already-existing independent-session scenarios as workload drivers only after a reproducible benchmark harness and isolated PostgreSQL environment are available; do not claim latency or throughput from correctness tests.
4. QUALITY: continue source review against the exact PR HEAD; make no refactor without demonstrated usage/impact.

## Run result

- This is a documentation-only inventory correction.
- No PostgreSQL or Supabase runtime test was executed in this run.
- No application, SQL, migration, grant, secret, policy, Production data, or persistent configuration was changed.
- No PR branch was modified, no PR was merged, and no deployment or protection-rule change occurred.

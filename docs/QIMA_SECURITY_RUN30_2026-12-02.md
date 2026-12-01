# QIMA SECURITY — Run 30 (2026-12-02)

## Scope

Extend the isolated Decision Tree RLS fixture from its previous PostgreSQL 17.6-only execution to both supported CI PostgreSQL versions, without changing the session deletion contract or applying anything to Supabase Production.

- Branch: `work/qima-security-error-boundary-20261127-0441`
- Prior verified branch HEAD: `66784543acb9016043fd418f8582e65e12f0d48f`
- Current code/workflow HEAD: `23aedbfb841a172a0692067f63abb8982932e647`
- PR #26 remains at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Evidence closed from QIMA CI #2457

QIMA CI [#2457](https://github.com/meridane/QimaTrade-MVP/actions/runs/46700121109) completed SUCCESS on the prior SECURITY HEAD:

- Verify/browser job: SUCCESS.
- PostgreSQL 16 CREATE_OFFER integration: SUCCESS.
- PostgreSQL 17.6 CREATE_OFFER compatibility: SUCCESS.
- Isolated Decision Tree RLS fixture: SUCCESS on the Compose image previously pinned to PostgreSQL 17.6.
- CodeQL [#2379](https://github.com/meridane/QimaTrade-MVP/actions/runs/46700121151): SUCCESS.

The Verify log contains passing assertions that the session policy rejects:
- a `current_node_id` from another version in the same tenant on UPDATE, for both synthetic users;
- a `current_node_id` from another version in the same tenant on INSERT, for both synthetic users.

The same log contains explicit CHARACTERIZATION notices for both tenants: deleting an owned `dt_sessions` row cascades to its observation and transition history even though direct authenticated DML on `dt_observations` and `dt_transitions` has been revoked in the fixture.

This is a demonstrated behavior in the disposable PostgreSQL 17.6 fixture. It is not evidence that Production has the same effective grants or configuration, and it is not classified as a confirmed Production vulnerability.

## Application-path review

Reviewed the Decision Tree server helper, session-tree helper, session/answer/select-product/products API routes, and the two Decision Tree pages.

- The server helper directly inserts and selects `dt_sessions`.
- Answer writes use `dt_submit_answer`.
- Product selection uses `dt_select_product_master`.
- No direct `dt_sessions` DELETE call was found in the inspected application paths.

This review is scoped to the listed Decision Tree paths; it is not a claim that every repository file or external client has been exhaustively searched.

## CI portability change

The isolated Compose fixture now supports an explicit PostgreSQL image while retaining PostgreSQL 17.6 as the local default.

- `docker-compose.qima-security.yml`: image interpolation uses `QIMA_SECURITY_POSTGRES_IMAGE`.
- `scripts/test-qima-security-fixture.sh`: accepts only `postgres:16` or `postgres:17.6`, exports the selected image to Compose, and rejects other values before starting containers.
- `.github/workflows/ci.yml`: the existing blocking fixture step runs the complete disposable security fixture once on PostgreSQL 16 and once on PostgreSQL 17.6. The step id remains `qima_security_fixture`, so the existing CI summary continues to enforce the combined result.

Commits:
- `dabdee01c0d838ef52296a76e765da7c693d46cb` — Compose image override.
- `069a4d3c39fab6c3b769c25bdcb98f3248642f40` — runner allowlist and export.
- `23aedbfb841a172a0692067f63abb8982932e647` — dual-version workflow invocation.

## Validation status for the new HEAD

- CodeQL [#2384](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706092410): SUCCESS.
- QIMA CI [#2462](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706092590): PENDING at this closeout; no jobs had been published while an earlier run remained active.
- Earlier run #2460 was still IN PROGRESS on the Compose-only intermediate commit; run #2461 was cancelled after a newer commit arrived.
- Vercel Preview reports the provider build-rate-limit failure. This is an external preview quota status, not a demonstrated source/build failure.

No PostgreSQL 16/17.6 dual-fixture success is claimed until QIMA CI #2462 completes.

## Separate product decision — direct session deletion

The fixture confirms that direct deletion of an owned session can remove its observations and transitions through FK cascades despite direct history-table DML revokes. The application paths inspected above do not expose a direct session-delete operation.

Whether authenticated users should be able to delete their own sessions, and whether Decision Tree history must be retained, remains a product/data-retention decision. No grant or policy change was made to resolve it. The existing direct status-update behavior also remains unchanged pending the RPC-only session-state decision.

## Safety

- The new migration `20261202003800_enforce_dt_session_tree_reference_consistency.sql` remains branch-local.
- No Supabase Production data, schema, migration, secret, grant, or RLS policy was changed or applied.
- No Production deployment, PR merge, force-push, or branch-protection change.
- PR #26 remains unchanged at `61002cb2`.

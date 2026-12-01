# QIMA SECURITY — Run 30 (2026-12-02)

## Scope

Extend the isolated Decision Tree RLS fixture from its previous PostgreSQL 17.6-only execution to both supported CI PostgreSQL versions, without changing the session deletion contract or applying anything to Supabase Production.

- Branch: `work/qima-security-error-boundary-20261127-0441`
- Prior verified branch HEAD: `66784543acb9016043fd418f8582e65e12f0d48f`
- Current code HEAD: `533492b13405e055b38d55f497634317eaddcd29`
- PR #26 remains at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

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

The disposable Compose fixture accepts an explicit PostgreSQL image while retaining PostgreSQL 17.6 as the default.

- `docker-compose.qima-security.yml`: image interpolation uses `QIMA_SECURITY_POSTGRES_IMAGE`.
- `scripts/test-qima-security-fixture.sh`: accepts only `postgres:16` or `postgres:17.6`, exports the selected image to Compose, and rejects other values before starting containers.
- By default, the runner invokes itself once on PostgreSQL 16 and once on PostgreSQL 17.6. Each invocation gets its own Compose project and cleanup lifecycle. Setting `QIMA_SECURITY_POSTGRES_IMAGE` explicitly runs only that selected version.
- The shared `.github/workflows/ci.yml` file was restored byte-for-byte to the PR #26 baseline after the branch comparison identified that PERFORMANCE also changes this shared workflow file. The dual-version behavior now lives entirely in the SECURITY-owned runner, avoiding a cross-mission file overlap.

Commits:
- `dabdee01c0d838ef52296a76e765da7c693d46cb` — Compose image override.
- `069a4d3c39fab6c3b769c25bdcb98f3248642f40` — runner image allowlist and export.
- `23aedbfb841a172a0692067f63abb8982932e647` — temporary workflow-step experiment, superseded below.
- `6c0408d9157edc0d78940567cf352e62bb06c0f4` — restore shared workflow file to its PR #26 baseline (blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`).
- `533492b13405e055b38d55f497634317eaddcd29` — runner self-invokes the fixture on PostgreSQL 16 and 17.6 by default.

The temporary workflow change in `23aedbfb` is not part of the final branch diff.

## Validation status

- CodeQL [#2384](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706092410) completed SUCCESS for the intermediate code/workflow commit.
- QIMA CI [#2462](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706092590) and #2465 were cancelled after newer SECURITY commits arrived; neither validates the final runner self-matrix.
- Earlier QIMA CI #2460 remains IN PROGRESS on the Compose-only intermediate commit.
- Final runner self-matrix commit `533492b1`: QIMA CI [#2466](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706943901) is PENDING with no jobs published yet; CodeQL [#2388](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706943711) is IN PROGRESS. No dual-version fixture success is claimed yet.
- Vercel Preview has reported the provider build-rate-limit failure on recent SECURITY commits. This is an external preview quota status, not a demonstrated source/build failure.

## Separate product decision — direct session deletion

The fixture confirms that direct deletion of an owned session can remove its observations and transitions through FK cascades despite direct history-table DML revokes. The application paths inspected above do not expose a direct session-delete operation.

Whether authenticated users should be able to delete their own sessions, and whether Decision Tree history must be retained, remains a product/data-retention decision. No grant or policy change was made to resolve it. The existing direct status-update behavior also remains unchanged pending the RPC-only session-state decision.

## Safety

- The new migration `20261202003800_enforce_dt_session_tree_reference_consistency.sql` remains branch-local.
- No Supabase Production data, schema, migration, secret, grant, or RLS policy was changed or applied.
- No Production deployment, PR merge, force-push, or branch-protection change.
- PR #26 remains unchanged at `61002cb2`.

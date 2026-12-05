# QIMA TESTS — Run 25 (2026-12-03)

## Scope

Clarify the exact boundary of the existing Decision Tree session-write source regression after the SECURITY mission's latest SQL/RLS characterization. No duplicate test was added and no runtime behavior changed.

- Repository: `meridane/QimaTrade-MVP`
- TESTS branch: `work/qima-tests-publish-runtime-20261127-0441`
- PR #28: OPEN / DRAFT / not merged.
- Current TESTS HEAD before this documentation commit: `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`.
- PR #26 source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Initial PR and canonical-register read

PR #26 remains OPEN / DRAFT / not merged / mergeable=true at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits ahead / 0 behind main, 312 changed files. Its last five commits are `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, and `8108adac`.

The canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` was read at blob `62402d582cf9f60b229b5214745d62507448fed7`: 15,930 lines / 2,979,982 characters; last historical verification 2026-11-24. No canonical-register content was changed.

## Existing TESTS coverage

`tests/e2e/decision-tree-session-write-boundary.spec.ts` is a static source-contract test. It verifies that application entry points use the centralized helpers/RPCs and do not directly issue `.from("dt_sessions")` writes outside the intended server helper boundary. It also checks both single- and double-quoted table-name scanner behavior.

This test does **not** prove that a caller cannot invoke PostgREST table DML directly. That is a database grant/RLS question, tested separately by SECURITY SQL fixtures.

## SECURITY cross-reference — session write semantics

The SECURITY mission's [Run55 characterization](https://github.com/meridane/QimaTrade-MVP/blob/work/qima-security-error-boundary-20261127-0441/docs/QIMA_SECURITY_RUN55_2026-12-03.md) documents the source-level grants and disposable-fixture behavior:

- The original Decision Tree access migration grants authenticated INSERT/UPDATE/DELETE on `dt_sessions`.
- The current `dt_sessions_all` policy binds a row to the caller's tenant membership and `user_id = auth.uid()`, and checks tree/version/node coherence.
- The disposable fixture characterizes that a session owner can directly update `status` to `completed` and increment `revision` under the modeled default grants.
- Direct DML on observations/transitions is separately revoked; the fixture temporarily widens those grants only to characterize their RLS policies, then restores the revokes before the session-delete cascade test.
- Deleting an owner-scoped session cascades to its observation/transition history in the disposable fixture.

These are synthetic/source characterizations. They do not establish live Supabase Production grants or a Production vulnerability.

## Test ownership and non-duplication

No new TESTS case was added because:
1. The current source-level scanner already covers the application boundary it claims to cover.
2. The SECURITY fixture owns the PostgreSQL ACL/RLS characterization.
3. The remaining decision is whether direct owner session state changes and deletion are intended, and whether history is retained after session deletion.

Adding a test that assumes RPC-only state transitions or immutable history before that contract is decided would encode an unapproved product rule.

## Existing validation

The latest complete TESTS code/test validation remains [QIMA CI #2463](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706144756): SUCCESS, 482/482 Playwright, TypeScript, npm audit, build, PostgreSQL 16 and 17.6 SUCCESS; CodeQL #2385 SUCCESS. The current TESTS branch HEAD is documentation-only relative to that code/test snapshot; Vercel Preview is SUCCESS.

No new CI run is claimed for this documentation-only addition.

## Next step

After the product owner chooses the session state-transition and history-retention contract, add only the corresponding SQL regression to the responsible isolated mission branch. Until then, keep source-level app checks separate from database authorization claims.

## Safety

No application code, SQL migration, Supabase Production data/schema, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.

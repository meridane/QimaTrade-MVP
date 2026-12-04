# QIMA SECURITY — Run57 (2026-12-03)

## Scope

Cross-mission consistency review of Decision Tree session-write semantics. This is a source/fixture review and a documentation-only checkpoint; no authorization, migration, grant, policy, or runtime behavior was changed.

- Repository: `meridane/QimaTrade-MVP`
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`
- Source PR #26 branch: `fix/create-offer-status-contract`
- Branch comparison: SECURITY is 435 commits ahead of PR #26 and 0 behind; merge-base is PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Canonical register on PR #26: blob `62402d582cf9f60b229b5214745d62507448fed7`, 15,930 lines / 2,979,982 characters. No canonical-register edit was made.

## Cross-mission evidence

The TESTS mission's `docs/QIMA_TESTS_RUN25_2026-12-03.md` documents the boundary of `tests/e2e/decision-tree-session-write-boundary.spec.ts`: it checks application source usage and does not prove that PostgREST direct table DML is unavailable.

The SECURITY source/fixture review separately characterizes:

- The initial access migration grants authenticated INSERT/UPDATE/DELETE on `public.dt_sessions`.
- The modeled `dt_sessions_all` policy scopes rows to the caller's tenant membership and `user_id = auth.uid()`, with tree/version/node coherence.
- In the disposable PostgreSQL fixture, an owner can directly update session status/revision under the modeled grants.
- Direct DML on observations/transitions is separately revoked; the fixture temporarily adjusts grants for policy characterization and rolls back.
- Deleting an owner-scoped session cascades to observation/transition history in the disposable fixture.

The current `dt_select_product_master` path adds a session-row lock and a membership `FOR KEY SHARE` lock before selection. That protects this RPC's membership-revocation race; it does not by itself define whether all session status changes/deletes must use that RPC or another server-side transition boundary.

## Security interpretation

This is a **contract decision**, not a confirmed vulnerability:

1. If direct owner status/revision updates are intended, document the allowed state transitions and fields explicitly.
2. If status changes must be RPC-only, the product owner must approve that contract before any grant/RLS change is proposed.
3. If observation/transition history must survive session deletion, retention/archival behavior needs an explicit product and data-retention decision.

Until those decisions are approved, preserve current branch-local characterization and do not change grants, policies, migrations, or production data.

## Validation and limitations

- Existing SECURITY CI #2520 on validated code/test parent `b2059176`: SUCCESS; PostgreSQL 16 and 17.6 ACL fixture PASS (eight functions, seven SECURITY DEFINER membership checks); CodeQL #2441 SUCCESS.
- SECURITY Run56 records that its then-current documentation HEAD had no workflow run returned. No new CI result is inferred for this new documentation checkpoint.
- All behavioral observations above are from source review and disposable fixtures. They do not establish live Supabase Production grants, a production data exposure, or an exploitable vulnerability.
- No new test was added because the source boundary test and SECURITY SQL/RLS fixture already have distinct ownership; duplicating them would not resolve the product decision.
- No Supabase Production data/schema, migration, grant, role, membership, secret, RLS policy, or persistent configuration was read or changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.

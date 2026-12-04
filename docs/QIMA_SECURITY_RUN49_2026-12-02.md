# QimaTrade SECURITY — Run49 (2026-12-02)

## Starting state and PR #26

- PR #26 was re-read from GitHub: OPEN / DRAFT / not merged / mergeable=true; branch `fix/create-offer-status-contract`, base `main`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits ahead / 0 behind, 312 changed files.
- The five newest PR #26 commits were fetched from the branch's commit collection:
  - `61002cb2` — close QIMA CI #2035 and CodeQL #1961 in the canonical register.
  - `1c3495ba` — close QA484 CI #2033.
  - `ee95eb88` — record QA484 Verify/CodeQL results.
  - `eddb7d46` — record QA484 malformed FAILED route coverage.
  - `8108adac` — add malformed FAILED CREATE_OFFER route regression.
- Current PR #26 checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was re-read at PR #26 HEAD. Its blob is `62402d582cf9f60b229b5214745d62507448fed7`, 15,930 lines / 2,979,982 characters. Its latest historical section remains QA484 (27 November); this run uses a companion journal and does not rewrite the canonical file.

## SECURITY validation closeout

- SECURITY PR #27 HEAD at start: `d8bf91e634c44d45c5ccbdf3cd2e5ee34b26888f`, branch `work/qima-security-error-boundary-20261127-0441`, OPEN / DRAFT.
- QIMA CI #2514 (run `46895116454`) completed SUCCESS. Verify job `143514072634` completed SUCCESS and reported 487/487 Playwright tests passed. TypeScript, npm audit, Next.js build, Chromium/browser checks and the isolated QIMA security-contract fixture passed.
- The security runner explicitly executes its disposable PostgreSQL fixture once with `postgres:16` and once with `postgres:17.6`. Both fixture executions emitted the expected notices for:
  - `dt_lock_tenant_membership` caller identity and membership lock.
  - `dt_submit_answer` and `dt_has_tenant_access` SECURITY DEFINER owner-membership assertions.
  - `dt_select_product_master` ownership/validation behavior.
  - INT_MAX replay ordering and SQLSTATE 22003 no-write behavior.
  - membership-revocation and membership-delete locking races.
  - the two-tenant RLS/session-write characterization below.
- CodeQL #2435 completed SUCCESS. Vercel Preview for the then-current SECURITY HEAD was SUCCESS.
- The two prepared-transaction failure-injection jobs concluded FAILURE by design; their independent assertions completed SUCCESS. The intentionally skipped cleanup harness was also checked by a successful assertion job. Overall QIMA CI #2514 is SUCCESS.

## New Run49 finding — session deletion can cascade through protected history

### Repository-source path

The following branch migrations combine to define the behavior:

1. `20260829102000_grant_authenticated_v1_decision_tree_access.sql` grants authenticated INSERT/UPDATE/DELETE on `public.dt_sessions` (as well as historical tables).
2. `20260901090000_security_gate_dt_v1.sql` revokes authenticated INSERT/UPDATE/DELETE on `dt_observations` and `dt_transitions`, making direct runtime-history DML unavailable.
3. `20261202003800_enforce_dt_session_tree_reference_consistency.sql` defines `dt_sessions_all` as a `FOR ALL TO authenticated` policy. Its USING predicate permits the tenant member who owns the row (`dt_has_tenant_access(tenant_id)` and `user_id = auth.uid()`); the WITH CHECK predicate additionally validates tenant/tree-version/current-node consistency.
4. `20260829090000_create_decision_tree_v1.sql` defines `dt_observations.session_id` and `dt_transitions.session_id` foreign keys with `ON DELETE CASCADE`; `dt_transitions.observation_id` also cascades.

### Disposable fixture evidence

The existing `supabase/fixtures/qima_dt_tenant_rls_visibility.sql` exercises this exact path after restoring the migration's direct DML revokes on observations and transitions:

- As authenticated synthetic tenant A owner, DELETE of the owner's own `dt_sessions` row affects one row.
- After RESET ROLE, the fixture confirms the corresponding observation and transition rows are absent.
- The same sequence is repeated for synthetic tenant B.
- Both PostgreSQL 16 and 17.6 runs emitted the expected `CHARACTERIZATION` notices in QIMA CI #2514.
- The outer fixture transaction rolls back. No persistent database state is retained.

The same fixture also characterizes that an authenticated owner can directly UPDATE their own session revision/status. This is separate from the membership-revocation RPC tests.

### Classification and decision gate

- **Confirmed in repository source and disposable PostgreSQL fixture:** an authenticated owner can delete their own session, and the session foreign-key cascades remove associated observation/transition history even after direct child-table DML is revoked.
- **Not confirmed in Supabase Production:** this is not proof that the live catalog has these exact grants, policies, migrations or data. No live catalog query was made in this run and no Production vulnerability is declared.
- The source-level behavior creates a contract question: should deleting a user's session also permanently remove its runtime observation/transition history, or should history be retained independently?
- A business/product decision is required before changing the session DELETE grant/policy, introducing soft deletion, or changing FK behavior. No grant, policy, FK, migration or data was modified in this run.

## Other mission state

- TESTS PR #28: branch `work/qima-tests-publish-runtime-20261127-0441`, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`; last documented full validation is 482/482 Playwright. The `ActionContext.idempotencyKey` retention/persistence contract remains a business decision blocker. The existing CREATE_OFFER route suite already covers generated/explicit keys and lost-response replay; no duplicate test was added.
- QUALITY PR #30: branch `work/qima-quality-review-20261127-0441`, HEAD `5ac595410d43f3045779f1abea72d1810c53fa67`; last documented full validation is 457/457 Playwright. NVDA, VoiceOver and TalkBack remain manual-device validation blockers.
- PERFORMANCE PR #31: branch `work/qima-performance-baseline-20261127-0441`, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`; last documented full validation is 441/441 Playwright. Real HTTP/PostgREST profiling remains blocked on an authorized non-production staging environment.
- No files were changed on TESTS, QUALITY or PERFORMANCE in this run.

## Next steps

1. Obtain a product decision on whether session deletion is allowed to erase observation/transition history. If retention is required, prepare a separate branch-local proposal and synthetic regression; do not change Production.
2. If deletion remains allowed, document the explicit retention semantics and confirm the UI/API exposes the destructive action intentionally.
3. Continue the read-only source inventory of SECURITY DEFINER functions and owners; keep live effective ACL verification blocked until authorized read-only catalog access is available.
4. Keep SQLSTATE 22003 mapping unchanged until the Decision Tree HTTP error contract is reviewed.
5. Keep TESTS blocked on the idempotency-key retention decision; QUALITY on real screen-reader devices; PERFORMANCE on authorized staging.

## Safety

- No Supabase Production data, schema, migration, secret, grant, RLS policy, FK, or persistent configuration was changed.
- No Production SQL query was executed.
- No Production deployment, PR merge, force-push, rebase, cherry-pick, cross-mission integration, or branch-protection change was performed.

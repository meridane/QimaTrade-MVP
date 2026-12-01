# QIMA SECURITY — Run 27 (2026-12-01)

## Scope

Continue the defensive review on the isolated SECURITY branch. All SQL validation in this run is limited to disposable PostgreSQL fixtures. No Supabase Production database, schema, migration, data, secret, grant, or persistent RLS policy was accessed or changed.

## Starting repository state

- PR #26: OPEN / DRAFT / not merged / mergeable.
- PR #26 branch: `fix/create-offer-status-contract`.
- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- PR #26 base HEAD: `0d35c13db81019867fe9929420b0a6916285fbf6`.
- PR #26: 2,570 commits ahead of `main`, 0 behind; 312 changed files.
- PR #26 QIMA CI #2036 and CodeQL #1962: SUCCESS; Vercel Preview: SUCCESS.
- The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from Git blob `62402d582cf9f60b229b5214745d62507448fed7` (2,979,982 characters / 15,930 lines). Its latest historical section remains QA484, 2026-11-27. The canonical register was not modified.
- The last PR #26 commits were verified: `61002cb2` (QA484 CI/CodeQL closeout), `1c3495ba` (QA484 canonical closeout), `ee95eb88` (Verify/CodeQL results), `eddb7d46` (QA484 coverage note), and `8108adac` (malformed FAILED route regression).

## Previous additive migration validation

The final additive Decision Tree membership migration is:

`supabase/migrations/20261201170000_revalidate_dt_submit_answer_membership.sql`

The already-released `20260901090000_security_gate_dt_v1.sql` remains unchanged.

QIMA CI [#46602273613](https://github.com/meridane/QimaTrade-MVP/actions/runs/46602273613) on code/test commit `e1953f4cb510098aab7d083051898567a04ca09c` completed SUCCESS:

- Verify: 476 Playwright tests passed.
- TypeScript, npm audit, Next.js build, Chromium and the isolated QIMA security fixture: SUCCESS.
- The fixture log records both concurrency phases: revocation while `dt_submit_answer` waits for the session is rejected without writes; a successful answer retains `FOR KEY SHARE` until commit; a later answer after revocation is denied without changing persisted state.
- PostgreSQL 16 and PostgreSQL 17.6 CREATE_OFFER integration jobs: SUCCESS.
- CodeQL [#46602273686](https://github.com/meridane/QimaTrade-MVP/actions/runs/46602273686): SUCCESS.
- The combined Vercel status on that earlier code commit reported the provider's `build-rate-limit` failure. This was not a GitHub build/test failure.

The concurrency assertions are synthetic and run only in `qima_dt_submit_test`. They do not prove a deployed Production exploit or establish live Supabase behavior.

## New RPC ACL assertion

Added:

`supabase/fixtures/qima_dt_submit_answer_security_assertions.sql`

The read-only catalog assertion checks the exact `dt_submit_answer(uuid, uuid, integer, uuid, text, text, uuid)` signature for:

- `SECURITY DEFINER` remains enabled.
- `search_path=public` remains pinned.
- The owner is not `anon` or `authenticated`.
- PUBLIC does not inherit EXECUTE.
- `anon` cannot EXECUTE.
- `authenticated` retains EXECUTE.

The assertion is invoked after the original and additive Decision Tree migrations in `scripts/test-qima-security-fixture.sh`, before synthetic seed rows and concurrency tests. It is read-only and wrapped in a transaction that ends with ROLLBACK.

Commits:

- [`80c046e4`](https://github.com/meridane/QimaTrade-MVP/commit/80c046e444a4b8b4e11af00d10c16713a5f934d5) — add catalog assertion.
- [`bf87630b`](https://github.com/meridane/QimaTrade-MVP/commit/bf87630b2c926324953ac30839dac09b1d72fa68) — wire assertion into disposable fixture runner.

## Current validation — QIMA CI #466086

[QIMA CI #46608639799](https://github.com/meridane/QimaTrade-MVP/actions/runs/46608639799)

At this checkpoint:

- Verify job: SUCCESS; 476 Playwright tests passed.
- npm audit: SUCCESS.
- TypeScript: SUCCESS.
- Next.js production build: SUCCESS.
- Chromium/browser tests: SUCCESS.
- Isolated QIMA security fixture: SUCCESS.
- The Verify log explicitly reports: `PASS: dt_submit_answer SECURITY DEFINER owner, fixed search_path, and least-privilege EXECUTE ACL are preserved.`
- The two concurrency phases also report PASS, including no writes after revoked membership and DELETE blocked while an authorized transaction retains `FOR KEY SHARE`.
- PostgreSQL 16 and PostgreSQL 17.6 jobs are still IN PROGRESS at the final full CREATE_OFFER runner write-privilege characterization. No final conclusion is claimed for those jobs yet.
- CodeQL [#46608639845](https://github.com/meridane/QimaTrade-MVP/actions/runs/46608639845): SUCCESS.
- Vercel Preview for code/test HEAD `bf87630b`: SUCCESS.
- The prepared-transaction setup/cleanup harness jobs have FAILURE conclusions by design; their separate blocking assertion jobs are SUCCESS. The skipped-result harness is SKIPPED as expected and its assertion is SUCCESS.

The new ACL assertion itself has therefore executed successfully in the disposable fixture. The overall QIMA CI run remains IN PROGRESS until PostgreSQL 16 and 17.6 jobs finish.

## Next SECURITY task

The migration review also identified `public.dt_has_tenant_access(uuid)` in `20260829090000_create_decision_tree_v1.sql` as another SECURITY DEFINER function used by Decision Tree RLS policies. Its source pins `search_path=public`, revokes EXECUTE from PUBLIC, and grants EXECUTE to `authenticated`.

Next non-blocking step: extend the same disposable catalog assertion to verify its owner, SECURITY DEFINER flag, fixed search path, PUBLIC/anon denial, and authenticated EXECUTE grant. Then inspect the RLS policies that call it. Do not alter grants or policies in Production.

## Mission isolation and safety

- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- TESTS branch remains `work/qima-tests-publish-runtime-20261127-0441` (PR #28).
- PERFORMANCE branch remains `work/qima-performance-baseline-20261127-0441` (PR #31).
- QUALITY branch remains `work/qima-quality-review-20261127-0441` (PR #30).
- The four mission diffs were compared against PR #26; no cross-mission file overlap was found.
- No merge, rebase, cherry-pick, force-push, Production deployment, Production data/schema/migration change, secret change, grant change, RLS policy change, or branch-protection change was performed.


## Follow-up — tenant helper ACL and RLS catalog assertion (2026-12-01)

Added a second read-only catalog assertion to:

`supabase/fixtures/qima_dt_submit_answer_security_assertions.sql`

This extends the disposable Decision Tree fixture from `dt_submit_answer` to `dt_has_tenant_access(uuid)`. It verifies:

- The helper exists with the exact signature and remains `SECURITY DEFINER`.
- `search_path=public` remains pinned.
- The function owner is not `anon` or `authenticated`.
- PUBLIC and `anon` do not inherit/hold EXECUTE; `authenticated` retains EXECUTE.
- The disposable `authenticated` role does not have `BYPASSRLS`.
- RLS is enabled on all nine Decision Tree tables.
- The expected nine policies exist, are scoped to `authenticated`, and no extra policy is present on those tables.
- Tenant-aware policies continue to call `dt_has_tenant_access` in USING, and in both USING and WITH CHECK for ALL policies.
- `dt_memberships_select` remains scoped to `auth.uid()` rather than the tenant helper.

The policy inventory is based on the final branch migration sequence: the initial Decision Tree migration followed by `20260901090000_security_gate_dt_v1.sql`. The later branch migration `20261110080000_harden_authenticated_helper_anon_acl.sql` explicitly reasserts the same helper EXECUTE boundary; it is not applied wholesale to this isolated fixture because it also references unrelated RPCs not present in the minimal Decision Tree database. The assertion checks the resulting helper ACL contract after the canonical Decision Tree migrations, not the execution of that broader migration.

Commit:
- [`c2bb9d86`](https://github.com/meridane/QimaTrade-MVP/commit/c2bb9d86a7f153771194c8bde17962c573b81e7c) — add the helper ACL and nine-policy catalog assertion.

Validation for code/test commit `c2bb9d86`:
- QIMA CI [#46615009155](https://github.com/meridane/QimaTrade-MVP/actions/runs/46615009155): **IN PROGRESS** at the last check.
- The full CREATE_OFFER runner write-privilege preflight completed successfully in the Verify job.
- npm audit, TypeScript, and Next.js production build completed successfully.
- Chromium installation was active; browser tests and the isolated QIMA security fixture had not yet run at the last step snapshot.
- PostgreSQL 16 and PostgreSQL 17.6 compatibility jobs were still running.
- CodeQL [#46615009140](https://github.com/meridane/QimaTrade-MVP/actions/runs/46615009140): **IN PROGRESS** at the last check.
- Vercel Preview Comments check: **SUCCESS**.

The new RLS catalog assertion has not yet produced a CI result; no PASS is claimed for it until the fixture step completes. All checks are synthetic and disposable. They do not establish the live Supabase Production grants, role attributes, RLS policies, or data state.


## Checkpoint after CodeQL completion

A later status refresh confirmed:

- QIMA CodeQL [#46615009140](https://github.com/meridane/QimaTrade-MVP/actions/runs/46615009140) on code/test commit `c2bb9d86`: **SUCCESS**.
- Vercel Preview Comments on documentation HEAD `c31748f9`: **SUCCESS**.
- QIMA CI [#46615009155](https://github.com/meridane/QimaTrade-MVP/actions/runs/46615009155) remains **IN PROGRESS**. In Verify, npm audit, TypeScript, Next.js production build, Chromium installation, and browser smoke tests are **SUCCESS**. The isolated QIMA security-contract fixture is currently **IN PROGRESS**. PostgreSQL 16 and PostgreSQL 17.6 jobs are also still **IN PROGRESS**.
- The new `dt_has_tenant_access` ACL/RLS catalog assertion is part of the active fixture step; its result is not yet available and is not claimed as PASS.


## Final validation of the two-function ACL and nine-policy catalog assertions — 2026-12-01

The earlier checkpoint for QIMA CI #466150 is now closed:

- QIMA CI [#46615009155](https://github.com/meridane/QimaTrade-MVP/actions/runs/46615009155): **SUCCESS**.
- Verify: **476 Playwright tests passed (38.8 s)**; npm audit, TypeScript, Next.js production build, Chromium, and the isolated QIMA security-contract fixture all succeeded.
- The fixture log explicitly reports the dt_submit_answer SECURITY DEFINER / owner / fixed search_path / EXECUTE ACL assertion as PASS.
- The fixture log explicitly reports the dt_has_tenant_access SECURITY DEFINER / owner / fixed search_path / least-privilege EXECUTE ACL, authenticated BYPASSRLS denial, and nine Decision Tree RLS policy catalog assertions as PASS.
- PostgreSQL 16 and PostgreSQL 17.6 jobs both completed SUCCESS. Their final CREATE_OFFER runner privilege characterization, legacy offers RLS checks, wrapper-owner/membership regressions, and seven-function EXECUTE ACL regressions all completed successfully.
- CodeQL [#46615009140](https://github.com/meridane/QimaTrade-MVP/actions/runs/46615009140): **SUCCESS**.
- The prepared-transaction harness jobs with expected injected setup/cleanup failures are intentionally concluded as FAILURE; their separate assertions are SUCCESS. The skipped-result harness is SKIPPED as expected and its assertion is SUCCESS.

The successful catalog assertions inspect only the disposable fixture. They do not establish the live Supabase Production function owners, grants, RLS policies, role attributes, or row visibility.

## New functional two-tenant RLS visibility regression

Added:

supabase/fixtures/qima_dt_tenant_rls_visibility.sql

The fixture creates two synthetic users and two separate tenants, each with a complete Decision Tree graph and runtime history. It grants SELECT only to the disposable authenticated role, sets request.jwt.claim.sub for each user, and executes assertions while actually running as authenticated.

For each user, it verifies exact visibility counts across all nine tables:

- dt_tenants: 1 row.
- dt_memberships: 1 row.
- dt_trees: 1 row.
- dt_tree_versions: 1 row.
- dt_nodes: 2 rows.
- dt_rules: 1 row.
- dt_sessions: 1 row.
- dt_observations: 1 row.
- dt_transitions: 1 row.

It also calls dt_has_tenant_access for both tenant IDs and requires own-tenant access to be true and the other tenant's access to be false.

The fixture's SELECT grants, synthetic users, tenant rows, claims, and test assertions are wrapped in one transaction ending in ROLLBACK. This tests policy evaluation under two authenticated identities in a disposable PostgreSQL database; it does not inspect or modify Production.

The runner now creates a second clean database, qima_dt_rls_test, applies the canonical Decision Tree migration sequence, executes the two-tenant fixture, drops the database with FORCE, and verifies that no database with that name remains. The existing concurrency fixture remains isolated in qima_dt_submit_test and is not reused or modified by the new visibility scenario.

Commits:
- 18f6b2259326e7e23fe2ea0deadb5ecb6ad5d1d6 — add the two-tenant functional RLS visibility fixture.
- 2def499d591b8e8f3dd25621e8205241defe19a3 — integrate the fixture into the SECURITY runner with explicit database cleanup checks.

Static review before CI:
- All 80 UUID literals in the new fixture match the canonical UUID shape.
- The new database is independent from the existing concurrency database.
- No application migration, Production grant, RLS policy, secret, or data was changed.

Validation of the new fixture and runner is pending the fresh QIMA CI triggered by code/test commit 2def499d. No PASS is claimed for the two-user visibility assertions until that run executes the fixture successfully.

## Current branch status and limitations

- SECURITY code/test commit: 2def499d591b8e8f3dd25621e8205241defe19a3.
- SECURITY documentation is being appended on the same isolated branch; the canonical function register is unchanged.
- The previous code/test commit c2bb9d86 is validated by QIMA CI #466150 and CodeQL #2348.
- The current SECURITY branch's Vercel combined status at the previous documentation HEAD reported the provider build-rate-limit failure. This is a Preview capacity issue, not evidence of an application build failure.
- No Production database access, Production migration, data, secret, grant, RLS policy, Production deployment, PR merge, force-push, or branch-protection change occurred.


## Write-boundary characterization after the two-tenant visibility test — 2026-12-01 20:29 KST

QIMA CI [#46628238829](https://github.com/meridane/QimaTrade-MVP/actions/runs/46628238829) has now completed **SUCCESS** on the prior code/test snapshot `2def499d`:

- Verify: **476 Playwright tests passed (37.5 s)**; npm audit, TypeScript, Next.js production build, Chromium and the isolated QIMA security fixture all succeeded.
- The fixture log explicitly reports **PASS for tenant A** and **PASS for tenant B**: each authenticated identity sees only its own rows across all nine Decision Tree tables.
- PostgreSQL 16 integration and PostgreSQL 17.6 compatibility jobs both completed **SUCCESS**.
- CodeQL [#46628238813](https://github.com/meridane/QimaTrade-MVP/actions/runs/46628238813): **SUCCESS**.
- Vercel Preview status on the current SECURITY documentation HEAD `28e9b55f`: **SUCCESS**.
- The prepared-transaction failure-injection jobs remain intentional FAILURE outcomes with their dedicated assertions SUCCESS; the skipped-result harness is SKIPPED as designed.

The next isolated fixture extension is being prepared on this SECURITY branch:

- Simulate broad default table DML grants in the disposable RLS database before applying the canonical Decision Tree migrations. This lets the fixture distinguish table ACL restrictions from RLS policy restrictions.
- Assert the migrations' explicit INSERT/UPDATE/DELETE revokes on `dt_observations` and `dt_transitions`.
- Exercise SELECT-only configuration policies with DML privileges present, and exercise `WITH CHECK` on session/transition writes using both synthetic users.
- Temporarily widen only runtime-history DML grants inside the fixture transaction to characterize the RLS policy independently of the migration ACL; the transaction rolls back before database cleanup.
- No application migration, Production grant, Production policy, secret, or data is changed.

Static review is complete; validation of the new write-boundary assertions is pending the fresh QIMA CI and CodeQL triggered by this code change. The synthetic `dt_sessions_all` and `dt_transitions_all` policy behavior is being characterized, not declared a Production vulnerability. In particular, same-tenant/session updates may be permitted by the policies when table DML is available; the effective Production grants and intended direct-write contract remain unverified.


## QIMA CI #2430 write-fixture syntax correction and session-write finding — 2026-12-01 20:42 KST

QIMA CI [#46638311843](https://github.com/meridane/QimaTrade-MVP/actions/runs/46638311843) started on code/test commit `bcb10553` and the Verify job reached the new write-boundary fixture. Before the fixture parse error:

- 476 Playwright tests passed (37.0 s); dependency audit, TypeScript, and production build completed successfully.
- The existing QIMA security-contract checks, Decision Tree concurrency checks, and the two-tenant SELECT visibility checks passed.
- The log explicitly reports tenant A and tenant B each see only their own rows across all nine Decision Tree tables.
- The new runtime-history ACL baseline assertion passed.
- The write-policy DO block then failed to parse at fixture line 399 because two diagnostic strings contained an unescaped apostrophe in the phrase another user's session. This is a test-fixture syntax defect, not an application or RLS failure.
- CodeQL [#46638311976](https://github.com/meridane/QimaTrade-MVP/actions/runs/46638311976) completed **SUCCESS**. PostgreSQL 16 and 17.6 jobs were still running at the last status read; their results are not inferred from Verify.

The fixture strings have been corrected, and the write characterization now also checks two important session fields:
- whether an authenticated owner can point their own session's current_node_id at a node belonging to the other synthetic tenant;
- whether the owner can set status to completed directly, without calling dt_submit_answer.

Source review found a concrete repository-level capability that needs an explicit product/security decision:
- Migration `20260829102000_grant_authenticated_v1_decision_tree_access.sql` grants INSERT, UPDATE, DELETE on `dt_sessions`, `dt_observations`, and `dt_transitions` to authenticated.
- Migration `20260901090000_security_gate_dt_v1.sql` later revokes direct DML on `dt_observations` and `dt_transitions`, but does not revoke it on `dt_sessions`.
- The `dt_sessions_all` policy's USING and WITH CHECK expressions constrain tenant membership and `user_id = auth.uid()`, but do not bind `current_node_id` to the session's tenant or restrict direct status changes.
- Application code in `lib/decision-tree/server.ts` creates sessions with direct INSERT, reads with SELECT, and routes answers/product selection through `dt_submit_answer` / `dt_select_product_master`; no direct UPDATE call site was found in that file.

This establishes a code/migration-level write capability in the repository contract, not a verified Production exposure. The new synthetic fixture characterizes it; no Production grant, policy, data, or migration was changed. The decision whether all session state changes must be RPC-only is left open rather than silently changing the policy.

The corrected write-boundary fixture is awaiting a fresh QIMA CI run. No vulnerability is declared confirmed in Supabase Production.



## Final closeout — session write-boundary characterization, QIMA CI #2431 — 2026-12-01 21:49 KST

QIMA CI [#2431](https://github.com/meridane/QimaTrade-MVP/actions/runs/46639032699) on code/test HEAD `3d67e5fe903500df31b5058c934674565f15b6cf` completed **SUCCESS**.

- Verify job `142615013952`: **476 Playwright tests passed**; npm audit, TypeScript, Next.js production build, Chromium/browser smoke tests, and the isolated QIMA security-contract fixture all succeeded.
- The two-tenant fixture explicitly reports **PASS for tenant A** and **PASS for tenant B**: each authenticated identity sees only its own rows across all nine Decision Tree tables.
- The write-boundary fixture confirms that SELECT-only configuration policies deny direct UPDATE on tenant, membership, tree, tree-version, node, and rule rows, and deny direct INSERT into trees and observations.
- Under the fixture's explicitly modeled default DML grants, `dt_sessions_all` permits an authenticated owner to update their own session, including setting `current_node_id` to a node belonging to the other synthetic tenant and setting `status = 'completed'` directly without calling `dt_submit_answer`.
- The same fixture confirms that the session policy still rejects changing the session tenant or user, and rejects an INSERT assigning another user as owner. A user cannot update another tenant's session.
- `dt_transitions_all` permits an owner-scoped UPDATE only after the fixture temporarily broadens its DML ACL; the canonical security migration's explicit DML revokes remain present. Cross-tenant and another-user session reassignment are rejected by WITH CHECK.
- The fixture ends with ROLLBACK and runs in the isolated `qima_dt_rls_test` database, which the runner drops and verifies absent.
- PostgreSQL 16 CREATE_OFFER integration job `142615013898`: **SUCCESS**.
- PostgreSQL 17.6 compatibility job `142615013386`: **SUCCESS**.
- CodeQL [#2353](https://github.com/meridane/QimaTrade-MVP/actions/runs/46639032647): **SUCCESS**.
- Vercel Preview for the code/documentation branch HEAD: **SUCCESS**.
- Prepared-transaction harness jobs with injected setup/cleanup failures retain their expected FAILURE conclusions; their independent blocking assertions are SUCCESS. The skipped-result harness is SKIPPED as designed and its assertion is SUCCESS.

### Session-write decision boundary

The result confirms a repository-level capability in the migration/policy contract under the fixture's modeled grants; it is not evidence of a live Production grant or an observed Production exploit.

Source review of `lib/decision-tree/server.ts` found direct session INSERT and SELECT operations, while answer/product-selection writes go through `dt_submit_answer` / `dt_select_product_master`. No direct session UPDATE call site was found in that file. The `dt_submit_answer` RPC performs revision, node, rule, status, membership, and transaction checks that a direct table UPDATE bypasses.

A product/security decision is still required: should authenticated users be allowed to update their own `dt_sessions` rows directly, or should session state be RPC-only? If RPC-only is confirmed, a narrowly scoped additive migration could revoke UPDATE/DELETE on `dt_sessions` from `authenticated` while preserving the INSERT path used by session creation and SELECT access. No such migration or policy change has been made.

The synthetic result is recorded as a **confirmed repository/fixture behavior with Production exposure unverified**, not as a confirmed Production vulnerability. No Production data, migration, secret, grant, RLS policy, or deployment was accessed or changed.


## Follow-up — cross-tenant session INSERT characterization (2026-12-01)

Added two additional synthetic cases to `supabase/fixtures/qima_dt_tenant_rls_visibility.sql`:

1. Insert a session with the authenticated user's own `tenant_id` and `user_id`, but a `tree_version_id` and `current_node_id` belonging to the other tenant.
2. Insert a session with the user's own tenant and tree version, but a `current_node_id` belonging to the other tenant's tree version.

The cases run for both synthetic users. They are explicit characterizations of the current schema/policy contract: the session policy checks tenant membership and `user_id = auth.uid()`, while the foreign keys independently verify referenced row existence. No composite tenant/version/node constraint is declared in the inspected migration.

Code commit:
- [`a5c75bbd`](https://github.com/meridane/QimaTrade-MVP/commit/a5c75bbdb229ef78bbedb70d7fdb67d9ff906c6d) — add the two cross-tenant session INSERT characterizations.

Validation:
- QIMA CI [#46657046685](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046685): IN PROGRESS at documentation closeout; Verify and PostgreSQL 16/17.6 jobs are running. No result is claimed yet for the new INSERT assertions.
- CodeQL [#46657046628](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046628): QUEUED at this checkpoint.
- Prior QIMA CI [#46639032699](https://github.com/meridane/QimaTrade-MVP/actions/runs/46639032699) remains SUCCESS for the preceding code snapshot, including 476 Playwright tests, PostgreSQL 16/17.6 and CodeQL [#46639032647](https://github.com/meridane/QimaTrade-MVP/actions/runs/46639032647).

Interpretation and safety:
- These tests characterize behavior only in disposable PostgreSQL with synthetic users and tenants. They do not establish whether Production currently has the same effective grants, nor do they demonstrate a Production exploit.
- No application migration, data, persistent grant, policy, secret, or Supabase Production resource was changed.
- The next decision is whether the intended session contract is RPC-only for state transitions and whether direct INSERT must additionally bind `tree_version_id` and `current_node_id` to the same tenant/version. No policy or grant change is proposed without that decision.


## CI progress checkpoint — cross-tenant session INSERT tests (2026-12-01)

The code commit `a5c75bbdb229ef78bbedb70d7fdb67d9ff906c6d` is being validated by QIMA CI [#46657046685](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046685).

At this checkpoint:
- CodeQL [#46657046628](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046628): **SUCCESS**.
- Verify: dependency audit, TypeScript and Next.js production build **SUCCESS**; browser smoke tests **IN PROGRESS**; the isolated QIMA security-contract fixture has not started yet.
- PostgreSQL 16 CREATE_OFFER integration job: **IN PROGRESS**.
- PostgreSQL 17.6 compatibility job: **IN PROGRESS**.
- Prepared-transaction negative harness jobs report expected injected **FAILURE**; their separate assertion jobs are **SUCCESS**. The expected skipped-result harness remains **SKIPPED** with its assertion **SUCCESS**.
- No result is claimed yet for the two new cross-tenant session INSERT characterizations.

The current branch documentation HEAD is `63e3b2aa8ecf2eba840a3872a9b71a36a0f0947e`, a documentation-only child of the tested code commit. The CI run is intentionally attached to the code/test parent `a5c75bbd`; the documentation-only commit is excluded by the workflow's `docs/**` path-ignore rule.


## Final closeout — cross-tenant session INSERT characterization, QIMA CI #466570 / #466574 — 2026-12-01 23:35 KST

The new code/test commit `a5c75bbdb229ef78bbedb70d7fdb67d9ff906c6d` completed validation:

- QIMA CI [#46657046685](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046685): **SUCCESS**.
- Verify job `142676217822`: **476 Playwright tests passed (37.8 s)**; npm audit, TypeScript, Next.js production build, Chromium/browser smoke tests, and the isolated QIMA security fixture all succeeded.
- The fixture explicitly reports that, for both synthetic authenticated users A and B:
  - a session INSERT with the user's own tenant/user but the other tenant's tree version and node is accepted;
  - a session INSERT with the user's own tenant/tree version but a node from the other tree version is accepted.
- The two-tenant SELECT isolation assertions still PASS for both users across all nine Decision Tree tables.
- Existing dt_submit_answer concurrency and both SECURITY DEFINER/ACL catalog assertions still PASS.
- PostgreSQL 16 CREATE_OFFER integration job `142676217916`: **SUCCESS**.
- PostgreSQL 17.6 compatibility job `142676218154`: **SUCCESS**.
- CodeQL [#46657046628](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657046628): **SUCCESS**.
- Expected injected prepared-transaction failure jobs remain FAILURE by design; their separate blocking assertions are SUCCESS. The expected skipped-result harness is SKIPPED and its assertion is SUCCESS.

The documentation-only child commit `630f5259f72bd061a52932e5c43cc1c4e4dcf07f` was also validated:

- QIMA CI [#46657491684](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657491684): **SUCCESS**; Verify again reports 476 Playwright passed (37.5 s), the fixture succeeds, and PostgreSQL 16/17.6 jobs succeed.
- CodeQL [#46657491671](https://github.com/meridane/QimaTrade-MVP/actions/runs/46657491671): **SUCCESS**.
- Vercel Preview status for the current SECURITY PR HEAD: **SUCCESS**.

### Application-path inventory

The complete Decision Tree application path set in the PR #26 source tree was reviewed:

- `lib/decision-tree/server.ts`: one direct `dt_sessions` INSERT in `createDecisionSession`, one SELECT in `loadSession`; answer and product selection use `dt_submit_answer` and `dt_select_product_master` RPCs.
- `lib/decision-tree/session-tree.ts`: SELECT only.
- `app/api/decision-tree/session/route.ts` and `app/api/decision-tree/service-provider/session/route.ts`: call `createDecisionSession`.
- `app/api/decision-tree/answer/route.ts`: calls `submitAnswer`.
- `app/api/decision-tree/select-product/route.ts`: calls `selectProductMaster`.
- Both Decision Tree pages and the remaining `lib/decision-tree` helpers were inspected; no direct `dt_sessions` write was found there.

This is a source inventory of the Decision Tree module, not a guarantee against future call sites outside the reviewed tree.

### Confirmed repository/fixture behavior and decision boundary

The successful synthetic fixture confirms that the current table/policy/foreign-key combination accepts both cross-tenant/version session-reference INSERT patterns above under the explicitly modeled authenticated DML grants. The fixture also confirms the previously documented same-owner direct UPDATE capability for `current_node_id` and `status`.

These are confirmed repository/fixture behaviors. They do **not** prove that the same effective grants exist in Supabase Production, nor that any Production exploit or data exposure occurred.

The application-path inventory shows that session creation currently uses direct INSERT, reads use SELECT, and answer/product state transitions use RPCs. A narrowly scoped remediation proposal therefore needs two separate decisions:

1. **Session state writes:** if the intended contract is RPC-only, revoke direct UPDATE/DELETE for `authenticated` while preserving the current INSERT/SELECT path, then add regression tests for all state transitions through the RPCs.
2. **Session reference integrity:** enforce that `tree_version_id` belongs to `tenant_id` and `current_node_id` belongs to that exact tree version. Candidate implementations are a carefully backfilled composite-key constraint design or a dedicated `dt_create_session` RPC that validates the tenant/version/entry-node relationship before inserting. The current schema's independent foreign keys do not express those cross-column relationships.

No migration, grant, RLS policy, application write path, or Production resource was changed in this closeout. The remediation remains a proposal pending the explicit session-write contract decision.

### Current SECURITY branch snapshot

- Code/test commit: `a5c75bbdb229ef78bbedb70d7fdb67d9ff906c6d`.
- Documentation HEAD: `630f5259f72bd061a52932e5c43cc1c4e4dcf07f`.
- PR #27 remains OPEN / DRAFT / MERGEABLE, targeting the temporary validation base.
- No merge, rebase, cherry-pick, force-push, Production deployment, Production data/schema/migration change, secret change, persistent grant/policy change, or branch-protection change occurred.

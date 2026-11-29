# QimaTrade — SECURITY Run17: dt_memberships RLS regression and CI follow-up

Date: 2026-11-30 (Asia/Seoul)

## Scope and baseline

- Repository: `meridane/QimaTrade-MVP`
- Main PR: [#26 CREATE_OFFER](https://github.com/meridane/QimaTrade-MVP/pull/26)
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`
- Mission PR: [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)
- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, OPEN / DRAFT / not merged.
- Latest SECURITY code/test commit under CI validation: `7b05d5f171eee4de1bcaeb6bcc09d029ea0cbeaf`; later commits are documentation-only.
- The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was not rewritten; this focused audit and its CI results are recorded in this companion journal.

## Route-level authorization review

Reviewed:
- `app/api/product-requests/publish/route.ts`
- `tests/e2e/product-request-publish-route-contract.spec.ts`

The route:
- obtains the user through `supabase.auth.getUser()`;
- queries `dt_memberships` with the authenticated user's ID;
- does not accept a tenant ID from the request body;
- deduplicates membership rows and rejects zero or multiple distinct tenants before action RPC execution;
- fails closed on membership lookup errors;
- returns a generic error for unexpected upstream failures.

The existing route tests cover unauthenticated ordering, membership lookup failures, duplicate rows, null/ambiguous tenant IDs, multi-tenant rejection, transport failures and structured RPC diagnostic masking.

## RLS source audit

Inspected the versioned migrations:
- `supabase/migrations/20260829090000_create_decision_tree_v1.sql`
  - creates `public.dt_memberships`;
  - enables RLS;
  - defines `dt_memberships_select` for `authenticated` with `USING (user_id = auth.uid())`;
  - defines the tenant SELECT policy through `dt_has_tenant_access(id)`.
- `supabase/migrations/20260901090000_security_gate_dt_v1.sql`
  - defines `dt_has_tenant_access(uuid)` as `SECURITY DEFINER`;
  - pins `search_path = public`;
  - checks both tenant ID and `auth.uid()`;
  - revokes PUBLIC EXECUTE and grants EXECUTE to `authenticated`.

Source-level conclusion: the versioned policy is scoped to the authenticated user's own membership rows, and the application route independently filters memberships by the same authenticated user ID. This does not prove the current deployed Production policy or grants.

## New disposable migration-backed regression

Files added/changed:
- `tests/sql/dt-memberships-rls-regression.sql` (new)
- `tests/sql/legacy-messages-migration-fixture.sql`
- `tests/sql/run-legacy-messages-rls-regression.sh`
- `tests/sql/test-legacy-messages-runner-guard.sh`

The disposable runner applies the source Decision Tree migrations, then executes the new membership RLS assertions. The test uses synthetic `auth.users` and tenant rows and grants table privileges in the isolated database so that the checks exercise RLS rather than stopping at the table ACL layer.

Assertions cover:
- RLS enabled on `dt_memberships`;
- authenticated user A sees only tenant A membership/tenant;
- authenticated user B sees only tenant B membership/tenant;
- `dt_has_tenant_access` evaluates membership for `auth.uid()`;
- authenticated INSERT is denied and UPDATE/DELETE affect zero rows without write policies;
- anon sees no membership/tenant rows and cannot execute the helper;
- owner sees exactly the two original membership rows after denied writes.

## CI diagnosis and runner-guard correction

- [QIMA CI #2344](https://github.com/meridane/QimaTrade-MVP/actions/runs/46275122795) and [#2345](https://github.com/meridane/QimaTrade-MVP/actions/runs/46275144319) both reached the PostgreSQL 16 integration job but failed at `Verify legacy migration runner rejects unsafe database URLs`.
- PostgreSQL 17.6 compatibility succeeded in #2345; Verify also succeeded. The new migration-backed RLS test had not been reached on PostgreSQL 16.
- Exact failure: `tests/sql/test-legacy-messages-runner-guard.sh` used a psql mock that did not recognize the three additional valid calls introduced by the extended runner: `20260829090000_create_decision_tree_v1.sql`, `20260901090000_security_gate_dt_v1.sql`, and `dt-memberships-rls-regression.sql`. The mock exited 90 with “unexpected psql invocation”. This was a stale test-harness contract, not an RLS denial or a Production security finding.
- Fix commit: [`7b05d5f1`](https://github.com/meridane/QimaTrade-MVP/commit/7b05d5f171eee4de1bcaeb6bcc09d029ea0cbeaf). The mock now accepts and records those three calls, and the successful-run event assertion verifies their order. The injected migration-failure path still requires early exit and EXIT cleanup.

## CI #2346 — current validation state

- Fix commit `7b05d5f1` triggered [QIMA CI #2346](https://github.com/meridane/QimaTrade-MVP/actions/runs/46282649857) and [CodeQL #2269](https://github.com/meridane/QimaTrade-MVP/actions/runs/46282649675).
- Verify job: **SUCCESS**, **470 Playwright passed (35.8s)**. Dependency audit, TypeScript, production build, browser smoke tests and the isolated QIMA security fixture succeeded.
- CodeQL #2269: **SUCCESS**.
- PostgreSQL 16 and PostgreSQL 17.6 jobs remain **IN PROGRESS** at the full CREATE_OFFER runner write-privilege characterization (step 26). The previously failing legacy migration runner URL-guard step and the new membership RLS regression have not yet been reached. No pass is claimed for either.
- The legacy migration runner/RLS regression is currently wired into the PostgreSQL 16 integration job only. The PostgreSQL 17.6 job is a CREATE_OFFER compatibility job and does not invoke this legacy migration runner. Require the RLS regression to pass on PostgreSQL 16; require the separate CREATE_OFFER compatibility suite to pass on PostgreSQL 17.6.

## Environment blocker and risk classification

The Supabase project QIMA (`yyulzlnrfcbaxovzjbnh`) remains `INACTIVE`. Live deployed table RLS, migration history, grants, policies and production data cannot be inspected through the inactive project.

- Confirmed: the repository contains an RLS-enabled table definition and a user-scoped SELECT policy.
- Confirmed: the route filters memberships by the authenticated user ID.
- Pending: the disposable migration-backed RLS regression on PostgreSQL 16, because CI #2346 has not yet reached the runner guard/test step.
- Not confirmed: deployed Production RLS/ACL state or any exploitable Production vulnerability.

## Safety

No Supabase Production data, schema, migration, secret, grant, RLS policy or persistent configuration was changed. All new SQL runs only in the disposable CI database. No Production deployment, PR merge, force-push or branch-protection change was performed.


---

## QA SECURITY closeout — CI #2346 and follow-up fail-closed cases (2026-11-30 01:21 KST)

### CI #2346 final result

- [QIMA CI #2346](https://github.com/meridane/QimaTrade-MVP/actions/runs/46282649857), on code commit 7b05d5f171eee4de1bcaeb6bcc09d029ea0cbeaf, completed **SUCCESS**.
- Verify job 141408100605: **SUCCESS**, **470 Playwright passed (35.8s)**; TypeScript, dependency audit, production build, Chromium and the isolated security fixture passed.
- PostgreSQL 16 integration job 141408100574: **SUCCESS**. Its steps confirm:
  - the legacy migration runner URL/cleanup guard passed;
  - both Decision Tree source migrations were applied to the disposable migration database;
  - tests/sql/dt-memberships-rls-regression.sql executed;
  - output: DT_MEMBERSHIPS synthetic RLS regression passed: authenticated users see only their own memberships/tenants; writes and anon access are denied;
  - the disposable migration database was absent after EXIT cleanup.
- PostgreSQL 17.6 compatibility job 141408100403: **SUCCESS**. It does not run the legacy migration-backed RLS runner, so this is not described as a second RLS validation.
- CodeQL #2269: **SUCCESS**.
- The two prepared-transaction failure-injection jobs concluded FAILURE at their expected injected steps; their independent assertion jobs succeeded. The skipped-result harness is intentionally SKIPPED and its assertion succeeded. The overall QIMA CI #2346 conclusion is **SUCCESS**.

### Additional fail-closed RLS cases

Code/test commit f641d3bba44aaaf715851c6805545c9046b4b26c extends tests/sql/dt-memberships-rls-regression.sql with two non-duplicative cases:

1. A valid authenticated identity with no membership sees zero membership and tenant rows, and dt_has_tenant_access returns false for both synthetic tenants.
2. An authenticated session with no JWT subject has auth.uid() IS NULL, sees no tenant-scoped rows, and receives false from the tenant-access helper.

A third synthetic auth user is inserted into the disposable fixture but is not assigned any tenant membership. No application policy or migration was changed.

### CI #2347 — new cases not yet validated

- [QIMA CI #2347](https://github.com/meridane/QimaTrade-MVP/actions/runs/46283797535) is **IN PROGRESS** on f641d3bb.
- Verify job 141411706842 is now **SUCCESS**, with **470 Playwright passed (36.1s)**; TypeScript, dependency audit, production build, Chromium and the isolated QIMA security fixture passed.
- CodeQL #2270 completed **SUCCESS**.
- PostgreSQL 16 job 141411706858 and PostgreSQL 17.6 job 141411706570 remain **IN PROGRESS** at the full CREATE_OFFER runner write-privilege characterization (step 26). The PostgreSQL 16 legacy migration runner and membership RLS regression steps have not yet been reached, so the two new no-membership/missing-subject assertions remain **PENDING**.
- CI #2347 validates code commit f641d3bb; all later SECURITY branch commits in this checkpoint are documentation-only.

### Risk and safety boundary

- Confirmed in the repository and disposable CI: RLS is enabled, authenticated reads are scoped by user_id = auth.uid(), the SECURITY DEFINER tenant helper is pinned to search_path = public, and the tested identities are isolated as expected.
- Not established: the deployed Production policy/grants or any exploitable Production vulnerability. The QIMA Supabase project remains inactive, so live state is unavailable.
- All new identities and rows are synthetic and confined to disposable PostgreSQL CI. No Production data, migration, secret, grant, RLS policy or persistent configuration was changed. No Production deployment, merge, force-push or protection-rule change was performed.


---

## QA SECURITY closeout — CI #2347 final result (2026-11-30 02:44 KST)

- [QIMA CI #2347](https://github.com/meridane/QimaTrade-MVP/actions/runs/46283797535) completed **SUCCESS** on code/test commit `f641d3bba44aaaf715851c6805545c9046b4b26c`.
- Verify job `141411706842`: **SUCCESS**, **470 Playwright passed (36.1s)**; dependency audit, TypeScript, production build, Chromium, and the isolated QIMA security fixture passed.
- PostgreSQL 16 integration job `141411706858`: **SUCCESS**. Its log confirms that `tests/sql/dt-memberships-rls-regression.sql` ran and emitted `DT_MEMBERSHIPS synthetic RLS regression passed: authenticated users see only their own memberships/tenants; writes and anon access are denied`.
- The final SQL success marker is emitted after the complete script. Therefore the newly added no-membership authenticated identity assertions and missing-JWT-subject assertions also completed without raising an exception in this disposable PostgreSQL 16 database.
- PostgreSQL 17.6 compatibility job `141411706570`: **SUCCESS** for its CREATE_OFFER compatibility suite. It does not run the legacy migration-backed membership RLS script and is not counted as a second RLS validation.
- CodeQL #2270: **SUCCESS**. The two prepared-transaction failure-injection jobs report their expected injected failures; their independent assertion jobs succeeded. The skipped-result harness is intentionally **SKIPPED** and its assertion succeeded. Overall QIMA CI #2347 is **SUCCESS**.
- The current SECURITY branch HEAD `2ffb6a4b033edd32118cc0a7bf04384d369dd1de` is documentation-only after the tested code commit. The branch's Vercel status is blocked by the provider `build-rate-limit` quota; this is separate from GitHub Actions.
- The additional RLS cases are synthetic and run only against the disposable CI database. This does not establish the deployed Production RLS/grant state or prove an exploitable Production vulnerability. Supabase QIMA remains `INACTIVE`.

### Updated risk and safety classification

- Confirmed: the versioned migrations, route source, and PostgreSQL 16 disposable regression agree on user-scoped membership visibility and fail-closed behavior for a user without membership or a session without a JWT subject.
- Not established: live Production policies, grants, data state, or any Production exploit.
- No Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.


---

## QA SECURITY follow-up — NULL tenant argument (2026-11-30 02:44 KST)

- New test-only commit: [`22aaf1aa`](https://github.com/meridane/QimaTrade-MVP/commit/22aaf1aa298f1dee00238f4cc407651fb99703d4).
- File changed: `tests/sql/dt-memberships-rls-regression.sql`.
- Added a boundary assertion for an authenticated user with a valid tenant membership: `dt_has_tenant_access(NULL::uuid)` must return `false`, not NULL or true. This complements the existing cross-tenant, no-membership, missing-JWT-subject, denied-write and anon cases.
- No migration, policy, grant, application RPC, or Production database was changed.
- The commit has no QIMA CI run published yet at this checkpoint; Vercel Preview is **PENDING**. The NULL-argument assertion remains **PENDING CI**. The completed #2347 RLS result applies to the earlier code commit `f641d3bb`, not this new assertion.
- Next: inspect the new PostgreSQL 16 runner result and ensure the migration-backed RLS script still completes with the added NULL case.

### Safety

The assertion is synthetic and runs only in the disposable migration test database. It does not prove the live Production policy or establish an exploitable vulnerability. No Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed; no Production deployment, merge, force-push, or branch-protection change was performed.


### CI progress — QIMA CI #2349 (2026-11-30 02:44 KST)

- [QIMA CI #2349](https://github.com/meridane/QimaTrade-MVP/actions/runs/46291578288) is **IN PROGRESS** on test commit `22aaf1aa298f1dee00238f4cc407651fb99703d4`.
- Verify job has completed the dependency audit and the source-contract checks through the CREATE_OFFER runner privilege guard; TypeScript is running. No failed Verify step was present at this read.
- PostgreSQL 16 integration is at its initial CREATE_OFFER integration/concurrency step. PostgreSQL 17.6 is installing its client. No failed step was present in either job at this read.
- CodeQL #2272: **IN PROGRESS**. Vercel Preview: **PENDING**.
- The new `dt_has_tenant_access(NULL::uuid)` assertion is not yet validated; the migration-backed RLS runner has not yet been reached in PostgreSQL 16.


### CI #2349 progress update (2026-11-30 02:48 KST)

- CodeQL #2272 completed **SUCCESS**.
- Verify job is still **IN PROGRESS** at browser smoke tests. Dependency audit, TypeScript and production build have completed without a failed step.
- PostgreSQL 16 is at the supported-currency/replay integration sequence; PostgreSQL 17.6 is running the initial CREATE_OFFER integration/concurrency suite. No failed step was present at this read.
- The migration-backed RLS runner is a later PostgreSQL 16 step and has not yet reached the new `NULL::uuid` assertion. The overall QIMA CI #2349 remains **IN PROGRESS**.


---

## QA SECURITY closeout — CI #2349 final result (2026-11-30 03:18 KST)

- [QIMA CI #2349](https://github.com/meridane/QimaTrade-MVP/actions/runs/46291578288) completed **SUCCESS** on test commit [`22aaf1aa`](https://github.com/meridane/QimaTrade-MVP/commit/22aaf1aa298f1dee00238f4cc407651fb99703d4).
- Verify job `141436148776`: **SUCCESS**, **470 Playwright passed (37.5s)**; dependency audit, TypeScript, Next.js production build, Chromium/browser smoke tests and the isolated QIMA security fixture passed.
- PostgreSQL 16 job `141436148574`: **SUCCESS**. Step 33, `Run isolated legacy messages RLS regression tests`, completed **SUCCESS**. Its log contains the final marker `DT_MEMBERSHIPS synthetic RLS regression passed` after the complete SQL script. The added `dt_has_tenant_access(NULL::uuid) IS DISTINCT FROM false` assertion is before that marker, so the NULL-tenant case passed in the disposable PostgreSQL 16 database.
- PostgreSQL 17.6 job `141436148802`: **SUCCESS** for CREATE_OFFER compatibility; it does not run the legacy membership RLS script and is not counted as a second RLS validation.
- CodeQL #2272: **SUCCESS**. The prepared-transaction setup/cleanup harnesses report their expected injected failures; independent assertion jobs succeeded. The skipped-result harness is intentionally **SKIPPED** and its assertion succeeded. Overall QIMA CI #2349 is **SUCCESS**.
- The test-only assertion confirms fail-closed behavior in the versioned helper under the disposable migration fixture. It does not establish the deployed Production RLS/grant state or an exploitable Production vulnerability. Supabase QIMA remains inactive.

### Safety

No Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.


---

## QA SECURITY follow-up — NULL caller user ID (2026-11-30 03:18 KST)

- New test-only commit: [`98381697`](https://github.com/meridane/QimaTrade-MVP/commit/98381697f4d749854d5f5489f7875244b051a05f).
- File changed: `supabase/fixtures/qima_product_request_publish_rpc_tests.sql`.
- Added an authenticated caller scenario that passes `NULL::uuid` as `p_user_id` to `dt_publish_product_request`. The current function's SQL three-valued comparison does not enter the mismatch branch for NULL; the subsequent owner-scoped SELECT must return no row and the RPC must raise `PRODUCT_REQUEST_NOT_FOUND`.
- The existing post-call state assertions verify that neither a demand is created nor the request status changes. This is a fail-closed characterization; it does not claim the error label is an authentication error.
- No migration or RPC implementation was changed. No Production data/schema, grant, policy, secret, or configuration was touched.
- No QIMA CI run has yet been published for `98381697` at this checkpoint. The new NULL-caller test remains **PENDING CI**.

### Next step

Inspect the new CI run for the membership-contract fixture and confirm the NULL caller case completes without writes in disposable PostgreSQL. Do not change the RPC error contract without a product decision.


### QIMA CI #2351 progress — NULL caller user ID regression (2026-11-30 03:18 KST)

- [QIMA CI #2351](https://github.com/meridane/QimaTrade-MVP/actions/runs/46294784229) is **IN PROGRESS** on test commit [`98381697`](https://github.com/meridane/QimaTrade-MVP/commit/98381697f4d749854d5f5489f7875244b051a05f).
- CodeQL #2274 is **IN PROGRESS**. Vercel Preview reports the provider `build-rate-limit` quota failure; this is separate from GitHub Actions.
- Verify job `141446176441` is installing Playwright Chromium; no failed step was present at this read. PostgreSQL 16 job `141446176193` and PostgreSQL 17.6 job `141446176381` are in their initial CREATE_OFFER integration/concurrency suites; no failed step was present.
- The new NULL caller-ID fixture assertion has not yet run. No result is claimed until the PostgreSQL 16 job reaches the product-request membership-contract fixture.


### CI wiring clarification — product-request membership fixture (2026-11-30 03:18 KST)

- The new `p_user_id = NULL` regression is not part of the PostgreSQL 16 legacy migration runner. The workflow invokes it through Verify job step 70, `Run isolated QIMA security-contract fixture`, which executes `scripts/test-qima-security-fixture.sh`.
- That script applies the disposable `qima_product_request_publish_rpc.sql` fixture, the versioned publish hardening migration, and `qima_product_request_publish_rpc_tests.sql`, then runs `test-product-request-publish-membership-contract.sh` and the membership-lock regression.
- Therefore the authoritative check for commit `98381697` is Verify job `141446176441` reaching step 70 and completing successfully. PostgreSQL 16/17.6 integration jobs are separate CREATE_OFFER suites. The earlier progress note's reference to the PostgreSQL 16 job for this particular assertion is superseded by this wiring clarification.


### QA SECURITY fixture correction — CI #2351 failure (2026-11-30 03:18 KST)

- [QIMA CI #2351](https://github.com/meridane/QimaTrade-MVP/actions/runs/46294784229) exposed a **test-fixture syntax error**, not an application or database-policy failure. Verify job `141446176441` passed dependency audit, TypeScript, production build and browser tests, then failed step 70 `Run isolated QIMA security-contract fixture`.
- PostgreSQL reported `psql:/dev/stdin:182: ERROR: syntax error at or near "$"` in `qima_product_request_publish_rpc_tests.sql`. The newly inserted DO blocks had malformed dollar-quote delimiters (`$` instead of a matching tag), so the SQL fixture stopped before completing the new NULL caller assertion.
- Corrected in test-only commit [`79c3ac9a`](https://github.com/meridane/QimaTrade-MVP/commit/79c3ac9a1ce5afbc0957051245d6e32baefc9bab) using distinct matching tags `$mismatch_user$`, `$null_user$`, and `$state_check$`. The existing mismatch test, new NULL test, and post-call no-write assertions are now individually delimited. No RPC/migration/policy/application code changed.
- The SQL test is **not yet validated**. A fresh QIMA CI/CodeQL run for `79c3ac9a` is required; the previous #2351 Verify failure remains recorded and is not reclassified as success.


### QIMA CI #2352 started — corrected NULL caller fixture (2026-11-30 03:18 KST)

- Corrected test commit: `79c3ac9a1ce5afbc0957051245d6e32baefc9bab`.
- [QIMA CI #2352](https://github.com/meridane/QimaTrade-MVP/actions/runs/46295047336): **PENDING** at first read; no jobs published yet.
- [CodeQL #2275](https://github.com/meridane/QimaTrade-MVP/actions/runs/46295047288): **IN PROGRESS**.
- No pass is claimed for the NULL caller regression until Verify step 70 completes the isolated QIMA security fixture. The prior #2351 Verify failure remains a real, recorded test-fixture failure.


### QIMA CI #2352 closeout — NULL caller ID fixture (2026-11-30 03:37 KST)

- Corrected test commit [`79c3ac9a`](https://github.com/meridane/QimaTrade-MVP/commit/79c3ac9a1ce5afbc0957051245d6e32baefc9bab) completed [QIMA CI #2352](https://github.com/meridane/QimaTrade-MVP/actions/runs/46295047336) **SUCCESS**. Verify job `141448504878` passed with **470 Playwright tests** and the isolated QIMA security-contract fixture.
- The Verify log reports `PASS: local QIMA security-contract fixture assertions completed.` The fixture applies `qima_product_request_publish_rpc_tests.sql`, which now includes both the mismatched caller ID and `p_user_id = NULL::uuid` cases plus post-call no-write assertions. The previous #2351 dollar-quote syntax failure is therefore corrected and the fixture completed.
- CREATE_OFFER PostgreSQL integration job `141448504791`: **SUCCESS**; PostgreSQL 17.6 compatibility job `141448504950`: **SUCCESS**. The PG16 log also confirms `DT_MEMBERSHIPS synthetic RLS regression passed`. The PG17.6 job is not counted as a second execution of that PG16-specific membership runner.
- CodeQL #2274 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46295047288)): **SUCCESS**. Vercel status on the code/test commit is the provider `build-rate-limit` failure; it is separate from GitHub Actions.
- This closes the NULL caller-ID **synthetic test fixture** validation only. It does not establish a Production vulnerability or live Supabase policy state. No application RPC, migration, Production data/schema, secret, grant or persistent policy was changed.

### Next SECURITY step

Review the exact RPC authorization and RLS source against the fixture after future contract changes; do not expand the fixture with redundant cases unless a distinct branch or state transition is identified. Production verification remains blocked by the inactive Supabase project.


### QIMA CI #2355 closeout — security fixture and membership RLS (2026-11-30 05:31 KST)

- Current SECURITY branch HEAD at this checkpoint: `cdf18975340ebf129ba055057478c70cb3c0eec2`; PR #27 remains OPEN / DRAFT / not merged.
- [QIMA CI #2355](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301432133) completed **SUCCESS**. Verify job `141467002647` completed with **470 Playwright tests passed (38.0s)**; dependency audit, TypeScript, production build, Chromium and the isolated QIMA security-contract fixture all passed. The Verify log explicitly reports `PASS: local QIMA security-contract fixture assertions completed.`
- PostgreSQL 16 job `141467002646` and PostgreSQL 17.6 job `141467002823` both completed **SUCCESS**. The PostgreSQL 16 log explicitly reports `DT_MEMBERSHIPS synthetic RLS regression passed`; it also completed the legacy-message migration cleanup and participant self-enrollment RLS regressions. PostgreSQL 17.6 is counted for its CREATE_OFFER compatibility suite, not as a second execution of the PG16-specific membership runner.
- CodeQL #2277 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301432175)) completed **SUCCESS**. Vercel Preview for this HEAD is **SUCCESS**.
- The two prepared-transaction failure-injection jobs report their expected injected FAILURE outcomes; the separate assertion jobs are SUCCESS. The skipped harness is SKIPPED as designed, with its assertion SUCCESS. No unexpected failing job remains.
- This closes the already-added synthetic RLS and RPC fixture coverage for this HEAD. It does not establish the live Supabase Production policy state or a Production vulnerability. No application RPC, migration, Production data/schema, secret, grant, or persistent policy was changed.

### Next SECURITY step

Avoid adding duplicate NULL/membership assertions. Continue with a source-to-test review of the publish RPC's authorization order and its membership-revocation lock, only adding a regression if a distinct uncovered interleaving is demonstrated. Live verification remains blocked by the inactive Supabase project.

### SECURITY follow-up — NULL request UUID at the RPC boundary (2026-11-30 05:31 KST)

- Test-only commit [`ee6966b6`](https://github.com/meridane/QimaTrade-MVP/commit/ee6966b65b2b4a65d12add8eec10c2a342ebce81) adds a direct-RPC case to `supabase/fixtures/qima_product_request_publish_rpc_tests.sql`: authenticated user A calls `dt_publish_product_request(NULL::uuid, userA)` and must receive `PRODUCT_REQUEST_NOT_FOUND`.
- The existing post-call state assertion then requires zero demands and the original product request to remain `draft`, covering both the NULL caller-ID and NULL request-ID denials without persistent writes.
- This is a distinct RPC argument boundary from the already validated `p_user_id = NULL` case. No application RPC, migration, grant, RLS policy, or Production data was changed.
- The code commit was pushed to the isolated SECURITY branch. At the last read, its QIMA CI and CodeQL workflow runs had not yet appeared in the commit's workflow-run list; the Vercel context showed the provider `build-rate-limit` failure. No test pass is claimed for this new assertion.

### Next SECURITY step

Wait for the QIMA CI Verify step `Run isolated QIMA security-contract fixture` and inspect its logs for the new NULL request-ID assertion. If the run is not triggered, diagnose the workflow trigger rather than treating the absence of a run as a pass.

### QIMA CI #2361 started — NULL request-ID RPC regression (2026-11-30 05:31 KST)

- Test-only commit `ee6966b65b2b4a65d12add8eec10c2a342ebce81` is under [QIMA CI #2361](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307327775) (**IN PROGRESS**) and CodeQL #2283 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307327810), **IN PROGRESS**).
- The Verify job is still at production build; PostgreSQL 16 and 17.6 jobs are still in their initial CREATE_OFFER integration/concurrency step. The new `p_request_id = NULL` fixture assertion has not run yet.
- Vercel reports provider `build-rate-limit` for this SECURITY commit. This is separate from GitHub Actions.
- No pass is claimed for the new NULL request-ID case. The expected prepared-transaction failure-injection jobs are paired with successful assertion jobs; the skipped harness is also paired with its successful assertion.

### QIMA CI #2361 progress — CodeQL completed (2026-11-30 05:31 KST)

- CodeQL #2283 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307327810)) has now completed **SUCCESS**.
- QIMA CI #2361 remains **IN PROGRESS**. Verify job `141485559946` is at browser smoke tests; PostgreSQL 16 job `141485559634` and PostgreSQL 17.6 job `141485559935` remain in their initial CREATE_OFFER integration/concurrency step.
- The new `p_request_id = NULL` RPC fixture assertion is still pending; Verify step 70 must complete the isolated QIMA security-contract fixture before it can be reported as passed. Vercel for this SECURITY code commit remains blocked by provider `build-rate-limit`.
- The expected prepared-transaction failure-injection and skipped harness outcomes are paired with successful assertions; no unexpected failure has been observed.

### QIMA CI #2361 closeout — NULL request-ID RPC regression (2026-11-30 06:18 KST)

- Test-only commit [`ee6966b6`](https://github.com/meridane/QimaTrade-MVP/commit/ee6966b65b2b4a65d12add8eec10c2a342ebce81) completed [QIMA CI #2361](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307327775) with overall **SUCCESS**. The run's actual head commit is `ee6966b6`; the current SECURITY branch head `fde39c95` adds only this journal update and prior documentation, so the code/test result is attributed to `ee6966b6`, not transferred as a fresh run on the documentation head.
- Verify job `141485559946` completed **SUCCESS** with **470 Playwright tests passed (35.2s)**. Its log explicitly contains `PASS: local QIMA security-contract fixture assertions completed.` This executes the complete disposable RPC fixture, including the new authenticated `p_request_id = NULL::uuid` case expecting `PRODUCT_REQUEST_NOT_FOUND` and the post-call no-write/state-preservation assertions.
- PostgreSQL 16 job `141485559634` and PostgreSQL 17.6 job `141485559935` both completed **SUCCESS**. PostgreSQL 16 explicitly reports `DT_MEMBERSHIPS synthetic RLS regression passed`; PostgreSQL 17.6 confirms the CREATE_OFFER compatibility suite and QA429 concurrency regression.
- CodeQL #2283 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307327810)) completed **SUCCESS**. Vercel for the SECURITY code commit remains blocked by provider `build-rate-limit`, independently of GitHub Actions.
- Prepared-transaction failure-injection jobs report their expected injected **FAILURE** outcomes and the dedicated assertion jobs are **SUCCESS**; the skipped harness is **SKIPPED** by design with its assertion **SUCCESS**. No unexpected failed job remains.
- This closes the synthetic fixture validation only. It does not prove a Production vulnerability or the live Supabase RLS/ACL state. No application RPC, migration, Production data/schema, secret, grant, persistent policy, Production deployment, merge, force-push, or protection-rule change was made.

### Next SECURITY step

Keep the current authorization-order and membership-revocation tests as the regression baseline. Do not add more NULL cases unless a distinct state transition or uncovered branch is identified. Live verification remains blocked by the inactive Supabase project.

---

### QIMA CI #2363 closeout — membership-revocation interleaving (2026-11-30 07:40 KST)

- SECURITY code HEAD 812a035ff53a75caed10905f99fbec547a5739fb completed [QIMA CI #2363](https://github.com/meridane/QimaTrade-MVP/actions/runs/46311924858) with overall **SUCCESS**. Verify job 141500023965 completed with **470 Playwright tests passed (38.2s)** and the isolated security fixture passed.
- The Verify log explicitly contains both the existing lock-order regression markers and the new marker: PASS: membership revocation between request lookup and FOR KEY SHARE is rejected without a demand write. The fixture's final marker is PASS: local QIMA security-contract fixture assertions completed.
- PostgreSQL 16 job 141500024086 and PostgreSQL 17.6 job 141500024130 both completed **SUCCESS**. The PG16 log explicitly reports DT_MEMBERSHIPS synthetic RLS regression passed; PG17.6 completed its CREATE_OFFER compatibility suite.
- CodeQL #2285 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46311924871)) completed **SUCCESS**. Vercel for the code HEAD is blocked by the provider's build-rate-limit; this is separate from GitHub Actions.
- The new race test uses a disposable database only. It confirms that, while the publish RPC waits for the request-row lock, a membership deletion can commit; after the request lock is released, the RPC must return PRODUCT_REQUEST_NOT_FOUND and leave the request in draft with no new demand. This is a synthetic contract test, not evidence of a Production vulnerability or live policy state.
- No application RPC, migration, Production data/schema, secret, grant, RLS policy, or persistent configuration was changed.

### SECURITY test-hardening follow-up — verify the exact blocking backend

- Commit [01077841](https://github.com/meridane/QimaTrade-MVP/commit/0107784162384ebe00ebb0daac5771aa21409387) tightens tests/sql/test-product-request-publish-revocation-before-membership-lock.sh: it captures the request-row holder's PostgreSQL backend PID and requires pg_blocking_pids(publish_pid) to contain that exact PID before revoking membership.
- This prevents an unrelated lock wait from satisfying the test's synchronization condition. The assertion is more specific; the RPC, migration and production database remain untouched.
- [QIMA CI #2364](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318863726) is **IN PROGRESS** for commit 01077841. CodeQL #2286 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318863683)) completed **SUCCESS**. At this checkpoint Verify is running browser tests and PostgreSQL 16/17.6 integration jobs are still active. No pass is claimed yet for the exact-blocker assertion.

### Next SECURITY step

Wait for CI #2364. Require the isolated QIMA security fixture to pass with the exact-blocker assertion and inspect its log marker. Keep all concurrency tests synthetic and disposable; live Supabase verification remains blocked by the inactive QIMA project.


### QIMA CI #2364 progress — exact request-row blocker assertion (2026-11-30 07:42 KST)

- Verify job 141522046849 has completed **SUCCESS** with **470 Playwright tests passed (38.7s)**. Its log explicitly reports PASS: membership revocation between request lookup and FOR KEY SHARE is rejected without a demand write, followed by PASS: local QIMA security-contract fixture assertions completed. This executes the updated exact-blocker check in commit 01077841.
- CodeQL run 46318863683 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318863683)) completed **SUCCESS**.
- PostgreSQL 16 job 141522046755 and PostgreSQL 17.6 job 141522046495 remain **IN PROGRESS** at full CREATE_OFFER runner write-privilege characterization. The overall QIMA CI #2364 is therefore not yet closed.
- Vercel on the latest SECURITY documentation HEAD is **SUCCESS**; the earlier build-rate-limit on code commit 812a035 is historical and no longer represents the current branch status.
- No new application/RPC/migration or Production change was made. The race test remains a disposable synthetic regression, not evidence of a Production vulnerability.

### Next SECURITY step

Wait for both PostgreSQL jobs in #2364. If they succeed, close the run while retaining the distinction that the new security-specific race assertion ran in the Verify fixture, whereas the PG16/17 jobs cover the separate CREATE_OFFER integration suites.


### QIMA CI #2364 closeout — exact request-row blocker assertion (2026-11-30 08:15 KST)

- GitHub Actions run [#2364](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318863726) completed with overall **SUCCESS** for the SECURITY PR event. The event identifies PR #27 head `a8bdad7fc9327550386c3519bfacb390586a68f4` and code/test commit `0107784162384ebe00ebb0daac5771aa21409387`.
- Verify job `141522046849` completed **SUCCESS** with **470 Playwright passed (38.7s)**. Its isolated fixture log explicitly reports: `PASS: membership revocation between request lookup and FOR KEY SHARE is rejected without a demand write.` The final fixture marker is also PASS.
- PostgreSQL 16 job `141522046755` and PostgreSQL 17.6 job `141522046495` both completed **SUCCESS**. These jobs validate their CREATE_OFFER integration/compatibility suites; the security-specific revocation race runs in the Verify fixture.
- CodeQL run [46318863683](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318863683) completed **SUCCESS**.
- Prepared-transaction setup/cleanup failure-injection jobs report their expected FAILURE outcomes; dedicated assertion jobs are SUCCESS. The intentionally skipped harness is SKIPPED and its assertion is SUCCESS. No unexpected failed job remains.
- The exact-blocker assertion was executed on the disposable fixture. It does not establish a Production vulnerability or live Supabase RLS state. The Vercel status on the current SECURITY branch is independently affected by the provider build-rate limit.
- No RPC implementation, migration, Production data/schema, secret, grant, persistent RLS policy, Production deployment, merge, force-push, or protection-rule change was made.

### Next SECURITY step

Retain the current membership-revocation interleavings as the baseline. Do not add more near-duplicate race tests without a distinct uncovered state transition. Live RLS/ACL verification remains blocked by the inactive Supabase project.

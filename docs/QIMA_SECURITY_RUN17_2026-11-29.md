# QimaTrade — SECURITY Run17: dt_memberships RLS audit and regression

Date: 2026-11-29 (Asia/Seoul)

## Scope and baseline

- Repository: `meridane/QimaTrade-MVP`
- Main PR: [#26 CREATE_OFFER](https://github.com/meridane/QimaTrade-MVP/pull/26)
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`
- Mission PR: [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)
- PR #26 HEAD re-read: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, OPEN / DRAFT / not merged.
- PR #26 HEAD checks: QIMA CI #2036 SUCCESS; CodeQL #1962 SUCCESS.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was not rewritten; the large-file content endpoint returned no body, so the exact PR #26 commit diff and migration history were used for this focused review.

## Route-level review

Reviewed:
- `app/api/product-requests/publish/route.ts`
- `tests/e2e/product-request-publish-route-contract.spec.ts`

The route:
- obtains the user through `supabase.auth.getUser()`;
- queries `dt_memberships` with `.eq("user_id", authData.user.id)`;
- does not accept a tenant identifier from the request body;
- deduplicates memberships and rejects zero or multiple distinct tenants before action RPC execution;
- fails closed on membership lookup errors;
- returns a generic error for unexpected upstream failures.

The existing test suite already covers unauthenticated ordering, membership lookup failure, duplicate membership rows, null/ambiguous tenant IDs, multi-tenant rejection, upstream connection resets, and structured RPC diagnostic masking. No duplicate route test was added.

## RLS source audit

Inspected the versioned migrations at PR #26 HEAD:

- `supabase/migrations/20260829090000_create_decision_tree_v1.sql`
  - creates `public.dt_memberships`;
  - enables RLS on that table;
  - defines `dt_memberships_select` for `authenticated` with `USING (user_id = auth.uid())`;
  - defines `dt_tenants_select` through `dt_has_tenant_access(id)`.
- `supabase/migrations/20260901090000_security_gate_dt_v1.sql`
  - defines `dt_has_tenant_access(uuid)` as `SECURITY DEFINER`;
  - pins `search_path = public`;
  - checks both tenant ID and `auth.uid()`;
  - revokes PUBLIC EXECUTE and grants EXECUTE to `authenticated`.

Source-level conclusion: the versioned policy is scoped to the authenticated user's own membership rows, and the application route independently filters by the same authenticated user ID. The helper's ACL hardening is present in the migration history.

This is a repository/migration review only. It does not prove that these migrations or grants are currently deployed in Supabase Production.

## New disposable regression

Files changed:

- `tests/sql/legacy-messages-migration-fixture.sql`
- `tests/sql/run-legacy-messages-rls-regression.sh`
- `tests/sql/dt-memberships-rls-regression.sql` (new)

The existing disposable RLS runner now:
1. creates a minimal synthetic `auth.users(id)` table in its isolated migration database;
2. applies `20260829090000_create_decision_tree_v1.sql`;
3. applies `20260901090000_security_gate_dt_v1.sql`;
4. runs the new membership RLS assertions.

The new SQL regression grants table privileges in the disposable database so the checks exercise RLS rather than stopping at table ACLs. It verifies:

- RLS is enabled on `dt_memberships`;
- `authenticated` user A sees only tenant A's membership and tenant;
- user B sees only tenant B's membership and tenant;
- `dt_has_tenant_access` returns true only for the caller's own tenant;
- authenticated INSERT is denied and UPDATE/DELETE cannot affect rows without write policies;
- `anon` sees no membership or tenant rows and cannot execute the helper;
- the owner still sees exactly the two original membership rows after denied writes.

Commits:
- `20ac1cf6caae9cd519609ee14eae03fe195434ea` — add disposable `auth.users` fixture;
- `5c474bf9476177c4d9ec27dc7408e01dfec6c35d` — add membership RLS regression;
- `e72bc8de13d5a4293e2ac097763490e87ac29894` — wire migrations and regression into existing CI runner;
- `5d93e1bd30df4b00b59193ccfdda1daf67383e94` — use portable row-count assertions instead of relying on `min(uuid)`.

## Validation status

- The prior route diagnostic-masking CI [#2337](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261531204) completed successfully on Verify, PostgreSQL 16, PostgreSQL 17.6, and CodeQL #2260.
- The new membership RLS runner has been pushed. A new QIMA CI run and CodeQL run are expected from the latest code commit; results are **PENDING** until GitHub Actions completes.
- No local PostgreSQL runtime was available in this environment. The new regression is not declared passed before CI.
- All SQL uses the runner's disposable `qima_message_migration_test` database; no production connection is used.

## CI startup — membership RLS regression pending

- The new code commit `5d93e1bd30df4b00b59193ccfdda1daf67383e94` triggered QIMA CI run `46275144319` and CodeQL run `46275144205`.
- QIMA CI is still **PENDING** with no jobs published at the latest read; CodeQL is **IN PROGRESS**.
- The current PR #27 HEAD is the subsequent documentation-only `[skip ci]` commit `1182a693`. No result is attributed to the new migration-backed RLS test until the code-commit workflow completes.

## Environment blocker and risk classification

The Supabase project QIMA (`yyulzlnrfcbaxovzjbnh`) remains `INACTIVE` in the connected project list. Therefore live table RLS, deployed migration history, grants, and policies cannot be independently inspected.

- Confirmed: the repository contains the RLS-enabled table definition and a user-scoped SELECT policy.
- Confirmed: the route's source filters memberships by the authenticated user ID.
- Not confirmed: deployed Production RLS/ACL state or any exploitable Production vulnerability.
- No vulnerability is declared from these synthetic tests.

## Next step

Wait for the new SECURITY CI run. Require both PostgreSQL versions to pass the new migration-backed membership RLS regression and the existing route tests. If successful, close this checkpoint as source-level plus disposable-runtime validation, while keeping live Production verification blocked until an authorized active staging environment is available.

## Safety

No Supabase Production data, migration, secret, grant, RLS policy, or configuration was modified. No Production deployment, PR merge, force-push, or branch-protection change was performed.


## Follow-up — disposable runner guard aligned with added RLS migrations (2026-11-30)

- QIMA CI run [#2344](https://github.com/meridane/QimaTrade-MVP/actions/runs/46275122795) on code commit `e72bc8de` and [#2345](https://github.com/meridane/QimaTrade-MVP/actions/runs/46275144319) on `5d93e1bd` both completed with the Verify job and PostgreSQL 17.6 job **SUCCESS**, while the PostgreSQL 16 integration job failed at `Verify legacy migration runner rejects unsafe database URLs`.
- The exact failure was a stale mock contract in `tests/sql/test-legacy-messages-runner-guard.sh`: the SECURITY branch had extended `run-legacy-messages-rls-regression.sh` to invoke the two Decision Tree membership migrations and `dt-memberships-rls-regression.sql`, but the runner-guard mock still rejected those newly valid `psql -f` calls as unexpected (exit 90). This was a disposable test-harness mismatch, not a PostgreSQL authorization failure.
- Corrected the mock to accept and record `20260829090000_create_decision_tree_v1.sql`, `20260901090000_security_gate_dt_v1.sql`, and `dt-memberships-rls-regression.sql`. The success-path expected event sequence now asserts all three calls in order; the injected migration-failure path still requires early exit and the EXIT cleanup.
- Fix commit: [`7b05d5f1`](https://github.com/meridane/QimaTrade-MVP/commit/7b05d5f171eee4de1bcaeb6bcc09d029ea0cbeaf). A new QIMA CI run is required before the membership RLS regression is considered validated.
- The previous #2344/#2345 PostgreSQL 17.6 jobs passed, but the new RLS migration-backed test was not reached on PostgreSQL 16 because the guard test stopped the job first. No pass is inferred for the new regression.
- No Production schema/data, migration, secret, grant, RLS policy, or persistent configuration was changed. All new RLS assertions remain in the disposable CI database.


## CI #2346 progress — runner-guard correction under validation (2026-11-30)

- Fix commit [`7b05d5f1`](https://github.com/meridane/QimaTrade-MVP/commit/7b05d5f171eee4de1bcaeb6bcc09d029ea0cbeaf) triggered [QIMA CI #2346](https://github.com/meridane/QimaTrade-MVP/actions/runs/46282649857) and [CodeQL #2269](https://github.com/meridane/QimaTrade-MVP/actions/runs/46282649675).
- Verify completed **SUCCESS** with **470 Playwright tests passed (35.8s)**; TypeScript, dependency audit, production build, browser smoke tests, and the isolated QIMA security fixture all succeeded.
- PostgreSQL 16 and PostgreSQL 17.6 have each completed the first 25 steps and are still running the full CREATE_OFFER runner write-privilege characterization. The previously failing legacy migration runner URL-guard step and the new membership RLS migration regression have **not yet been reached** in this run; no pass is claimed for them yet.
- CodeQL #2269 remains **IN PROGRESS** at this checkpoint.
- The two prepared-transaction failure-injection jobs are expected FAILURE outcomes and their independent blocking assertion jobs are SUCCESS; the skipped-result harness is intentionally SKIPPED and its assertion succeeded.
- Next: require the PostgreSQL 16 integration job to pass the legacy migration runner guard and execute the added Decision Tree migrations plus `dt-memberships-rls-regression.sql`. The current PostgreSQL 17.6 compatibility job does not invoke this legacy migration runner; it must independently pass its CREATE_OFFER compatibility suite. Do not claim the new RLS regression was tested on PostgreSQL 17.6 unless that job is explicitly extended.


## Scope clarification — RLS runner coverage

The workflow step list confirms that `Run isolated legacy messages RLS regression tests` belongs to the PostgreSQL 16 integration job. The PostgreSQL 17.6 compatibility job currently runs the CREATE_OFFER compatibility suite and does not invoke `run-legacy-messages-rls-regression.sh`. Therefore, the new migration-backed `dt_memberships` RLS regression is required on PostgreSQL 16 only in the current workflow; PostgreSQL 17.6 success must not be represented as an RLS regression result.

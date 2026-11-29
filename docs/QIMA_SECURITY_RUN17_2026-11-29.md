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

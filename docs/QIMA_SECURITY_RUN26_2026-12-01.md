# QimaTrade SECURITY — Run26 (2026-12-01)

## Scope and provenance

- Repository: `meridane/QimaTrade-MVP`
- Mission branch before this run: `work/qima-security-error-boundary-20261127-0441`
- Verified prior branch HEAD: `e27cd4f2f746445f7eec9173d7d1ba1830bd65b3`
- PR #26 source HEAD remains `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- This checkpoint is isolated to the SECURITY branch. No PR #26 branch, other mission branch, Supabase Production object, or protection rule was changed.

## Defensive RPC owner-boundary audit

Reviewed the branch-local sources:

- `supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql`
- `supabase/migrations/20260829110000_product_request_to_demand_bridge_v1.sql`
- `supabase/migrations/20260829100000_product_requests_v1.sql`
- `supabase/fixtures/qima_product_request_publish_rpc.sql`
- `supabase/fixtures/qima_product_request_publish_rpc_tests.sql`
- `tests/sql/test-product-request-publish-membership-contract.sh`
- `tests/sql/test-product-request-publish-membership-lock.sh`
- `tests/sql/test-product-request-publish-revocation-before-membership-lock.sh`

The reviewed `dt_publish_product_request(uuid, uuid)` body currently:

1. Rejects a null `auth.uid()` and a caller-supplied `p_user_id` that differs from it.
2. Selects the request by request ID, owner user ID, and membership in that exact request tenant.
3. Locks the request row and then takes `FOR KEY SHARE` on the exact membership row, closing the tested revocation window.
4. Returns the persisted demand for an already-published request whose `demand_id` remains non-null.
5. Uses schema-qualified `public.*` relations and `auth.uid()`.
6. Revokes EXECUTE from PUBLIC and anon, then grants EXECUTE to authenticated.
7. Declares `SECURITY DEFINER` and `SET search_path = public`.

### Small test-only hardening added

The prior SQL fixture checked effective EXECUTE privileges and RLS but did not explicitly assert the function's owner boundary.

Added a catalog assertion to `supabase/fixtures/qima_product_request_publish_rpc_tests.sql` that fails unless:

- the exact RPC exists;
- it remains SECURITY DEFINER;
- its function-local `search_path=public` setting is present;
- its owner is neither `anon` nor `authenticated`;
- neither client-facing role is a member of the owner role.

This is a disposable PostgreSQL fixture assertion. It does not query or establish the actual Production function owner.

## Lifecycle contract questions — deliberately not changed

Two code/schema behaviors require a product decision before changing the RPC:

1. `product_requests.status` permits `draft`, `published`, and `closed`, while the publish function's initial lookup does not require `status = 'draft'`. A closed row with a null `demand_id` therefore appears eligible for publication in the current function body.
2. The bridge migration declares `product_requests.demand_id` with `ON DELETE SET NULL`. If a linked demand is deleted, the request's status is not reset by that FK action; a later publish call can enter the create-demand path again.

These are confirmed source/schema control-flow facts, not evidence of a Production exploit or of an incorrect business policy. No behavior was changed pending the intended lifecycle rule.

## Validation

- Existing SECURITY code/test snapshot `a532c429ddcb41e5d34a7254572a2bebda30326f`: QIMA CI #2419 **SUCCESS**, 476/476 Playwright; TypeScript, audit, build, Chromium, fixture security, PostgreSQL 16 and 17.6 all successful; CodeQL #2341 **SUCCESS**.
- This run adds a new SQL fixture assertion after that validated snapshot. Its result is **PENDING** until a new QIMA CI run completes.
- No local Docker/PostgreSQL execution is claimed in this checkpoint.
- Synthetic fixtures do not prove Production ownership, grants, RLS state, or exploitability.

## Safety

- No Supabase Production data or schema was read or modified.
- No migration was applied to Production.
- No secrets, grants, RLS policies, or persistent configuration were changed.
- No Production deployment, PR merge, force-push, or branch-protection change.


## Next audit candidate — Decision Tree answer RPC revocation window

Source review of `supabase/migrations/20260901090000_security_gate_dt_v1.sql` found this order in `dt_submit_answer`:

1. Check membership with a non-locking `SELECT EXISTS` using the session tenant.
2. Lock the owned session row with `FOR UPDATE`.
3. Continue with duplicate/revision/rule checks and write observations/transitions.
4. No second exact-membership check or membership row lock appears after the session lock in this function body.

A concurrent membership deletion may therefore commit after the first membership check while the RPC is waiting for the session row, after which the function may continue using the earlier authorization result. This is a **TOCTOU race hypothesis from source inspection**, not a confirmed vulnerability and not evidence of Production exploitation.

Recommended next non-production step: build a deterministic two-session PostgreSQL regression using a synthetic session-row lock, revoke the exact membership while the RPC is blocked, then verify that the RPC fails closed without changing revision/observations/transitions. If reproduced, add a branch-local additive migration that rechecks and takes `FOR KEY SHARE` on the exact membership after acquiring the session lock, plus the regression. Do not alter Production or infer its current deployed migration state.


## CI #46586464415 failure diagnosis and fixture correction — 2026-12-01

- The current SECURITY branch run was re-read from GitHub. QIMA CI [#46586464415](https://github.com/meridane/QimaTrade-MVP/actions/runs/46586464415) completed **FAILURE** in the Verify job; the isolated CREATE_OFFER PostgreSQL 16 and PostgreSQL 17.6 jobs both completed **SUCCESS**. CodeQL [#46586464414](https://github.com/meridane/QimaTrade-MVP/actions/runs/46586464414) completed **SUCCESS**.
- The failing step was the isolated QIMA security-contract fixture. Its PostgreSQL parser reported `syntax error at or near "declare"` in `supabase/fixtures/qima_product_request_publish_rpc_tests.sql`.
- Root cause was a malformed closing dollar-quote introduced with the RPC-owner assertion: the preceding anonymous `DO $$` block had been changed from `$$;` to `$;`. The next `DO` block's `DECLARE` was consequently parsed in the wrong context. This is a test-fixture syntax defect, not an application/RPC authorization failure.
- The first update attempt created commit `21b594d84fbbecb938260920772ef7820d591b35` without changing the fixture content; a re-read caught that the delimiter was still `$;`. The actual correction is now committed as `495fc669fb83adb051ecb168d1d163590a493fe7`, changing only that terminator to `$$;`. The catalog assertion itself is unchanged. A fresh PR-triggered QIMA CI run is required before claiming the fixture or the owner-boundary assertion passes.
- No migration, application code, Production data/schema, secret, grant, RLS policy, deployment, merge, force-push, or protection rule was changed.


## Fixture syntax regression guard and fresh CI — 2026-12-01

- Corrected the malformed first anonymous `DO` block terminator in `supabase/fixtures/qima_product_request_publish_rpc_tests.sql` from `$;` to `$$;` in commit [`495fc669`](https://github.com/meridane/QimaTrade-MVP/commit/495fc669fb83adb051ecb168d1d163590a493fe7).
- Added a static regression guard in `tests/sql/test-product-request-publish-membership-contract.sh` (commit [`600afbaa`](https://github.com/meridane/QimaTrade-MVP/commit/600afbaa7468809e1e2008b56fae1754479d3df4)) and moved that preflight before the PostgreSQL fixture is executed in `scripts/test-qima-security-fixture.sh` (commit [`64e3cdd`](https://github.com/meridane/QimaTrade-MVP/commit/64e3cdd78ce7aca634638c9f5a6caceeefd5e24d)). The guard rejects the previously malformed `$;` form before the SQL fixture is sent to PostgreSQL.
- The first version of the static guard failed in QIMA CI [#46590827951](https://github.com/meridane/QimaTrade-MVP/actions/runs/46590827951) before the SQL fixture was executed: the generated guard compared against single-dollar markers and rejected the valid double-dollar block. Playwright completed **476/476**; the separate PostgreSQL 16/17 CREATE_OFFER integration jobs were still running at the last observation.
- Reworked the guard to construct the delimiter with `sprintf("%c%c", 36, 36)` and the owner marker with character codes in commit [`67196c4d`](https://github.com/meridane/QimaTrade-MVP/commit/67196c4d26bb1006bf85bf749b9f1977c0c6a664). A local shell-level AWK check now passes the valid double-dollar sample and rejects the malformed single-dollar sample. This validates the guard logic only, not PostgreSQL execution.
- New QIMA CI [#46591227242](https://github.com/meridane/QimaTrade-MVP/actions/runs/46591227242) is **QUEUED** on code/test HEAD `67196c4d`; CodeQL [#46591227226](https://github.com/meridane/QimaTrade-MVP/actions/runs/46591227226) is **IN PROGRESS**. The owner-boundary SQL assertion remains unvalidated until this new run reaches and completes the fixture step.
- The earlier QIMA CI [#46586464415](https://github.com/meridane/QimaTrade-MVP/actions/runs/46586464415) failed on the SQL fixture's malformed terminator; #46590827951 exposed a separate defect in the new static guard. Neither failure is evidence of an application authorization exploit.
- No application RPC, migration, Production data/schema, secret, grant, persistent RLS policy, Production deployment, PR merge, force-push, or protection rule was changed in this correction.


---

## Decision Tree membership revalidation — 2026-12-01

- A control-flow review of `public.dt_submit_answer(uuid, uuid, integer, uuid, text, text, uuid)` found that the function checked `dt_memberships` before taking `FOR UPDATE` on the session, but did not revalidate membership after waiting for that session lock. This is a TOCTOU hypothesis from the reviewed code order; it is not evidence of a deployed Production exploit.
- The final branch keeps the already-released `20260901090000_security_gate_dt_v1.sql` migration unchanged. An additive migration, `supabase/migrations/20261201170000_revalidate_dt_submit_answer_membership.sql`, now repeats the exact tenant/user membership lookup with `FOR KEY SHARE` immediately after the session row lock and returns the existing non-disclosing `SESSION_NOT_FOUND` error if the row is gone. The membership row remains locked until the answer transaction commits.
- The additive migration is intentionally limited to the function definition and its EXECUTE ACL statements. It does not alter tables, data, RLS policies, secrets, or Production configuration.
- Added an isolated database path to `scripts/test-qima-security-fixture.sh`: it creates `qima_dt_submit_test`, applies the canonical Decision Tree schema and Security Gate migrations, applies the additive migration, loads synthetic users/tenant/tree/session/rule rows, runs the two-connection regression, then drops the database with `DROP DATABASE ... WITH (FORCE)` and verifies it is absent. This database is separate from the simplified product-request publish fixture to avoid schema collisions.
- Added `tests/sql/test-dt-submit-answer-membership-revocation-race.sh`. Phase 1 holds the session row, waits until the authenticated RPC is blocked by that exact backend, revokes membership in a third connection, then requires the resumed RPC to return `SESSION_NOT_FOUND` without observations, transitions, or session changes. Phase 2 requires a concurrent membership DELETE to time out while a successful answer transaction retains `FOR KEY SHARE`, then confirms revocation succeeds after commit and later answers are denied without further writes.
- The first end-to-end run of this new fixture, QIMA CI [#46602062313](https://github.com/meridane/QimaTrade-MVP/actions/runs/46602062313), has Verify **SUCCESS**: **480 Playwright tests passed**, the isolated security fixture completed, and the new two-phase Decision Tree race script printed all three PASS assertions. This run was on interim commit `3dbd44f`, when the same recheck was temporarily present in the historical migration. The historical migration was subsequently restored unchanged and the fix moved to the additive migration; therefore this run validates the fixture and test logic, but does not yet validate the final additive-migration sequence. The separate PostgreSQL 16 and 17.6 CREATE_OFFER jobs were still running at this checkpoint.
- Final additive-migration code/test HEAD is `e1953f4cb510098aab7d083051898567a04ca09c`. Its QIMA CI [#46602273613](https://github.com/meridane/QimaTrade-MVP/actions/runs/46602273613) is **PENDING** behind the preceding PR run. CodeQL [#46602273686](https://github.com/meridane/QimaTrade-MVP/actions/runs/46602273686) is **SUCCESS**. Vercel's combined status is **FAILURE** with the provider URL indicating an account build-rate limit; this is not a reported application build/test failure.
- The earlier fixture-owner closeout QIMA CI [#46591227242](https://github.com/meridane/QimaTrade-MVP/actions/runs/46591227242) is **SUCCESS**: Verify, PostgreSQL 16, PostgreSQL 17.6 and CodeQL all completed successfully; Verify reports **476 Playwright tests passed**. The fixture's SECURITY DEFINER owner and search_path assertion completed without error.
- The synthetic concurrency test characterizes the canonical migration in a disposable PostgreSQL database only. It does not establish the deployed Supabase function definition or Production membership behavior, and no Production vulnerability is declared confirmed. The QIMA Supabase project remains inactive; no Production data, migration, grant, policy, secret or deployment was touched.
- No change was made to TESTS, PERFORMANCE, QUALITY, PR #26, its branch, or repository protection settings. No PR was merged.

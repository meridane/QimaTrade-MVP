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

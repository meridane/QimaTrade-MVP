# QimaTrade — TESTS Run17: stabilize QA429 concurrency observation on PostgreSQL 17.6

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- Mission PR: [#28 TESTS](https://github.com/meridane/QimaTrade-MVP/pull/28)
- Investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-tests-publish-runtime-20261127-0441`
- Starting documentation HEAD: `8409913b2cf8e7bda84095fd9d1d625a47e8ff54`

## Initial verification

- PR #26 was re-read as OPEN / DRAFT / not merged, branch `fix/create-offer-status-contract`, base `main`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, mergeable true.
- PR #26 HEAD checks: QIMA CI #2036 SUCCESS and CodeQL #1962 SUCCESS.
- The canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` was checked through the exact HEAD commit diff. Its large GitHub contents response remains empty; no canonical file replacement was attempted.
- PR #28 current head before this change was `8409913b2cf8e7bda84095fd9d1d625a47e8ff54`.

## CI #2342 findings

- [QIMA CI #2342](https://github.com/meridane/QimaTrade-MVP/actions/runs/46269829376) completed the Verify job successfully: **474 Playwright passed**.
- PostgreSQL 16 integration/privilege job: **SUCCESS**.
- PostgreSQL 17.6 compatibility job: **FAILURE** in the runner-privilege harness while executing the full disposable CREATE_OFFER suite as the QA374 ADMIN OPTION-only role.
- The failure was not an authorization rejection. The runner completed the QA429 same-key calls successfully, but the timing observer reported `0|0|0|0` instead of observing one granted and one waiting advisory lock.
- The log therefore identifies a concurrency-observation timing failure in the disposable harness. It does not establish a CREATE_OFFER production defect or a Supabase Production authorization issue.
- CodeQL #2265: **SUCCESS**.
- The deliberately failing prepared-transaction simulation jobs and the skipped-result harness remain expected; their separate assertion jobs succeeded.

## Narrow test-fixture adjustment

File changed:

- `tests/sql/fixtures/create-offer-schema.sql`

The fixture's test-only delay is now 1.5 seconds for:
- existing `Concurrent Intertenant Offer %` scenarios; and
- the exact QA429 fixture offer name `QA429 Concurrent Identical Offer`.

Other fixture offers retain the existing 0.5-second delay.

This gives the second psql client a wider window to connect and expose its queued transaction-scoped advisory lock on slower CI runners. The change affects only the disposable SQL fixture; no application RPC, migration, production schema, or business contract changed.

Commit:

- `c39458f0e5c538293376f252e46fdc4661ba2d8f` — `test(sql): widen QA429 same-key concurrency observation window`

## Validation status

- The new fixture change has been pushed to the TESTS branch.
- A new QIMA CI run is expected from the code/test commit; its PostgreSQL 16 and 17.6 results are **PENDING** until GitHub Actions reports them.
- No local PostgreSQL test was run in this environment.
- Do not treat the QA429 timing diagnosis as confirmed root cause until the adjusted runner passes on both PostgreSQL versions. The observed missed lock window is confirmed; process-startup timing is the working hypothesis.

## CI #2343 progress — 2026-11-29

- Code/test commit `c39458f0e5c538293376f252e46fdc4661ba2d8f` triggered [QIMA CI #2343](https://github.com/meridane/QimaTrade-MVP/actions/runs/46274814221) and [CodeQL #2265](https://github.com/meridane/QimaTrade-MVP/actions/runs/46274814130).
- Verify completed **SUCCESS** with **474 Playwright tests passed (36.0s)**; dependency audit, TypeScript, production build and browser smoke checks succeeded.
- CodeQL #2266 is **SUCCESS**.
- PostgreSQL 16 and PostgreSQL 17.6 jobs both completed **SUCCESS** (48/48 and 33/33 steps). Their logs explicitly report **QA429 PASS**: both concurrent identical same-key requests returned the same committed result, and one idempotency row, execution, offer and success event remained; a later replay matched. Both versions also report the QA483 disposable characterization PASS.
- The current PR #28 HEAD is documentation-only after the code/test commit. The complete CI result applies to code/test commit `c39458f0`; the subsequent `[skip ci]` commits only record progress.

## Blockers and next step

- QA340 remains blocked on the product owner's decision about reusing the same idempotency key after an ambiguous POST outcome versus creating a new draft.
- Next: inspect the new CI run, verify QA429's `2|1|1|1` observation on PostgreSQL 16 and 17.6, then confirm the complete QA374/QA377/QA378/QA379/QA380/QA381 runner sequence.
- If PostgreSQL 17.6 still misses the observation, replace the time-based overlap with an explicit disposable-fixture synchronization barrier rather than increasing sleeps repeatedly.

## Safety

- No Supabase Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
- The tests use disposable PostgreSQL containers and synthetic fixture identities only.

## Final CI #2343 closeout — 2026-11-30

- QIMA CI [#2343](https://github.com/meridane/QimaTrade-MVP/actions/runs/46274814221) is **SUCCESS** on code/test commit `c39458f0`; CodeQL [#2266](https://github.com/meridane/QimaTrade-MVP/actions/runs/46274814130) is **SUCCESS**.
- Verify: **474 Playwright passed (36.0s)**; npm audit, TypeScript, Next.js build, Chromium and the isolated security fixture succeeded.
- PostgreSQL 16: **SUCCESS** (48/48 steps). PostgreSQL 17.6: **SUCCESS** (33/33 steps). Both logs explicitly report `QA429 PASS` for the concurrent identical same-key requests and subsequent replay. Both also report the QA483 disposable characterization PASS.
- The QA429 delay adjustment is validated on both CI versions. It remains confined to `tests/sql/fixtures/create-offer-schema.sql`; no application lock, RPC, migration, or business contract was changed.
- The new blank-request-ID regression is included in the branch code before `c39458f0`; the complete Verify job is green. The branch's current HEAD is the later documentation-only commit `2b425b18`.
- QA340 remains a product decision blocker: retry with the same idempotency key after an ambiguous POST versus creating a new draft. No policy was selected.


## Log cross-check correction — CI #2343 job IDs (2026-11-30)

The initial closeout was rechecked against the actual job IDs returned by QIMA CI #2343 (not similarly numbered jobs from an older run):

- Verify job `141383567256`: **474 Playwright passed (36.0s)**. The log explicitly includes `PUBLISH_PRODUCT_REQUEST runtime rejects blank request IDs before the publish RPC` as test 119, **PASS**.
- PostgreSQL 16 job `141383566965`: **SUCCESS**, 48 steps. The log explicitly reports `QA429 PASS` for two concurrent identical same-key requests and subsequent replay.
- PostgreSQL 17.6 job `141383567311`: **SUCCESS**, 33 steps. The log explicitly reports the same `QA429 PASS`.
- CodeQL #2266: **SUCCESS**.

This corrects the earlier provisional count of 440 / 38.4s, which came from an unrelated job ID and must not be used for CI #2343. The authoritative count for #2343 is **474 / 36.0s**.

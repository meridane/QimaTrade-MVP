# QimaTrade SECURITY — Run 14 (2026-11-29)

## Starting point
- Main PR: #26, branch `fix/create-offer-status-contract`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- Mission PR: #27, OPEN / DRAFT / mergeable.
- Current code HEAD: `c7093cfb8984a607a479466826e7e9768db4df3b`.
- Follow-up code HEAD after QA94 and regex-literal correction: `1b69dd70ba944eca982fb244bfa2740c8010c6ec`.

## QA430 — required offer name at the authenticated RPC boundary
- Source review confirmed `execute_create_offer_v1` is executable by `authenticated` through the supported RPC wrapper, while the SQL function previously checked quantity, price and currency but did not reject a NULL/blank `p_name`.
- The application server action already rejects a blank offer name. The database RPC therefore had a validation inconsistency for direct authenticated RPC callers.
- Branch-only migration change in `supabase/migrations/20261129002000_harden_create_offer_tenant_membership_lock.sql`: after membership authorization, reject NULL or POSIX-whitespace-only names with `OFFER_NAME_REQUIRED` (`p_name IS NULL OR p_name ~ '^[[:space:]]*
- Added `tests/sql/test-create-offer-required-name.sql`. It runs as `authenticated` against the disposable `qima_test` fixture using spaces, tab and newline characters; it expects the domain error, asserts no idempotency row, execution, offer or event was written, and rolls back. Existing QA94's NULL-name atomicity assertion was updated to expect the same early domain error.
- Added the test to `tests/sql/run-create-offer-integration.sh`.
- Added `OFFER_NAME_REQUIRED` to the server-action public domain-code allowlist and a mapper assertion.

## Commits
- `6b5ab3d3` — branch-only RPC validation guard.
- `bc2939cd` — public error allowlist.
- `d4145c7c` — QA430 SQL regression.
- `21f85352` — integration runner wiring.
- `c7093cfb` — public error mapper regression assertion.
- `bb52950c` — update QA94's NULL-name atomicity expectation.
- `c9b5e87b` — reject all POSIX whitespace-only names.
- `77c51bb5` — extend QA430 to spaces, tabs and newlines.
- `1b69dd70` — restore the complete PostgreSQL POSIX-whitespace regex literal after the next CI exposed a truncated string.

## Validation state
- QIMA CI #2309 Verify: SUCCESS, **467 Playwright tests passed (36.0s)**. Its PostgreSQL 16 and 17.6 jobs first passed QA430, then failed because existing QA94 still expected a table NOT NULL violation (SQLSTATE 23502) for a NULL name. The new guard correctly returned `OFFER_NAME_REQUIRED`; QA94 was updated to assert the earlier validation and retain its no-write checks.
- QIMA CI #2311: both PostgreSQL jobs failed before the SQL assertions because the regex literal in the migration was truncated, producing `unterminated quoted string` at the end of the function. This was a source-generation/replacement defect, not a PostgreSQL behavior or data failure. The literal is now corrected in commit `1b69dd70`.
- Follow-up QIMA CI #2312 for corrected code HEAD `1b69dd70`: PENDING with no jobs published at the latest read. CodeQL #2235: IN PROGRESS. CodeQL #2234 on the pre-literal-fix code snapshot: SUCCESS; #2232 also SUCCESS.
- Vercel: FAILURE with external `build-rate-limit`; not an application test result.
- No QA430 PostgreSQL pass is claimed until CI #2309 completes.
- Existing security validation CI #2298 remains successful (467 Playwright; PostgreSQL 16/17.6; CodeQL).

## Evidence boundary and safety
- The input-validation gap is confirmed in the versioned function source and fixture schema; this is not evidence of a Production exploit.
- QIMA Supabase project `yyulzlnrfcbaxovzjbnh` reports INACTIVE. No database query, migration application, data change, grant, secret or RLS-policy change was performed.
- The new migration is branch-only and has not been applied to Supabase Production.
- PR #26 remains untouched; no merge, force-push, deployment or protection change.
`).
- Added `tests/sql/test-create-offer-required-name.sql`. It runs as `authenticated` against the disposable `qima_test` fixture, expects the domain error, asserts no idempotency row, execution, offer or event was written, and rolls back.
- Added the test to `tests/sql/run-create-offer-integration.sh`.
- Added `OFFER_NAME_REQUIRED` to the server-action public domain-code allowlist and a mapper assertion.

## Commits
- `6b5ab3d3` — branch-only RPC validation guard.
- `bc2939cd` — public error allowlist.
- `d4145c7c` — QA430 SQL regression.
- `21f85352` — integration runner wiring.
- `c7093cfb` — public error mapper regression assertion.

## Validation state
- QIMA CI #2309: IN PROGRESS. Verify is in the production-build step; PostgreSQL 16 has entered the isolated CREATE_OFFER integration/concurrency step and PostgreSQL 17 is running the same integration phase. No unexpected failed steps were observed at the latest read.
- CodeQL #2232: SUCCESS.
- Vercel: FAILURE with external `build-rate-limit`; not an application test result.
- No QA430 PostgreSQL pass is claimed until CI #2309 completes.
- Existing security validation CI #2298 remains successful (467 Playwright; PostgreSQL 16/17.6; CodeQL).

## Evidence boundary and safety
- The input-validation gap is confirmed in the versioned function source and fixture schema; this is not evidence of a Production exploit.
- QIMA Supabase project `yyulzlnrfcbaxovzjbnh` reports INACTIVE. No database query, migration application, data change, grant, secret or RLS-policy change was performed.
- The new migration is branch-only and has not been applied to Supabase Production.
- PR #26 remains untouched; no merge, force-push, deployment or protection change.


## Corrected migration and post-push validation checkpoint — 2026-11-29 16:45 KST

### Root cause of QIMA CI #2312
- QIMA CI [#2312](https://github.com/meridane/QimaTrade-MVP/actions/runs/46235212837) failed on PostgreSQL 16 and 17.6 after the function definition had closed at the first `$function$;`. An orphaned duplicate tail beginning with `THEN` remained after that delimiter, so PostgreSQL parsed it as a standalone statement and reported `syntax error at or near "THEN"`.
- This was a migration-file construction defect, not a PostgreSQL-version difference. The actual `IF p_name IS NULL OR p_name ~ '^[[:space:]]*$' THEN` guard was present in the complete function body.

### Corrections
- Commit `592ab1e0ffe00744bc10c5e461dbab11737a94c9` removes only the orphaned duplicate tail. The resulting migration is 6,835 characters, contains exactly one PL/pgSQL function body (two `$function$` delimiters), retains the complete body and ends at the first function terminator.
- Commit `1e414977eb7d62845b0856fc6b5a8cbdd1aa9e32` strengthens QA430's no-write assertion to query the exact invalid name `E' \\t\\n'`, matching the spaces/tab/newline value passed to the RPC. This avoids a false-negative assertion that previously checked only three spaces.
- The integration runner explicitly invokes `tests/sql/test-create-offer-required-name.sql` immediately after applying the migration. QA94 separately covers SQL NULL and now expects the same early `OFFER_NAME_REQUIRED` domain error while retaining table-count atomicity assertions.

### Validation evidence
- On commit `592ab1e0`, QIMA CI [#2313](https://github.com/meridane/QimaTrade-MVP/actions/runs/46239501244) Verify completed **SUCCESS** with **467 Playwright tests passed (35.3s)**; dependency audit, TypeScript, production build, Chromium and the isolated QIMA security fixture succeeded.
- In #2313, the PostgreSQL 16 integration step 7 and PostgreSQL 17.6 integration step 7 both completed **SUCCESS**. Subsequent regression steps through the final privilege-characterization step also succeeded; step 26 (full runner write-privilege characterization) remained **IN PROGRESS** at this checkpoint on both versions, so the overall run is not called successful.
- CodeQL [#2236](https://github.com/meridane/QimaTrade-MVP/actions/runs/46239501302) on `592ab1e0` completed SUCCESS.
- On the latest code/test HEAD `1e414977`, QIMA CI [#2314](https://github.com/meridane/QimaTrade-MVP/actions/runs/46239523481) was **PENDING with no jobs published** at this checkpoint; CodeQL [#2237](https://github.com/meridane/QimaTrade-MVP/actions/runs/46239523489) completed SUCCESS. The latest exact-name no-write assertion therefore still awaits a CI execution.
- The branch's Vercel status for the latest HEAD was PENDING at this checkpoint.

### Evidence boundary and safety
- QA430 and QA94 run only in the disposable PostgreSQL fixture and end with rollback. Their success does not establish a Production exploit or prove the live schema has the same shape.
- QIMA Supabase project `yyulzlnrfcbaxovzjbnh` was re-read and remains **INACTIVE** (PostgreSQL 17.11.0.003, `ap-southeast-1`). No branch was created and no database call, reactivation or live schema inspection was attempted.
- The new migration remains branch-only. No Production data/schema, migration application, secret, grant, RLS policy or persistent setting was changed. No Production deployment, PR merge, force-push or branch-protection change was performed.

 
## QA430 final PostgreSQL and CI closeout — 2026-11-29 17:00 KST

- QIMA CI [#2317](https://github.com/meridane/QimaTrade-MVP/actions/runs/46239754484) on HEAD `083243156a011289aa3c20cec294cc1c288b8b8e` completed **SUCCESS**.
- Verify completed **467 Playwright tests passed (37.4s)**; dependency audit, TypeScript, Next.js production build, Chromium and the isolated QIMA security fixture all succeeded.
- PostgreSQL 16 integration job `141274701591` and PostgreSQL 17.6 compatibility job `141274701663` both completed **SUCCESS**. Their logs explicitly report: `QA430 PASS: blank offer name rejected before idempotency, execution, offer, or event writes`.
- Both PostgreSQL jobs completed the full runner write-privilege characterization, wrapper-owner/membership regressions, seven-function EXECUTE ACL regression and legacy RLS checks.
- CodeQL [#2240](https://github.com/meridane/QimaTrade-MVP/actions/runs/46239754503) completed **SUCCESS**.
- Vercel status for this HEAD is **FAILURE** with the external `build-rate-limit` quota response. This does not change the successful GitHub Actions, PostgreSQL or CodeQL conclusions.
- The failed historical runs #2311 and #2312 remain recorded as corrected attempts: #2311 exposed the malformed regex literal, and #2312 exposed the orphaned SQL fragment. The corrected migration and exact whitespace/tab/newline assertion are included in #2317.
- QA430 remains a disposable PostgreSQL regression. It does not prove a Production exploit or establish the live Supabase schema. The QIMA project remains inactive; no live database connection or migration application was performed.
- No Production data/schema, secret, grant, RLS policy, persistent setting, deployment, PR merge, force-push or branch-protection change was made.


## QA488 — reject tab/newline-only idempotency keys at the authenticated RPC boundary

### Source finding
- The RPC previously used \`nullif(trim(p_idempotency_key), '') IS NULL\`. PostgreSQL \`trim(text)\` without an explicit character set removes ordinary spaces, not every POSIX whitespace character.
- The existing QA91 matrix covered NULL, empty and space-only keys, but not tab, newline or mixed whitespace. A direct authenticated RPC caller could therefore supply a non-empty control-character-only key even though the input is intended to be non-blank.
- This is a confirmed validation-contract gap in the versioned SQL and test matrix, not evidence of a Production exploit.

### Change
- The branch-only migration now rejects NULL or any key matching \`^[[:space:]]*$\` before membership/idempotency writes.
- Extended the existing QA91 table-driven cases with tab-only, newline-only and mixed space/tab/newline keys. No duplicate test harness was introduced; the established required-tenant/key matrix is extended.
- The guard remains before advisory locking and all persistence operations.

### Validation
- Static source-anchor checks: PASS; exactly one migration guard and one QA91 values block were replaced.
- PostgreSQL 16/17.6 and the full CI are **PENDING** for the new code/test commit. No test result is claimed yet.
- The previous QA430 validation remains CI #2317 SUCCESS on its earlier code snapshot; it does not validate this QA488 change.

### Scope and safety
- The regression executes only in the disposable \`qima_test\` fixture and is covered by the existing PostgreSQL 16/17.6 integration jobs.
- No Production schema/data, migration application, secret, grant or RLS policy was changed. No Production deployment, PR merge, force-push or protection change was made.


### QA488 diagnostic and CI progress checkpoint — 2026-11-29 18:20 KST

- Corrected the QA91 summary notice from \`4 cases\` to \`7 cases\` to match the expanded table-driven matrix (NULL tenant, NULL key, empty key, space-only key, tab-only key, newline-only key, mixed whitespace key). This is a diagnostic-label-only correction; the seven assertions and SQL guard are unchanged from the code snapshot currently under CI.
- QIMA CI [#2320](https://github.com/meridane/QimaTrade-MVP/actions/runs/46247479849) on code/test commit \`7f3fbfac7792f046865bfe01eddd38e1e4b52893\`: Verify is **SUCCESS**, **467 Playwright tests passed (38.0s)**; npm audit, TypeScript, Next.js production build, Chromium and browser smoke tests passed.
- In #2320, the full CREATE_OFFER integration/concurrency step passed on PostgreSQL 16 and PostgreSQL 17.6, including the extended QA91 matrix. Both jobs then passed their subsequent pre-persistence, currency, replay, concurrency and catalog-characterization steps. The final full-runner write-privilege characterization is still **IN PROGRESS** on both versions; no overall CI success is claimed.
- CodeQL [#2243](https://github.com/meridane/QimaTrade-MVP/actions/runs/46247479856) completed **SUCCESS**. Vercel for the code/test HEAD reports the external \`build-rate-limit\` failure.
- The label-only follow-up is not attributed to #2320; the run validates the unchanged seven-case logic from parent commit \`7f3fbfac\`. Static verification confirms the summary now says \`7 cases\` and the QA91 VALUES matrix contains seven entries.
- No Production data/schema, migration application, secret, grant, RLS policy, deployment, PR merge, force-push or branch-protection change was made.

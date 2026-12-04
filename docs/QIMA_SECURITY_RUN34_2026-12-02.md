# QimaTrade SECURITY — Run 34 (2026-12-02)

## Scope and verified starting point

- Repository: `meridane/QimaTrade-MVP`.
- Protected PR #26 remains at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; no commit was made to `fix/create-offer-status-contract`.
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- PR #27 remains OPEN / DRAFT and targets `ci/qima-mission-validation-base-20261127`.
- Canonical function register was read from its exact Git blob SHA `62402d582cf9f60b229b5214745d62507448fed7` (2,979,982 characters; 15,930 lines). Its current contents end with the QA484 closeout; this run uses a companion journal and does not rewrite the large canonical file.
- The four mission PR file lists were re-read after the change. SECURITY / TESTS / QUALITY / PERFORMANCE have zero pairwise filename intersections.

## Completed validation from the previous SECURITY change

The corrected Decision Tree answer input boundary at code commit `1fd3772a6fbdf3934963eaab16e9e304b7e6f601` was validated by:

- QIMA CI #2473: SUCCESS — 479 Playwright tests passed; TypeScript, dependency audit, Next.js build, Chromium, isolated QIMA security fixture, PostgreSQL 16 and PostgreSQL 17.6 jobs all succeeded.
- CodeQL #2395: SUCCESS.
- The later documentation-only commit `84892c94` recorded those results.

The route now rejects malformed JSON, non-object JSON bodies, and malformed UUIDs before session lookup or Supabase access.

## New regression coverage

Updated `tests/e2e/decision-tree-answer-input.spec.ts` and committed it as:

- `0a63055da848deea908d6b80ac197adad5b126d2`
- Commit message: `test(security): cover invalid Decision Tree answer fields and revisions`

One additional Playwright test now checks seven invalid command variants:

- unsupported and null `field`;
- empty and non-string `value`;
- negative, fractional, and string-valued `expectedRevision`.

Each request must return HTTP 400 with exactly `{ error: "Invalid answer command" }`. Because an unauthenticated valid-shaped request would proceed to the session helper and return 401, the 400 response also characterizes rejection before session lookup. These are synthetic HTTP tests and do not establish a Production vulnerability.

## Current checks for the new test commit

- QIMA CI #2474: IN PROGRESS at the latest read. Verify was installing Playwright Chromium; PostgreSQL 16 and 17.6 jobs were at the final runner write-privilege characterization. No unexpected failing step was observed. The injected prepared-transaction failure jobs report FAILURE by design and their separate assertion jobs are SUCCESS; the skipped-result harness is expected SKIPPED.
- CodeQL #2396: SUCCESS.
- Vercel Preview: SUCCESS.

No Playwright pass is attributed to the new seventh-variant test until CI #2474 finishes. The previous 479/479 result belongs to commit `1fd3772a`, not `0a63055d`.

## Next candidate identified; not changed in this run

The Decision Tree migration `20260829090000_create_decision_tree_v1.sql` declares `dt_sessions.revision integer`, and `20260829091000_create_decision_answer_transaction.sql` declares `p_expected_revision integer`. The HTTP route currently checks that `expectedRevision` is an integer and non-negative, but does not yet cap it at PostgreSQL int4 maximum `2147483647`. A JSON number above that limit can pass the route's current shape check and reach the RPC boundary.

Next small SECURITY task: reject values above 2,147,483,647 before any session lookup and add boundary regression cases. This is a source-level type/range mismatch; no live database behavior or Production vulnerability is claimed.

A separate source review also observed that the answer route's generic catch currently returns unrecognized `error.message` values. That is a potential diagnostic-disclosure surface requiring a carefully allowlisted public error contract and synthetic regression test; it was not modified here to avoid combining two independent behavior changes.

## Safety boundary

- No Supabase Production data, migrations, secrets, grants, policies, or persistent configuration were read or changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
- No other mission branch or file was modified.

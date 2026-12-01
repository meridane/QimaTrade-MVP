# QimaTrade SECURITY — Run 35 (2026-12-02)

## Verified starting state

- Repository: `meridane/QimaTrade-MVP`.
- Protected PR #26 remains OPEN / DRAFT / not merged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`, starting documentation HEAD `da1875f3f9695a9563ded3c2e83fcd3dbf38b653`.
- PR #27 remains OPEN / DRAFT, targeting the temporary CI validation base.
- The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` ranged reader returned an empty body for the large file. The exact register blob SHA previously recorded is `62402d582cf9f60b229b5214745d62507448fed7`; this run preserves it and records new evidence in this companion journal.

## Previous SECURITY validation closed

QIMA CI #2474 for test commit `0a63055da848deea908d6b80ac197adad5b126d2` is now confirmed **SUCCESS**:

- Verify: **480 Playwright passed (34.7 s)**.
- TypeScript, dependency audit, Next.js build, Chromium and isolated QIMA security-contract fixture: SUCCESS.
- PostgreSQL 16 CREATE_OFFER integration: SUCCESS.
- PostgreSQL 17.6 compatibility: SUCCESS.
- CodeQL #2396: SUCCESS.
- Vercel Preview: SUCCESS.

The injected prepared-transaction setup/cleanup failure jobs report FAILURE intentionally. Their dedicated assertion jobs succeeded and confirmed those failures remain blocking. The skipped-result harness is expected SKIPPED and its assertion succeeded.

The 480-pass result belongs to commit `0a63055d`; it does not validate the new int4-boundary change below.

## New source-level finding

The current Decision Tree schema declares `dt_sessions.revision integer`, and `dt_submit_answer(p_expected_revision integer)` uses the PostgreSQL int4 type.

The RPC implementation computes `v_next_revision := p_expected_revision + 1`. This run limits the HTTP input to the representable PostgreSQL int4 range, but does not change the SQL function or its migration.

## Changes published

1. `app/api/decision-tree/answer/route.ts`
   - Added `maxPostgresInt4 = 2_147_483_647`.
   - Rejects integer revisions greater than that value before session lookup and Supabase access.
   - Commit: `b088e8cb30a65a0d7a4b99a0261cb261f276b10d`.

2. `tests/e2e/decision-tree-answer-input.spec.ts`
   - Added cases for `2_147_483_648` and `Number.MAX_SAFE_INTEGER`, both expected HTTP 400 with the stable public body.
   - Confirms `2_147_483_647` passes request-shape validation and reaches the unauthenticated boundary (HTTP 401), distinguishing the int4 upper bound from an arbitrary lower cap.
   - Commit: `b8b8c10d37cb8ed695ba21ce608bac21e802f576`.

No SQL migration, database data, grant, policy, secret or Production configuration was changed.

## Validation status for the new change

- QIMA CI #2474 and CodeQL #2396 validate the previous test commit only.
- QIMA CI #2476 (run `46761963262`) for test commit `b8b8c10d` is **PENDING** with no jobs published at the latest read.
- CodeQL #2398 (run `46761963247`) is **IN PROGRESS** at the analysis step.
- Vercel Preview for documentation HEAD `774a2758` is **PENDING**.
- No local test run is claimed.
- The test is synthetic and does not establish a Production vulnerability.

## Remaining boundary to review

The int4 maximum is representable as an RPC argument, but a new non-duplicate answer at revision `2_147_483_647` would make the current SQL increment overflow. The RPC checks for an existing idempotent command before incrementing; therefore a future SQL-level guard should preserve duplicate replay while returning a stable revision-limit error for a new command at the maximum. This is a separate follow-up and was deliberately not changed here.

A separate review item remains: the answer route's catch currently returns unknown `error.message` text. A public error allowlist and generic fallback should be handled in a separate, tested change.

## Isolation and safety

- Only SECURITY files were changed.
- TESTS, PERFORMANCE and QUALITY branches were not modified.
- No Supabase Production data/schema/migrations, secrets, grants, persistent RLS policies or configuration were changed.
- No Production deployment, PR merge, force-push or branch-protection change was performed.

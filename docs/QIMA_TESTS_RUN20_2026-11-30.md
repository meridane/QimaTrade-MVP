# QimaTrade TESTS — Run 20 — 2026-11-30

## Scope

Reconcile the tracked QA340 note about retry/reuse behavior after a lost CREATE_OFFER POST response with the tests already present in the route-contract suite. This is a documentation-only audit; no duplicate regression was added.

## Evidence in the current TESTS branch

- Branch: `work/qima-tests-publish-runtime-20261127-0441`.
- Branch HEAD before this journal: `1d51c12e37b97e5a19aa55e3f3ea222ee8356526`.
- Existing file: `tests/e2e/create-offer-route-contract.spec.ts`.
- Existing test: `CREATE_OFFER route does not retry a lost post-commit response and a same-key retry replays the committed result`.
  - The first synthetic attempt commits the fixture result, then simulates loss of the response; the route returns a generic 500 and does not issue a second execution RPC.
  - A second attempt with the same key and same payload returns the stored successful result; the fixture records one create and one replay.
- Existing test: `CREATE_OFFER route rejects a changed payload after a lost post-commit response without replacing the committed result`.
  - The first attempt simulates a committed operation with a lost response.
  - Reuse of the same key with a changed price returns `IDEMPOTENCY_KEY_REUSE`; the original stored result remains unchanged.
- These are route-contract tests using a synthetic replay-state fixture. They do not prove live Supabase Production behavior.

## Validation evidence

- TESTS branch QIMA CI [#2385](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354651495): **SUCCESS**, 480 Playwright tests passed.
- PostgreSQL 16 and PostgreSQL 17.6 integration/ACL jobs: **SUCCESS**.
- CodeQL [#2307](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354651521): **SUCCESS**.
- The same two route tests also appeared as PASS in Verify run [#2394](https://github.com/meridane/QimaTrade-MVP/actions/runs/46437459182) before the unrelated QUALITY login-alert assertion failed. #2394 is not a completed overall CI run.

## QA340 interpretation

- If QA340 refers to the server route's behavior after a committed operation whose HTTP response is lost, the current suite already specifies both same-key/same-payload replay and changed-payload rejection. Do not add another duplicate test.
- If QA340 refers to browser/client retry UX or lifecycle of the idempotency key across a user-initiated retry, that is a separate product decision and is not defined by these route tests.
- No client retry behavior or business contract was changed in this run.

## Isolation and safety

- Documentation-only change on the TESTS mission branch.
- No runtime code, SQL, migrations, Supabase Production data/schema, secrets, grants, or RLS policies changed.
- No Production deployment, PR merge, force-push, or branch-protection change.
- PR #26 was not modified.

## Next

1. Keep the existing route tests as the server-side regression contract.
2. Treat QA340 as blocked only if a separate client retry/UX decision is still required.
3. Do not duplicate same-key replay tests without a distinct uncovered behavior.

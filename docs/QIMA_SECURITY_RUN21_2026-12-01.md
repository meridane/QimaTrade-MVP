# QIMA SECURITY — Run 21 — 2026-12-01

## Starting state

- PR #26 was re-read: OPEN / DRAFT / not merged; branch `fix/create-offer-status-contract`; HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`.
- SECURITY branch before the code change: `a779ec2e0397d8c8e2edec461ba86913c6d55973`.
- Canonical register lookup returned the expected blob SHA `62402d582cf9f60b229b5214745d62507448fed7`, but the GitHub file connector returned an empty body (0 characters) for both full-file and line-range requests. The raw-file fetch also rejected the oversized response. Therefore this run does **not** claim to have re-read the register contents; the blob identity was verified and the limitation is recorded. No attempt was made to replace the file.

## Source review: product-request publish idempotency

Reviewed on the SECURITY branch:

- `app/api/product-requests/publish/route.ts`
- `lib/actions/runtime.ts`
- `lib/actions/engine.ts`
- `lib/actions/types.ts`
- `supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql`
- `supabase/fixtures/qima_product_request_publish_rpc_tests.sql`
- `tests/e2e/product-request-publish-route-contract.spec.ts`
- `tests/sql/fixtures/create-offer-schema.sql`
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `supabase/migrations/20261129002000_harden_create_offer_tenant_membership_lock.sql`

Observed facts:

1. The publish route accepts an optional string `idempotencyKey`, trims it, and generates a UUID when absent/blank.
2. The generic action engine passes the ActionContext to the handler but does not persist or otherwise enforce idempotency itself.
3. The `PUBLISH_PRODUCT_REQUEST` handler does not read `actionContext.idempotencyKey`; it calls `dt_publish_product_request(p_request_id, p_user_id)`.
4. The publish RPC locks the owned request row. If `product_requests.demand_id` is already set, it returns that existing demand instead of inserting another one. Thus the reviewed publish path is resource-state-idempotent by request ID, not caller-key-idempotent.
5. The route E2E contract tests do not currently assert any behavior for caller-supplied `idempotencyKey`.
6. The CREATE_OFFER wrapper accepts `p_idempotency_key text`, rejects NULL/blank values, and uses tenant/key advisory locking. The disposable schema fixture models both key columns as `text NOT NULL` with `UNIQUE (tenant_id, key)`, but it does not define a maximum length.
7. The tracked migration inventory contains no CREATE TABLE definition for the existing `idempotency_keys` table. The fixture is explicitly disposable and is not evidence of the current live column type/constraints.

Interpretation:

- Do not describe the publish route's optional `idempotencyKey` as a guaranteed replay contract: the current handler does not consume it. The RPC's persisted `demand_id` provides a different, resource-state replay behavior.
- No explicit maximum length/character grammar for the generic key was found in the reviewed route/wrapper sources. No limit should be invented without an authoritative schema snapshot and approved API contract.
- Existing MKT-1.2 and MKT-1.3 notes are proposal/characterization documents, not approvals for changing the shared action contract.
- These are bounded repository/fixture observations, not proof of a Production defect or vulnerability.

## Change

- Commit: [`30c2ff355f2ceae96ad4c2debd8481fcd549dd4b`](https://github.com/meridane/QimaTrade-MVP/commit/30c2ff355f2ceae96ad4c2debd8481fcd549dd4b).
- File: `supabase/fixtures/qima_product_request_publish_rpc_tests.sql`.
- Added a disposable-fixture regression that invokes the actual SECURITY DEFINER publish RPC twice for the same already-published owned request.
- The assertions require both calls to return the same non-null demand ID and `published` status, and require the fixture to contain exactly one demand afterward.
- The test is run by `scripts/test-qima-security-fixture.sh` in the Verify job. It does not call Supabase Cloud or touch Production data.

## Validation checkpoint — pending CI

- QIMA CI [#2396](https://github.com/meridane/QimaTrade-MVP/actions/runs/46462058215) is **IN PROGRESS** at this checkpoint.
- Verify job `142000651750`: dependency installation/Chromium and browser tests were still active; no Playwright result is claimed yet.
- PostgreSQL 16 integration job `142000651983`: CREATE_OFFER integration/concurrency tests active.
- PostgreSQL 17.6 compatibility job `142000651353`: CREATE_OFFER integration/concurrency tests active.
- CodeQL [#2318](https://github.com/meridane/QimaTrade-MVP/actions/runs/46462057855) completed **SUCCESS**.
- Vercel Preview for `30c2ff35` is **SUCCESS**.
- The two prepared-transaction harnesses report their deliberate injected failures; their independent assertion jobs are **SUCCESS**. The skipped-result harness is **SKIPPED** as expected.

## Safety and next steps

- The test is synthetic and does not prove a Production vulnerability or deployed behavior.
- No SQL migration, application runtime, Supabase Production data/schema, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed. PR #26 remains untouched.
- After CI #2396 completes, record the exact Verify, PostgreSQL 16/17.6, CodeQL and Preview outcomes.
- Obtain an approved read-only live schema/RLS/ACL snapshot before making claims about Production or adding an idempotency-key limit.


## Canonical register retrieval follow-up

- The initial contents/ranged file requests returned empty bodies, but a subsequent Git blob API fetch using the verified blob SHA `62402d582cf9f60b229b5214745d62507448fed7` returned the complete canonical file. The full 2,979,982-character / 15,930-line content was read and its first and final sections inspected.
- The final heading is `QA484 post-push closeout — 2026-11-27 03:14 KST`. The document header still says 24 November 2026 as the last verification date; the final appended entry is 27 November. This is a stale header, not a missing historical tail.
- The earlier statement above about the body not being read is superseded by this successful exact-blob retrieval. The canonical register itself was not modified.


## Verification update — Verify and CodeQL complete

- QIMA CI [#2396](https://github.com/meridane/QimaTrade-MVP/actions/runs/46462058215) Verify job `142000651750` completed **SUCCESS** with **470 Playwright passed (36.0s)**. Dependency audit, TypeScript, Next.js production build, browser tests, and the isolated QIMA security-contract fixture all succeeded.
- The fixture log explicitly contains: `PASS: repeated product-request publish replays the same persisted demand without a second insert`. It also reports the membership-revocation and `FOR KEY SHARE` checks passing, followed by automatic Compose container/volume cleanup.
- CodeQL [#2318](https://github.com/meridane/QimaTrade-MVP/actions/runs/46462057855) completed **SUCCESS**. Vercel Preview for code commit `30c2ff35` completed **SUCCESS**.
- PostgreSQL 16 job `142000651983` and PostgreSQL 17.6 job `142000651353` are still **IN PROGRESS** at the final full-runner write-privilege characterization. Overall QIMA CI #2396 is therefore not yet declared SUCCESS.

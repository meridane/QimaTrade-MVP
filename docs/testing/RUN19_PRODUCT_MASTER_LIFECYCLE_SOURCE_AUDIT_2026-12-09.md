# RUN19 — Product Master lifecycle replay: source audit

Date: 2026-12-09 (KST)

## Verified baseline

- PR: #26, `fix/create-offer-status-contract`, OPEN / DRAFT / not merged.
- PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Base: `main`, base SHA `0d35c13db81019867fe9929420b0a6916285fbf6`.
- QIMA CI #2036: SUCCESS; CodeQL #1962: SUCCESS; Vercel combined status: SUCCESS.
- Canonical register blob read: `62402d582cf9f60b229b5214745d62507448fed7` (2,979,982 characters).

## Source inspection

Fetched from the PR branch:

- `tests/sql/create-offer-runtime.sql`: blob `05bede66e4850e50378f6b546bb3a03420d9993a`, 19,507 lines / 708,557 characters.
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`: blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.

A full-file scan of the SQL runtime found no `UPDATE public.product_masters` nor `product_masters SET` statement. QA86 is the known inactive-Product-Master precondition characterization; it supplies an inactive Product Master distinct from the original request reference. QA87 changes the action definition publication state, not Product Master state. The SQL runtime contains later QA labels through QA417; the presence of unrelated later QA cases does not establish coverage of this lifecycle transition.

## Contract ordering observed in migration

The function checks Product Master existence with `status = 'active'` before calculating the request hash, acquiring the advisory lock, and looking up the idempotency record. On source inspection alone, an exact replay after the same Product Master is changed to `draft` is therefore expected to raise `PRODUCT_MASTER_NOT_FOUND` before replay lookup.

This is a code-derived prediction, not a PostgreSQL runtime observation and not a product-contract decision.

## Existing adjacent coverage

The canonical register records QA479 and QA483 as disposable-fixture characterizations with rollback. CI #2036 is SUCCESS: 435 Playwright tests; PostgreSQL 16 integration (48/48 steps); PostgreSQL 17.6 compatibility (33/33 steps); CodeQL #1962 SUCCESS. These results do not establish that the same-Product-Master lifecycle transition is covered.

## Decision and next test

Do not change the RPC or business contract in this pass. Before adding a test, search every SQL integration file and fixture for a lifecycle transition on `public.product_masters`; the absence established here is limited to `create-offer-runtime.sql`.

If no equivalent case exists, add a disposable PostgreSQL characterization that:
1. creates an offer with Product Master X active;
2. changes that same fixture row to `draft` inside the test transaction;
3. replays the identical payload and idempotency key;
4. asserts the returned SQLSTATE/message and snapshots relevant offer, execution, idempotency and event rows;
5. rolls back unconditionally.

Run against PostgreSQL 16 and 17.6. Keep the predicted `PRODUCT_MASTER_NOT_FOUND` result separate from any later product decision about replay semantics.

## Safety and validation

- No application code, SQL, migration, production data, secrets, grants, RLS policies, or deployment changed.
- No local PostgreSQL runtime was available in this pass; no new runtime test is claimed.
- This is a documentation-only commit. The workflow has `docs/**` path exclusions, so a new application CI run is not expected from this commit.
- No PR merge, PR-branch commit, rebase, force-push, or protection-rule change.

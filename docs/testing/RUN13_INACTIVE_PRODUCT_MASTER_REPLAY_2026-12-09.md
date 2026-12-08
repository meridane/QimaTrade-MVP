# RUN13 — CREATE_OFFER inactive Product Master replay characterization

Date: 2026-12-09 (KST)
Base reviewed: `1cdbaf78c94dad528d6874a55efc51748cfe96f6`
Scope: disposable PostgreSQL test design only. No runtime SQL was executed in this run.

## Source evidence

Reviewed migration:
`supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`

The function validates that `p_product_master_id` currently identifies an `active` row **before** it computes the request hash, acquires the tenant/key advisory transaction lock, or reads `public.idempotency_keys`.

Reviewed existing regression:
`tests/sql/create-offer-product-master-mismatch-replay.sql` and its guard script `tests/sql/test-create-offer-product-master-mismatch-replay-contract.sh`.

QA409 changes the Product Master ID on replay while both fixture Product Masters are active. It therefore covers `IDEMPOTENCY_KEY_REUSE`, not deactivation of the original Product Master after a successful create.

The disposable fixture already seeds a draft Product Master at ID `40000000-0000-4000-8000-000000000099`; the current QA409 uses a different alternate active row. The fixture's low-level `create_offer_v1` only checks that the Product Master exists, whereas the RPC's preflight additionally requires `status = 'active'`.

## Predicted current behavior — not runtime-confirmed

1. Create an offer successfully with the active original Product Master and a fresh idempotency key.
2. In the disposable test transaction, change that same Product Master row to `draft`.
3. Replay the exact same effective request with the same tenant and idempotency key.
4. Based on current function statement order, expect `PRODUCT_MASTER_NOT_FOUND` before the idempotency lookup.

This is a source-order prediction, not a confirmed defect and not a decision about the intended business contract.

## Required characterization assertions

- Capture the first successful result and its execution/object IDs.
- Snapshot counts for the idempotency row, execution, offer, and success event.
- Change only the synthetic Product Master's status inside the disposable fixture.
- Assert the exact replay error without swallowing unrelated exceptions.
- Assert all four persisted counts and original result/hash/execution/event remain unchanged.
- Roll back the fixture transaction; never run against Supabase Production.

## Decision boundary

Whether an already-completed request should replay its stored result after its Product Master becomes inactive is a business/API contract decision. Do not reorder the RPC checks or change the expected error until that decision is explicit.

## Validation status

- Source/migration inspection: completed.
- Existing QA409 duplication check: completed.
- PostgreSQL runtime characterization: pending.
- CI: not triggered by this documentation-only commit.
- Production data, migrations, grants, policies, and secrets: untouched.

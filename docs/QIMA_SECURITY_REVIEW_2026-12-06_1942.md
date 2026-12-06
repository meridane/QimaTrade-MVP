# SECURITY checkpoint — 2026-12-06 19:42 KST

Base reviewed: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Evidence inspected
- Migration: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`, blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- Disposable integration runner: `tests/sql/run-create-offer-integration.sh`, blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`.
- Tenant/idempotency static contract: `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`.

## Confirmed code properties
- RPC is `SECURITY DEFINER`, pins `search_path` to `public`, and rejects a null `auth.uid()`.
- Tenant membership and provider actor equality are checked before idempotency lookup.
- Product Master must currently have status `active`; Demand existence is checked before the idempotency lookup.
- Advisory lock is derived from tenant ID + idempotency key; the existing row lookup is tenant-scoped and uses `FOR UPDATE`; request hash mismatch is rejected.
- Integration runner rejects control characters and non-loopback/non-`qima_test` URLs before invoking psql, then checks runner privileges and requires an empty disposable database.

## Risk classification
These are source-level observations, not evidence of a Production exploit. The ordering means a completed request can be rejected on replay if its Product Master is no longer active or the caller's membership/profile state changes. Whether this is intended is a business/API contract question. No Production DDL, data, grants, secrets or RLS policies were inspected or changed. No vulnerability is confirmed.

## Validation
Static source inspection only; no database or security test executed in this run. Production remains untouched.

## Next step
Verify authoritative non-Production schema and deployed grants/RLS when an approved environment is available; separately settle whether replay should revalidate mutable dependencies.

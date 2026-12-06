# QimaTrade SECURITY checkpoint — 2026-12-06 12:05 KST

## Reference
PR #26 was read from GitHub: OPEN, DRAFT, not merged, mergeable=true. Head branch `fix/create-offer-status-contract`, exact HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`. This report is based on that immutable SHA.

QIMA CI #2036 and CodeQL #1962 completed successfully for this HEAD; Vercel combined status is success.

## Reviewed implementation
Migration `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`, function `public.execute_create_offer_v1`:
- rejects unauthenticated callers and missing tenant/key/input;
- verifies `dt_memberships(tenant_id,user_id)`;
- resolves the caller profile and requires the supplied provider actor to match;
- rejects NULL, non-positive and non-finite quantity; rejects NULL, negative and non-finite price; allowlists currency;
- acquires an advisory transaction lock derived from tenant + idempotency key before selecting the existing row;
- selects the idempotency row by both tenant and key with `FOR UPDATE`;
- rejects changed request hashes and scopes completion update by tenant and key.

## Open questions — not findings
- Product Master and Demand existence checks use IDs without an explicit tenant predicate in this function. Ownership may be global or enforced by `create_offer_v1`, constraints, or RLS. No cross-tenant exposure is demonstrated.
- Profile lookup uses `LIMIT 1`; uniqueness of `profiles.auth_user_id` must be established from authoritative DDL.
- Action definition lookup uses `LIMIT 1`; uniqueness of the published CREATE_OFFER/version key must be established.
- GitHub CI fixtures do not prove live Production grants or RLS state.

## Tests and evidence
No new security test was run in this documentation-only branch. CI #2036 / CodeQL #1962 are evidence for the PR HEAD, not this commit. No vulnerability is declared confirmed.

## Guardrails
No production data, migrations, secrets, grants, policies, deployment, PR merge, force-push, or protection settings were changed.

## Next
Retrieve authoritative table/index DDL and inspect `create_offer_v1` before drawing conclusions about tenant ownership or uniqueness.
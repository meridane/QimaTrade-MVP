# RUN24 — CREATE_OFFER idempotency regression coverage map

Date: 2026-12-10 11:49 KST  
Base: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Mission branch: `work/qima-tests-run13-20261210-1149`

## Sources inspected

- `tests/sql/create-offer-runtime.sql`, blob `05bede66e4850e50378f6b546bb3a03420d9993a`, 19,507 lines.
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`, blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- `tests/sql/fixtures/create-offer-schema.sql`, blob `11713167df7dc314a818a784530520f21b892444`.

## Confirmed coverage in the runtime SQL

- QA407: changing only `p_offer_type` under the same tenant/idempotency key must return `IDEMPOTENCY_KEY_REUSE` and preserve the original hash, result, execution, offer and success event.
- QA408: the equivalent mismatch/preservation case for `p_pricing_model`.
- QA414: omitted `p_documentation_status` uses its declared `NULL::text` default; explicit NULL replay returns the exact original result without duplicate persisted rows.
- QA415: same omission/explicit-NULL equivalence for `p_lifecycle`.
- QA416: same equivalence for `p_offer_type`.
- QA417: same equivalence for `p_pricing_model`.

The integration runner also contains QA287, which races two first-time requests with the same tenant/key and empty optional strings, observes one granted and one waiting advisory lock, compares both responses, and checks single-row persistence.

## Migration contract observed

The CREATE_OFFER migration acquires a transaction-scoped advisory lock, reads `public.idempotency_keys`, replays rows in `COMPLETED` or `FAILED`, inserts `IN_PROGRESS`, and transitions the key to `COMPLETED` on success. The migration references the table but does not establish its authoritative DDL in the inspected migration.

## Test-gap decision

No additional duplicate replay test was added in this pass. The existing suite already covers changed-field key reuse, omitted-versus-explicit-NULL defaults, and same-key concurrency.

The remaining high-value prerequisite is schema provenance: the fixture DDL must be compared with an authoritative staging catalog snapshot before asserting that its constraints match the deployed contract. Until then, additional tests based on inferred columns or constraints risk encoding the fixture rather than the real schema.

## Validation and limitations

- Static source inspection only; no PostgreSQL runtime test was executed in this documentation-only change.
- No vulnerability or production data condition is inferred from synthetic fixtures.
- No Supabase Production data, schema, migration, secret, grant, or RLS policy was accessed or modified.
- No application code or existing test was changed.

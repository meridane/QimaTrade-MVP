# QUALITY checkpoint — 2026-12-07 15:02 KST

Base reviewed: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Contract invariants confirmed in migration source

The wrapper signature contains 18 positional parameters. The downstream `create_offer_v1` call receives 15 business arguments. The request hash is built from the supplied input plus the effective business arguments, including nullable/defaulted attributes normalized with `coalesce`.

The wrapper serializes attempts using a transaction-scoped advisory lock over tenant ID plus idempotency key, then selects the matching idempotency row `FOR UPDATE`. A matching completed/failed row is replayed; a different hash is rejected; an in-progress row raises `ACTION_ALREADY_RUNNING`.

The public successful result is persisted consistently into the action execution, idempotency row, and success event in the inspected SQL body.

## Review questions retained

- Confirm uniqueness and determinism of the published `action_definitions` selector from authoritative indexes/constraints, not just the `LIMIT 1` syntax.
- Verify the downstream function signature and all schema constraints before considering a refactor.
- Keep SQL exception text and public API error mapping aligned; do not expose PostgREST/internal details.

## Validation

Static SQL review only. No TypeScript or application source was modified. No local typecheck/build/test was run. Existing PR HEAD checks are QIMA CI #2036 SUCCESS and CodeQL #1962 SUCCESS; these are not fresh checks for this documentation-only commit.

## Next step

Inspect all migrations defining `action_definitions`, `idempotency_keys`, and `create_offer_v1`; document the exact unique indexes and foreign keys before proposing a code change.

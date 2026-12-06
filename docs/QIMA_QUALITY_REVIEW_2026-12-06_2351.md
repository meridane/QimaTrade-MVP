# QUALITY checkpoint — 2026-12-06 23:51 KST

## Evidence inspected
- CREATE_OFFER migration blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`
- Disposable schema fixture `tests/sql/fixtures/create-offer-schema.sql`

## Finding
The RPC selects a published CREATE_OFFER definition using:
```sql
SELECT id
FROM public.action_definitions
WHERE action_key = 'CREATE_OFFER'
  AND version = 1
  AND status = 'published'
LIMIT 1;
```

The inspected disposable fixture defines a primary key on `action_definitions.id`, but no composite uniqueness constraint covering `action_key, version, status`. This proves only that the fixture does not encode such a uniqueness rule. It does not prove the live schema lacks one.

Without a uniqueness guarantee, multiple matching published rows could make the selected row nondeterministic. This is a conditional design risk, not a confirmed Production defect.

## Safe conclusion
Do not add an ORDER BY or constraint speculatively: either choice can alter behavior and may require a business rule about which published definition is canonical.

## Validation
- Static source comparison only.
- PR #26 CI #2035 and CodeQL #1961 were successful on the documented HEAD.
- No TypeScript, accessibility or SQL test was run by this documentation-only commit.

## Next step
Inspect authoritative migrations and an authorized read-only staging catalog for unique indexes/constraints on the action-definition lookup. If uniqueness is absent, obtain the intended version/publication invariant before changing schema or selection behavior.

No schema, application code or Production object was changed.
# QimaTrade QUALITY checkpoint — 2026-12-07 02:26 KST

## Baseline
PR #26 branch HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Compare against main: 2,570 ahead, 0 behind. PR-head QIMA CI #2036 and CodeQL #1962 are SUCCESS.

## Contract observations
- Public RPC signature has 18 positional parameters.
- The migration validates tenant membership, actor identity, numeric inputs, currency, Product Master status, Demand existence, and published action definition before idempotency lookup.
- The Product Master query requires `status = 'active'`.
- The action definition query filters `action_key = 'CREATE_OFFER'`, `version = 1`, and `status = 'published'`, then uses `LIMIT 1` without an explicit ordering clause.
- The tenant/key lookup is protected by an advisory transaction lock and `FOR UPDATE`.

## Quality classification
The lack of ORDER BY is confirmed source behavior. Whether it can select among multiple matching rows depends on authoritative uniqueness constraints and actual data. This run did not establish either, so nondeterministic business behavior is only a hypothesis, not a confirmed defect.

The disposable ACL regression checks grants, ownership, SECURITY DEFINER/INVOKER mode, pinned search_path, and migration idempotence. It is not a live database ACL audit.

## Validation
- Static review of the migration, CI workflow, QA409 replay test, and ACL regression fixture.
- No TypeScript refactor, SQL migration, or application source change.
- No focused tests executed in this run.

## Next safe step
Inspect all migrations and fixture DDL for constraints/indexes on action_definitions matching (action_key, version, status), and idempotency_keys matching (tenant_id, key). If source evidence is ambiguous, verify the same catalogs in authorized non-Production staging before proposing a change. Do not add an arbitrary ORDER BY or unique constraint without confirming the intended cardinality.

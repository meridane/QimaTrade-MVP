# QimaTrade QUALITY review — 2026-12-07 12:41 KST

## Reference

PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Contract facts

The wrapper migration defines 18 positional parameters. The downstream call forwards 15 business parameters to `public.create_offer_v1`. The request hash includes the effective input and business arguments, including optional values. The advisory transaction lock key includes tenant ID and idempotency key; the existing-row lookup and completion update are scoped by both tenant and key.

The direct-RPC restriction migration revokes low-level function EXECUTE from client roles and grants it to the trusted SECURITY DEFINER wrapper owner after checking that owner is not a client role/member.

## Open catalog questions

The wrapper selects a published `CREATE_OFFER` action definition with `LIMIT 1` and no explicit ordering. Do not call this nondeterministic until the authoritative schema proves whether a unique or partial unique index guarantees at most one published row for (action_key, version).

Required read-only catalog evidence:
- constraints and indexes on `action_definitions`;
- partial-index predicates;
- duplicate published-row count in a disposable/staging snapshot;
- exact function identity arguments and owner/security attributes.

The fixture's uniqueness guarantees must not be substituted for the deployed schema. No DDL change or refactor is justified from the current evidence.

## Checks

The workflow excludes `docs/**` from push and pull_request triggers. This documentation-only branch therefore has no new application CI result. Existing PR HEAD CI #2036 is successful, but is not validation of this branch's application behavior.

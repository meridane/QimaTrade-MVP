# QIMA TESTS review — 2026-12-06 13:31 KST

## Reference

- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- QIMA CI #2036: SUCCESS; CodeQL #1962: SUCCESS.
- Registry: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob `62402d582cf9f60b229b5214745d62507448fed7`.

## Existing coverage confirmed from workflow and scripts

The Verify job runs the tenant-scoped idempotency contract script. Its assertions protect:
- the 18-argument wrapper signature and ordering;
- exactly one advisory transaction lock and one existing-row lookup;
- tenant + key scoping and lookup-before/after ordering;
- `FOR UPDATE`, request-hash comparison and key-reuse rejection;
- tenant-scoped persistence and completion update;
- the 15-argument mapping into `create_offer_v1`;
- the cross-tenant same-key runtime characterization.

The PostgreSQL 16 and 17.6 jobs both complete the CREATE_OFFER integration and concurrency suite. The observed steps include:
- product-master, demand and provider-actor replay regressions;
- pre-persistence and invalid-currency no-write checks;
- supported-currency success/replay and non-finite numeric rejection;
- default-value replay for attributes, conditions, market, geography and pricing model;
- concurrent identical same-key requests and queued changed-payload rejection;
- equivalent JSONB object-key order and changed array order;
- committed-session replay;
- wrapper-owner, membership and function EXECUTE ACL regressions;
- legacy offers INSERT/RETURNING RLS mechanics.

The runner refuses non-loopback or non-`qima_test` database URLs before fixture DDL/DML, checks role privileges and requires an empty disposable database.

## Test-gap decision

No duplicate test was added. The current matrix already covers the obvious same-key, changed-payload, tenant-isolation and recovery paths. A useful next test must target a distinct contract, not repeat a source-text assertion.

Potential next investigation: inspect the authoritative action-definition uniqueness constraint and determine whether the runtime's `LIMIT 1` can encounter multiple published rows. This requires schema evidence before writing a test.

## Validation

- QIMA CI #2036: SUCCESS.
- Playwright: 435/435 passed in the recorded reference run.
- PostgreSQL 16: 48/48; PostgreSQL 17.6: 33/33.
- The two prepared-transaction failure-injection jobs have expected FAILURE conclusions; their dedicated cleanup/propagation assertions succeeded.
- No tests were executed locally in this run. These CI results belong to the exact PR HEAD above, not this documentation-only branch.

No Production database, migration, secret, grant, RLS policy, PR branch, or protection rule was changed.

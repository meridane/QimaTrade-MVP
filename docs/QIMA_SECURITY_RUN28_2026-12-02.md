# QIMA SECURITY — Run 28 (2026-12-02)

## Starting state

- PR #26 was re-read before this work: OPEN / DRAFT / not merged, head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main`.
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- Code/test parent: `a5c75bbdb229ef78bbedb70d7fdb67d9ff906c6d`.
- Documentation HEAD before this closeout: `605e2d2427bc0376d8e2e58b992334c56eef46ef`.

## Final validation

QIMA CI [#2437](https://github.com/meridane/QimaTrade-MVP/actions/runs/46670038765) on the current SECURITY documentation HEAD completed **SUCCESS**.

- Verify: **476/476 Playwright passed (38.9 s)**.
- Dependency audit: SUCCESS.
- TypeScript: SUCCESS.
- Next.js production build: SUCCESS.
- Chromium/browser tests: SUCCESS.
- Isolated QIMA security fixture: SUCCESS.
- PostgreSQL 16 integration: SUCCESS.
- PostgreSQL 17.6 integration: SUCCESS.
- CodeQL [#2359](https://github.com/meridane/QimaTrade-MVP/actions/runs/46670038747): SUCCESS.
- Vercel combined status for the same HEAD: SUCCESS.

The prepared-transaction setup/cleanup failure-injection jobs report their expected FAILURE outcomes; the separate blocking assertions are SUCCESS. The intentionally skipped harness is SKIPPED with its assertion SUCCESS. These are not unexpected failures.

## Decision Tree session characterizations

The Verify log for job `142722434131` explicitly records the following for both synthetic users A and B:

- `dt_sessions_all` permits a same-tenant owner UPDATE under the modeled DML grants.
- The owner can set `current_node_id` to a node in another tenant.
- A session INSERT is accepted when the session tenant/user are the actor's own but the tree version and node belong to the other tenant.
- A session INSERT is accepted when `current_node_id` belongs outside the supplied tree version.
- Cross-tenant reassignment of an existing session is rejected by WITH CHECK.
- User reassignment is rejected.
- An INSERT assigning another user is rejected.

The fixture ends with `ROLLBACK`, and the isolated container/volume/network are removed. This is a repository/fixture characterization only. It does not verify live Supabase Production grants or policies and does not establish a Production vulnerability.

## Current interpretation

The tested migration contract permits direct authenticated writes to `dt_sessions` under the modeled grants, while the RPC `dt_submit_answer` performs additional state-transition validation. The application paths reviewed so far centralize answer and product-selection writes through RPCs; session creation remains a direct INSERT.

A proposed RPC-only state-write contract and cross-reference integrity constraint remain design recommendations, not implemented changes. No migration, policy, grant, secret, or Production data was changed.

## Next step

Obtain a product/security decision on the session-write contract. If RPC-only is approved, prepare an additive, rollback-safe migration and disposable PostgreSQL regression suite for UPDATE/DELETE denial plus tenant/version/node consistency. Do not apply it to Production in this workstream.

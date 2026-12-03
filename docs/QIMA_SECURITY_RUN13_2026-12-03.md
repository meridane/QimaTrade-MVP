# QimaTrade SECURITY Run13 — 2026-12-03

## Verified baseline

- Main PR #26: `fix/create-offer-status-contract`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, OPEN / DRAFT / unmerged.
- PR #26 QIMA CI #2036 and CodeQL #1962: SUCCESS; Vercel status: SUCCESS.
- Canonical register read from PR #26: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob `62402d582cf9f60b229b5214745d62507448fed7`, 2,979,982 characters.
- SECURITY PR #27 HEAD before this run: `378cdfadf2d8c585a4fb93251dfd6c76587f76c9`.
- SECURITY CI #46997142360 and CodeQL #46997142415: SUCCESS.

## ACL fixture and workflow-label correction

At the verified SECURITY HEAD, `tests/sql/function-execute-acl-regression.sql` is blob `9cc144700c41ec6969dd86705e2a92f84f9bc49f`. It explicitly reports:

`covered functions: 8; SECURITY DEFINER owner membership checks: 7`

The runner `tests/sql/run-function-execute-acl-regression.sh` invokes that SQL file. The PostgreSQL 17.6 job in CI #46997142360 invokes this runner, and its steps completed successfully. Therefore the eight-function fixture was executed by that job; the workflow step label was stale, not the SQL fixture.

The workflow label has now been corrected from “seven-function” to “eight-function” in `.github/workflows/ci.yml`. No SQL, migration, grant, policy, role, membership, secret, or database data was changed.

- Workflow-only commit: `eae049c7ad35c3e243b2bacf2c31478ac777b6fe`.
- New workflow run for this commit: pending at journal creation; do not attribute success until completed.

## Decision Tree boundary review

The migration `20260829102000_grant_authenticated_v1_decision_tree_access.sql` grants authenticated DML on `dt_sessions`, `dt_observations`, `dt_transitions`, and `product_requests`. The disposable two-tenant fixture later models the revocation of direct DML on observations/transitions while retaining session DML and exercises tenant isolation.

This is source/fixture characterization only. It does not prove a production exposure or a vulnerability. Any change to session mutation, status transitions, deletion, or history retention requires a product decision and a separately reviewed contract. No persistent grants or RLS policies were changed.

## Four-lane isolation snapshot

Compared each mission branch against PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`:

| Lane | Branch HEAD before this run | Ahead | Behind | Cumulative changed paths |
|---|---|---:|---:|---:|
| SECURITY | `378cdfad` | 431 | 0 | 98 |
| TESTS | `52d1c799` | 185 | 0 | 19 |
| PERFORMANCE | `1d3f5765` | 159 | 0 | 26 |
| QUALITY | `5ac59541` | 203 | 0 | 23 |

Pairwise path intersections of the four cumulative compare results were zero for all six pairs. This is a path-level snapshot, not proof that future edits cannot conflict. No cross-lane merge, rebase, cherry-pick, or PR merge was performed.

## Next steps

1. Verify the CI triggered by workflow-label commit `eae049c7`.
2. Continue Decision Tree RPC/RLS review using disposable PostgreSQL fixtures only.
3. Keep direct `dt_sessions` mutation and history-retention decisions blocked on product policy.
4. Do not alter Supabase Production data, migrations, grants, policies, roles, memberships, or secrets.

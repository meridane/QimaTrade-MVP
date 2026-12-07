# QUALITY checkpoint — 2026-12-08 05:35 KST

## Verified base
- PR #26 HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
- PR comparison against main: 2,570 commits ahead, 0 behind; merge base main at 0d35c13db81019867fe9929420b0a6916285fbf6.
- QIMA CI #2036 and CodeQL #1962: SUCCESS.
- Canonical register blob: 62402d582cf9f60b229b5214745d62507448fed7; header says 2026-11-24. Ranged tail unavailable.

## Concrete source observations
- .github/workflows/ci.yml runs on push to main and pull_request targeting main, ignoring docs/**; schedule and workflow_dispatch remain configured.
- The PostgreSQL fixture defines idempotency_keys with UNIQUE (tenant_id, key).
- The inspected fixture defines action_definitions with its primary key but does not prove the authoritative deployed uniqueness rule for a published action/version.
- The RPC uses LIMIT 1 for action-definition selection; without authoritative schema/data constraints, Production nondeterminism is not established.
- run-create-offer-integration.sh rejects non-loopback hosts, non-5432 ports and databases other than qima_test; checks runner privileges and performs a read-only empty-database preflight before fixture DDL/DML.

## Decision
Do not refactor the RPC or add a unique index based only on the fixture. Do not remove deliberate sleeps from the concurrency fixture. The workflow docs exclusion explains why docs-only commits do not trigger PR CI; it does not validate application code.

## Validation
- Documentation-only change.
- No TypeScript, SQL, Playwright or benchmark tests executed on this branch.
- Reference CI #2036 and CodeQL #1962 are SUCCESS on the verified base, not on this new commit.
- No Production data, migrations, deployment, grants, secrets or RLS policies changed.

## Next step
Obtain an authorized staging schema/index export or a reproducible disposable-schema build from repository migrations before making claims about authoritative uniqueness. Benchmark the SQL read path before optimizing.

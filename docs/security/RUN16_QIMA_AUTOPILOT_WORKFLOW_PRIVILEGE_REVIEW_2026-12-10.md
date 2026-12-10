# RUN16 — QIMA Autopilot workflow privilege-surface review

Date: 2026-12-10 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reviewed commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Mission branch: `work/qima-security-run11-20261210-1249`

## Scope and evidence

Read-only inspection of the following files at the reviewed commit:

| File | Blob SHA |
|---|---|
| `.github/workflows/qima-autopilot.yml` | `c09bc21bec1ee899678b34a144ed2da4d19bb5b9` |
| `.github/workflows/ci.yml` | `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8` |
| `tests/sql/run-create-offer-integration.sh` | `8b9f5d09ee43a28a3a75b453656f44e12d961099` |
| `tests/sql/test-create-offer-integration-runner-guard.sh` | `53ce87f750abe516a27091b3100efffe95b367c5` |

No workflow, secret, repository setting, database, grant, policy, or migration was changed.

## Findings

### 1. Scheduled automation has repository write capabilities

The autopilot workflow runs every 15 minutes and declares workflow-level permissions:

- `contents: write`
- `pull-requests: write`
- `issues: read`
- `actions: write`

The orchestrator job is guarded by `github.ref == 'refs/heads/main'`. It checks for an OPEN automation PR before starting another task, creates a dedicated branch, invokes the coding action, validates typecheck/build/E2E, filters protected paths, pushes a branch, dispatches CI, and creates a PR.

**Assessment:** this is a deliberately privileged automation boundary. The declared token scope is broader than read-only CI and therefore deserves explicit periodic review. The inspected workflow contains compensating controls (single-run concurrency group, pending-PR guard, dedicated branch, post-agent protected-path reset, diff check, validation and draft PR on failed validation). This static review does not demonstrate an exploitable path or a compromised action.

### 2. Action reference is a mutable version tag

The workflow invokes `openai/codex-action@v1`, rather than a full commit SHA. A version tag is less immutable than a SHA-pinned action reference.

**Assessment:** supply-chain hardening opportunity, not evidence of compromise. Do not change the workflow in this audit branch; any pinning requires checking the official action release and compatibility, then a separately reviewed workflow change.

### 3. Checkout credentials persist during the job

Checkout uses `persist-credentials: true`, which allows subsequent Git/CLI operations to use the job token. This is consistent with the workflow's explicit branch push and PR creation responsibilities, but increases the impact if an untrusted step or compromised action can execute arbitrary commands in the job.

**Assessment:** exposure surface, not a confirmed vulnerability. Re-evaluate whether all steps need authenticated Git access and whether narrower job-level permissions or separate jobs can preserve the required workflow.

### 4. CREATE_OFFER database runner is explicitly loopback-scoped in CI

The PostgreSQL integration jobs in `.github/workflows/ci.yml` provision PostgreSQL services and set `DATABASE_URL` to `postgresql://postgres:postgres@localhost:5432/qima_test`. The runner independently rejects non-loopback hosts, non-`qima_test` database names, unexpected ports, query strings and control characters before invoking `psql`; it then performs privilege and empty-catalog preflights before fixture DDL/DML.

The guard test uses a stub `psql` to assert unsafe URLs are rejected before a client call, while supported loopback forms reach only the stub. This is synthetic guard evidence; it is not a live database or production security test.

## Confirmed versus unconfirmed

- **Confirmed from source:** workflow-level write permissions, scheduled trigger, main-branch job guard, persisted checkout credentials, mutable `@v1` action reference, local PostgreSQL service configuration, and fail-closed runner URL checks.
- **Not confirmed:** exploitable workflow injection, token theft, compromised action, production database exposure, ineffective RLS/ACL, or any production vulnerability.
- **Not tested:** live GitHub token capability, staging ACL/RLS catalog, actual secret values, production endpoints, or action supply-chain integrity.

## Recommended next steps

1. Review whether `actions: write` can be scoped to only the dispatch operation/job; retain only the permissions demonstrably required by each job.
2. Consider separating untrusted coding execution from the job that holds a write-capable GitHub token.
3. Resolve and pin the official Codex action release to a verified full commit SHA in a separately reviewed workflow change.
4. Keep the current runner's loopback and empty-database preflights; execute their CI guard test on the disposable PostgreSQL workflow.
5. Obtain a read-only staging catalog snapshot for effective RPC ACL/RLS verification.

## Validation status

- Source review: completed for the four listed files at the exact reviewed commit.
- Tests run in this documentation-only change: none.
- Existing PR #26 CI and CodeQL: see the execution record; those checks validate the PR HEAD, not this new documentation commit.
- Production access or changes: none.

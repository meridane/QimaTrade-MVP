# RUN17 — CI versus Autopilot privilege-boundary comparison

Date: 2026-12-10 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reviewed PR #26 reference: `1c3495ba8bf3870105d98d45813d757159720ade`  
Mission branch: `work/qima-security-run12-20261210-1349`

## Scope and source evidence

Read-only comparison of the two workflow definitions at the same commit:

| File | Blob SHA |
|---|---|
| `.github/workflows/ci.yml` | `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8` |
| `.github/workflows/qima-autopilot.yml` | `c09bc21bec1ee899678b34a144ed2da4d19bb5b9` |

The canonical function register was read at blob `62402d582cf9f60b229b5214745d62507448fed7`. Its latest appended PR #26 closeout records HEAD `1c3495ba`, CI #2035 SUCCESS and CodeQL #1961 SUCCESS.

## Findings

### 1. CI workflow uses a read-only repository token

At workflow scope, `ci.yml` declares only:

- `contents: read`

The workflow is triggered by pull requests targeting `main`, pushes to `main`, a schedule, and manual dispatch. Its checkout action is pinned to full commit SHA `3d3c42e5aac5ba805825da76410c181273ba90b1` (release v7.0.1).

This is materially narrower than the Autopilot workflow's workflow-level `contents: write`, `pull-requests: write`, `issues: read`, and `actions: write`.

### 2. CI explicitly exercises the runner URL guard

The CI workflow invokes `tests/sql/test-create-offer-integration-runner-guard.sh` as part of its verification job. That test uses a stub `psql` and asserts that unsafe remote/database/port/query/control-character URL cases are rejected before the database client is invoked. It also checks missing and empty configuration, whitespace-only configuration, and three supported loopback URL forms.

The test does not open a database socket for these guard cases. Its evidence is limited to the shell runner's pre-connection decision boundary.

### 3. Privileged automation remains a separate trust boundary

The Autopilot workflow needs repository write operations to create a branch, push it, dispatch CI, and open a PR. The current source declares those write scopes at workflow level and keeps checkout credentials available. The CI workflow does not need comparable write access for its verification tasks.

This comparison supports a least-privilege design direction: retain read-only CI, and isolate the smallest possible write-capable publication operation from coding-agent execution. It does not establish that the existing Autopilot token has been stolen or that an attacker can exploit the workflow.

## Confirmed versus unconfirmed

**Confirmed from source:**
- CI declares `contents: read`.
- CI checkout is pinned to a full action commit SHA.
- CI invokes the synthetic runner URL guard.
- Autopilot declares repository and Actions write permissions at workflow scope.
- Autopilot checkout persists credentials for later Git operations.

**Not confirmed:**
- Token theft, untrusted-code execution with a usable token, workflow injection, compromised action, Production database exposure, or a Production vulnerability.
- Whether GitHub's effective token permissions are narrower than the declared workflow permissions due to repository/organization policy.

## Validation

- Static workflow comparison: completed at the exact reviewed commit.
- Runner guard source: inspected; no execution performed in this documentation-only commit.
- Existing PR #26 checks: QIMA CI #2035 SUCCESS and CodeQL #1961 SUCCESS on the recorded HEAD.
- Tests for this report: not run; no application or workflow code changed.
- No secrets, repository settings, workflow files, database data/schema, migrations, grants, RLS policies, or Production configuration changed.
- No Production deployment, PR merge, force-push, or branch-protection change performed.

## Next step

Review the Autopilot workflow in a dedicated change proposal: establish whether the coding action can run without persisted write credentials, then grant branch-push/PR/dispatch permissions only to a narrowly scoped publication job. Keep that change separate from this audit and validate it with a controlled workflow run before adoption.

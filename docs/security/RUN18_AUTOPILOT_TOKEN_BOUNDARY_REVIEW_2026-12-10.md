# RUN18 — QIMA Autopilot token boundary review

Date: 2026-12-10 (KST)  
Review base: `1c3495ba8bf3870105d98d45813d757159720ade` (PR #26 work base)  
Workflow inspected: `.github/workflows/qima-autopilot.yml` at main commit `0d35c13db81019867fe9929420b0a6916285fbf6`  
Related CI inspected: `.github/workflows/ci.yml` at the same main commit.

## Scope and evidence

Read-only review of workflow YAML and shell steps. No workflow, repository setting, secret, token, permission, database, or production resource was changed. No credential value was read.

## Observations

1. The Autopilot workflow declares workflow-wide `contents: write`, `pull-requests: write`, `issues: read`, and `actions: write`. These permissions are broader than the read-only CI workflow, which declares `contents: read`.
2. The checkout step uses `persist-credentials: true`. The same job subsequently runs the coding agent and later performs branch push, workflow dispatch, and PR creation using `GH_TOKEN`.
3. The agent is configured with `permission-profile: ":workspace"`. This is a workspace permission profile; the inspected YAML does not demonstrate that the GitHub credential is inaccessible to the agent process or to processes it can start.
4. Protected-path cleanup occurs after the agent step and before commit/push. It removes staged and working-tree changes under `.github/**`, `supabase/migrations/**`, and `.env*`. This is a post-execution content guard, not a reduction of the token's authority during agent execution.
5. The workflow's CI validation runs before publication, but the verification step is marked `continue-on-error: true`; the subsequent publishing step uses captured exit codes to choose a normal PR or draft PR. Thus a failed verification does not itself prevent publication; it changes the PR to draft.
6. The CI workflow has `contents: read` and no write permissions declared. Its npm audit step is explicitly informational (`continue-on-error: true`) and the summary records that status.

## Risk assessment

- **Confirmed configuration facts:** workflow-wide write permissions; persisted checkout credentials; agent and publishing operations share one job; protected-file cleanup happens after agent execution; failed validation can still lead to a draft PR.
- **Unconfirmed security hypothesis:** a compromised or prompt-injected agent process might obtain or misuse the job's GitHub credential if it can reach the checkout credential helper or otherwise access the job token. The YAML alone does not prove exploitability or actual credential disclosure.
- **No confirmed vulnerability:** no token was extracted, no unauthorized API request was attempted, and no production resource was accessed.

## Safe hardening direction

Prefer two jobs with separate trust boundaries:
- Agent job: read-only checkout/token permissions, no persisted write credential, and no write-capable GitHub token in its environment.
- Publication job: runs only after explicit validation and protected-path/diff checks; receives the minimum short-lived permissions needed to push and open a draft PR.
- Pin third-party actions to reviewed full commit SHAs where practical.
- Keep production migrations and environment files excluded, but do not rely on post-agent cleanup as the primary permission boundary.

Do not implement this refactor without validating the workflow's event model, required GitHub token operations, and branch/PR creation behavior. No workflow edit is included in this report.

## Validation

- Reviewed Autopilot workflow blob: `c09bc21bec1ee899678b34a144ed2da4d19bb5b9`.
- Reviewed CI workflow blob: `ba9841190e2c1a518c7ab43ae0c100391d6ff1bc`.
- Documentation-only change; no runtime test was run.
- PR #26 code/test reference checks previously associated with `1c3495ba`: QIMA CI #2035 and CodeQL #1961 SUCCESS; Vercel status SUCCESS. These historical checks do not validate this new documentation commit.

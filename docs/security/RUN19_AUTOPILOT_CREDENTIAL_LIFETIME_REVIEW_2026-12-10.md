# RUN19 — QIMA Autopilot credential lifetime and job-boundary review

Date: 2026-12-10 (KST)
Repository: meridane/QimaTrade-MVP
Reference: PR #26 head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Reviewed workflow: `.github/workflows/qima-autopilot.yml` on `main` at blob `c09bc21bec1ee899678b34a144ed2da4d19bb5b9`
Comparison workflow: `.github/workflows/ci.yml` on `main`

## Scope and method

Static, defensive review of workflow YAML only. No workflow was dispatched, no credential or secret value was read, no repository setting was changed, and no Supabase environment was contacted. This review does not establish exploitability.

## Verified observations

1. Autopilot declares workflow-wide permissions: `contents: write`, `pull-requests: write`, `issues: read`, and `actions: write`.
2. Its checkout step uses `actions/checkout@v4` with `persist-credentials: true`.
3. The Codex action runs in the same job after checkout, dependency installation and browser installation. It uses the `:workspace` permission profile and receives the configured OpenAI API key as an action input.
4. The `GH_TOKEN` environment variable is scoped to the guard/context and publisher steps, not declared globally on the Codex step.
5. The publisher step removes protected paths from the agent-produced working tree/index, runs `git diff --check`, commits, pushes, requests CI dispatch, and creates a PR. It creates a normal PR only when all three recorded validation exit codes are zero; otherwise it creates a draft.
6. The workflow's protected-path cleanup occurs after the agent and verification steps. It prevents those paths from being included in the published diff, but does not reduce the permissions available during earlier steps.
7. The main-branch CI workflow declares only `contents: read`; its checkout uses the default credential persistence behavior.

## Security interpretation

The strongest review question is the interaction between checkout credential persistence and an untrusted/agent-controlled workspace process. With `persist-credentials: true`, checkout configures authenticated Git access in the local repository. The workflow does not demonstrate in YAML that the Codex process cannot inspect repository-local Git configuration or invoke Git operations using that credential.

This is a potential credential-exposure boundary, not a confirmed disclosure or exploit. No token was read, tested, exfiltrated, or used outside its intended workflow.

Workflow-wide write permissions also give every job/step the declared maximum unless a narrower job-level permission block is introduced. The current single-job design combines agent execution and publication, increasing the consequence of any process compromise.

## Recommended hardening (proposal only)

- Set checkout credential persistence off for the agent workspace.
- Avoid giving the agent a write-capable GitHub credential.
- Separate agent execution/verification from a minimal publisher job.
- Pass only a reviewed patch/artifact between jobs; validate paths and content again in the publisher.
- Scope publisher permissions to the minimum required; assess whether `actions: write` is needed at all or can be replaced by a safer CI dispatch mechanism.
- Pin third-party actions to reviewed full commit SHAs through a separately reviewed dependency update.
- Keep the existing protected-path and draft-on-validation-failure behavior as defense in depth.

These changes require a dedicated workflow design review and CI validation. No workflow changes are made in this report.

## Validation evidence

- PR #26: OPEN, DRAFT, not merged; head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`; GitHub reported mergeable=true at this read.
- PR-head workflows: QIMA CI run 45874542998 SUCCESS; QIMA CodeQL run 45874542972 SUCCESS.
- Main commit `0d35c13db81019867fe9929420b0a6916285fbf6`: QIMA CI run 39415758979 SUCCESS; QIMA CodeQL run 39415758955 SUCCESS.
- These are pre-existing runs on their respective commits. No CI run was triggered for this documentation-only report.

## Conclusion

The YAML confirms a credential-lifetime and privilege-separation question worth addressing. It does not prove the Codex process accessed the checkout credential, and no vulnerability is declared confirmed. Next evidence should come from a controlled workflow redesign/review and CI on a non-production branch, not from probing a live token.

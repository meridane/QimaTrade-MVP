# QES Mission Governance

## Source of truth

- `MISSION_REGISTRY.yml` is the machine-readable source of truth.
- `MASTER_PLAN.md` is the human-readable roadmap.
- Each mission folder contains its mission specification, role prompts, report template and evidence manifest.
- Agent reports are evidence inputs, not final authority.
- The controller alone computes the consolidated gate result from the registry and verified artifacts.

## Status model

- `PLANNED`: not eligible for dispatch.
- `READY`: dependencies are PASS and mission specification is complete.
- `DISPATCHED`: prompt delivery recorded; not proof of execution.
- `IN_PROGRESS`: execution observed.
- `EVIDENCE_RECORDED`: evidence exists but has not passed the required audit.
- `PARTIAL_PASS`: some criteria pass, at least one required criterion is unresolved.
- `BLOCKED`: requires operator, access, secret, decision or external dependency.
- `FAIL`: a required criterion failed.
- `PASS`: all criteria and independent reviews passed with verified evidence.

Only final `PASS` unlocks the next mission.

## Two-agent execution protocol

1. Controller verifies that this mission is the single active mission and all dependencies have final PASS.
2. Controller fetches the exact mission specification from a pinned Git commit.
3. Controller computes and records prompt SHA-256.
4. Kali and Ubuntu receive role-specific instructions through their pinned existing OpenCode sessions.
5. If the mission requires independent review, the reviewer must complete its independent phase before reading the other agent's report.
6. Controller waits for actual completion and retrieves the full messages/results; HTTP acceptance alone is not completion.
7. Reports are stored separately. Agents must never overwrite each other's reports.
8. Controller verifies report completeness, artifact paths, hashes, and mission-specific criteria.
9. Consolidated verdict is computed. No agent may unlock the next mission.

## Autonomous repair protocol

When a required criterion fails:
1. Freeze the queue; preserve the failed run and all evidence.
2. Ask both agents for root-cause analysis with independent reasoning.
3. Reconcile findings and select a repair within the mission's allowed scope.
4. Apply repairs only in the isolated development worktree/branch explicitly named by the mission.
5. Run the required tests and regression tests.
6. Have the second agent independently verify the repair.
7. Append an attempt record; never overwrite earlier attempts.
8. Recompute the verdict.

Maximum autonomous repair cycles: 3 by default. If all fail, or a human dependency is identified, set BLOCKED and wait. The controller must never broaden permissions to make a test pass.

## Human approval required

Always stop for:
- Production access or Production data;
- shared/remote database migrations;
- deployments, merges and releases;
- credential rotation or disclosure;
- billing, paid service, account or provider decisions;
- destructive or irreversible operations;
- unclear scope or contradictory operator instructions.

## Retry and duplicate-delivery safety

- Every mission dispatch has a stable mission ID, attempt ID, target role, session ID and prompt hash.
- Persist dispatch intent before network delivery.
- On timeout or partial failure, reconcile session history before any retry.
- Never blindly resend a prompt whose delivery state is ambiguous.
- Do not create OpenCode sessions.
- Do not start an independent dispatcher on Ubuntu.

## GitHub publication

- The controller is the sole publisher of consolidated reports and status updates.
- Agent outputs are staged separately and checked before publication.
- Use a dedicated QES control branch; do not push to the QimaTrade application branch by default.
- No merge is automatic.
- Secrets, .env files, service passwords, API tokens and private keys are forbidden in commits and reports.

## Mission specification minimum

Every mission specification must include:
- objective and non-goals;
- exact repositories, branches/commits and paths;
- assigned role per host;
- execution policy (READ_ONLY, DESIGN_ONLY, DEVELOPMENT_BRANCH_ONLY, TEST_ENVIRONMENT_ONLY, DOCS_ONLY, etc.);
- allowed and forbidden actions;
- dependencies;
- ordered phases and handoff conditions;
- deliverables and SHA-256 requirements;
- tests and evidence requirements;
- PASS/PARTIAL_PASS/BLOCKED/FAIL criteria;
- autonomous repair scope and retry limit;
- human escalation conditions.

# QUALITY — source reconciliation (2026-12-13)

## Directly verified
- Open-PR search finds PR #26, titled `fix: align CREATE_OFFER execution statuses`, at the expected URL.
- The returned PR description is stale: its latest embedded snapshot is dated 20 November 2026 and names HEAD `1cdbaf78c94dad528d6874a55efc51748cfe96f6`. It does not expose a current `head.sha`.
- Commit `61002cb21aaa738a7f018794ab84bff41a2c6eb2` is independently fetchable. Its diff changes only `docs/QIMA_V1_FUNCTION_REGISTER.md`.
- Comparing `main` to the named PR branch returns 2,570 commits ahead and zero behind, with merge base `0d35c13db81019867fe9929420b0a6916285fbf6`; the comparison endpoint does not provide enough evidence here to equate the branch tip with the fetched 61002cb2 commit.
- The canonical register blob SHA is `62402d582cf9f60b229b5214745d62507448fed7`; its retrieved header says last verification 24 November 2026.
- For 61002cb2, QIMA CI #2036 and CodeQL #1962 completed successfully; the Vercel combined status is success.

## Reconciliation limitation
Do not report 61002cb2 as the live PR head. It is a verified reference commit, while the current PR head SHA remains unavailable from the PR-search result in this run. The branch search confirms the branch exists but does not return its tip SHA.

## Scope
This is a documentation-only audit. No TypeScript, SQL, tests, migrations, Production data, secrets, grants, RLS policies, deployments, PR state, or branch protections were changed.
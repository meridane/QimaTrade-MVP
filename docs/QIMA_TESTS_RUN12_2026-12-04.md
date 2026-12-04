# QIMA TESTS Run12 — Decision Tree route export contract

Date: 2026-12-04 (KST)

## Starting references

- PR #26 reference HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- TESTS branch before this change: `3b7591f4123581cbdef10d4c5c3e220d9776ac44`.
- Existing route: `app/api/decision-tree/session/route.ts`.
- Existing test: `tests/e2e/decision-tree-session-route-methods.spec.ts`.

## Change

Commit `ffd8a2c33394c4043b77e71c78080168672603dd` updates only the existing Playwright spec.

The previous scanner recognized only `export async function METHOD()`. It could miss valid route-handler exports expressed as `export const DELETE = ...` or `export { handler as DELETE }`, allowing the test to pass despite an additional HTTP method.

The scanner now uses the repository's TypeScript compiler API and recognizes:
- exported function declarations;
- exported variable declarations;
- named export aliases.

It limits results to the standard HTTP route methods and ignores unrelated exports such as `runtime`, helper functions and a default export.

Two focused regression cases cover exported const/aliased methods and non-HTTP exports. The existing POST-only route assertion remains.

## Validation

- GitHub contents API accepted the update and returned commit `ffd8a2c33394c4043b77e71c78080168672603dd`.
- Local Playwright and TypeScript commands were not run in this execution environment.
- GitHub Actions for the new commit must be checked before treating the change as validated.
- Prior parent evidence remains: QIMA CI #2557 SUCCESS and CodeQL #2477 SUCCESS for commit `3b7591f4`; these results do not validate the new commit.

## Scope and safety

- No production application route changed.
- No Supabase schema, data, secrets, grants or policies changed.
- No Production deployment, PR merge, rebase, force-push or protection-rule change.
- The test is a static source-contract regression check; it does not prove runtime exploitability or Production exposure.

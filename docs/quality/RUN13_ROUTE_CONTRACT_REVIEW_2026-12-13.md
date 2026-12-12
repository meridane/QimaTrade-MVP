# RUN13 — CREATE_OFFER route contract review

Date: 2026-12-13 KST  
Base snapshot: 61002cb21aaa738a7f018794ab84bff41a2c6eb2

## Inspected source

- `app/api/actions/create-offer/route.ts`, blob `fea405fe02de3dae5ebd3fc01736d63a8ea79319`
- `tests/e2e/create-offer-route-contract.spec.ts`, blob `cfec2192c14f4bfeb67048b138550d81beff31ea`
- `.github/workflows/ci.yml`, blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`

## Findings

1. The route separates Auth rejection (401), Auth service failures (503), profile/membership lookup failures (500), invalid request input (400), ambiguous multi-tenant selection (409), and generic action failures (500).
2. Public CREATE_OFFER domain errors are allowlisted; upstream PostgREST messages/details/hints are not directly returned by the catch block.
3. The route canonicalizes UUID strings to lowercase before passing identifiers to the action runtime.
4. Structured/scalar input coercions documented in the TESTS mission remain API-contract questions; no refactor is justified without an approved contract and regression evidence.
5. The CI workflow declares `paths-ignore: docs/**` for push and pull_request. Therefore documentation-only branch commits are not expected to trigger QIMA CI through those events. Their absence from workflow runs is not itself a CI failure. Manual dispatch is available in the workflow, but was not invoked in this run.

## Review decision

No TypeScript refactor or dead-code deletion is justified by this narrow review. Keep the route and tests unchanged. A follow-up should validate malformed structured values under an approved schema, then add tests before any behavior change.

## Validation

Source review only; no local TypeScript, Playwright, build or SQL tests were executed. No runtime behavior was changed.
# QimaTrade — TESTS Run16: regression review and QA340 decision gate

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#28 TESTS](https://github.com/meridane/QimaTrade-MVP/pull/28)
- Investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-tests-publish-runtime-20261127-0441`
- Current code/test parent: `0785d82f45c0780d5ddab0301215a1e0f0848ffd`
- Current documentation HEAD before this note: `6ada204cc44fe8a37b2bbfeae2936f0c4c938a2e`

## Review performed

Re-read `tests/e2e/action-runtime-publish-product-request.spec.ts` and `lib/actions/runtime.ts` on the TESTS branch.

The existing runtime suite already covers:
- definition and publish RPC redirects;
- definition lookup HTTP errors and connection reset;
- publish RPC 4xx/5xx, 408, 429 and connection reset;
- truncated and malformed JSON responses;
- empty HTTP 204 responses;
- malformed successful payloads, including conflicting `demandId` / `demand_id`;
- legacy snake_case and matching camelCase/snake_case response contracts;
- rejection of unrecognized metadata and masking of diagnostics;
- exact request counts and absence of retries/redirects.

No additional runtime regression was added because the candidate cases reviewed were already represented by distinct assertions. Avoiding a duplicate test is intentional.

## Validation evidence

- [QIMA CI #2322](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252825652): **SUCCESS**.
- Browser/Verify: **473 Playwright passed (36.6 s)**, including the two connection-reset scenarios.
- PostgreSQL 16 integration and privilege characterization: **SUCCESS**.
- PostgreSQL 17.6 integration and privilege characterization: **SUCCESS**.
- CodeQL #2245: **SUCCESS**.
- Vercel Preview on the branch snapshot was rate-limited by the provider; this is not a GitHub Actions build failure.

## Blocker: QA340

The ambiguous-response behavior after a POST may have committed but the client lost the response still requires a product decision:
1. reuse the same idempotency key on a retry; or
2. create a new draft on a new submission.

The current tests deliberately characterize the ambiguous legacy INSERT without choosing either policy. No runtime behavior or test expectation was changed pending an authoritative product decision.

## Outcome and next step

- No application or test code changed in this review.
- This journal records why the existing coverage is sufficient for the reviewed transport/response cases and why QA340 remains blocked.
- Next: obtain the product owner's explicit idempotency/retry decision, then add a narrowly scoped regression for that selected contract. Until then, keep both behaviors unasserted.
- No Supabase Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was modified. No Production deployment, PR merge, force-push, or branch-protection change was performed.

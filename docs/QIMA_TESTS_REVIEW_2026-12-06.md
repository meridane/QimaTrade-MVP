# QimaTrade TESTS review — 2026-12-06

## Baseline

- Source branch: `fix/create-offer-status-contract`
- Verified source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Test file: `tests/e2e/create-offer-route-contract.spec.ts`
- Blob SHA: `cfec2192c14f4bfeb67048b138550d81beff31ea`

## Coverage reconciliation

The earlier claim that the post-commit transport-loss fixture was not invoked is not valid for this HEAD. The fetched test file contains two explicit scenarios:

- QA304: the first RPC commits and the response is lost; retry with the same idempotency key and payload replays the committed result and asserts one creation.
- QA305: after the committed response is lost, retry with the same key and a changed payload is rejected with `IDEMPOTENCY_KEY_REUSE`, preserving the first result.

The fixture flag and both test bodies are present in the current source. Do not add duplicate tests.

## Remaining test evidence gap

The available workflow run summary is successful, but the current evidence retrieved in this review does not yet include a named Playwright line for QA304 and QA305 on the verified HEAD. Therefore their presence is confirmed; individual execution is pending until the Verify job logs are inspected.

## Next safe action

Fetch the Verify job steps/logs for the PR-head QIMA CI run and search for both test titles. If the runner output omits titles, improve only the reporting/summary mechanism in a separate TESTS branch, not the business contract.

## Validation

- Static source inspection only; no test execution is claimed by this documentation commit.
- No fixture data outside disposable test environments was changed.

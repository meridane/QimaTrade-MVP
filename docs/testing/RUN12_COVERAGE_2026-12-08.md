# Run 12 — CREATE_OFFER test coverage map

Date: 2026-12-08 (KST)  
Reference PR HEAD: `1c3495ba8bf3870105d98d45813d757159720ade`

## Newly reconciled existing coverage

The CI workflow invokes these static contracts:

- `test-create-offer-parameter-acl-extension-config-preflight.sh` (QA371)
- `test-create-offer-preflight-privilege-visibility.sh` (QA372)
- `test-create-offer-runner-privilege-contract.sh` (QA373–QA381 family)

The runner privilege contract statically verifies read-only preflight ordering, runner role capability checks before fixture DDL/DML, PostgreSQL 16 and 17.6 runtime coverage, cleanup, and multiple direct/indirect SET/ADMIN OPTION membership cases.

The runtime runner refuses non-loopback hosts, ports other than 5432, and databases other than `qima_test` before invoking psql fixture writes. It then requires a superuser or a narrowly characterized database-owner/CREATEROLE runner.

Existing functional coverage also includes QA86 precondition precedence, QA479/QA483 terminal replay characterizations, and QA484 malformed FAILED route responses as recorded in the canonical register.

## Decision

Do not add another generic runner-privilege test or duplicate QA86. The uncovered, narrowly scoped question is the wrapper function's effective EXECUTE ACL after both migrations, including default-privilege variation. Add a regression only after the disposable probe demonstrates a deterministic expected contract.

## Test status

- Existing PR-head CI #2035: overall SUCCESS.
- Verify: SUCCESS.
- PostgreSQL 16: SUCCESS.
- PostgreSQL 17.6: SUCCESS.
- CodeQL #1961: SUCCESS.
- New tests in this run: none.
- Local execution: not performed; connector access provides source and CI evidence, not a local PostgreSQL runtime.

Synthetic fixtures do not establish Production state or an exploitable vulnerability.

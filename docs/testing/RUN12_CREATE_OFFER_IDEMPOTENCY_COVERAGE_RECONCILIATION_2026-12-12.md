# RUN12 — CREATE_OFFER idempotency coverage reconciliation

Date: 2026-12-12 (KST)
Repository: `meridane/QimaTrade-MVP`
Reference: PR #26, `fix/create-offer-status-contract`
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Scope and evidence

This is a documentation-only reconciliation. It does not select a numeric canonicalization policy and does not change the RPC, stored hashes, fixtures, migrations, or Production.

Reviewed on the PR branch:

- `docs/MKT-1.3_IDEMPOTENCY_NUMERIC_CANONICALIZATION.md` (blob `13d1cd516d5f9edf4f560db78137be3e5baa3e5e`)
- `tests/sql/idempotency-numeric-lexical-characterization.sql` (blob `fd3702ed95c5c96579a33b1df0cd1642ace61ec2`)
- `tests/sql/test-create-offer-numeric-replay-contract.sh` (blob `749cf4286738fb136a0410d2d3f4520e4985e24c`)
- `tests/sql/test-create-offer-request-hash-contract.sh` (blob `73f9e9f07da768602f06094e7c3095d6d82c6e98`)
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `.github/workflows/ci.yml`

## Reconciled coverage

The numeric issue is not an untested hypothesis. Existing disposable PostgreSQL coverage already has several layers:

1. QA73–QA75 characterize scale-sensitive serialization/hash behavior for input JSONB, typed quantity/price, and nested attributes.
2. QA315 characterizes six equivalent numeric lexical forms: `1`, `1.0`, `1.00`, `1e0`, `10e-1`, and `100e-2`. It checks typed numeric, JSONB, nested object, and nested array renderings/hashes without selecting a business policy.
3. QA361 checks rejected numeric replays against persisted state: exactly one idempotency row, execution, offer, and success event remain, with their key fields and payloads checked.
4. QA382 statically verifies all 16 effective business inputs are included exactly once in the request hash, keeps tenant/key scope outside that payload hash, and preserves the UUID-case replay runner in both PostgreSQL CI jobs.
5. The numeric replay contract script extracts and checks the four QA73–QA75 replay assertion segments and confirms Verify wiring.

The workflow contains dedicated PostgreSQL 16 and PostgreSQL 17.6 integration jobs. This source inspection confirms wiring, not a new execution of either job in this run.

## What remains a product decision

MKT-1.3 is explicitly marked **CHARACTERIZATION / DECISION REQUIRED — NOT APPROVED**. The unresolved choices remain:

- whether scale-only changes in quantity are equivalent;
- whether scale-only changes in price are equivalent, including currency-specific precision;
- whether nested JSONB numbers are normalized recursively;
- SQL NULL versus JSON null, omitted/defaulted values, and empty text semantics;
- array order (currently characterized as significant);
- compatibility/versioning for idempotency rows written with the current hash representation.

No new test should duplicate QA315/QA361/QA382. After product approval, add only the acceptance cases that distinguish the approved policy from the current characterization, including a safe compatibility test for pre-existing idempotency rows.

## Validation and limits

- Source files and workflow were fetched from the PR branch; blob SHAs are recorded above.
- No runtime PostgreSQL test was executed in this documentation-only reconciliation.
- The PR HEAD's known QIMA CI #2036 and CodeQL #1962 runs are successful; they predate this branch's report and do not validate this commit.
- No Supabase Production data, schema, migration, secret, grant, or RLS policy was accessed or changed.
- No Production deployment, PR merge, force-push, or branch-protection change occurred.

## Next action

Keep the current request-hash behavior unchanged. The next useful implementation step is gated on an approved MKT-1.3 decision; until then, preserve the characterization suite and avoid duplicate tests.

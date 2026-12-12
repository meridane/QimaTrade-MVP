# RUN12 — MKT-1.3 test gap and decision boundary

Date: 2026-12-13 (KST)  
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Existing characterization

The branch document `docs/MKT-1.3_IDEMPOTENCY_NUMERIC_CANONICALIZATION.md` records disposable PostgreSQL cases for numeric scale differences in top-level JSONB input, typed quantity, typed price, and nested attributes. It also calls out object-key ordering, array ordering, SQL NULL, JSON null, empty text, omitted/defaulted values, and compatibility with previously stored hashes.

## Decision-dependent cases (do not assert a desired outcome yet)

1. Quantity scale equivalence and allowed precision.
2. Price scale equivalence, including currency precision.
3. Recursive JSONB numeric equivalence.
4. Preservation of distinctions among SQL NULL, JSON null, empty and omitted values.
5. Array ordering semantics.
6. Versioning/compatibility for keys persisted under the current hash serialization.

## Test strategy after approval

Add a compact parameterized regression matrix on disposable PostgreSQL only. Keep current characterization tests intact. For each approved equivalence, assert both same-key replay and persisted result stability; for each meaningful difference, assert deterministic key-reuse rejection. Include legacy-hash compatibility before changing production behavior.

## Validation and status

The MKT-1.3 source note was fetched and reviewed. No new runtime test was run because the expected business outcomes are explicitly NOT APPROVED. No behavior or hash contract was changed.

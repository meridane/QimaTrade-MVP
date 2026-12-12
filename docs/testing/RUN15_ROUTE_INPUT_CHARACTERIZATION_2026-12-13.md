# RUN15 — CREATE_OFFER route input characterization

Date: 2026-12-13 (KST)  
Baseline: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source reviewed

- `app/api/actions/create-offer/route.ts`
- `tests/e2e/create-offer-route-contract.spec.ts`
- `docs/MKT-1.3_IDEMPOTENCY_NUMERIC_CANONICALIZATION.md`

## Observed input handling

The route first requires a JSON object (arrays and null are rejected). It then:

- accepts quantity and price as finite numbers or non-empty numeric strings;
- trims string identifiers and currency;
- validates positive quantity, non-negative price, UUID identifiers and a fixed currency allowlist;
- treats a non-string name/demand identifier as empty;
- converts some optional text-like values using `String(...)` (requires contract-level review);
- must be reviewed alongside the later action-input construction before concluding the full public contract.

MKT-1.3 remains explicitly NOT APPROVED. No numeric hash semantics are changed here.

## Focused regression matrix

| Case | Current source-level expectation | Runtime status |
|---|---|---|
| Top-level JSON null/array | 400 invalid body | Not run in this run |
| Empty/whitespace quantity string | invalid quantity | Not run |
| Numeric string quantity | accepted if finite and positive | Not run |
| Infinity/NaN numeric value | invalid quantity/price | Not run |
| Negative quantity | invalid quantity | Not run |
| Zero price | accepted by route-level non-negative check | Not run |
| Object/array in optional scalar field | conversion/normalization requires explicit contract decision | Not run |
| Invalid currency | 400 invalid currency | Not run |

The existing E2E spec is large (152,863 characters); adding duplicate cases without searching its full test names/assertions would be unsafe. The next implementation should first map existing describe/test titles for these cases, then add only a missing assertion.

## Gate

No route behavior or business contract was changed. Before tightening optional-field types, define whether each field is required, nullable, defaultable, and which scalar types are accepted.

## Safety

No test runner was executed in this run. No database or Production resource was touched.

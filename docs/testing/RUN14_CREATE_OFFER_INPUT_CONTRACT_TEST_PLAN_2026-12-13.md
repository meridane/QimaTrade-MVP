# RUN14 — CREATE_OFFER input-contract test plan

Reference snapshot: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Sources: `app/api/actions/create-offer/route.ts`, `tests/e2e/create-offer-route-contract.spec.ts`

## Existing coverage to preserve

The route suite already exercises authentication, malformed bodies, UUID and numeric validation, error allowlisting, RPC redirects, and request sequencing. The SQL suite extensively covers idempotent replay, numeric domains, null/default behavior, concurrency, and persistence preservation.

## Candidate input-shape characterization

The route currently:
- converts non-null `pricingModel`, `conditions`, `market`, `geography`, `documentationStatus`, `lifecycle`, and `offerType` using `String()`;
- replaces non-object or array `attributes` with an empty object;
- accepts numeric strings for `quantity` and `price` through `Number()`.

These are observed transformations, not automatically defects. Product/API owners must define accepted JSON types before tests assert rejection or normalization.

## Safe test matrix after contract approval

For each optional scalar: string, number, boolean, array, object, null, omitted.  
For attributes: object, array, scalar, null, omitted.  
For numeric strings: whitespace, exponent notation, empty string, finite and non-finite representations.

Assert HTTP status/body, whether either RPC is called, and that rejected inputs cause no persistence call. Keep fixtures synthetic.

## Current status

No new runtime test was added because the accepted input schema is not approved. MKT-1.3 numeric canonicalization remains a separate unresolved business decision.

No Production data or schema was touched.
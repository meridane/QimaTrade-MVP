# RUN11 — CREATE_OFFER regression coverage map

Date: 2026-12-12 (KST)  
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Existing evidence recorded in the canonical register

- QA315: six numeric lexical forms (`1`, `1.0`, `1.00`, `1e0`, `10e-1`, `100e-2`) compared as typed numeric and JSONB values, including nested structures. It characterizes equal numeric values whose text/hash representations may differ; it deliberately does not choose a business normalization policy.
- QA361 and QA383: replay/idempotency and tenant/key isolation, including advisory-lock behavior, are already represented in the historical register.
- QA479/QA483: synthetic PostgreSQL characterization for replay outcomes, explicitly rolled back.
- QA484: four malformed synthetic FAILED route payloads; public response is constrained to `{ error: "ACTION_FAILED" }`, without internal result details or the synthetic execution identifier.

## Test selection decision

Do not add another test for the same lexical forms, replay cases, or malformed FAILED payloads. The current evidence does not identify a distinct, reproducible uncovered behavior that can be added without deciding MKT-1.3.

## Outstanding contract dependency

`docs/MKT-1.3_IDEMPOTENCY_NUMERIC_CANONICALIZATION.md` remains **CHARACTERIZATION / DECISION REQUIRED — NOT APPROVED**. Business approval is needed before asserting whether equivalent numeric values with different lexical forms should share an idempotency hash. Do not silently normalize values or alter existing replay semantics.

## Validation status

- Historical CI evidence: QA484 register records QIMA CI #2035 SUCCESS and CodeQL #1961 SUCCESS for the historical HEAD.
- No new test was added and no runtime test was executed in this documentation-only mapping.
- A new regression should be opened only for a separately demonstrated gap or after the MKT-1.3 contract is approved.

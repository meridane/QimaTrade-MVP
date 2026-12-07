# SECURITY checkpoint — 2026-12-07 09:40 KST

## Verified baseline
- PR #26 is OPEN and DRAFT; canonical reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- QIMA CI #2036 and CodeQL #1962 are completed SUCCESS on that commit.
- The canonical function register records 31 historical `public` tables with RLS enabled and no policies in an earlier inventory. This is historical evidence, not proof of current effective exposure.

## New availability finding
A direct fetch of `docs/security/qa-public-schema-readonly-audit.sql` at the PR reference returned HTTP 404. Therefore the audit script mentioned in earlier work-branch reports is not present at this PR HEAD and cannot be treated as a committed, executable artifact of the PR baseline.

## Safe disposition
- No Supabase project was queried in this run.
- No substitute project was used.
- No grants, policies, secrets, data, or migrations were changed.
- No vulnerability is confirmed.

## Next step
Restore access to the designated QIMA staging project and execute an independently reviewed, read-only catalog query covering table ACLs, default ACLs, schema privileges, sequence privileges, RLS policies, and SECURITY DEFINER routines. Preserve raw results with timestamp and database identity; do not infer Production state from staging.

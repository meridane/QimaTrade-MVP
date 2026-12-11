# RUN28 — CREATE_OFFER runner cleanup and temporary-path evidence

Date: 2026-12-11 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Source: `tests/sql/run-create-offer-integration.sh` (blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`)

## Scope

Read-only source inspection of the integration runner. No runner code, SQL, database, workflow, or Supabase configuration was changed.

## Findings

- Source length: 9539 lines.
- Matches for trap, fixed `/tmp/qima-*` paths, explicit child-kill commands, and PID waits: 342.
- Trap declarations/commands:
  - L791: `trap qa103_cleanup EXIT`
  - L959: `# database objects are gone. The EXIT trap remains as a failure-safe cleanup.`
  - L988: `trap - EXIT`
  - L1086: `trap qa104_cleanup EXIT`
  - L1281: `trap - EXIT`
  - L1943: `trap qa105_cleanup EXIT`
  - L2158: `trap - EXIT`
  - L2322: `trap qa106_cleanup EXIT`
  - L2554: `trap - EXIT`
- Fixed temporary-path references are present; examples:
  - L154: `"${PSQL_TUPLE[@]}" -c "$call_sql_a" > /tmp/qima-concurrent-1.log &`
  - L156: `"${PSQL_TUPLE[@]}" -c "$call_sql_b" > /tmp/qima-concurrent-2.log &`
  - L200: `cat /tmp/qima-concurrent-1.log /tmp/qima-concurrent-2.log >&2`
  - L206: `cat /tmp/qima-concurrent-1.log /tmp/qima-concurrent-2.log >&2`
  - L210: `if [[ ! -s /tmp/qima-concurrent-1.log || ! -s /tmp/qima-concurrent-2.log ]]; then`
  - L212: `cat /tmp/qima-concurrent-1.log /tmp/qima-concurrent-2.log >&2`
  - L216: `if ! cmp -s /tmp/qima-concurrent-1.log /tmp/qima-concurrent-2.log; then`
  - L218: `diff -u /tmp/qima-concurrent-1.log /tmp/qima-concurrent-2.log >&2 || true`
  - L228: `" > /tmp/qima-concurrent-stored-result.log`
  - L230: `if ! cmp -s /tmp/qima-concurrent-1.log /tmp/qima-concurrent-stored-result.log; then`
  - L232: `diff -u /tmp/qima-concurrent-1.log /tmp/qima-concurrent-stored-result.log >&2 || true`
  - L344: `psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -q -A -t -c "$qa287_call_a" > /tmp/qima-qa287-a.log 2>&1 &`
- PID waits: 32 occurrences; first examples:
  - L192: `wait "$pid1"`
  - L194: `wait "$pid2"`
  - L381: `wait "$qa287_pid_a"`
  - L383: `wait "$qa287_pid_b"`
  - L591: `wait "$qa288_pid_a"`
  - L634: `wait "$qa288_pid_a"`
  - L636: `wait "$qa288_pid_b"`
  - L882: `wait "$qa103_first_pid"`
  - L925: `wait "$qa103_first_pid"`
  - L927: `wait "$qa103_second_pid"`
  - L1149: `# Launch the first request and wait until it owns the advisory lock while the`
  - L1177: `wait "$qa104_first_pid"`
  - L1220: `wait "$qa104_first_pid"`
  - L1222: `wait "$qa104_second_pid"`
  - L1537: `wait "$pid_a"`
- Explicit kill commands: 0 occurrences.

## Interpretation

Fixed temporary filenames are a confirmed source property. A collision between concurrent invocations is **not** confirmed: it requires both invocations to share a filesystem namespace and overlap in time. Likewise, source-level trap locations do not prove that an orphaned process occurs; this requires an interruption experiment.

The next safe experiment is a disposable, local/CI-only harness that launches two isolated runner copies against separate disposable databases and then injects INT/TERM while tracking child PIDs. Do not point it at Supabase or any persistent database.

## Validation and limitations

- Source retrieval: successful; blob SHA recorded above.
- Runtime interruption/concurrency experiment: not run.
- No vulnerability or production failure is claimed.
- No Production data/schema, migrations, secrets, grants, RLS policies, deployments, or protection rules were touched.

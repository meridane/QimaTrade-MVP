#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL must point to a disposable PostgreSQL database}"

# Fail closed before connecting: this regression is only for the loopback qima_test fixture.
if printf '%s' "$DATABASE_URL" | LC_ALL=C grep -zq '[[:cntrl:]]'; then
  echo "Refusing membership-lock test: DATABASE_URL contains control characters; no connection attempted." >&2
  exit 2
fi
if [[ ! "$DATABASE_URL" =~ ^postgres(ql)?://[^@]+@(localhost|127\\.0\\.0\\.1|\\[::1\\]):5432/qima_test$ ]]; then
  echo "Refusing membership-lock test: DATABASE_URL must target loopback qima_test:5432; no connection attempted." >&2
  exit 2
fi

PSQL=(psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -q -A -t)
user_id="20000000-0000-4000-8000-000000000001"
tenant_id="10000000-0000-4000-8000-000000000001"
demand_id="50000000-0000-4000-8000-000000000001"
product_id="40000000-0000-4000-8000-000000000001"
actor_id="30000000-0000-4000-8000-000000000001"
key="fixture-create-offer-membership-revocation-lock"
offer_name="QA SECURITY membership revocation lock offer"
holder_log="$(mktemp)"
delete_log="$(mktemp)"
holder_pid=""

cleanup() {
  if [[ -n "$holder_pid" ]] && kill -0 "$holder_pid" 2>/dev/null; then
    kill "$holder_pid" 2>/dev/null || true
    wait "$holder_pid" 2>/dev/null || true
  fi
  rm -f "$holder_log" "$delete_log"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

holder_sql=$(cat <<SQL
SET request.jwt.claim.sub = '$user_id';
SET ROLE authenticated;
BEGIN;
SELECT public.execute_create_offer_v1(
  '$tenant_id',
  '$key',
  '{"case":"membership-revocation-lock"}'::jsonb,
  '$offer_name',
  '$demand_id',
  '$product_id',
  '$actor_id',
  1,
  0,
  'USD'
);
SELECT pg_sleep(4);
COMMIT;
SQL
)

PGAPPNAME=qima-create-offer-membership-holder psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -q -A -t -c "$holder_sql" >"$holder_log" 2>&1 &
holder_pid=$!

# Wait until the RPC has returned and the outer transaction is deliberately
# holding any membership row lock while sleeping.
active="0"
for attempt in $(seq 1 200); do
  active="$("${PSQL[@]}" -c "SELECT count(*) FROM pg_stat_activity WHERE application_name = 'qima-create-offer-membership-holder' AND state = 'active' AND query LIKE '%pg_sleep(4)%';" | tr -d '[:space:]')"
  [[ "$active" == "1" ]] && break
  if ! kill -0 "$holder_pid" 2>/dev/null; then break; fi
  sleep 0.05
done

if [[ "$active" != "1" ]]; then
  echo "FAIL: CREATE_OFFER transaction did not reach its lock-holding phase." >&2
  cat "$holder_log" >&2
  exit 1
fi

# A concurrent revocation must wait for the in-flight authorized transaction.
set +e
PGAPPNAME=qima-create-offer-membership-delete psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -q -A -t \
  -c "SET lock_timeout = '750ms'; DELETE FROM public.dt_memberships WHERE tenant_id = '$tenant_id' AND user_id = '$user_id';" \
  >"$delete_log" 2>&1
delete_status=$?
set -e

if [[ "$delete_status" -eq 0 ]]; then
  echo "FAIL: membership DELETE succeeded while CREATE_OFFER still held its transaction." >&2
  cat "$delete_log" >&2
  exit 1
fi
if ! grep -Fq "canceling statement due to lock timeout" "$delete_log"; then
  echo "FAIL: membership DELETE failed for a reason other than the expected lock timeout." >&2
  cat "$delete_log" >&2
  exit 1
fi

if wait "$holder_pid"; then
  holder_status=0
else
  holder_status=$?
fi
holder_pid=""
if [[ "$holder_status" -ne 0 ]]; then
  echo "FAIL: CREATE_OFFER lock-holder transaction failed (status $holder_status)." >&2
  cat "$holder_log" >&2
  exit 1
fi

membership_count="$("${PSQL[@]}" -c "SELECT count(*) FROM public.dt_memberships WHERE tenant_id = '$tenant_id' AND user_id = '$user_id';" | tr -d '[:space:]')"
[[ "$membership_count" == "1" ]] || {
  echo "FAIL: membership row was not preserved while revocation was blocked." >&2
  exit 1
}

# Once the authorized transaction commits, revocation must be able to complete.
"${PSQL[@]}" -c "DELETE FROM public.dt_memberships WHERE tenant_id = '$tenant_id' AND user_id = '$user_id';"
membership_count="$("${PSQL[@]}" -c "SELECT count(*) FROM public.dt_memberships WHERE tenant_id = '$tenant_id' AND user_id = '$user_id';" | tr -d '[:space:]')"
[[ "$membership_count" == "0" ]] || {
  echo "FAIL: membership revocation did not persist after the holder committed." >&2
  exit 1
}

denial_sql=$(cat <<SQL
SET request.jwt.claim.sub = '$user_id';
SET ROLE authenticated;
DO \$qima_membership_revoked\$
BEGIN
  BEGIN
    PERFORM public.execute_create_offer_v1(
      '$tenant_id',
      '$key',
      '{"case":"membership-revocation-lock"}'::jsonb,
      '$offer_name',
      '$demand_id',
      '$product_id',
      '$actor_id',
      1,
      0,
      'USD'
    );
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'TENANT_ACCESS_DENIED' THEN
      RAISE NOTICE 'PASS: CREATE_OFFER is denied after membership revocation.';
      RETURN;
    END IF;
    RAISE;
  END;
  RAISE EXCEPTION 'FAIL: CREATE_OFFER replay succeeded after membership revocation.';
END
\$qima_membership_revoked\$;
SQL
)
"${PSQL[@]}" -c "$denial_sql" >"$delete_log" 2>&1
grep -Fq "PASS: CREATE_OFFER is denied after membership revocation." "$delete_log" || {
  echo "FAIL: post-revocation CREATE_OFFER did not report the expected denial." >&2
  cat "$delete_log" >&2
  exit 1
}

offer_count="$("${PSQL[@]}" -c "SELECT count(*) FROM public.offers WHERE name = '$offer_name';" | tr -d '[:space:]')"
execution_count="$("${PSQL[@]}" -c "SELECT count(*) FROM public.action_executions WHERE tenant_id = '$tenant_id' AND idempotency_key = '$key';" | tr -d '[:space:]')"
idempotency_count="$("${PSQL[@]}" -c "SELECT count(*) FROM public.idempotency_keys WHERE tenant_id = '$tenant_id' AND key = '$key';" | tr -d '[:space:]')"
[[ "$offer_count" == "1" && "$execution_count" == "1" && "$idempotency_count" == "1" ]] || {
  echo "FAIL: post-revocation retry changed persisted CREATE_OFFER state (offers=$offer_count executions=$execution_count idempotency=$idempotency_count)." >&2
  exit 1
}

# Restore the synthetic membership for any later disposable-fixture checks.
"${PSQL[@]}" -c "INSERT INTO public.dt_memberships (tenant_id, user_id) VALUES ('$tenant_id', '$user_id') ON CONFLICT DO NOTHING;"

echo "PASS: concurrent membership DELETE waits until the CREATE_OFFER transaction releases FOR KEY SHARE."
echo "PASS: revocation succeeds after commit; a subsequent replay is denied without additional writes."

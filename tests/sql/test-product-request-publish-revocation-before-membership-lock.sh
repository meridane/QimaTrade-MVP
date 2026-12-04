#!/usr/bin/env sh
set -eu

# Exercise the gap between the request-row lookup and the exact membership
# FOR KEY SHARE. This script runs only against the disposable security DB.
: "${QIMA_SECURITY_COMPOSE_PROJECT_NAME:?disposable Compose project is required}"
COMPOSE_FILE="${QIMA_SECURITY_COMPOSE_FILE:-docker-compose.qima-security.yml}"

compose() {
  docker compose --project-name "$QIMA_SECURITY_COMPOSE_PROJECT_NAME" --file "$COMPOSE_FILE" "$@"
}

user_id="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
request_id="55555555-5555-4555-8555-555555555557"
tenant_id="11111111-1111-4111-8111-111111111111"
product_master_id="33333333-3333-4333-8333-333333333333"
decision_session_id="66666666-6666-4666-8666-666666666666"
holder_log="$(mktemp)"
publish_log="$(mktemp)"
holder_pid=""
publish_pid=""

cleanup() {
  if [ -n "$publish_pid" ] && kill -0 "$publish_pid" 2>/dev/null; then
    kill "$publish_pid" 2>/dev/null || true
    wait "$publish_pid" 2>/dev/null || true
  fi
  if [ -n "$holder_pid" ] && kill -0 "$holder_pid" 2>/dev/null; then
    kill "$holder_pid" 2>/dev/null || true
    wait "$holder_pid" 2>/dev/null || true
  fi
  rm -f "$holder_log" "$publish_log"
}
trap cleanup 0
trap 'exit 130' INT
trap 'exit 143' TERM

# The prior membership-lock regression revokes user A's membership after
# its successful publish. Restore it and add a second draft request.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test \
  -c "insert into public.dt_memberships (tenant_id, user_id, role) values ('$tenant_id', '$user_id', 'member') on conflict do nothing" \
  -c "insert into public.product_requests (id, tenant_id, user_id, decision_session_id, product_master_id, title, quantity, unit) values ('$request_id', '$tenant_id', '$user_id', '$decision_session_id', '$product_master_id', 'Synthetic revocation-race request', 1, 'pcs')"

# Hold the request row before the RPC starts. Its first EXISTS membership
# predicate can observe the row, but the later FOR KEY SHARE has not happened.
compose exec -T -e PGAPPNAME=qima-publish-revocation-holder qima-security-db \
  psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test \
  -c "begin" \
  -c "select id from public.product_requests where id = '$request_id' for update" \
  -c "select pg_sleep(12)" \
  -c "commit" >"$holder_log" 2>&1 &
holder_pid=$!

holder_active="0"
attempt=0
while [ "$attempt" -lt 40 ]; do
  holder_active="$(compose exec -T qima-security-db psql -At -U postgres -d qima_security_test \
    -c "select count(*) from pg_stat_activity where application_name = 'qima-publish-revocation-holder' and state = 'active' and query like '%pg_sleep%';" \
    | tr -d '[:space:]')"
  [ "$holder_active" = "1" ] && break
  if ! kill -0 "$holder_pid" 2>/dev/null; then
    break
  fi
  attempt=$((attempt + 1))
  sleep 0.2
done

if [ "$holder_active" != "1" ]; then
  echo "FAIL: request-row holder did not reach its lock-holding phase." >&2
  cat "$holder_log" >&2
  exit 1
fi

holder_backend_pid="$(compose exec -T qima-security-db psql -At -U postgres -d qima_security_test \
  -c "select pid from pg_stat_activity where application_name = 'qima-publish-revocation-holder' and state = 'active' and query like '%pg_sleep%';" \
  | tr -d '[:space:]')"
case "$holder_backend_pid" in
  ''|*[!0-9]*)
    echo "FAIL: could not identify the PostgreSQL backend holding the request row." >&2
    cat "$holder_log" >&2
    exit 1
    ;;
esac

# Start the authenticated publish while the request row is locked. Require
# PostgreSQL to identify this exact holder as the blocking backend.
compose exec -T -e PGAPPNAME=qima-publish-revocation-client qima-security-db \
  psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test \
  -c "select set_config('request.jwt.claim.sub', '$user_id', false)" \
  -c "set role authenticated" \
  -c "select public.dt_publish_product_request('$request_id', '$user_id')" >"$publish_log" 2>&1 &
publish_pid=$!

publish_waiting="0"
attempt=0
while [ "$attempt" -lt 40 ]; do
  publish_waiting="$(compose exec -T qima-security-db psql -At -U postgres -d qima_security_test \
    -c "select count(*) from pg_stat_activity where application_name = 'qima-publish-revocation-client' and wait_event_type = 'Lock' and query like '%dt_publish_product_request%' and $holder_backend_pid = any(pg_blocking_pids(pid));" \
    | tr -d '[:space:]')"
  [ "$publish_waiting" = "1" ] && break
  if ! kill -0 "$publish_pid" 2>/dev/null; then
    break
  fi
  attempt=$((attempt + 1))
  sleep 0.2
done

if [ "$publish_waiting" != "1" ]; then
  echo "FAIL: publish RPC was not blocked by the expected request-row holder." >&2
  cat "$publish_log" >&2
  exit 1
fi

# The request lookup has started but the RPC has not yet reached its explicit
# membership row lock. Revocation must be able to commit in this window.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test \
  -c "set lock_timeout = '2s'" \
  -c "delete from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id'"

membership_count="$(compose exec -T qima-security-db psql -At -U postgres -d qima_security_test \
  -c "select count(*) from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id';" \
  | tr -d '[:space:]')"
[ "$membership_count" = "0" ] || {
  echo "FAIL: membership revocation did not commit before the publish lock was released." >&2
  exit 1
}

if wait "$holder_pid"; then
  holder_status=0
else
  holder_status=$?
fi
holder_pid=""
[ "$holder_status" -eq 0 ] || {
  echo "FAIL: request-row holder transaction failed (status $holder_status)." >&2
  cat "$holder_log" >&2
  exit 1
}

if wait "$publish_pid"; then
  publish_status=0
else
  publish_status=$?
fi
publish_pid=""
if [ "$publish_status" -eq 0 ]; then
  echo "FAIL: publish succeeded after membership was revoked before FOR KEY SHARE." >&2
  cat "$publish_log" >&2
  exit 1
fi

if ! grep -Fq "PRODUCT_REQUEST_NOT_FOUND" "$publish_log"; then
  echo "FAIL: publish failed for a reason other than the expected membership denial." >&2
  cat "$publish_log" >&2
  exit 1
fi

draft_count="$(compose exec -T qima-security-db psql -At -U postgres -d qima_security_test \
  -c "select count(*) from public.product_requests where id = '$request_id' and status = 'draft' and demand_id is null;" \
  | tr -d '[:space:]')"
[ "$draft_count" = "1" ] || {
  echo "FAIL: denied publish changed the draft request." >&2
  exit 1
}

demand_count="$(compose exec -T qima-security-db psql -At -U postgres -d qima_security_test \
  -c "select count(*) from public.demands;" | tr -d '[:space:]')"
[ "$demand_count" = "1" ] || {
  echo "FAIL: denied publish created another demand." >&2
  exit 1
}

echo "PASS: membership revocation between request lookup and FOR KEY SHARE is rejected without a demand write."

#!/usr/bin/env sh
set -eu

# Deterministic two-connection regression for the canonical dt_submit_answer RPC.
# All identities and rows are synthetic and live only in qima_dt_submit_test.
: "\${QIMA_SECURITY_COMPOSE_PROJECT_NAME:?disposable Compose project is required}"
COMPOSE_FILE="\${QIMA_SECURITY_COMPOSE_FILE:-docker-compose.qima-security.yml}"
DB="qima_dt_submit_test"

compose() {
  docker compose --project-name "$QIMA_SECURITY_COMPOSE_PROJECT_NAME" --file "$COMPOSE_FILE" "$@"
}

user_id="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
tenant_id="11111111-1111-4111-8111-111111111111"
session_id="77777777-7777-4777-8777-777777777777"
start_node_id="44444444-4444-4444-8444-444444444444"
target_node_id="55555555-5555-4555-8555-555555555555"
command_id_1="88888888-8888-4888-8888-888888888881"
command_id_2="88888888-8888-4888-8888-888888888882"
holder_log="$(mktemp)"
submit_log="$(mktemp)"
holder_pid=""
submit_pid=""

cleanup() {
  if [ -n "$submit_pid" ] && kill -0 "$submit_pid" 2>/dev/null; then
    kill "$submit_pid" 2>/dev/null || true
    wait "$submit_pid" 2>/dev/null || true
  fi
  if [ -n "$holder_pid" ] && kill -0 "$holder_pid" 2>/dev/null; then
    kill "$holder_pid" 2>/dev/null || true
    wait "$holder_pid" 2>/dev/null || true
  fi
  rm -f "$holder_log" "$submit_log"
}
trap cleanup 0
trap 'exit 130' INT
trap 'exit 143' TERM

# Phase 1: hold the session row so the RPC passes its initial membership EXISTS
# and then waits at SELECT ... FOR UPDATE. Revoke membership while it is waiting.
compose exec -T -e PGAPPNAME=qima-dt-session-lock-holder qima-security-db \
  psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "begin" \
  -c "select id from public.dt_sessions where id = '$session_id' for update" \
  -c "select pg_sleep(12)" \
  -c "commit" >"$holder_log" 2>&1 &
holder_pid=$!

holder_active="0"
attempt=0
while [ "$attempt" -lt 40 ]; do
  holder_active="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
    -c "select count(*) from pg_stat_activity where application_name = 'qima-dt-session-lock-holder' and state = 'active' and query like '%pg_sleep%';" \
    | tr -d '[:space:]')"
  [ "$holder_active" = "1" ] && break
  if ! kill -0 "$holder_pid" 2>/dev/null; then break; fi
  attempt=$((attempt + 1))
  sleep 0.2
done
if [ "$holder_active" != "1" ]; then
  echo "FAIL: session-lock holder did not reach pg_sleep." >&2
  cat "$holder_log" >&2
  exit 1
fi

holder_backend_pid="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select pid from pg_stat_activity where application_name = 'qima-dt-session-lock-holder' and state = 'active' and query like '%pg_sleep%';" \
  | tr -d '[:space:]')"
case "$holder_backend_pid" in
  ''|*[!0-9]*)
    echo "FAIL: could not identify the session-lock holder backend." >&2
    cat "$holder_log" >&2
    exit 1
    ;;
esac

compose exec -T -e PGAPPNAME=qima-dt-submit-answer-client qima-security-db \
  psql -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -U postgres -d "$DB" \
  -c "select set_config('request.jwt.claim.sub', '$user_id', false)" \
  -c "set role authenticated" \
  -c "select public.dt_submit_answer('$session_id', '$user_id', 0, '$start_node_id', 'category', 'allowed', '$command_id_1')" \
  >"$submit_log" 2>&1 &
submit_pid=$!

submit_waiting="0"
attempt=0
while [ "$attempt" -lt 40 ]; do
  submit_waiting="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
    -c "select count(*) from pg_stat_activity where application_name = 'qima-dt-submit-answer-client' and wait_event_type = 'Lock' and $holder_backend_pid = any(pg_blocking_pids(pid));" \
    | tr -d '[:space:]')"
  [ "$submit_waiting" = "1" ] && break
  if ! kill -0 "$submit_pid" 2>/dev/null; then break; fi
  attempt=$((attempt + 1))
  sleep 0.2
done
if [ "$submit_waiting" != "1" ]; then
  echo "FAIL: dt_submit_answer was not blocked by the expected session-row holder." >&2
  cat "$submit_log" >&2
  exit 1
fi

compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "delete from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id'"

membership_count="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select count(*) from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id';" \
  | tr -d '[:space:]')"
[ "$membership_count" = "0" ] || {
  echo "FAIL: synthetic membership revocation did not commit while the RPC waited." >&2
  exit 1
}

if wait "$holder_pid"; then holder_status=0; else holder_status=$?; fi
holder_pid=""
[ "$holder_status" -eq 0 ] || {
  echo "FAIL: session-lock holder transaction failed (status $holder_status)." >&2
  cat "$holder_log" >&2
  exit 1
}

if wait "$submit_pid"; then submit_status=0; else submit_status=$?; fi
submit_pid=""
if [ "$submit_status" -eq 0 ]; then
  echo "FAIL: dt_submit_answer succeeded after membership was revoked while it waited for the session." >&2
  cat "$submit_log" >&2
  exit 1
fi
grep -Fq "SESSION_NOT_FOUND" "$submit_log" || {
  echo "FAIL: revoked membership did not produce the expected non-disclosing SESSION_NOT_FOUND result." >&2
  cat "$submit_log" >&2
  exit 1
}

observation_count="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select count(*) from public.dt_observations where session_id = '$session_id';" | tr -d '[:space:]')"
transition_count="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select count(*) from public.dt_transitions where session_id = '$session_id';" | tr -d '[:space:]')"
session_state="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select revision::text || ':' || current_node_id::text from public.dt_sessions where id = '$session_id';" \
  | tr -d '[:space:]')"
[ "$observation_count" = "0" ] && [ "$transition_count" = "0" ] \
  && [ "$session_state" = "0:$start_node_id" ] || {
  echo "FAIL: revoked call left observations, transitions, or session changes." >&2
  echo "observations=$observation_count transitions=$transition_count session=$session_state" >&2
  exit 1
}
echo "PASS: membership revoked while dt_submit_answer waited for the session is rechecked and rejected without writes."

# Phase 2: a successful answer must retain FOR KEY SHARE until transaction commit,
# so a concurrent membership DELETE cannot overtake an authorized in-flight call.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "insert into public.dt_memberships (tenant_id, user_id, role) values ('$tenant_id', '$user_id', 'member')"

compose exec -T -e PGAPPNAME=qima-dt-membership-lock-holder qima-security-db \
  psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "begin" \
  -c "select set_config('request.jwt.claim.sub', '$user_id', false)" \
  -c "set role authenticated" \
  -c "select public.dt_submit_answer('$session_id', '$user_id', 0, '$start_node_id', 'category', 'allowed', '$command_id_2')" \
  -c "select pg_sleep(12)" \
  -c "commit" >"$holder_log" 2>&1 &
holder_pid=$!

holder_active="0"
attempt=0
while [ "$attempt" -lt 40 ]; do
  holder_active="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
    -c "select count(*) from pg_stat_activity where application_name = 'qima-dt-membership-lock-holder' and state = 'active' and query like '%pg_sleep%';" \
    | tr -d '[:space:]')"
  [ "$holder_active" = "1" ] && break
  if ! kill -0 "$holder_pid" 2>/dev/null; then break; fi
  attempt=$((attempt + 1))
  sleep 0.2
done
if [ "$holder_active" != "1" ]; then
  echo "FAIL: successful dt_submit_answer transaction did not reach its lock-holding phase." >&2
  cat "$holder_log" >&2
  exit 1
fi

if compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "set lock_timeout = '750ms'" \
  -c "delete from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id'" \
  >"$submit_log" 2>&1; then
  echo "FAIL: membership DELETE was not blocked while the successful answer transaction retained FOR KEY SHARE." >&2
  cat "$submit_log" >&2
  exit 1
fi
grep -Fq "canceling statement due to lock timeout" "$submit_log" || {
  echo "FAIL: membership DELETE failed for a reason other than the expected lock timeout." >&2
  cat "$submit_log" >&2
  exit 1
}

if wait "$holder_pid"; then holder_status=0; else holder_status=$?; fi
holder_pid=""
[ "$holder_status" -eq 0 ] || {
  echo "FAIL: successful answer transaction failed (status $holder_status)." >&2
  cat "$holder_log" >&2
  exit 1
}

compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "delete from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id'"

if compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -U postgres -d "$DB" \
  -c "select set_config('request.jwt.claim.sub', '$user_id', false)" \
  -c "set role authenticated" \
  -c "select public.dt_submit_answer('$session_id', '$user_id', 1, '$target_node_id', 'category', 'allowed', '$command_id_1')" \
  >"$submit_log" 2>&1; then
  echo "FAIL: a subsequent answer succeeded after membership revocation committed." >&2
  cat "$submit_log" >&2
  exit 1
fi
grep -Fq "SESSION_NOT_FOUND" "$submit_log" || {
  echo "FAIL: post-revocation answer did not return SESSION_NOT_FOUND." >&2
  cat "$submit_log" >&2
  exit 1
}

observation_count="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select count(*) from public.dt_observations where session_id = '$session_id';" | tr -d '[:space:]')"
transition_count="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select count(*) from public.dt_transitions where session_id = '$session_id';" | tr -d '[:space:]')"
session_state="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select revision::text || ':' || current_node_id::text from public.dt_sessions where id = '$session_id';" \
  | tr -d '[:space:]')"
[ "$observation_count" = "1" ] && [ "$transition_count" = "1" ] \
  && [ "$session_state" = "1:$target_node_id" ] || {
  echo "FAIL: post-revocation retry changed persisted answer state." >&2
  echo "observations=$observation_count transitions=$transition_count session=$session_state" >&2
  exit 1
}

echo "PASS: membership DELETE waits until a successful dt_submit_answer transaction commits."
echo "PASS: later answers are denied after membership revocation without changing persisted state."

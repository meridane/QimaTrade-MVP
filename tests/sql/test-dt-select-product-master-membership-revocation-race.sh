#!/usr/bin/env sh
set -eu

# Deterministic two-connection regression for dt_select_product_master membership
# revocation. All rows and grants are synthetic in the disposable qima_dt_submit_test DB.
: "${QIMA_SECURITY_COMPOSE_PROJECT_NAME:?disposable Compose project is required}"
COMPOSE_FILE="${QIMA_SECURITY_COMPOSE_FILE:-docker-compose.qima-security.yml}"
DB="qima_dt_submit_test"

compose() {
  docker compose --project-name "$QIMA_SECURITY_COMPOSE_PROJECT_NAME" --file "$COMPOSE_FILE" "$@"
}

user_id="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
tenant_id="11111111-1111-4111-8111-111111111111"
session_id="77777777-7777-4777-8777-777777777778"
node_id="44444444-4444-4444-8444-444444444444"
subcategory_id="88888888-8888-4888-8888-888888888888"
product_id="99999999-9999-4999-8999-999999999999"
holder_log="$(mktemp)"
rpc_log="$(mktemp)"
holder_pid=""
rpc_pid=""

cleanup() {
  if [ -n "$rpc_pid" ] && kill -0 "$rpc_pid" 2>/dev/null; then
    kill "$rpc_pid" 2>/dev/null || true
    wait "$rpc_pid" 2>/dev/null || true
  fi
  if [ -n "$holder_pid" ] && kill -0 "$holder_pid" 2>/dev/null; then
    kill "$holder_pid" 2>/dev/null || true
    wait "$holder_pid" 2>/dev/null || true
  fi
  rm -f "$holder_log" "$rpc_log"
}
trap cleanup 0
trap 'exit 130' INT
trap 'exit 143' TERM

# The seed migration already provides the synthetic user, tenant, membership,
# tree, version and start node. Add a separate session so the following
# dt_submit_answer race regression can continue using its own active session.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "grant usage on schema public to authenticated" \
  -c "grant select on public.dt_sessions, public.dt_trees, public.dt_tree_versions, public.dt_nodes, public.product_masters to authenticated" \
  -c "grant update on public.dt_sessions to authenticated" \
  -c "insert into public.subcategories (id) values ('$subcategory_id') on conflict (id) do nothing" \
  -c "insert into public.product_masters (id, subcategory_id, status, code) values ('$product_id', '$subcategory_id', 'active', 'QIMA-SELECT-RACE') on conflict (id) do nothing" \
  -c "update public.dt_nodes set canonical_subcategory_id = '$subcategory_id' where id = '$node_id'" \
  -c "insert into public.dt_sessions (id, tenant_id, tree_version_id, user_id, current_node_id, revision, status) values ('$session_id', '$tenant_id', '33333333-3333-4333-8333-333333333333', '$user_id', '$node_id', 0, 'active') on conflict (id) do nothing"

# Phase 1: hold the session row. The RPC must wait at SELECT ... FOR UPDATE.
# Delete membership while it waits, then verify the resumed call fails closed.
compose exec -T -e PGAPPNAME=qima-dt-select-session-lock-holder qima-security-db \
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
    -c "select count(*) from pg_stat_activity where application_name = 'qima-dt-select-session-lock-holder' and state = 'active' and query like '%pg_sleep%';" \
    | tr -d '[:space:]')"
  [ "$holder_active" = "1" ] && break
  if ! kill -0 "$holder_pid" 2>/dev/null; then break; fi
  attempt=$((attempt + 1))
  sleep 0.2
done
if [ "$holder_active" != "1" ]; then
  echo "FAIL: select-product session-lock holder did not reach pg_sleep." >&2
  cat "$holder_log" >&2
  exit 1
fi

holder_backend_pid="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select pid from pg_stat_activity where application_name = 'qima-dt-select-session-lock-holder' and state = 'active' and query like '%pg_sleep%';" \
  | tr -d '[:space:]')"
case "$holder_backend_pid" in
  ''|*[!0-9]*)
    echo "FAIL: could not identify the select-product session-lock holder backend." >&2
    cat "$holder_log" >&2
    exit 1
    ;;
esac

compose exec -T -e PGAPPNAME=qima-dt-select-product-client qima-security-db \
  psql -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -U postgres -d "$DB" \
  -c "select set_config('request.jwt.claim.sub', '$user_id', false)" \
  -c "set role authenticated" \
  -c "select public.dt_select_product_master('$session_id', '$user_id', '$product_id')" \
  >"$rpc_log" 2>&1 &
rpc_pid=$!

rpc_waiting="0"
attempt=0
while [ "$attempt" -lt 40 ]; do
  rpc_waiting="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
    -c "select count(*) from pg_stat_activity where application_name = 'qima-dt-select-product-client' and wait_event_type = 'Lock' and $holder_backend_pid = any(pg_blocking_pids(pid));" \
    | tr -d '[:space:]')"
  [ "$rpc_waiting" = "1" ] && break
  if ! kill -0 "$rpc_pid" 2>/dev/null; then break; fi
  attempt=$((attempt + 1))
  sleep 0.2
done
if [ "$rpc_waiting" != "1" ]; then
  echo "FAIL: dt_select_product_master was not blocked by the expected session-row holder." >&2
  cat "$rpc_log" >&2
  exit 1
fi

compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "delete from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id'"

membership_count="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select count(*) from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id';" \
  | tr -d '[:space:]')"
[ "$membership_count" = "0" ] || {
  echo "FAIL: synthetic membership revocation did not commit while select-product waited." >&2
  exit 1
}

if wait "$holder_pid"; then holder_status=0; else holder_status=$?; fi
holder_pid=""
[ "$holder_status" -eq 0 ] || {
  echo "FAIL: select-product session-lock holder failed (status $holder_status)." >&2
  cat "$holder_log" >&2
  exit 1
}

if wait "$rpc_pid"; then rpc_status=0; else rpc_status=$?; fi
rpc_pid=""
if [ "$rpc_status" -eq 0 ]; then
  echo "FAIL: dt_select_product_master succeeded after membership was revoked while it waited." >&2
  cat "$rpc_log" >&2
  exit 1
fi
grep -Fq "SESSION_NOT_FOUND" "$rpc_log" || {
  echo "FAIL: revoked select-product call did not return SESSION_NOT_FOUND." >&2
  cat "$rpc_log" >&2
  exit 1
}

session_state="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select status || ':' || coalesce(selected_product_master_id::text, 'NULL') from public.dt_sessions where id = '$session_id';" \
  | tr -d '[:space:]')"
[ "$session_state" = "active:NULL" ] || {
  echo "FAIL: revoked select-product call changed session state: $session_state" >&2
  exit 1
}
echo "PASS: membership revoked while dt_select_product_master waited for the session is rechecked and rejected without writes."

# Phase 2: a successful select-product call must retain FOR KEY SHARE until
# transaction commit, so a concurrent membership DELETE cannot overtake it.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "insert into public.dt_memberships (tenant_id, user_id, role) values ('$tenant_id', '$user_id', 'member') on conflict (tenant_id, user_id) do nothing"

compose exec -T -e PGAPPNAME=qima-dt-select-membership-lock-holder qima-security-db \
  psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "begin" \
  -c "select set_config('request.jwt.claim.sub', '$user_id', false)" \
  -c "set role authenticated" \
  -c "select public.dt_select_product_master('$session_id', '$user_id', '$product_id')" \
  -c "select pg_sleep(12)" \
  -c "commit" >"$holder_log" 2>&1 &
holder_pid=$!

holder_active="0"
attempt=0
while [ "$attempt" -lt 40 ]; do
  holder_active="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
    -c "select count(*) from pg_stat_activity where application_name = 'qima-dt-select-membership-lock-holder' and state = 'active' and query like '%pg_sleep%';" \
    | tr -d '[:space:]')"
  [ "$holder_active" = "1" ] && break
  if ! kill -0 "$holder_pid" 2>/dev/null; then break; fi
  attempt=$((attempt + 1))
  sleep 0.2
done
if [ "$holder_active" != "1" ]; then
  echo "FAIL: successful select-product transaction did not reach its lock-holding phase." >&2
  cat "$holder_log" >&2
  exit 1
fi

if compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "set lock_timeout = '750ms'" \
  -c "delete from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id'" \
  >"$rpc_log" 2>&1; then
  echo "FAIL: membership DELETE was not blocked while select-product retained FOR KEY SHARE." >&2
  cat "$rpc_log" >&2
  exit 1
fi
grep -Fq "canceling statement due to lock timeout" "$rpc_log" || {
  echo "FAIL: membership DELETE failed for a reason other than the expected lock timeout." >&2
  cat "$rpc_log" >&2
  exit 1
}

if wait "$holder_pid"; then holder_status=0; else holder_status=$?; fi
holder_pid=""
[ "$holder_status" -eq 0 ] || {
  echo "FAIL: successful select-product transaction failed (status $holder_status)." >&2
  cat "$holder_log" >&2
  exit 1
}

compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "delete from public.dt_memberships where tenant_id = '$tenant_id' and user_id = '$user_id'"

if compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -v VERBOSITY=verbose -U postgres -d "$DB" \
  -c "select set_config('request.jwt.claim.sub', '$user_id', false)" \
  -c "set role authenticated" \
  -c "select public.dt_select_product_master('$session_id', '$user_id', '$product_id')" \
  >"$rpc_log" 2>&1; then
  echo "FAIL: a subsequent select-product call succeeded after membership revocation committed." >&2
  cat "$rpc_log" >&2
  exit 1
fi
grep -Fq "SESSION_NOT_FOUND" "$rpc_log" || {
  echo "FAIL: post-revocation select-product call did not return SESSION_NOT_FOUND." >&2
  cat "$rpc_log" >&2
  exit 1
}

session_state="$(compose exec -T qima-security-db psql -At -U postgres -d "$DB" \
  -c "select status || ':' || selected_product_master_id::text from public.dt_sessions where id = '$session_id';" \
  | tr -d '[:space:]')"
[ "$session_state" = "completed:$product_id" ] || {
  echo "FAIL: post-revocation call changed the committed selection: $session_state" >&2
  exit 1
}

# Restore the shared synthetic membership so the following dt_submit_answer
# revocation regression starts from its expected active-member fixture.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d "$DB" \
  -c "insert into public.dt_memberships (tenant_id, user_id, role) values ('$tenant_id', '$user_id', 'member') on conflict (tenant_id, user_id) do nothing"

echo "PASS: membership DELETE waits until a successful dt_select_product_master transaction commits."
echo "PASS: later select-product calls are denied after membership revocation without changing persisted state."

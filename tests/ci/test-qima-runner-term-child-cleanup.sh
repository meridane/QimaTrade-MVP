#!/usr/bin/env bash
set -euo pipefail

ROOT="$(mktemp -d)"
trap 'rm -rf "$ROOT"' EXIT

cat > "$ROOT/parent.sh" <<'PARENT'
#!/usr/bin/env bash
set -euo pipefail
child_pid=''
cleanup_child() {
  local code="$1"
  trap - EXIT INT TERM
  if [[ -n "$child_pid" ]] && kill -0 "$child_pid" 2>/dev/null; then
    kill -TERM "$child_pid" 2>/dev/null || true
    wait "$child_pid" 2>/dev/null || true
  fi
  printf '%s\n' "$code" > "$STATUS_FILE"
  exit "$code"
}
trap 'cleanup_child 143' TERM
sleep 60 &
child_pid=$!
printf '%s\n' "$child_pid" > "$CHILD_PID_FILE"
wait "$child_pid"
PARENT
chmod +x "$ROOT/parent.sh"

STATUS_FILE="$ROOT/status" CHILD_PID_FILE="$ROOT/child.pid" bash "$ROOT/parent.sh" &
parent_pid=$!
for _ in $(seq 1 100); do
  [[ -s "$ROOT/child.pid" ]] && break
  sleep 0.01
done
[[ -s "$ROOT/child.pid" ]] || { echo 'ERROR: child PID was not recorded.' >&2; exit 1; }
child_pid="$(cat "$ROOT/child.pid")"
kill -TERM "$parent_pid"
parent_status=0
wait "$parent_pid" || parent_status=$?
[[ "$parent_status" == 143 ]] || { echo "ERROR: expected parent exit 143, got $parent_status." >&2; exit 1; }
[[ "$(cat "$ROOT/status")" == 143 ]] || { echo 'ERROR: cleanup did not preserve the TERM exit status.' >&2; exit 1; }
if kill -0 "$child_pid" 2>/dev/null; then
  child_state="$(ps -o stat= -p "$child_pid" | tr -d ' ' || true)"
  [[ "$child_state" == Z* ]] || { echo "ERROR: child $child_pid remains active (state=$child_state)." >&2; exit 1; }
fi
printf 'PASS: TERM cleanup returned 143 and child %s is no longer active.\n' "$child_pid"

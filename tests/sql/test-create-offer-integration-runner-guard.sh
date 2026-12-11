#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RUNNER="$ROOT/tests/sql/run-create-offer-integration.sh"
TEMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TEMP_DIR"' EXIT
MOCK_BIN="$TEMP_DIR/bin"
CALLS="$TEMP_DIR/psql-calls.log"
OUTPUT="$TEMP_DIR/runner-output.log"
mkdir -p "$MOCK_BIN"

cat > "$MOCK_BIN/psql" <<'PSQL'
#!/usr/bin/env bash
set -euo pipefail
printf 'called\n' >> "$MOCK_PSQL_CALLS"
exit 99
PSQL
chmod +x "$MOCK_BIN/psql"

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

assert_rejected_before_psql() {
  local label="$1"
  local database_url="$2"
  : > "$CALLS"
  local status=0
  if PATH="$MOCK_BIN:$PATH" MOCK_PSQL_CALLS="$CALLS" DATABASE_URL="$database_url" \
    bash "$RUNNER" >"$OUTPUT" 2>&1; then
    status=0
  else
    status="$?"
  fi

  [[ "$status" -eq 2 ]] || fail "$label returned $status instead of fail-closed status 2"
  [[ ! -s "$CALLS" ]] || fail "$label reached psql before rejection"
  grep -Fq "no database connection was attempted" "$OUTPUT" ||
    fail "$label omitted the no-connection diagnostic"
  if grep -Fq "postgres:postgres" "$OUTPUT"; then
    fail "$label exposed connection credentials"
  fi
}

assert_rejected_before_psql "remote host" \
  "postgresql://postgres:postgres@db.example:5432/qima_test"
assert_rejected_before_psql "non-disposable database" \
  "postgresql://postgres:postgres@localhost:5432/production"
assert_rejected_before_psql "unexpected query parameter" \
  "postgresql://postgres:postgres@localhost:5432/qima_test?sslmode=require"
assert_rejected_before_psql "non-loopback hostname suffix" \
  "postgresql://postgres:postgres@localhost.evil:5432/qima_test"
assert_rejected_before_psql "control character" \
  $'postgresql://postgres:pass\ncredential-marker@localhost:5432/qima_test'

# The exact documented disposable URL must pass the guard and reach only the
# inert psql stub. The stub exits immediately; no socket or database is used.
: > "$CALLS"
safe_status=0
if PATH="$MOCK_BIN:$PATH" MOCK_PSQL_CALLS="$CALLS" \
  DATABASE_URL="postgresql://postgres:postgres@localhost:5432/qima_test" \
  bash "$RUNNER" >"$OUTPUT" 2>&1; then
  safe_status=0
else
  safe_status="$?"
fi
[[ "$safe_status" -eq 99 ]] || fail "exact disposable URL returned $safe_status instead of inert-stub status 99"
[[ "$(wc -l < "$CALLS" | tr -d ' ')" -eq 1 ]] ||
  fail "exact disposable URL did not reach the inert psql stub exactly once"
if grep -Fq "no database connection was attempted" "$OUTPUT"; then
  fail "exact disposable URL was rejected"
fi

echo "CREATE_OFFER runner guard PASS: five unsafe DATABASE_URL forms stopped before psql; the exact loopback qima_test URL reached only the inert stub once."

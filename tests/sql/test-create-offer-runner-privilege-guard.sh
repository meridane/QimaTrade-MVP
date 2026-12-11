#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RUNNER="$ROOT/tests/sql/run-create-offer-integration.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
MOCK_BIN="$TMP/bin"
CALLS="$TMP/psql-calls"
OUTPUT="$TMP/runner-output"
mkdir -p "$MOCK_BIN"
: > "$CALLS"

cat > "$MOCK_BIN/psql" <<'PSQL'
#!/usr/bin/env bash
set -euo pipefail
printf '%s\n' "$*" >> "$MOCK_PSQL_CALLS"
case " $* " in
  *" -c "*)
    printf '%s\n' insufficient_privileges
    exit 0
    ;;
  *)
    echo "ERROR: fixture SQL must not run after privilege refusal." >&2
    exit 99
    ;;
esac
PSQL
chmod +x "$MOCK_BIN/psql"

set +e
PATH="$MOCK_BIN:$PATH" MOCK_PSQL_CALLS="$CALLS" \
  DATABASE_URL="postgresql://postgres:synthetic@localhost:5432/qima_test" \
  bash "$RUNNER" >"$OUTPUT" 2>&1
status=$?
set -e

if [[ "$status" -ne 4 ]]; then
  echo "ERROR: insufficient-privilege preflight must exit 4 (received $status)." >&2
  cat "$OUTPUT" >&2
  exit 1
fi

if [[ "$(wc -l < "$CALLS")" -ne 1 ]]; then
  echo "ERROR: runner continued to another psql call after privilege refusal." >&2
  cat "$CALLS" >&2
  exit 1
fi

if ! grep -Fq "Refusing CREATE_OFFER integration setup: DATABASE_URL role must be a superuser or own qima_test" "$OUTPUT"; then
  echo "ERROR: expected privilege-refusal diagnostic was not emitted." >&2
  cat "$OUTPUT" >&2
  exit 1
fi

if grep -Fq "synthetic" "$OUTPUT"; then
  echo "ERROR: diagnostic exposed synthetic connection credentials." >&2
  cat "$OUTPUT" >&2
  exit 1
fi

echo "CREATE_OFFER runner privilege preflight PASS: insufficient role exits 4 before fixture/preflight SQL; exactly one read-only psql call."

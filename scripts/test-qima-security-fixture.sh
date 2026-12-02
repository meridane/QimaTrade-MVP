#!/usr/bin/env sh
set -eu

# By default, run the complete disposable fixture on both supported PostgreSQL versions.
# An explicit QIMA_SECURITY_POSTGRES_IMAGE runs only that selected version.
if [ "${QIMA_SECURITY_FIXTURE_SINGLE_RUN:-0}" != "1" ]; then
  if [ -n "${QIMA_SECURITY_POSTGRES_IMAGE:-}" ]; then
    QIMA_SECURITY_FIXTURE_SINGLE_RUN=1 sh "$0"
  else
    QIMA_SECURITY_FIXTURE_SINGLE_RUN=1 QIMA_SECURITY_POSTGRES_IMAGE=postgres:16 sh "$0"
    QIMA_SECURITY_FIXTURE_SINGLE_RUN=1 QIMA_SECURITY_POSTGRES_IMAGE=postgres:17.6 sh "$0"
  fi
  exit 0
fi

# Disposable standalone PostgreSQL fixture only; this script never contacts Supabase Cloud.
COMPOSE_FILE="docker-compose.qima-security.yml"
QIMA_SECURITY_POSTGRES_IMAGE="${QIMA_SECURITY_POSTGRES_IMAGE:-postgres:17.6}"
case "$QIMA_SECURITY_POSTGRES_IMAGE" in
  postgres:16) COMPOSE_PROJECT_NAME="qima-security-fixture-pg16" ;;
  postgres:17.6) COMPOSE_PROJECT_NAME="qima-security-fixture-pg176" ;;
  *)
    echo "ERROR: QIMA_SECURITY_POSTGRES_IMAGE must be postgres:16 or postgres:17.6." >&2
    exit 2
    ;;
esac
export QIMA_SECURITY_POSTGRES_IMAGE

compose() {
  docker compose --project-name "$COMPOSE_PROJECT_NAME" --file "$COMPOSE_FILE" "$@"
}

command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker is required." >&2; exit 2; }
docker compose version >/dev/null 2>&1 || { echo "ERROR: Docker Compose plugin is required." >&2; exit 2; }
[ -f "$COMPOSE_FILE" ] || { echo "ERROR: $COMPOSE_FILE not found; run from repository root." >&2; exit 2; }
[ -f "supabase/fixtures/qima_security_contract.sql" ] || { echo "ERROR: security fixture SQL is missing." >&2; exit 2; }
[ -f "supabase/fixtures/qima_security_contract_tests.sql" ] || { echo "ERROR: security fixture assertions are missing." >&2; exit 2; }
[ -f "supabase/fixtures/qima_dt_tenant_rls_visibility.sql" ] || { echo "ERROR: Decision Tree RLS visibility fixture is missing." >&2; exit 2; }
[ -f "supabase/fixtures/qima_dt_select_product_master_preflight.sql" ] || { echo "ERROR: select-product preflight fixture is missing." >&2; exit 2; }
[ -f "supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql" ] || { echo "ERROR: select-product ACL assertions are missing." >&2; exit 2; }
[ -f "supabase/fixtures/qima_dt_select_product_master_behavior.sql" ] || { echo "ERROR: select-product behavior fixture is missing." >&2; exit 2; }
[ -f "supabase/fixtures/qima_dt_submit_answer_revision_overflow.sql" ] || { echo "ERROR: Decision Tree revision-overflow fixture is missing." >&2; exit 2; }
[ -f "supabase/migrations/20261202143000_restrict_dt_select_product_master_execute.sql" ] || { echo "ERROR: select-product EXECUTE hardening migration is missing." >&2; exit 2; }
[ -f "supabase/migrations/20261202180000_revalidate_dt_select_product_master_membership.sql" ] || { echo "ERROR: select-product membership revalidation migration is missing." >&2; exit 2; }
[ -f "tests/sql/test-dt-select-product-master-membership-revocation-race.sh" ] || { echo "ERROR: select-product membership race regression is missing." >&2; exit 2; }

cleanup() {
  original_status=$?
  trap - 0 INT TERM
  cleanup_failed=0

  if ! compose down -v --remove-orphans >/dev/null; then
    echo "ERROR: Docker Compose cleanup failed for $COMPOSE_PROJECT_NAME." >&2
    cleanup_failed=1
  fi

  remaining_containers="$(compose ps -q 2>/dev/null || printf 'CHECK_FAILED')"
  remaining_volumes="$(docker volume ls -q --filter "label=com.docker.compose.project=$COMPOSE_PROJECT_NAME" 2>/dev/null || printf 'CHECK_FAILED')"
  if [ -n "$remaining_containers" ] || [ -n "$remaining_volumes" ]; then
    echo "ERROR: disposable fixture resources remain after cleanup for $COMPOSE_PROJECT_NAME." >&2
    cleanup_failed=1
  fi

  if [ "$cleanup_failed" -ne 0 ] && [ "$original_status" -eq 0 ]; then
    original_status=1
  fi
  exit "$original_status"
}
trap cleanup 0
trap 'exit 130' INT
trap 'exit 143' TERM

compose up -d --wait qima-security-db

compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test -f /dev/stdin < supabase/fixtures/qima_security_contract.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test -f /dev/stdin < supabase/fixtures/qima_security_contract_tests.sql

compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test -f /dev/stdin < supabase/fixtures/qima_product_request_publish_rpc.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test -f /dev/stdin < supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql
sh tests/sql/test-product-request-publish-membership-contract.sh
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_security_test -f /dev/stdin < supabase/fixtures/qima_product_request_publish_rpc_tests.sql
QIMA_SECURITY_COMPOSE_PROJECT_NAME="$COMPOSE_PROJECT_NAME" \
  QIMA_SECURITY_COMPOSE_FILE="$COMPOSE_FILE" \
  sh tests/sql/test-product-request-publish-membership-lock.sh
QIMA_SECURITY_COMPOSE_PROJECT_NAME="$COMPOSE_PROJECT_NAME" \
  QIMA_SECURITY_COMPOSE_FILE="$COMPOSE_FILE" \
  sh tests/sql/test-product-request-publish-revocation-before-membership-lock.sh

# Apply canonical Decision Tree migrations in a separate disposable database.
# This keeps the real table definitions isolated from the simplified publish-RPC fixture.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d postgres \
  -c "CREATE DATABASE qima_dt_submit_test"
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_local_test_bootstrap.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_dt_submit_answer_preflight.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/migrations/20260829090000_create_decision_tree_v1.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_dt_select_product_master_preflight.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/migrations/20260829093000_persist_selected_product_master.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/migrations/20261202143000_restrict_dt_select_product_master_execute.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/migrations/20261202180000_revalidate_dt_select_product_master_membership.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/migrations/20260901090000_security_gate_dt_v1.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/migrations/20261201170000_revalidate_dt_submit_answer_membership.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/migrations/20261202003800_enforce_dt_session_tree_reference_consistency.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_dt_submit_answer_security_assertions.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_dt_submit_answer_seed.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_dt_select_product_master_behavior.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_submit_test -f /dev/stdin < supabase/fixtures/qima_dt_submit_answer_revision_overflow.sql
QIMA_SECURITY_COMPOSE_PROJECT_NAME="$COMPOSE_PROJECT_NAME" \
  QIMA_SECURITY_COMPOSE_FILE="$COMPOSE_FILE" \
  sh tests/sql/test-dt-select-product-master-membership-revocation-race.sh
QIMA_SECURITY_COMPOSE_PROJECT_NAME="$COMPOSE_PROJECT_NAME" \
  QIMA_SECURITY_COMPOSE_FILE="$COMPOSE_FILE" \
  sh tests/sql/test-dt-submit-answer-membership-revocation-race.sh
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d postgres \
  -c "DROP DATABASE qima_dt_submit_test WITH (FORCE)"
remaining_db_count="$(compose exec -T qima-security-db psql -At -U postgres -d postgres \
  -c "select count(*) from pg_database where datname = 'qima_dt_submit_test';" | tr -d '[:space:]')"
[ "$remaining_db_count" = "0" ] || {
  echo "ERROR: disposable Decision Tree concurrency database remains after the regression." >&2
  exit 1
}

# Run functional two-tenant RLS visibility checks in a second clean database.
# Its SELECT grants, JWT claims, rows and assertions are synthetic and rolled back.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d postgres \
  -c "CREATE DATABASE qima_dt_rls_test"
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test -f /dev/stdin < supabase/fixtures/qima_local_test_bootstrap.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test -f /dev/stdin < supabase/fixtures/qima_dt_submit_answer_preflight.sql
# Model broad default table grants before creating the Decision Tree tables.
# The following migration must then explicitly revoke runtime-history DML.
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test \
  -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated"
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test -f /dev/stdin < supabase/migrations/20260829090000_create_decision_tree_v1.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test -f /dev/stdin < supabase/migrations/20260901090000_security_gate_dt_v1.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test -f /dev/stdin < supabase/migrations/20261201170000_revalidate_dt_submit_answer_membership.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test -f /dev/stdin < supabase/migrations/20261202003800_enforce_dt_session_tree_reference_consistency.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d qima_dt_rls_test -f /dev/stdin < supabase/fixtures/qima_dt_tenant_rls_visibility.sql
compose exec -T qima-security-db psql -v ON_ERROR_STOP=1 -U postgres -d postgres \
  -c "DROP DATABASE qima_dt_rls_test WITH (FORCE)"
remaining_rls_db_count="$(compose exec -T qima-security-db psql -At -U postgres -d postgres \
  -c "select count(*) from pg_database where datname = 'qima_dt_rls_test';" | tr -d '[:space:]')"
[ "$remaining_rls_db_count" = "0" ] || {
  echo "ERROR: disposable Decision Tree RLS database remains after the regression." >&2
  exit 1
}

echo "PASS: local QIMA security-contract, Decision Tree concurrency, and two-tenant RLS fixtures completed."
echo "The isolated Compose project and its named volume will be removed and checked automatically."

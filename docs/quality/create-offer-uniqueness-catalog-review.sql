-- Read-only catalog review for CREATE_OFFER uniqueness assumptions.
-- Run only on an explicitly authorized non-production database.

BEGIN TRANSACTION READ ONLY;

-- Constraints on the two relations relevant to idempotency and action routing.
SELECT
  n.nspname AS schema_name,
  t.relname AS table_name,
  con.conname AS constraint_name,
  con.contype AS constraint_type,
  pg_get_constraintdef(con.oid, true) AS definition
FROM pg_constraint con
JOIN pg_class t ON t.oid = con.conrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE n.nspname = 'public'
  AND t.relname IN ('idempotency_keys', 'action_definitions')
ORDER BY t.relname, con.conname;

-- Include standalone/partial unique indexes and their predicates; a unique
-- constraint listing alone is insufficient to characterize partial indexes.
SELECT
  n.nspname AS schema_name,
  t.relname AS table_name,
  i.relname AS index_name,
  ix.indisunique AS is_unique,
  ix.indisvalid AS is_valid,
  pg_get_indexdef(ix.indexrelid) AS index_definition,
  pg_get_expr(ix.indpred, ix.indrelid) AS predicate
FROM pg_index ix
JOIN pg_class t ON t.oid = ix.indrelid
JOIN pg_class i ON i.oid = ix.indexrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE n.nspname = 'public'
  AND t.relname IN ('idempotency_keys', 'action_definitions')
ORDER BY t.relname, i.relname;

ROLLBACK;

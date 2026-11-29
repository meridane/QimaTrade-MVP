-- QA486: disposable query-plan baseline for the CREATE_OFFER idempotency lookup.
-- This measures PostgreSQL's plan and local execution time only; it is not an
-- application latency or Supabase Production benchmark.
BEGIN;

-- Record planner/cache settings beside every run so timings can be compared
-- only when the disposable PostgreSQL environments are materially equivalent.
DO $qa486_environment$
BEGIN
  RAISE NOTICE
    'QA486 environment server_version=% block_size=% shared_buffers=% work_mem=% effective_cache_size=% random_page_cost=% seq_page_cost=% effective_io_concurrency=% jit=% track_io_timing=%',
    current_setting('server_version'),
    current_setting('block_size'),
    current_setting('shared_buffers'),
    current_setting('work_mem'),
    current_setting('effective_cache_size'),
    current_setting('random_page_cost'),
    current_setting('seq_page_cost'),
    current_setting('effective_io_concurrency'),
    current_setting('jit'),
    current_setting('track_io_timing');
END
$qa486_environment$;

CREATE TEMP TABLE qima_idempotency_bench (
  key text NOT NULL,
  action_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  request_hash text NOT NULL,
  execution_id uuid NOT NULL,
  status text NOT NULL,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  tenant_id uuid NOT NULL,
  CONSTRAINT qima_idempotency_bench_tenant_key UNIQUE (tenant_id, key)
) ON COMMIT DROP;

DO $qa486$
DECLARE
  v_rows integer;
  v_target integer;
  v_tenant_id uuid;
  v_key text;
  v_same_key_rows integer;
  v_tenant_key_rows integer;
  v_plan jsonb;
  v_scan_plan jsonb;
  v_sql text;
  v_execution_times numeric[];
  v_planning_times numeric[];
  v_sample integer;
  v_node_type text;
  v_index_name text;
  v_actual_rows text;
  v_shared_hits text;
  v_shared_reads text;
  v_local_hits text;
  v_local_reads text;
  v_execution_p50 numeric;
  v_execution_p95 numeric;
  v_planning_p50 numeric;
  v_planning_p95 numeric;
BEGIN
  FOREACH v_rows IN ARRAY ARRAY[1000, 10000, 100000] LOOP
    TRUNCATE TABLE qima_idempotency_bench;

    INSERT INTO qima_idempotency_bench (
      key, action_id, actor_id, request_hash, execution_id,
      status, result, tenant_id
    )
    SELECT
      'key-' || ((series.g - 1) / 100)::text,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
      md5('request-' || series.g::text),
      md5('execution-' || series.g::text)::uuid,
      'COMPLETED',
      jsonb_build_object('status', 'succeeded'),
      ('00000000-0000-4000-8000-' || lpad((series.g % 100)::text, 12, '0'))::uuid
    FROM generate_series(1, v_rows) AS series(g);

    ANALYZE qima_idempotency_bench;

    v_target := v_rows / 2;
    v_tenant_id := ('00000000-0000-4000-8000-' || lpad((v_target % 100)::text, 12, '0'))::uuid;
    v_key := 'key-' || ((v_target - 1) / 100)::text;

    -- Reuse each idempotency key across all 100 tenants. The composite lookup
    -- must still identify exactly one row for the selected tenant/key pair.
    SELECT count(*) INTO v_same_key_rows
    FROM qima_idempotency_bench
    WHERE key = v_key;

    SELECT count(*) INTO v_tenant_key_rows
    FROM qima_idempotency_bench
    WHERE tenant_id = v_tenant_id
      AND key = v_key;

    IF v_same_key_rows <> 100 THEN
      RAISE EXCEPTION 'QA486 expected the target key in 100 tenants, got %', v_same_key_rows;
    END IF;
    IF v_tenant_key_rows <> 1 THEN
      RAISE EXCEPTION 'QA486 expected one tenant-scoped key match, got %', v_tenant_key_rows;
    END IF;

    RAISE NOTICE
      'QA486 tenant-scope rows=% same_key_tenants=% tenant_key_rows=%',
      v_rows,
      v_same_key_rows,
      v_tenant_key_rows;
    v_sql := format(
      'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT * FROM qima_idempotency_bench WHERE tenant_id = %L::uuid AND key = %L FOR UPDATE',
      v_tenant_id::text,
      v_key
    );

    -- Prime the same lookup shape before collecting the measured sample.
    FOR v_sample IN 1..5 LOOP
      EXECUTE v_sql INTO v_plan;
    END LOOP;

    v_execution_times := ARRAY[]::numeric[];
    v_planning_times := ARRAY[]::numeric[];

    FOR v_sample IN 1..200 LOOP
      EXECUTE v_sql INTO v_plan;
      v_execution_times := array_append(v_execution_times, (v_plan->0->>'Execution Time')::numeric);
      v_planning_times := array_append(v_planning_times, (v_plan->0->>'Planning Time')::numeric);
      -- SELECT ... FOR UPDATE adds a LockRows wrapper; report its scan child.
      v_scan_plan := coalesce(v_plan->0->'Plan'->'Plans'->0, v_plan->0->'Plan');
      v_node_type := v_scan_plan->>'Node Type';
      v_index_name := v_scan_plan->>'Index Name';
      v_actual_rows := v_scan_plan->>'Actual Rows';
      IF v_node_type IS DISTINCT FROM 'Index Scan'
         OR v_index_name IS DISTINCT FROM 'qima_idempotency_bench_tenant_key'
         OR v_actual_rows::integer IS DISTINCT FROM 1
      THEN
        RAISE EXCEPTION
          'QA486 expected one-row composite index scan; node=% index=% rows=%',
          coalesce(v_node_type, '<none>'),
          coalesce(v_index_name, '<none>'),
          coalesce(v_actual_rows, '<unknown>');
      END IF;
      v_shared_hits := coalesce(v_plan->0->'Plan'->>'Shared Hit Blocks', v_scan_plan->>'Shared Hit Blocks');
      v_shared_reads := coalesce(v_plan->0->'Plan'->>'Shared Read Blocks', v_scan_plan->>'Shared Read Blocks');
      -- The benchmark table is temporary, so local-buffer activity is material too.
      v_local_hits := coalesce(v_plan->0->'Plan'->>'Local Hit Blocks', v_scan_plan->>'Local Hit Blocks');
      v_local_reads := coalesce(v_plan->0->'Plan'->>'Local Read Blocks', v_scan_plan->>'Local Read Blocks');
    END LOOP;

    IF cardinality(v_execution_times) <> 200 OR cardinality(v_planning_times) <> 200 THEN
      RAISE EXCEPTION
        'QA486 expected 200 measured samples, got execution=% planning=%',
        cardinality(v_execution_times),
        cardinality(v_planning_times);
    END IF;

    SELECT
      percentile_cont(0.50) WITHIN GROUP (ORDER BY sample_ms),
      percentile_cont(0.95) WITHIN GROUP (ORDER BY sample_ms)
    INTO v_execution_p50, v_execution_p95
    FROM unnest(v_execution_times) AS samples(sample_ms);

    SELECT
      percentile_cont(0.50) WITHIN GROUP (ORDER BY sample_ms),
      percentile_cont(0.95) WITHIN GROUP (ORDER BY sample_ms)
    INTO v_planning_p50, v_planning_p95
    FROM unnest(v_planning_times) AS samples(sample_ms);

    RAISE NOTICE
      'QA486 rows=% samples=200 execution_p50_ms=% execution_p95_ms=% planning_p50_ms=% planning_p95_ms=% scan_node=% index=% actual_rows=% shared_hits=% shared_reads=% local_hits=% local_reads=% plan_guard=PASS',
      v_rows,
      round(v_execution_p50, 4),
      round(v_execution_p95, 4),
      round(v_planning_p50, 4),
      round(v_planning_p95, 4),
      v_node_type,
      coalesce(v_index_name, '<none>'),
      coalesce(v_actual_rows, '<unknown>'),
      coalesce(v_shared_hits, '0'),
      coalesce(v_shared_reads, '0'),
      coalesce(v_local_hits, '0'),
      coalesce(v_local_reads, '0');
  END LOOP;
END
$qa486$;

ROLLBACK;

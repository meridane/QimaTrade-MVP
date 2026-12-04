-- Characterize int4 revision exhaustion for the real dt_submit_answer RPC.
-- This fixture runs only in qima_dt_submit_test; all rows and state changes roll back.
\set ON_ERROR_STOP on

begin;

-- Use a separate session so the membership and revocation race fixtures retain
-- their canonical seeded session at revision zero.
insert into public.dt_sessions (
  id, tenant_id, tree_version_id, user_id, current_node_id, revision, status
) values (
  '79797979-7979-4797-8797-797979797979',
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333333',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '44444444-4444-4444-8444-444444444444',
  0,
  'active'
);

-- Add a valid reverse edge so a new command at INT_MAX reaches the increment.
insert into public.dt_rules (
  id, tree_version_id, source_node_id, field, operator, value, target_node_id, priority
) values (
  '66666666-6666-4666-8666-666666666667',
  '33333333-3333-4333-8333-333333333333',
  '55555555-5555-4555-8555-555555555555',
  'category',
  'equals',
  'return',
  '44444444-4444-4444-8444-444444444444',
  2
);

select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  true
);
set local role authenticated;

do $qima_revision_overflow_initial$
declare
  v_result jsonb;
begin
  v_result := public.dt_submit_answer(
    '79797979-7979-4797-8797-797979797979'::uuid,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
    0,
    '44444444-4444-4444-8444-444444444444'::uuid,
    'category',
    'allowed',
    '88888888-8888-4888-8888-888888888881'::uuid
  );

  if (v_result ->> 'duplicate') is distinct from 'false'
    or (v_result ->> 'revision') is distinct from '1'
    or (v_result ->> 'currentNodeId') is distinct from
      '55555555-5555-4555-8555-555555555555' then
    raise exception 'FAIL: initial answer did not create revision one: %', v_result;
  end if;
end
$qima_revision_overflow_initial$;

-- Simulate a session that has exhausted the signed int4 revision domain.
-- This direct setup runs as the fixture owner, not as the authenticated caller.
reset role;
update public.dt_sessions
set revision = 2147483647
where id = '79797979-7979-4797-8797-797979797979'::uuid;

set local role authenticated;

do $qima_revision_overflow_replay$
declare
  v_replay jsonb;
  v_sqlstate text;
begin
  -- Idempotency must still win before the revision comparison and increment.
  v_replay := public.dt_submit_answer(
    '79797979-7979-4797-8797-797979797979'::uuid,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
    0,
    '44444444-4444-4444-8444-444444444444'::uuid,
    'category',
    'allowed',
    '88888888-8888-4888-8888-888888888881'::uuid
  );

  if (v_replay ->> 'duplicate') is distinct from 'true'
    or (v_replay ->> 'revision') is distinct from '1'
    or (v_replay ->> 'currentNodeId') is distinct from
      '55555555-5555-4555-8555-555555555555'
    or nullif(v_replay ->> 'observationId', '') is null then
    raise exception 'FAIL: exhausted session did not return the original idempotent result: %', v_replay;
  end if;

  -- A new valid command at INT_MAX reaches the current integer increment.
  -- Characterize the existing SQLSTATE without changing the public contract.
  begin
    perform public.dt_submit_answer(
      '79797979-7979-4797-8797-797979797979'::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      2147483647,
      '55555555-5555-4555-8555-555555555555'::uuid,
      'category',
      'return',
      '88888888-8888-4888-8888-888888888882'::uuid
    );
    raise exception 'FAIL: a new answer unexpectedly advanced an INT_MAX revision';
  exception
    when numeric_value_out_of_range then
      get stacked diagnostics v_sqlstate = returned_sqlstate;
      if v_sqlstate is distinct from '22003' then
        raise exception 'FAIL: expected SQLSTATE 22003 for int4 exhaustion, got %', v_sqlstate;
      end if;
  end;
end
$qima_revision_overflow_replay$;

-- Inspect persistence as the disposable fixture owner after leaving the
-- authenticated role. Do not grant clients direct history-table read access
-- merely to make this assertion possible.
reset role;

do $qima_revision_overflow_persistence$
declare
  v_observations integer;
  v_transitions integer;
  v_overflow_observations integer;
  v_revision integer;
  v_status text;
  v_current_node_id uuid;
begin
  select count(*) into v_observations
  from public.dt_observations
  where session_id = '79797979-7979-4797-8797-797979797979'::uuid;

  select count(*) into v_transitions
  from public.dt_transitions
  where session_id = '79797979-7979-4797-8797-797979797979'::uuid;

  select count(*) into v_overflow_observations
  from public.dt_observations
  where session_id = '79797979-7979-4797-8797-797979797979'::uuid
    and client_command_id = '88888888-8888-4888-8888-888888888882'::uuid;

  select revision, status, current_node_id
  into v_revision, v_status, v_current_node_id
  from public.dt_sessions
  where id = '79797979-7979-4797-8797-797979797979'::uuid;

  if v_observations is distinct from 1
    or v_transitions is distinct from 1
    or v_overflow_observations is distinct from 0
    or v_revision is distinct from 2147483647
    or v_status is distinct from 'active'
    or v_current_node_id is distinct from
      '55555555-5555-4555-8555-555555555555'::uuid then
    raise exception 'FAIL: revision exhaustion changed persisted state (observations %, transitions %, overflow observations %, revision %, status %, node %)',
      v_observations, v_transitions, v_overflow_observations,
      v_revision, v_status, v_current_node_id;
  end if;

  raise notice 'PASS: an existing idempotent answer replays before revision exhaustion is evaluated.';
  raise notice 'PASS: a new valid answer at INT_MAX raises SQLSTATE 22003 and leaves session, observation and transition state unchanged.';
end
$qima_revision_overflow_persistence$;

rollback;

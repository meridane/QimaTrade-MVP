-- Functional two-tenant RLS visibility regression.
-- This fixture runs only in a fresh disposable qima_dt_rls_test database.
-- SELECT grants below model the API role; all grants and rows are rolled back.
begin;

grant usage on schema public to authenticated;
grant select on
  public.dt_tenants,
  public.dt_memberships,
  public.dt_trees,
  public.dt_tree_versions,
  public.dt_nodes,
  public.dt_rules,
  public.dt_sessions,
  public.dt_observations,
  public.dt_transitions
to authenticated;

insert into auth.users (id) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');

insert into public.dt_tenants (id, name) values
  ('11111111-1111-4111-8111-111111111111', 'Synthetic tenant A'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc', 'Synthetic tenant B');

insert into public.dt_memberships (tenant_id, user_id, role) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'member');

insert into public.dt_trees (id, tenant_id, tree_key, title) values
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'tenant-a-tree', 'Tenant A tree'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc', 'tenant-b-tree', 'Tenant B tree');

insert into public.dt_tree_versions (id, tree_id, version, status, entry_node_id) values
  ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222', '1', 'published', null),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '1', 'published', null);

insert into public.dt_nodes (id, tree_version_id, node_key, kind, title) values
  ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', 'start', 'category', 'Tenant A start'),
  ('55555555-5555-4555-8555-555555555555', '33333333-3333-4333-8333-333333333333', 'target', 'subcategory', 'Tenant A target'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'start', 'category', 'Tenant B start'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'target', 'subcategory', 'Tenant B target');

update public.dt_tree_versions
set entry_node_id = case id
  when '33333333-3333-4333-8333-333333333333'::uuid then '44444444-4444-4444-8444-444444444444'::uuid
  when 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid then 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid
end
where id in (
  '33333333-3333-4333-8333-333333333333',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
);

insert into public.dt_rules (
  id, tree_version_id, source_node_id, field, operator, value, target_node_id, priority
) values
  ('66666666-6666-4666-8666-666666666666',
   '33333333-3333-4333-8333-333333333333',
   '44444444-4444-4444-8444-444444444444',
   'category', 'equals', 'allowed',
   '55555555-5555-4555-8555-555555555555', 1),
  ('12121212-1212-4212-8212-121212121212',
   'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
   'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
   'category', 'equals', 'allowed',
   'ffffffff-ffff-4fff-8fff-ffffffffffff', 1);

insert into public.dt_sessions (
  id, tenant_id, tree_version_id, user_id, current_node_id, revision, status
) values
  ('77777777-7777-4777-8777-777777777777',
   '11111111-1111-4111-8111-111111111111',
   '33333333-3333-4333-8333-333333333333',
   'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
   '55555555-5555-4555-8555-555555555555', 1, 'active'),
  ('13131313-1313-4313-8313-131313131313',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc',
   'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
   'ffffffff-ffff-4fff-8fff-ffffffffffff', 1, 'active');

insert into public.dt_observations (
  id, tenant_id, session_id, node_id, field, value, client_command_id
) values
  ('88888888-8888-4888-8888-888888888888',
   '11111111-1111-4111-8111-111111111111',
   '77777777-7777-4777-8777-777777777777',
   '44444444-4444-4444-8444-444444444444',
   'category', '"allowed"'::jsonb,
   'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab'),
  ('14141414-1414-4414-8414-141414141414',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc',
   '13131313-1313-4313-8313-131313131313',
   'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
   'category', '"allowed"'::jsonb,
   '16161616-1616-4616-8616-161616161616');

insert into public.dt_transitions (
  id, tenant_id, session_id, observation_id, rule_id,
  from_node_id, to_node_id, from_revision, to_revision
) values
  ('99999999-9999-4999-8999-999999999999',
   '11111111-1111-4111-8111-111111111111',
   '77777777-7777-4777-8777-777777777777',
   '88888888-8888-4888-8888-888888888888',
   '66666666-6666-4666-8666-666666666666',
   '44444444-4444-4444-8444-444444444444',
   '55555555-5555-4555-8555-555555555555', 0, 1),
  ('15151515-1515-4515-8515-151515151515',
   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc',
   '13131313-1313-4313-8313-131313131313',
   '14141414-1414-4414-8414-141414141414',
   '12121212-1212-4212-8212-121212121212',
   'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
   'ffffffff-ffff-4fff-8fff-ffffffffffff', 0, 1);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);

do $qima_tenant_a$
declare
  v_count integer;
begin
  if current_user <> 'authenticated' or auth.uid() <> 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid then
    raise exception 'FAIL: tenant A fixture did not execute as its authenticated user';
  end if;

  if not public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111'::uuid)
    or public.dt_has_tenant_access('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc'::uuid) then
    raise exception 'FAIL: tenant A helper access was not isolated';
  end if;

  select count(*) into v_count from public.dt_tenants;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % tenants, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_memberships;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % memberships, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_trees;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % trees, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_tree_versions;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % tree versions, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_nodes;
  if v_count <> 2 then raise exception 'FAIL: tenant A can see % nodes, expected 2', v_count; end if;
  select count(*) into v_count from public.dt_rules;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % rules, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_sessions;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % sessions, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_observations;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % observations, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_transitions;
  if v_count <> 1 then raise exception 'FAIL: tenant A can see % transitions, expected 1', v_count; end if;

  raise notice 'PASS: tenant A sees only its own rows across all nine Decision Tree tables.';
end
$qima_tenant_a$;

reset role;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);
set local role authenticated;

do $qima_tenant_b$
declare
  v_count integer;
begin
  if current_user <> 'authenticated' or auth.uid() <> 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid then
    raise exception 'FAIL: tenant B fixture did not execute as its authenticated user';
  end if;

  if not public.dt_has_tenant_access('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc'::uuid)
    or public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111'::uuid) then
    raise exception 'FAIL: tenant B helper access was not isolated';
  end if;

  select count(*) into v_count from public.dt_tenants;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % tenants, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_memberships;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % memberships, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_trees;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % trees, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_tree_versions;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % tree versions, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_nodes;
  if v_count <> 2 then raise exception 'FAIL: tenant B can see % nodes, expected 2', v_count; end if;
  select count(*) into v_count from public.dt_rules;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % rules, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_sessions;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % sessions, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_observations;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % observations, expected 1', v_count; end if;
  select count(*) into v_count from public.dt_transitions;
  if v_count <> 1 then raise exception 'FAIL: tenant B can see % transitions, expected 1', v_count; end if;

  raise notice 'PASS: tenant B sees only its own rows across all nine Decision Tree tables.';
end
$qima_tenant_b$;

reset role;
rollback;

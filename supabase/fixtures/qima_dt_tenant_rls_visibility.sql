-- Functional two-tenant RLS visibility and write-boundary regression.
-- This fixture runs only in a fresh disposable qima_dt_rls_test database.
-- The runner models broad default table grants; migration revokes and RLS are checked separately.
-- Temporary grants, synthetic rows and all assertions are rolled back.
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

do $qima_runtime_history_acl$
declare
  v_table text;
  v_privilege text;
begin
  foreach v_table in array array[
    'dt_tenants', 'dt_memberships', 'dt_trees', 'dt_tree_versions',
    'dt_nodes', 'dt_rules', 'dt_sessions', 'dt_observations', 'dt_transitions'
  ] loop
    if not has_table_privilege('authenticated', format('public.%I', v_table), 'SELECT') then
      raise exception 'FAIL: authenticated lacks SELECT on public.%', v_table;
    end if;
    foreach v_privilege in array array['INSERT', 'UPDATE', 'DELETE'] loop
      if v_table in ('dt_observations', 'dt_transitions') then
        if has_table_privilege('authenticated', format('public.%I', v_table), v_privilege) then
          raise exception 'FAIL: runtime-history table public.% unexpectedly retains %', v_table, v_privilege;
        end if;
      elsif not has_table_privilege('authenticated', format('public.%I', v_table), v_privilege) then
        raise exception 'FAIL: modeled default % privilege is missing on public.%', v_privilege, v_table;
      end if;
    end loop;
  end loop;
  raise notice 'PASS: modeled default DML grants exist on tenant/config/session tables; explicit runtime-history revokes remove direct DML from observations and transitions.';
end
$qima_runtime_history_acl$;

-- Temporarily broaden only runtime-history tables after proving their migration ACL revokes.
-- This isolates RLS policy behavior; the outer ROLLBACK restores the original ACLs.
grant insert, update, delete on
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
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '1', 'published', null),
  ('33333333-3333-4333-8333-333333333334', '22222222-2222-4222-8222-222222222222', '2', 'published', null),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddde', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '2', 'published', null);

insert into public.dt_nodes (id, tree_version_id, node_key, kind, title) values
  ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', 'start', 'category', 'Tenant A start'),
  ('55555555-5555-4555-8555-555555555555', '33333333-3333-4333-8333-333333333333', 'target', 'subcategory', 'Tenant A target'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'start', 'category', 'Tenant B start'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'target', 'subcategory', 'Tenant B target'),
  ('45454545-4545-4545-8454-454545454545', '33333333-3333-4333-8333-333333333334', 'start', 'category', 'Tenant A version 2 start'),
  ('edededed-eded-4ded-8ded-edededededed', 'dddddddd-dddd-4ddd-8ddd-ddddddddddde', 'start', 'category', 'Tenant B version 2 start');

update public.dt_tree_versions
set entry_node_id = case id
  when '33333333-3333-4333-8333-333333333333'::uuid then '44444444-4444-4444-8444-444444444444'::uuid
  when 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid then 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid
  when '33333333-3333-4333-8333-333333333334'::uuid then '45454545-4545-4545-8454-454545454545'::uuid
  when 'dddddddd-dddd-4ddd-8ddd-ddddddddddde'::uuid then 'edededed-eded-4ded-8ded-edededededed'::uuid
end
where id in (
  '33333333-3333-4333-8333-333333333333',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  '33333333-3333-4333-8333-333333333334',
  'dddddddd-dddd-4ddd-8ddd-ddddddddddde'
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
  if v_count <> 2 then raise exception 'FAIL: tenant A can see % tree versions, expected 2', v_count; end if;
  select count(*) into v_count from public.dt_nodes;
  if v_count <> 3 then raise exception 'FAIL: tenant A can see % nodes, expected 3', v_count; end if;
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
  if v_count <> 2 then raise exception 'FAIL: tenant B can see % tree versions, expected 2', v_count; end if;
  select count(*) into v_count from public.dt_nodes;
  if v_count <> 3 then raise exception 'FAIL: tenant B can see % nodes, expected 3', v_count; end if;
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


-- Exercise write policies while actually running as each authenticated user.
-- Configuration tables have default DML grants but SELECT-only policies.
-- Runtime-history ACL revokes are asserted above, then temporarily widened
-- solely to characterize the underlying RLS policies in this rolled-back fixture.
do $qima_write_policy$
declare
  v_case record;
  v_rows integer;
begin
  for v_case in
    select *
    from (values
      (
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
        '11111111-1111-4111-8111-111111111111'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        '77777777-7777-4777-8777-777777777777'::uuid,
        '13131313-1313-4313-8313-131313131313'::uuid,
        '22222222-2222-4222-8222-222222222222'::uuid,
        '33333333-3333-4333-8333-333333333333'::uuid,
        'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid,
        '44444444-4444-4444-8444-444444444444'::uuid,
        '45454545-4545-4545-8454-454545454545'::uuid,
        'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid,
        '66666666-6666-4666-8666-666666666666'::uuid,
        '88888888-8888-4888-8888-888888888888'::uuid,
        '99999999-9999-4999-8999-999999999999'::uuid,
        '15151515-1515-4515-8515-151515151515'::uuid
      ),
      (
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbc'::uuid,
        '11111111-1111-4111-8111-111111111111'::uuid,
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
        '13131313-1313-4313-8313-131313131313'::uuid,
        '77777777-7777-4777-8777-777777777777'::uuid,
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
        'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid,
        '33333333-3333-4333-8333-333333333333'::uuid,
        'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'::uuid,
        'edededed-eded-4ded-8ded-edededededed'::uuid,
        '44444444-4444-4444-8444-444444444444'::uuid,
        '12121212-1212-4212-8212-121212121212'::uuid,
        '14141414-1414-4414-8414-141414141414'::uuid,
        '15151515-1515-4515-8515-151515151515'::uuid,
        '99999999-9999-4999-8999-999999999999'::uuid
      )
    ) as cases(
      user_id, own_tenant, other_tenant, other_user,
      own_session, other_session, own_tree, own_tree_version, other_tree_version,
      own_node, own_other_version_node, other_node, own_rule, own_observation, own_transition, other_transition
    )
  loop
    perform set_config('request.jwt.claim.sub', v_case.user_id::text, true);
    if current_user <> 'authenticated' or auth.uid() <> v_case.user_id then
      raise exception 'FAIL: write-policy fixture did not execute as its authenticated user';
    end if;

    update public.dt_tenants set name = name where id = v_case.own_tenant;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated a tenant through a SELECT-only policy'; end if;

    update public.dt_memberships set role = role
    where tenant_id = v_case.own_tenant and user_id = v_case.user_id;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated a membership through a SELECT-only policy'; end if;

    update public.dt_trees set title = title where id = v_case.own_tree;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated a tree through a SELECT-only policy'; end if;

    update public.dt_tree_versions set status = status where id = v_case.own_tree_version;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated a tree version through a SELECT-only policy'; end if;

    update public.dt_nodes set title = title where id = v_case.own_node;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated a node through a SELECT-only policy'; end if;

    update public.dt_rules set value = value where id = v_case.own_rule;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated a rule through a SELECT-only policy'; end if;

    update public.dt_observations set value = value where id = v_case.own_observation;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated an observation through a SELECT-only policy'; end if;

    begin
      insert into public.dt_trees (id, tenant_id, tree_key, title)
      values (gen_random_uuid(), v_case.own_tenant, 'blocked-' || v_case.user_id::text, 'Blocked direct write');
      raise exception 'FAIL: authenticated user inserted a tree through a SELECT-only policy';
    exception when insufficient_privilege then
      raise notice 'PASS: direct tree INSERT is denied by RLS for authenticated user %.', v_case.user_id;
    end;

    begin
      insert into public.dt_observations (
        id, tenant_id, session_id, node_id, field, value, client_command_id
      ) values (
        gen_random_uuid(), v_case.own_tenant, v_case.own_session, v_case.own_node,
        'synthetic', '"blocked"'::jsonb, gen_random_uuid()
      );
      raise exception 'FAIL: authenticated user inserted runtime history directly';
    exception when insufficient_privilege then
      raise notice 'PASS: direct observation INSERT is denied by its SELECT-only RLS policy for user %.', v_case.user_id;
    end;

    update public.dt_sessions set revision = revision + 1 where id = v_case.own_session;
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'FAIL: dt_sessions_all did not permit the owner-scoped session update (rows=%)', v_rows;
    end if;
    raise notice 'CHARACTERIZATION: dt_sessions_all permits same-tenant owner UPDATE under modeled default DML grants for user %.', v_case.user_id;
    select count(*) into v_rows
    from public.dt_nodes n
    join public.dt_tree_versions v on v.id = n.tree_version_id
    join public.dt_trees t on t.id = v.tree_id
    where n.id = v_case.own_other_version_node
      and t.tenant_id = v_case.own_tenant
      and v.id <> v_case.own_tree_version;
    if v_rows <> 1 then
      raise exception 'FAIL: alternate-version node is not visible within the same tenant';
    end if;

    begin
      update public.dt_sessions set current_node_id = v_case.other_node where id = v_case.own_session;
      raise exception 'FAIL: dt_sessions WITH CHECK accepted a current node from another tenant';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_sessions WITH CHECK rejects a current node from another tenant for user %.', v_case.user_id;
    end;

    begin
      update public.dt_sessions set current_node_id = v_case.own_other_version_node where id = v_case.own_session;
      raise exception 'FAIL: dt_sessions WITH CHECK accepted a current node from another version in the same tenant';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_sessions WITH CHECK rejects a current node from another version in the same tenant for user %.', v_case.user_id;
    end;

    update public.dt_sessions set status = 'completed' where id = v_case.own_session;
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'FAIL: dt_sessions_all unexpectedly blocked a direct owner status update (rows=%)', v_rows;
    end if;
    raise notice 'CHARACTERIZATION: an authenticated owner can set session status directly without dt_submit_answer for user %.', v_case.user_id;

    update public.dt_sessions set revision = revision + 1 where id = v_case.other_session;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated another tenant session'; end if;

    begin
      update public.dt_sessions set tenant_id = v_case.other_tenant where id = v_case.own_session;
      raise exception 'FAIL: dt_sessions WITH CHECK accepted a cross-tenant reassignment';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_sessions WITH CHECK rejects cross-tenant reassignment for user %.', v_case.user_id;
    end;

    begin
      update public.dt_sessions set user_id = v_case.other_user where id = v_case.own_session;
      raise exception 'FAIL: dt_sessions WITH CHECK accepted another user as session owner';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_sessions WITH CHECK rejects user reassignment for user %.', v_case.user_id;
    end;

    update public.dt_transitions set from_revision = from_revision + 1
    where id = v_case.own_transition;
    get diagnostics v_rows = row_count;
    if v_rows <> 1 then
      raise exception 'FAIL: dt_transitions_all did not permit the owner-scoped policy characterization (rows=%)', v_rows;
    end if;
    raise notice 'CHARACTERIZATION: dt_transitions_all permits same-tenant/session UPDATE only when the fixture temporarily broadens its explicitly revoked DML ACL.';

    update public.dt_transitions set from_revision = from_revision + 1
    where id = v_case.other_transition;
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then raise exception 'FAIL: authenticated user updated another tenant transition'; end if;

    begin
      update public.dt_transitions set tenant_id = v_case.other_tenant where id = v_case.own_transition;
      raise exception 'FAIL: dt_transitions WITH CHECK accepted a cross-tenant reassignment';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_transitions WITH CHECK rejects cross-tenant reassignment for user %.', v_case.user_id;
    end;

    begin
      update public.dt_transitions set session_id = v_case.other_session where id = v_case.own_transition;
      raise exception 'FAIL: dt_transitions WITH CHECK accepted another user session';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_transitions WITH CHECK rejects another user session for user %.', v_case.user_id;
    end;

    begin
      insert into public.dt_sessions (
        id, tenant_id, tree_version_id, user_id, current_node_id
      ) values (
        gen_random_uuid(), v_case.own_tenant, v_case.own_tree_version,
        v_case.other_user, v_case.own_node
      );
      raise exception 'FAIL: dt_sessions WITH CHECK accepted another user as session owner on INSERT';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_sessions WITH CHECK rejects another user on INSERT for user %.', v_case.user_id;
    end;

    -- RLS WITH CHECK must bind both references to the session tenant and
    -- require the current node to belong to the exact selected tree version.
    begin
      insert into public.dt_sessions (
        id, tenant_id, tree_version_id, user_id, current_node_id
      ) values (
        gen_random_uuid(), v_case.own_tenant, v_case.other_tree_version,
        v_case.user_id, v_case.other_node
      );
      raise exception 'FAIL: dt_sessions WITH CHECK accepted another tenant tree version/node';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_sessions WITH CHECK rejects another tenant tree version/node on INSERT for user %.', v_case.user_id;
    end;

    begin
      insert into public.dt_sessions (
        id, tenant_id, tree_version_id, user_id, current_node_id
      ) values (
        gen_random_uuid(), v_case.own_tenant, v_case.own_tree_version,
        v_case.user_id, v_case.own_other_version_node
      );
      raise exception 'FAIL: dt_sessions WITH CHECK accepted a node from another version in the same tenant';
    exception when insufficient_privilege then
      raise notice 'PASS: dt_sessions WITH CHECK rejects a node from another version in the same tenant on INSERT for user %.', v_case.user_id;
    end;
  end loop;
end
$qima_write_policy$;

reset role;

-- Restore the migration's explicit runtime-history DML revokes before testing
-- whether a session DELETE can still cascade through those protected tables.
revoke insert, update, delete on
  public.dt_observations,
  public.dt_transitions
from authenticated;

reset role;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);
set local role authenticated;

do $qima_session_delete_a$
declare
  v_rows integer;
begin
  if current_user <> 'authenticated' or auth.uid() <> 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid then
    raise exception 'FAIL: session DELETE fixture did not execute as tenant A';
  end if;

  delete from public.dt_sessions
  where id = '77777777-7777-4777-8777-777777777777'::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'FAIL: tenant A owner could not delete its own session under modeled default DML grants (rows=%)', v_rows;
  end if;
  raise notice 'CHARACTERIZATION: authenticated tenant A owner can DELETE its own dt_sessions row after runtime-history direct DML is revoked.';
end
$qima_session_delete_a$;

reset role;

do $qima_session_delete_a_cascade$
declare
  v_observations integer;
  v_transitions integer;
begin
  select count(*) into v_observations
  from public.dt_observations
  where id = '88888888-8888-4888-8888-888888888888'::uuid;
  select count(*) into v_transitions
  from public.dt_transitions
  where id = '99999999-9999-4999-8999-999999999999'::uuid;

  if v_observations <> 0 or v_transitions <> 0 then
    raise exception 'FAIL: tenant A session DELETE did not cascade to runtime history (observations=%, transitions=%)', v_observations, v_transitions;
  end if;
  raise notice 'CHARACTERIZATION: tenant A session DELETE cascades to observation and transition history despite authenticated direct history DML revokes.';
end
$qima_session_delete_a_cascade$;

select set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);
set local role authenticated;

do $qima_session_delete_b$
declare
  v_rows integer;
begin
  if current_user <> 'authenticated' or auth.uid() <> 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid then
    raise exception 'FAIL: session DELETE fixture did not execute as tenant B';
  end if;

  delete from public.dt_sessions
  where id = '13131313-1313-4313-8313-131313131313'::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'FAIL: tenant B owner could not delete its own session under modeled default DML grants (rows=%)', v_rows;
  end if;
  raise notice 'CHARACTERIZATION: authenticated tenant B owner can DELETE its own dt_sessions row after runtime-history direct DML is revoked.';
end
$qima_session_delete_b$;

reset role;

do $qima_session_delete_b_cascade$
declare
  v_observations integer;
  v_transitions integer;
begin
  select count(*) into v_observations
  from public.dt_observations
  where id = '14141414-1414-4414-8414-141414141414'::uuid;
  select count(*) into v_transitions
  from public.dt_transitions
  where id = '15151515-1515-4515-8515-151515151515'::uuid;

  if v_observations <> 0 or v_transitions <> 0 then
    raise exception 'FAIL: tenant B session DELETE did not cascade to runtime history (observations=%, transitions=%)', v_observations, v_transitions;
  end if;
  raise notice 'CHARACTERIZATION: tenant B session DELETE cascades to observation and transition history despite authenticated direct history DML revokes.';
end
$qima_session_delete_b_cascade$;

reset role;
rollback;

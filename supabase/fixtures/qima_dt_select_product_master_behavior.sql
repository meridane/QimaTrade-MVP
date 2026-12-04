-- Functional contract tests for the real dt_select_product_master RPC.
-- This fixture runs only in qima_dt_submit_test, a disposable local PostgreSQL database.
-- All synthetic rows and temporary grants are rolled back at the end.
\set ON_ERROR_STOP on

begin;

-- Model the minimum invoker privileges required by the RPC. These grants are
-- transaction-local to this fixture because the entire test ends in ROLLBACK.
grant usage on schema public to authenticated;
grant select on
  public.dt_sessions,
  public.dt_trees,
  public.dt_tree_versions,
  public.dt_nodes,
  public.product_masters
to authenticated;
grant update on public.dt_sessions to authenticated;

insert into auth.users (id)
values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')
on conflict (id) do nothing;

-- User B is a member of the same tenant as user A, but does not own A's session.
insert into public.dt_memberships (tenant_id, user_id, role)
values (
  '11111111-1111-4111-8111-111111111111',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'member'
)
on conflict (tenant_id, user_id) do nothing;

insert into public.subcategories (id)
values
  ('88888888-8888-4888-8888-888888888888'),
  ('99999999-9999-4999-8999-999999999999')
on conflict (id) do nothing;

insert into public.product_masters (id, subcategory_id, status, code)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab',
    '88888888-8888-4888-8888-888888888888',
    'active',
    'QIMA-SELECT-VALID'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    '88888888-8888-4888-8888-888888888888',
    'inactive',
    'QIMA-SELECT-INACTIVE'
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    '99999999-9999-4999-8999-999999999999',
    'active',
    'QIMA-SELECT-WRONG-CLASS'
  )
on conflict (id) do nothing;

update public.dt_nodes
set canonical_subcategory_id = '88888888-8888-4888-8888-888888888888'
where id = '44444444-4444-4444-8444-444444444444';

insert into public.dt_sessions (
  id, tenant_id, tree_version_id, user_id, current_node_id, revision, status
)
values (
  '78787878-7878-4787-8787-787878787878',
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333333',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '44444444-4444-4444-8444-444444444444',
  0,
  'active'
);

select set_config(
  'request.jwt.claim.sub',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  true
);
set local role authenticated;

do $qima_select_product_master$
declare
  v_result jsonb;
  v_status text;
  v_selected_product_master_id uuid;
begin
  if current_user <> 'authenticated' then
    raise exception 'FAIL: select-product RPC fixture is not running as authenticated';
  end if;

  -- A different member of the same tenant must not select another user's session.
  perform set_config(
    'request.jwt.claim.sub',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    true
  );

  if not public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111'::uuid) then
    raise exception 'FAIL: synthetic second member does not have the expected tenant membership';
  end if;

  begin
    perform public.dt_select_product_master(
      '78787878-7878-4787-8787-787878787878'::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab'::uuid
    );
    raise exception 'FAIL: another tenant member selected a session they do not own';
  exception when others then
    if sqlerrm <> 'SESSION_NOT_FOUND' then
      raise exception 'FAIL: expected SESSION_NOT_FOUND for another member, got %', sqlerrm;
    end if;
  end;

  -- A caller cannot make the RPC act as a different user by changing p_user_id.
  perform set_config(
    'request.jwt.claim.sub',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    true
  );

  -- The helper is directly executable by authenticated, so prove it never
  -- answers membership questions for a different user or an absent JWT subject.
  if public.dt_lock_tenant_membership(
    '11111111-1111-4111-8111-111111111111'::uuid,
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid
  ) is distinct from false then
    raise exception 'FAIL: membership-lock helper accepted a user ID different from auth.uid()';
  end if;

  if public.dt_lock_tenant_membership(
    '11111111-1111-4111-8111-111111111111'::uuid,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
  ) is distinct from true then
    raise exception 'FAIL: membership-lock helper did not recognize the authenticated caller membership';
  end if;

  perform set_config('request.jwt.claim.sub', '', true);
  if public.dt_lock_tenant_membership(
    '11111111-1111-4111-8111-111111111111'::uuid,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
  ) is distinct from false then
    raise exception 'FAIL: membership-lock helper accepted a caller without an authenticated JWT subject';
  end if;

  perform set_config(
    'request.jwt.claim.sub',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    true
  );

  begin
    perform public.dt_select_product_master(
      '78787878-7878-4787-8787-787878787878'::uuid,
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab'::uuid
    );
    raise exception 'FAIL: mismatched p_user_id selected a session owned by another user';
  exception when others then
    if sqlerrm <> 'SESSION_NOT_FOUND' then
      raise exception 'FAIL: expected SESSION_NOT_FOUND for mismatched p_user_id, got %', sqlerrm;
    end if;
  end;

  begin
    perform public.dt_select_product_master(
      '78787878-7878-4787-8787-787878787878'::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid
    );
    raise exception 'FAIL: missing product master was accepted';
  exception when others then
    if sqlerrm <> 'PRODUCT_MASTER_NOT_FOUND' then
      raise exception 'FAIL: expected PRODUCT_MASTER_NOT_FOUND for missing product, got %', sqlerrm;
    end if;
  end;

  begin
    perform public.dt_select_product_master(
      '78787878-7878-4787-8787-787878787878'::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'::uuid
    );
    raise exception 'FAIL: inactive product master was accepted';
  exception when others then
    if sqlerrm <> 'PRODUCT_MASTER_NOT_FOUND' then
      raise exception 'FAIL: expected PRODUCT_MASTER_NOT_FOUND for inactive product, got %', sqlerrm;
    end if;
  end;

  begin
    perform public.dt_select_product_master(
      '78787878-7878-4787-8787-787878787878'::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
    );
    raise exception 'FAIL: product from another classification was accepted';
  exception when others then
    if sqlerrm <> 'PRODUCT_MASTER_NOT_IN_CLASSIFICATION' then
      raise exception 'FAIL: expected PRODUCT_MASTER_NOT_IN_CLASSIFICATION, got %', sqlerrm;
    end if;
  end;

  select s.status, s.selected_product_master_id
  into v_status, v_selected_product_master_id
  from public.dt_sessions s
  where s.id = '78787878-7878-4787-8787-787878787878'::uuid;

  if v_status is distinct from 'active'
    or v_selected_product_master_id is not null then
    raise exception 'FAIL: rejected select-product calls changed session state';
  end if;

  -- The owner can select an active product in the exact current classification.
  v_result := public.dt_select_product_master(
    '78787878-7878-4787-8787-787878787878'::uuid,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab'::uuid
  );

  if (v_result ->> 'sessionId') is distinct from '78787878-7878-4787-8787-787878787878'
    or (v_result ->> 'productMasterId') is distinct from 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab'
    or (v_result ->> 'productMasterCode') is distinct from 'QIMA-SELECT-VALID'
    or (v_result ->> 'status') is distinct from 'completed' then
    raise exception 'FAIL: successful select-product RPC returned an unexpected result: %', v_result;
  end if;

  select s.status, s.selected_product_master_id
  into v_status, v_selected_product_master_id
  from public.dt_sessions s
  where s.id = '78787878-7878-4787-8787-787878787878'::uuid;

  if v_status is distinct from 'completed'
    or v_selected_product_master_id is distinct from
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab'::uuid then
    raise exception 'FAIL: successful select-product RPC did not persist the expected session state';
  end if;

  raise notice 'PASS: membership-lock helper binds auth.uid, rejects mismatched/absent JWT subjects, and recognizes only the caller membership.';
  raise notice 'PASS: dt_select_product_master rejects another same-tenant member, mismatched p_user_id, missing/inactive products and wrong classifications; valid owner selection persists the expected result.';
end
$qima_select_product_master$;

reset role;
rollback;

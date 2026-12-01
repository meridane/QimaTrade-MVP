-- Synthetic rows for the real dt_submit_answer migration in a disposable database only.
insert into auth.users (id) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
on conflict do nothing;

insert into public.dt_tenants (id, name) values
  ('11111111-1111-4111-8111-111111111111', 'QIMA synthetic tenant')
on conflict (id) do nothing;

insert into public.dt_memberships (tenant_id, user_id, role) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member')
on conflict (tenant_id, user_id) do nothing;

insert into public.dt_trees (id, tenant_id, tree_key, title) values
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'qima-race-fixture', 'QIMA race fixture')
on conflict (id) do nothing;

insert into public.dt_tree_versions (id, tree_id, version, status, entry_node_id) values
  ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222', '1', 'published', null)
on conflict (id) do nothing;

insert into public.dt_nodes (id, tree_version_id, node_key, kind, title) values
  ('44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333', 'start', 'category', 'Start'),
  ('55555555-5555-4555-8555-555555555555', '33333333-3333-4333-8333-333333333333', 'target', 'subcategory', 'Target')
on conflict (id) do nothing;

update public.dt_tree_versions
set entry_node_id = '44444444-4444-4444-8444-444444444444'
where id = '33333333-3333-4333-8333-333333333333';

insert into public.dt_rules (
  id, tree_version_id, source_node_id, field, operator, value, target_node_id, priority
) values (
  '66666666-6666-4666-8666-666666666666',
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
  'category', 'equals', 'allowed',
  '55555555-5555-4555-8555-555555555555', 1
)
on conflict (id) do nothing;

insert into public.dt_sessions (
  id, tenant_id, tree_version_id, user_id, current_node_id, revision, status
) values (
  '77777777-7777-4777-8777-777777777777',
  '11111111-1111-4111-8111-111111111111',
  '33333333-3333-4333-8333-333333333333',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '44444444-4444-4444-8444-444444444444',
  0, 'active'
)
on conflict (id) do nothing;

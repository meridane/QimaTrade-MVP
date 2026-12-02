-- Minimal synthetic catalog dependencies for the real select-product migration.
-- This fixture runs only in the disposable qima_dt_submit_test database.
create table public.subcategories (
  id uuid primary key
);

create table public.product_masters (
  id uuid primary key,
  subcategory_id uuid references public.subcategories(id) on delete restrict,
  status text not null,
  code text not null
);

alter table public.dt_nodes
  add column canonical_subcategory_id uuid
  references public.subcategories(id) on delete restrict;

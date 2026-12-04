-- Disposable-only auth.users dependency for the canonical Decision Tree migrations.
-- This file is executed only in qima_dt_submit_test inside the isolated CI container.
create table auth.users (
  id uuid primary key
);

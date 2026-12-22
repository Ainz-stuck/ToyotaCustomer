-- Apply to an existing project after the original schema.sql has been run.

begin;

drop policy if exists "public can view published vehicles" on public.vehicles;
create policy "public can view published vehicles" on public.vehicles for select to anon
  using (published and status in ('Available','Reserved'));

revoke all on table public.vehicles from anon, public;
grant select (id, model, trim_level, year, category, seats, summary, image_url, status,
              published, price) on public.vehicles to anon;
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'vehicles'
      and column_name = 'catalog_source'
  ) and exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'vehicles'
      and column_name = 'spec_source'
  ) then
    execute 'grant select (catalog_source, spec_source) on public.vehicles to anon';
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'vehicles'
      and column_name = 'variant_details'
  ) then
    execute 'grant select (variant_details) on public.vehicles to anon';
  end if;
end $$;
grant select on public.public_vehicles to anon, authenticated;
alter view public.public_vehicles set (security_invoker = true);

alter table public.staff drop constraint if exists staff_email_key;
create unique index if not exists staff_email_lower_key on public.staff (lower(email));

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'vehicles'
      and column_name = 'variant_details'
  ) then
    drop index if exists public.vehicles_public_lineup_idx;
    create index vehicles_public_lineup_idx
      on public.vehicles (model, year, (jsonb_array_length(variant_details) > 0) desc, price asc nulls last, id asc)
      where published and status in ('Available','Reserved');
  else
    create index if not exists vehicles_public_lineup_idx
      on public.vehicles (model, year, price asc nulls last, id asc)
      where published and status in ('Available','Reserved');
  end if;
end $$;
create index if not exists sales_customer_id_idx on public.sales (customer_id);
create index if not exists sales_vehicle_id_idx on public.sales (vehicle_id);
create index if not exists test_drives_customer_created_idx on public.test_drives (customer_id, created_at desc);
create index if not exists test_drives_vehicle_id_idx on public.test_drives (vehicle_id);
create index if not exists saved_vehicles_vehicle_id_idx on public.saved_vehicles (vehicle_id);
create index if not exists notifications_customer_created_idx on public.notifications (customer_id, created_at desc);
create index if not exists activity_log_created_at_idx on public.activity_log (created_at desc);

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and status = 'Active');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff
                 where user_id = (select auth.uid()) and status = 'Active' and access_level = 'admin');
$$;

create or replace function public.my_customer_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.customers where user_id = (select auth.uid());
$$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_price_nonnegative'
  ) then
    alter table public.vehicles
      add constraint vehicles_price_nonnegative check (price is null or price >= 0) not valid;
  end if;
end $$;

alter table public.vehicles validate constraint vehicles_price_nonnegative;

do $$
begin
  if to_regclass('public.inquiries_services') is not null then
    if not exists (
      select 1 from pg_constraint
      where conrelid = 'public.inquiries_services'::regclass and conname = 'inquiries_services_status_check'
    ) then
      alter table public.inquiries_services
        add constraint inquiries_services_status_check
        check (status in ('New', 'In progress', 'Waiting parts', 'Completed', 'Cancelled'))
        not valid;
    end if;
    alter table public.inquiries_services validate constraint inquiries_services_status_check;
  end if;
end $$;

drop policy if exists "request test drive" on public.test_drives;
revoke insert on public.test_drives from anon;

drop policy if exists "own saved" on public.saved_vehicles;
create policy "own saved" on public.saved_vehicles for all to authenticated
  using (customer_id = (select public.my_customer_id()))
  with check (customer_id = (select public.my_customer_id()));

create or replace function public.protect_customer_columns() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.is_staff() then
    new.id            := old.id;
    new.user_id       := old.user_id;
    new.email         := old.email;
    new.customer_type := old.customer_type;
    new.status        := old.status;
    new.source        := old.source;
    new.interest      := old.interest;
    new.last_visit    := old.last_visit;
    new.created_at    := old.created_at;
    if btrim(coalesce(new.first_name, '')) = '' then
      raise exception 'First name is required' using errcode = '22023';
    end if;
    if coalesce(btrim(new.phone), '') <> '' and btrim(new.phone) !~ '^[0-9]{11}$' then
      raise exception 'Phone number must be exactly 11 numeric digits' using errcode = '22023';
    end if;
  end if;
  return new;
end $$;

create or replace function public.protect_notification_columns() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.is_staff() then
    new.customer_id := old.customer_id;
    new.title       := old.title;
    new.body        := old.body;
    new.created_at  := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists notifications_protect on public.notifications;
create trigger notifications_protect before update on public.notifications
  for each row execute function public.protect_notification_columns();

create or replace function public.log_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  actor text;
begin
  if v_uid is not null then
    select full_name into actor from public.staff where user_id = v_uid;
  end if;
  insert into public.activity_log (actor_id, actor_name, action, area)
  values (v_uid,
          coalesce(actor, case when v_uid is null then 'Customer website' else 'Customer' end),
          case tg_op when 'INSERT' then 'Added ' when 'UPDATE' then 'Updated ' else 'Deleted ' end || tg_argv[0],
          tg_argv[1]);
  return null;
end $$;

do $$
declare
  t text;
  staff_expr text;
begin
  staff_expr := case
    when to_regprocedure('private.is_active_staff()') is not null then '(select private.is_active_staff())'
    else '(select public.is_staff())'
  end;

  -- shared tables: one permissive policy per command for authenticated
  drop policy if exists "staff full access" on public.vehicles;
  drop policy if exists staff_full_access on public.vehicles;
  drop policy if exists "vehicles read" on public.vehicles;
  drop policy if exists "staff insert vehicles" on public.vehicles;
  drop policy if exists "staff update vehicles" on public.vehicles;
  drop policy if exists "staff delete vehicles" on public.vehicles;
  execute format('create policy "vehicles read" on public.vehicles for select to authenticated using (%s or (published and status in (''Available'',''Reserved'')))', staff_expr);
  execute format('create policy "staff insert vehicles" on public.vehicles for insert to authenticated with check (%s)', staff_expr);
  execute format('create policy "staff update vehicles" on public.vehicles for update to authenticated using (%s) with check (%s)', staff_expr, staff_expr);
  execute format('create policy "staff delete vehicles" on public.vehicles for delete to authenticated using (%s)', staff_expr);

  drop policy if exists "staff full access" on public.customers;
  drop policy if exists staff_full_access on public.customers;
  drop policy if exists "own profile read" on public.customers;
  drop policy if exists "own profile update" on public.customers;
  drop policy if exists "customers read" on public.customers;
  drop policy if exists "staff insert customers" on public.customers;
  drop policy if exists "customers update" on public.customers;
  drop policy if exists "staff delete customers" on public.customers;
  execute format('create policy "customers read" on public.customers for select to authenticated using (%s or user_id = (select auth.uid()))', staff_expr);
  execute format('create policy "staff insert customers" on public.customers for insert to authenticated with check (%s)', staff_expr);
  execute format('create policy "customers update" on public.customers for update to authenticated using (%s or user_id = (select auth.uid())) with check (%s or user_id = (select auth.uid()))', staff_expr, staff_expr);
  execute format('create policy "staff delete customers" on public.customers for delete to authenticated using (%s)', staff_expr);

  drop policy if exists "staff full access" on public.test_drives;
  drop policy if exists staff_full_access on public.test_drives;
  drop policy if exists "own test drives" on public.test_drives;
  drop policy if exists "test drives read" on public.test_drives;
  drop policy if exists "staff insert test drives" on public.test_drives;
  drop policy if exists "staff update test drives" on public.test_drives;
  drop policy if exists "staff delete test drives" on public.test_drives;
  execute format('create policy "test drives read" on public.test_drives for select to authenticated using (%s or customer_id = (select public.my_customer_id()))', staff_expr);
  execute format('create policy "staff insert test drives" on public.test_drives for insert to authenticated with check (%s)', staff_expr);
  execute format('create policy "staff update test drives" on public.test_drives for update to authenticated using (%s) with check (%s)', staff_expr, staff_expr);
  execute format('create policy "staff delete test drives" on public.test_drives for delete to authenticated using (%s)', staff_expr);

  if to_regclass('public.inquiries_services') is not null then
    drop policy if exists "staff full access" on public.inquiries_services;
    drop policy if exists staff_full_access on public.inquiries_services;
    drop policy if exists "own inquiries services read" on public.inquiries_services;
    drop policy if exists "inquiries services read" on public.inquiries_services;
    drop policy if exists "staff insert inquiries services" on public.inquiries_services;
    drop policy if exists "staff update inquiries services" on public.inquiries_services;
    drop policy if exists "staff delete inquiries services" on public.inquiries_services;
    execute format('create policy "inquiries services read" on public.inquiries_services for select to authenticated using (%s or customer_id = (select public.my_customer_id()))', staff_expr);
    execute format('create policy "staff insert inquiries services" on public.inquiries_services for insert to authenticated with check (%s)', staff_expr);
    execute format('create policy "staff update inquiries services" on public.inquiries_services for update to authenticated using (%s) with check (%s)', staff_expr, staff_expr);
    execute format('create policy "staff delete inquiries services" on public.inquiries_services for delete to authenticated using (%s)', staff_expr);
  end if;

  drop policy if exists "staff full access" on public.notifications;
  drop policy if exists staff_full_access on public.notifications;
  drop policy if exists "own notifications read" on public.notifications;
  drop policy if exists "own notifications update" on public.notifications;
  drop policy if exists "notifications read" on public.notifications;
  drop policy if exists "staff insert notifications" on public.notifications;
  drop policy if exists "notifications update" on public.notifications;
  drop policy if exists "staff delete notifications" on public.notifications;
  execute format('create policy "notifications read" on public.notifications for select to authenticated using (%s or customer_id = (select public.my_customer_id()))', staff_expr);
  execute format('create policy "staff insert notifications" on public.notifications for insert to authenticated with check (%s)', staff_expr);
  execute format('create policy "notifications update" on public.notifications for update to authenticated using (%s or customer_id = (select public.my_customer_id())) with check (%s or customer_id = (select public.my_customer_id()))', staff_expr, staff_expr);
  execute format('create policy "staff delete notifications" on public.notifications for delete to authenticated using (%s)', staff_expr);

  if to_regprocedure('private.is_active_staff()') is null then
    foreach t in array array['units','sales'] loop
      execute format('drop policy if exists "staff full access" on public.%I', t);
      execute format('create policy "staff full access" on public.%I for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
    end loop;

    drop policy if exists "staff read" on public.staff;
    create policy "staff read" on public.staff for select to authenticated using ((select public.is_staff()));
    drop policy if exists "admin manage" on public.staff;
    drop policy if exists "admin insert staff" on public.staff;
    create policy "admin insert staff" on public.staff for insert to authenticated with check ((select public.is_admin()));
    drop policy if exists "admin update staff" on public.staff;
    create policy "admin update staff" on public.staff for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
    drop policy if exists "admin delete staff" on public.staff;
    create policy "admin delete staff" on public.staff for delete to authenticated using ((select public.is_admin()));

    drop policy if exists "staff read log" on public.activity_log;
    create policy "staff read log" on public.activity_log for select to authenticated using ((select public.is_staff()));
  end if;
end $$;

drop policy if exists "staff manage vehicle images" on storage.objects;
create policy "staff manage vehicle images" on storage.objects for all to authenticated
  using (bucket_id = 'vehicle-images' and (select public.is_staff()))
  with check (bucket_id = 'vehicle-images' and (select public.is_staff()));

drop function if exists public.create_customer_inquiry(uuid, text, text);
do $$
begin
  if to_regclass('public.inquiries') is not null
     and not exists (select 1 from public.inquiries limit 1) then
    drop table if exists public.inquiry_messages;
    drop table if exists public.inquiries;
    drop sequence if exists public.inquiry_seq;
    drop function if exists public.on_staff_reply();
  end if;
end $$;

alter function public.set_updated_at() set search_path = '';
alter function public.protect_customer_columns() set search_path = '';
revoke all on function public.protect_notification_columns() from public, anon, authenticated;
revoke all on function public.is_staff() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.my_customer_id() from public, anon, authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.my_customer_id() to authenticated;
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_user_meta_data ? 'first_name' then
    if btrim(coalesce(new.raw_user_meta_data->>'first_name', '')) = '' then
      raise exception 'First name is required' using errcode = '22023';
    end if;
    if coalesce(btrim(new.raw_user_meta_data->>'phone'), '') !~ '^[0-9]{11}$' then
      raise exception 'Phone number must be exactly 11 numeric digits' using errcode = '22023';
    end if;
  end if;
  return new;
end $$;
create or replace function public.link_confirmed_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null then
    update public.staff     set user_id = new.id, status = 'Active'
      where lower(email) = lower(new.email) and user_id is null and status <> 'Suspended';
    update public.customers set user_id = new.id
      where lower(email) = lower(new.email) and user_id is null;
    if new.raw_user_meta_data ? 'first_name'
       and btrim(coalesce(new.raw_user_meta_data->>'first_name', '')) <> ''
       and coalesce(btrim(new.raw_user_meta_data->>'phone'), '') ~ '^[0-9]{11}$'
       and not exists (
         select 1 from public.customers
         where user_id = new.id or lower(email) = lower(new.email)
       ) then
      insert into public.customers (user_id, first_name, last_name, email, phone, customer_type)
      values (new.id,
              btrim(new.raw_user_meta_data->>'first_name'),
              btrim(coalesce(new.raw_user_meta_data->>'last_name', '')),
              new.email,
              btrim(new.raw_user_meta_data->>'phone'),
              case when new.raw_user_meta_data->>'customer_type' = 'Corporate' then 'Corporate' else 'Individual' end);
    end if;
  end if;
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.link_confirmed_user() from public, anon, authenticated;
revoke all on function public.log_activity() from public, anon, authenticated;
revoke all on function public.notify_test_drive() from public, anon, authenticated;

do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['vehicles', 'test_drives', 'inquiries_services', 'notifications'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

commit;

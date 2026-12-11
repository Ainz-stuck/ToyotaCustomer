-- Customer car inquiries and vehicle service/repair requests shared with Admin Dashboard.
-- Safe to run in Supabase SQL Editor on a fresh database or after 20261207_inquiries_services.sql.

begin;

create table if not exists public.inquiries_services (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  vehicle_name text not null,
  category text not null check (category in ('Car inquiry', 'Service & repair')),
  details text not null,
  email text,
  phone text,
  service_date date,
  status text not null default 'New'
    constraint inquiries_services_status_check
    check (status in ('New', 'In progress', 'Waiting parts', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now()
);

alter table public.inquiries_services
  add column if not exists customer_id uuid references public.customers(id) on delete set null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.inquiries_services'::regclass and conname = 'inquiries_services_status_check'
  ) then
    alter table public.inquiries_services
      add constraint inquiries_services_status_check
      check (status in ('New', 'In progress', 'Waiting parts', 'Completed', 'Cancelled'))
      not valid;
  end if;
end $$;

alter table public.inquiries_services
  validate constraint inquiries_services_status_check;

update public.inquiries_services i
   set customer_id = c.id
  from public.customers c
 where i.customer_id is null
   and i.email is not null
   and c.email is not null
   and lower(btrim(i.email)) = lower(btrim(c.email));

create index if not exists inquiries_services_created_at_idx
  on public.inquiries_services (created_at desc);

create index if not exists inquiries_services_status_created_idx
  on public.inquiries_services (status, created_at desc);

create index if not exists inquiries_services_customer_created_idx
  on public.inquiries_services (customer_id, created_at desc);

create index if not exists inquiries_services_email_lower_idx
  on public.inquiries_services (lower(btrim(email)))
  where email is not null;

alter table public.inquiries_services enable row level security;

do $$
declare
  staff_expr text;
begin
  if to_regprocedure('private.is_active_staff()') is not null then
    staff_expr := '(select private.is_active_staff())';
  elsif to_regprocedure('public.is_staff()') is not null then
    staff_expr := '(select public.is_staff())';
  else
    create schema if not exists private;
    execute $fn$
      create or replace function private.is_active_staff()
      returns boolean
      language sql
      stable
      security definer
      set search_path = ''
      as $body$
        select exists (
          select 1 from public.staff
          where user_id = (select auth.uid()) and status = 'Active'
        );
      $body$;
    $fn$;
    revoke all on schema private from public, anon;
    revoke all on function private.is_active_staff() from public, anon;
    grant usage on schema private to authenticated;
    grant execute on function private.is_active_staff() to authenticated;
    staff_expr := '(select private.is_active_staff())';
  end if;

  drop policy if exists staff_full_access on public.inquiries_services;
  drop policy if exists "staff full access" on public.inquiries_services;
  drop policy if exists "own inquiries services read" on public.inquiries_services;
  drop policy if exists "inquiries services read" on public.inquiries_services;
  drop policy if exists "staff insert inquiries services" on public.inquiries_services;
  drop policy if exists "staff update inquiries services" on public.inquiries_services;
  drop policy if exists "staff delete inquiries services" on public.inquiries_services;

  execute format(
    'create policy "inquiries services read" on public.inquiries_services for select to authenticated using (%s or customer_id = (select public.my_customer_id()))',
    staff_expr
  );
  execute format(
    'create policy "staff insert inquiries services" on public.inquiries_services for insert to authenticated with check (%s)',
    staff_expr
  );
  execute format(
    'create policy "staff update inquiries services" on public.inquiries_services for update to authenticated using (%s) with check (%s)',
    staff_expr,
    staff_expr
  );
  execute format(
    'create policy "staff delete inquiries services" on public.inquiries_services for delete to authenticated using (%s)',
    staff_expr
  );

  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'inquiries_services'
     ) then
    execute 'alter publication supabase_realtime add table public.inquiries_services';
  end if;
end $$;

drop function if exists public.submit_inquiry_service(uuid, text, text, text, text, text, text, date);
create or replace function public.submit_inquiry_service(
  p_customer_id uuid,
  p_customer_name text,
  p_vehicle_name text,
  p_category text,
  p_details text,
  p_email text default null,
  p_phone text default null,
  p_service_date date default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_recent integer;
  v_item jsonb;
begin
  if p_customer_id is null then
    raise exception 'Customer profile required' using errcode = '22023';
  end if;

  if p_category is null or p_category not in ('Car inquiry', 'Service & repair') then
    raise exception 'Category must be Car inquiry or Service & repair' using errcode = '22023';
  end if;

  if p_vehicle_name is null or char_length(btrim(p_vehicle_name)) not between 1 and 120 then
    raise exception 'Vehicle must be between 1 and 120 characters' using errcode = '22023';
  end if;

  if p_details is null or char_length(btrim(p_details)) not between 1 and 4000 then
    raise exception 'Details must be between 1 and 4000 characters' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('inq_srv:' || p_customer_id::text));

  select count(*)::integer
    into v_recent
    from public.inquiries_services
   where customer_id = p_customer_id
     and created_at >= statement_timestamp() - interval '15 minutes';

  if v_recent >= 5 then
    return jsonb_build_object('allowed', false, 'item', null);
  end if;

  insert into public.inquiries_services (
    customer_id,
    customer_name,
    vehicle_name,
    category,
    details,
    email,
    phone,
    service_date,
    status
  )
  values (
    p_customer_id,
    coalesce(nullif(btrim(p_customer_name), ''), nullif(btrim(p_email), ''), 'Customer'),
    btrim(p_vehicle_name),
    p_category,
    btrim(p_details),
    nullif(btrim(p_email), ''),
    nullif(btrim(p_phone), ''),
    p_service_date,
    'New'
  )
  returning jsonb_build_object(
    'id', id,
    'vehicle_name', vehicle_name,
    'category', category,
    'details', details,
    'service_date', service_date,
    'status', status,
    'created_at', created_at
  ) into v_item;

  return jsonb_build_object('allowed', true, 'item', v_item);
end
$$;

revoke all on table public.inquiries_services from anon;
grant select, insert, update, delete on table public.inquiries_services to authenticated;

drop function if exists public.create_customer_inquiry_service(text, text, text, date);
revoke all on function public.submit_inquiry_service(uuid, text, text, text, text, text, text, date) from public, anon, authenticated;
grant execute on function public.submit_inquiry_service(uuid, text, text, text, text, text, text, date) to service_role;

notify pgrst, 'reload schema';

commit;

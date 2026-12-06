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
  status text not null default 'New',
  created_at timestamptz not null default now()
);

alter table public.inquiries_services
  add column if not exists customer_id uuid references public.customers(id) on delete set null;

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

alter table public.inquiries_services enable row level security;

do $$
begin
  if to_regprocedure('private.is_active_staff()') is not null then
    drop policy if exists staff_full_access on public.inquiries_services;
    create policy staff_full_access
      on public.inquiries_services
      for all
      to authenticated
      using ((select private.is_active_staff()))
      with check ((select private.is_active_staff()));
  elsif to_regprocedure('public.is_staff()') is not null then
    drop policy if exists staff_full_access on public.inquiries_services;
    create policy staff_full_access
      on public.inquiries_services
      for all
      to authenticated
      using ((select public.is_staff()))
      with check ((select public.is_staff()));
  end if;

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

drop policy if exists "own inquiries services read" on public.inquiries_services;
create policy "own inquiries services read"
  on public.inquiries_services
  for select
  to authenticated
  using (customer_id = (select public.my_customer_id()));

create or replace function public.create_customer_inquiry_service(
  p_vehicle_name text,
  p_category text,
  p_details text,
  p_service_date date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_customer record;
  v_customer_name text;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select id, first_name, last_name, email, phone
    into v_customer
    from public.customers
   where user_id = v_uid
   limit 1;

  if v_customer.id is null then
    raise exception 'Customer profile not found';
  end if;

  if p_category is null or p_category not in ('Car inquiry', 'Service & repair') then
    raise exception 'Category must be Car inquiry or Service & repair';
  end if;

  if p_vehicle_name is null or char_length(btrim(p_vehicle_name)) not between 1 and 120 then
    raise exception 'Vehicle must be between 1 and 120 characters';
  end if;

  if p_details is null or char_length(btrim(p_details)) not between 1 and 4000 then
    raise exception 'Details must be between 1 and 4000 characters';
  end if;

  v_customer_name := coalesce(
    nullif(btrim(concat_ws(' ', v_customer.first_name, v_customer.last_name)), ''),
    nullif(btrim(v_customer.email), ''),
    'Customer'
  );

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
    v_customer.id,
    v_customer_name,
    btrim(p_vehicle_name),
    p_category,
    btrim(p_details),
    nullif(btrim(v_customer.email), ''),
    nullif(btrim(v_customer.phone), ''),
    p_service_date,
    'New'
  )
  returning id into v_id;

  return v_id;
end
$$;

revoke all on table public.inquiries_services from anon;
revoke insert, update, delete on table public.inquiries_services from authenticated;
grant select on table public.inquiries_services to authenticated;

revoke all on function public.create_customer_inquiry_service(text, text, text, date) from public, anon;
grant execute on function public.create_customer_inquiry_service(text, text, text, date) to authenticated;

notify pgrst, 'reload schema';

commit;

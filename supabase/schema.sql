-- =====================================================================
-- Toyota dealership: shared Supabase schema (admin app + customer site)
-- Run in Supabase > SQL Editor. NOT yet tested on a live project:
-- run it on a fresh/dev project first and read the notes at the bottom.
-- =====================================================================

-- ---------- updated_at helper ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- staff ----------
-- id is independent of auth so the admin can add a staff row (an "invite")
-- before the person has an account. user_id is linked when they confirm email.
create table public.staff (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references auth.users(id) on delete set null,
  full_name   text not null,
  email       text not null,
  role        text not null default 'Sales advisor',
  department  text,
  access_level text not null default 'staff' check (access_level in ('admin','staff')),
  status      text not null default 'Invited' check (status in ('Active','Invited','Suspended')),
  last_active timestamptz,
  created_at  timestamptz not null default now()
);
create unique index staff_email_lower_key on public.staff (lower(email));

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and status = 'Active');
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff
                 where user_id = (select auth.uid()) and status = 'Active' and access_level = 'admin');
$$;

-- ---------- customers ----------
create table public.customers (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid unique references auth.users(id) on delete set null,
  first_name    text not null,
  last_name     text not null default '',
  email         text,
  phone         text,
  customer_type text not null default 'Individual' check (customer_type in ('Individual','Corporate')),
  street        text,
  city          text,
  province      text,
  status        text not null default 'New'
                check (status in ('New','Active','Follow-up','Contacted','Qualified')),
  source        text not null default 'Website',
  interest      text,
  last_visit    date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index customers_email_key on public.customers (lower(email)) where email is not null;

create or replace function public.my_customer_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.customers where user_id = (select auth.uid());
$$;

-- customers may edit their own contact details, never their status/source/email/link
create or replace function public.protect_customer_columns() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    new.user_id := old.user_id;
    new.email   := old.email;
    new.status  := old.status;
    new.source  := old.source;
    new.interest := old.interest;
    new.last_visit := old.last_visit;
  end if;
  return new;
end $$;
create trigger customers_protect before update on public.customers
  for each row execute function public.protect_customer_columns();

-- ---------- vehicles / inventory ----------
create table public.vehicles (
  id          uuid primary key default gen_random_uuid(),
  stock_no    text unique,
  model       text not null,
  trim_level  text,
  year        int  not null,
  category    text not null default 'SUV'
              check (category in ('SUV','Sedan','Pickup','MPV','Hatchback','Van','Other')),
  seats       int,
  price       numeric(12,2) constraint vehicles_price_nonnegative check (price is null or price >= 0),
  catalog_source text constraint vehicles_catalog_source_check check (catalog_source in ('zigwheels','toyota')),
  spec_source text constraint vehicles_spec_source_check check (spec_source in ('zigwheels','toyota')),
  status      text not null default 'Available'
              check (status in ('Available','Reserved','In service','Sold')),
  summary     text,
  image_url   text,
  variant_details jsonb not null default '[]'::jsonb
              constraint vehicles_variant_details_array check (jsonb_typeof(variant_details) = 'array'),
  published   boolean not null default true,   -- show on the customer site
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index vehicles_public_lineup_idx
  on public.vehicles (model, year, price asc nulls last, id asc)
  where published and status in ('Available','Reserved');

create table public.units (                      -- admin "Inventory" page (stock per model)
  id         uuid primary key default gen_random_uuid(),
  model      text not null,
  year       int  not null,
  available  int  not null default 0 check (available >= 0),
  reserved   int  not null default 0 check (reserved  >= 0),
  status     text not null default 'In stock' check (status in ('In stock','Low stock','On order')),
  updated_at timestamptz not null default now()
);

-- What the public site may see. Runs with caller rights and the same row policy.
-- Public customers may see each displayed inventory record's price.
create view public.public_vehicles with (security_invoker = true) as
  select distinct on (v.model, v.year)
         v.id, v.model, v.trim_level, v.year, v.category, v.seats, v.summary, v.image_url,
         case when v.status = 'Available' then 'Available' else 'For Reservation' end as availability,
         -- every trim offered for this model/year (drives the test-drive variant choices)
         coalesce(
           (select array_agg(elem->>'name')
              from jsonb_array_elements(v.variant_details) as elem
             where coalesce(elem->>'name', '') <> ''),
           (select array_agg(distinct v2.trim_level order by v2.trim_level)
              from public.vehicles v2
             where v2.model = v.model and v2.year = v.year and v2.trim_level is not null
               and v2.published and v2.status in ('Available','Reserved'))
         ) as variants,
         v.price, v.catalog_source, v.spec_source,
         v.variant_details
  from public.vehicles v
  where v.published and v.status in ('Available','Reserved')
  order by v.model, v.year, (jsonb_array_length(v.variant_details) > 0) desc, v.price asc nulls last, v.id asc;

-- ---------- sales ----------
create table public.sales (
  id            uuid primary key default gen_random_uuid(),
  reference     text not null unique,
  customer_id   uuid references public.customers(id) on delete set null,
  vehicle_id    uuid references public.vehicles(id) on delete set null,
  customer_name text not null,
  vehicle_name  text not null,
  sale_date     date not null default current_date,
  status        text not null default 'Pending' check (status in ('Pending','Processing','Completed','Cancelled')),
  amount        numeric(12,2) not null default 0,
  created_at    timestamptz not null default now()
);
create index sales_customer_id_idx on public.sales (customer_id);
create index sales_vehicle_id_idx  on public.sales (vehicle_id);

-- ---------- test drives ----------
create table public.test_drives (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid references public.customers(id) on delete set null,
  vehicle_id     uuid references public.vehicles(id) on delete set null,
  customer_name  text not null,
  vehicle_name   text not null,
  variant        text,
  preferred_date date,
  preferred_time text,
  email          text,
  phone          text,
  advisor_name   text,
  status         text not null default 'Scheduled'
                 check (status in ('Scheduled','Confirmed','Completed','Reschedule','Cancelled')),
  consent        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index test_drives_customer_created_idx on public.test_drives (customer_id, created_at desc);
create index test_drives_vehicle_id_idx       on public.test_drives (vehicle_id);

-- ---------- private test-drive rate limits ----------
create table public.test_drive_rate_limits (
  identifier_type text not null check (identifier_type in ('email','ip')),
  identifier_hash text not null check (identifier_hash ~ '^[0-9a-f]{64}$'),
  window_start    timestamptz not null,
  request_count   integer not null check (request_count > 0),
  primary key (identifier_type, identifier_hash, window_start)
);
create index test_drive_rate_limits_window_start_idx on public.test_drive_rate_limits (window_start);
alter table public.test_drive_rate_limits enable row level security;

create or replace function public.consume_test_drive_rate_limit(p_email_hash text, p_ip_hash text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_window_start timestamptz := date_bin(
    interval '15 minutes',
    statement_timestamp(),
    timestamptz '2000-01-01 00:00:00+00'
  );
  v_email_count integer;
  v_ip_count integer;
begin
  if p_email_hash is null or p_email_hash !~ '^[0-9a-f]{64}$'
     or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid test-drive rate-limit identifier' using errcode = '22023';
  end if;

  -- shortcut: probabilistic inline cleanup (5% of requests) avoids row-lock contention under bursts; move to cron at high write volume
  if random() < 0.05 then
    delete from public.test_drive_rate_limits
    where window_start < v_window_start - interval '1 day';
  end if;

  insert into public.test_drive_rate_limits as limits
    (identifier_type, identifier_hash, window_start, request_count)
  values ('email', p_email_hash, v_window_start, 1)
  on conflict (identifier_type, identifier_hash, window_start)
  do update set request_count = least(limits.request_count + 1, 4)
  returning request_count into v_email_count;

  insert into public.test_drive_rate_limits as limits
    (identifier_type, identifier_hash, window_start, request_count)
  values ('ip', p_ip_hash, v_window_start, 1)
  on conflict (identifier_type, identifier_hash, window_start)
  do update set request_count = least(limits.request_count + 1, 11)
  returning request_count into v_ip_count;

  return v_email_count <= 3 and v_ip_count <= 10;
end
$$;

-- ---------- inquiries (customer <-> dealership conversations) ----------
create sequence public.inquiry_seq;
create table public.inquiries (
  id          uuid primary key default gen_random_uuid(),
  reference   text not null unique
              default ('INQ-' || extract(year from now())::int || '-' || replace(format('%5s', nextval('public.inquiry_seq')::text), ' ', '0')),
  customer_id uuid not null references public.customers(id) on delete cascade,
  vehicle_id  uuid references public.vehicles(id) on delete set null,
  subject     text constraint inquiries_subject_length_check
              check (subject is null or char_length(btrim(subject)) between 1 and 120),
  status      text not null default 'Pending' check (status in ('Pending','Responded','Closed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index inquiries_customer_created_idx on public.inquiries (customer_id, created_at desc);
create index inquiries_vehicle_id_idx       on public.inquiries (vehicle_id);
create table public.inquiry_messages (
  id         uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  sender     text not null check (sender in ('customer','staff')),
  sender_id  uuid default auth.uid(),
  body       text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index inquiry_messages_inquiry_created_idx on public.inquiry_messages (inquiry_id, created_at asc);

-- ---------- inquiries & services (shared queue with admin dashboard) ----------
create table public.inquiries_services (
  id            uuid primary key default gen_random_uuid(),
  customer_id   uuid references public.customers(id) on delete set null,
  customer_name text not null,
  vehicle_name  text not null,
  category      text not null check (category in ('Car inquiry', 'Service & repair')),
  details       text not null,
  email         text,
  phone         text,
  service_date  date,
  status        text not null default 'New',
  created_at    timestamptz not null default now()
);
create index inquiries_services_created_at_idx on public.inquiries_services (created_at desc);
create index inquiries_services_status_created_idx on public.inquiries_services (status, created_at desc);
create index inquiries_services_customer_created_idx on public.inquiries_services (customer_id, created_at desc);
create index inquiries_services_email_lower_idx on public.inquiries_services (lower(btrim(email))) where email is not null;

-- ---------- customer extras ----------
create table public.saved_vehicles (
  customer_id uuid not null references public.customers(id) on delete cascade,
  vehicle_id  uuid not null references public.vehicles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (customer_id, vehicle_id)
);
create index saved_vehicles_vehicle_id_idx on public.saved_vehicles (vehicle_id);
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  title       text not null,
  body        text,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);
create index notifications_customer_created_idx on public.notifications (customer_id, created_at desc);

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
create trigger notifications_protect before update on public.notifications
  for each row execute function public.protect_notification_columns();

-- ---------- activity log (written by triggers, never by the browser) ----------
create table public.activity_log (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid,
  actor_name text not null,
  action     text not null,
  area       text not null,
  status     text not null default 'Complete' check (status in ('Complete','Review needed')),
  created_at timestamptz not null default now()
);

create or replace function public.log_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare actor text;
begin
  select full_name into actor from public.staff where user_id = auth.uid();
  insert into public.activity_log (actor_id, actor_name, action, area)
  values (auth.uid(),
          coalesce(actor, case when auth.uid() is null then 'Customer website' else 'Customer' end),
          case tg_op when 'INSERT' then 'Added ' when 'UPDATE' then 'Updated ' else 'Deleted ' end || tg_argv[0],
          tg_argv[1]);
  return null;
end $$;

create trigger log_vehicles    after insert or update or delete on public.vehicles    for each row execute function public.log_activity('a vehicle','Vehicles');
create trigger log_units       after insert or update or delete on public.units       for each row execute function public.log_activity('inventory units','Inventory');
create trigger log_customers   after insert or update or delete on public.customers   for each row execute function public.log_activity('a customer','Customers');
create trigger log_sales       after insert or update or delete on public.sales       for each row execute function public.log_activity('a transaction','Sales');
create trigger log_test_drives after insert or update or delete on public.test_drives for each row execute function public.log_activity('a test drive','Test drives');
create trigger log_staff       after insert or update or delete on public.staff       for each row execute function public.log_activity('a team member','Staff');

-- ---------- updated_at triggers ----------
create trigger t_upd before update on public.customers  for each row execute function public.set_updated_at();
create trigger t_upd before update on public.vehicles   for each row execute function public.set_updated_at();
create trigger t_upd before update on public.units      for each row execute function public.set_updated_at();
create trigger t_upd before update on public.test_drives for each row execute function public.set_updated_at();
create trigger t_upd before update on public.inquiries  for each row execute function public.set_updated_at();

-- ---------- customer notifications ----------
create or replace function public.notify_test_drive() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.customer_id is null then return new; end if;
  if tg_op = 'INSERT' then
    insert into public.notifications (customer_id, title, body)
    values (new.customer_id, 'Test drive request received', 'We received your request for the Toyota ' || new.vehicle_name || '.');
  elsif new.status is distinct from old.status and new.status in ('Confirmed','Reschedule') then
    insert into public.notifications (customer_id, title, body)
    values (new.customer_id,
            case new.status when 'Confirmed' then 'Test drive appointment confirmed' else 'Please reschedule your test drive' end,
            'Update on your Toyota ' || new.vehicle_name || ' request.');
  end if;
  return new;
end $$;
create trigger td_notify after insert or update on public.test_drives
  for each row execute function public.notify_test_drive();

create or replace function public.on_staff_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  if new.sender <> 'staff' then
    update public.inquiries set status = 'Pending', updated_at = now() where id = new.inquiry_id;
    return new;
  end if;
  update public.inquiries set status = 'Responded', updated_at = now()
    where id = new.inquiry_id returning customer_id into cid;
  insert into public.notifications (customer_id, title, body)
    values (cid, 'New response to your inquiry', 'Review the latest update in your Toyota customer account.');
  return new;
end $$;
create trigger msg_after after insert on public.inquiry_messages
  for each row execute function public.on_staff_reply();

-- ---------- account linking (runs when auth users are created / confirm email) ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- customer signup: customer site passes first_name etc. in signUp options.data
  if new.raw_user_meta_data ? 'first_name'
     and not exists (select 1 from public.customers where lower(email) = lower(new.email)) then
    insert into public.customers (user_id, first_name, last_name, email, phone, customer_type)
    values (new.id,
            new.raw_user_meta_data->>'first_name',
            coalesce(new.raw_user_meta_data->>'last_name',''),
            new.email,
            new.raw_user_meta_data->>'phone',
            case when new.raw_user_meta_data->>'customer_type' = 'Corporate' then 'Corporate' else 'Individual' end);
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only LINK to existing staff / walk-in customer rows after the email is CONFIRMED,
-- otherwise anyone could sign up with a staff address and become staff.
create or replace function public.link_confirmed_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null then
    update public.staff     set user_id = new.id, status = 'Active'
      where lower(email) = lower(new.email) and user_id is null and status <> 'Suspended';
    update public.customers set user_id = new.id
      where lower(email) = lower(new.email) and user_id is null;
  end if;
  return new;
end $$;
create trigger on_auth_user_confirmed after insert or update of email_confirmed_at on auth.users
  for each row execute function public.link_confirmed_user();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.staff            enable row level security;
alter table public.customers        enable row level security;
alter table public.vehicles         enable row level security;
alter table public.units            enable row level security;
alter table public.sales            enable row level security;
alter table public.test_drives      enable row level security;
alter table public.inquiries        enable row level security;
alter table public.inquiry_messages enable row level security;
alter table public.inquiries_services enable row level security;
alter table public.saved_vehicles   enable row level security;
alter table public.notifications    enable row level security;
alter table public.activity_log     enable row level security;

create policy "public can view published vehicles" on public.vehicles for select to anon, authenticated
  using (published and status in ('Available','Reserved'));

-- staff: full access to dealership data
do $$
declare t text;
begin
  foreach t in array array['customers','vehicles','units','sales','test_drives','inquiries','inquiry_messages','inquiries_services','notifications'] loop
    execute format('create policy "staff full access" on public.%I for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()))', t);
  end loop;
end $$;

-- staff table: all staff can read; only admins can write (split writes to avoid duplicate permissive SELECT policies)
create policy "staff read"         on public.staff for select to authenticated using ((select public.is_staff()));
create policy "admin insert staff" on public.staff for insert to authenticated with check ((select public.is_admin()));
create policy "admin update staff" on public.staff for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin delete staff" on public.staff for delete to authenticated using ((select public.is_admin()));

-- activity log: staff read only (rows come from triggers)
create policy "staff read log" on public.activity_log for select to authenticated using ((select public.is_staff()));

-- customers: own profile
create policy "own profile read"   on public.customers for select to authenticated using (user_id = (select auth.uid()));
create policy "own profile update" on public.customers for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Test-drive requests are written only by the server after auth and rate-limit checks.
create policy "own test drives" on public.test_drives for select to authenticated
  using (customer_id = (select public.my_customer_id()));

-- inquiries + messages: own only
create policy "own inquiries read"   on public.inquiries for select to authenticated using (customer_id = (select public.my_customer_id()));
create policy "own messages read" on public.inquiry_messages for select to authenticated
  using (exists (select 1 from public.inquiries i where i.id = inquiry_id and i.customer_id = (select public.my_customer_id())));
create policy "own messages send" on public.inquiry_messages for insert to authenticated
  with check (sender = 'customer' and sender_id = (select auth.uid())
              and exists (select 1 from public.inquiries i where i.id = inquiry_id and i.customer_id = (select public.my_customer_id())));

create or replace function public.create_customer_inquiry(p_vehicle_id uuid, p_subject text, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := public.my_customer_id();
  v_inquiry_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  if v_customer_id is null then raise exception 'Customer profile not found'; end if;
  if p_subject is null or char_length(btrim(p_subject)) not between 1 and 120 then
    raise exception 'Subject must be between 1 and 120 characters';
  end if;
  if p_body is null or char_length(p_body) not between 1 and 4000 then
    raise exception 'Message must be between 1 and 4000 characters';
  end if;

  insert into public.inquiries (customer_id, vehicle_id, subject)
  values (v_customer_id, p_vehicle_id, btrim(p_subject))
  returning id into v_inquiry_id;

  insert into public.inquiry_messages (inquiry_id, sender, sender_id, body)
  values (v_inquiry_id, 'customer', (select auth.uid()), p_body);

  return v_inquiry_id;
end
$$;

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

  select count(*)::integer into v_recent
    from public.inquiries_services
   where customer_id = p_customer_id
     and created_at >= statement_timestamp() - interval '15 minutes';

  if v_recent >= 5 then
    return jsonb_build_object('allowed', false, 'item', null);
  end if;

  insert into public.inquiries_services (
    customer_id, customer_name, vehicle_name, category, details, email, phone, service_date, status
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

create policy "own inquiries services read" on public.inquiries_services for select to authenticated
  using (customer_id = (select public.my_customer_id()));

-- saved vehicles + notifications: own only
create policy "own saved" on public.saved_vehicles for all to authenticated
  using (customer_id = (select public.my_customer_id())) with check (customer_id = (select public.my_customer_id()));
create policy "own notifications read"   on public.notifications for select to authenticated using (customer_id = (select public.my_customer_id()));
create policy "own notifications update" on public.notifications for update to authenticated
  using (customer_id = (select public.my_customer_id())) with check (customer_id = (select public.my_customer_id()));

-- =====================================================================
-- Grants (RLS above does the real filtering)
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select on public.public_vehicles to anon, authenticated;
revoke all on table public.vehicles from anon, public;
grant select (id, model, trim_level, year, category, seats, summary, image_url, status,
              published, price, catalog_source, spec_source, variant_details) on public.vehicles to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert on public.test_drives from anon;
revoke all on public.activity_log from authenticated;
grant select on public.activity_log to authenticated;
revoke all on table public.test_drive_rate_limits from public, anon, authenticated;
grant all on table public.test_drive_rate_limits to service_role;
grant usage on sequence public.inquiry_seq to authenticated;
revoke all on function public.consume_test_drive_rate_limit(text, text) from public, anon, authenticated;
grant execute on function public.consume_test_drive_rate_limit(text, text) to service_role;
revoke all on function public.create_customer_inquiry(uuid, text, text) from public, anon, authenticated;
revoke all on table public.inquiries_services from anon;
grant select, insert, update, delete on table public.inquiries_services to authenticated;
revoke all on function public.submit_inquiry_service(uuid, text, text, text, text, text, text, date) from public, anon, authenticated;
grant execute on function public.submit_inquiry_service(uuid, text, text, text, text, text, text, date) to service_role;
revoke all on function public.is_staff() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.my_customer_id() from public, anon, authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.my_customer_id() to authenticated;
revoke all on function public.protect_notification_columns() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.link_confirmed_user() from public, anon, authenticated;
revoke all on function public.log_activity() from public, anon, authenticated;
revoke all on function public.notify_test_drive() from public, anon, authenticated;
revoke all on function public.on_staff_reply() from public, anon, authenticated;

-- =====================================================================
-- Realtime + vehicle photo storage
-- =====================================================================
alter publication supabase_realtime add table public.test_drives, public.inquiries,
  public.inquiry_messages, public.inquiries_services, public.notifications;

insert into storage.buckets (id, name, public) values ('vehicle-images', 'vehicle-images', true)
  on conflict (id) do nothing;
create policy "staff manage vehicle images" on storage.objects for all to authenticated
  using (bucket_id = 'vehicle-images' and (select public.is_staff()))
  with check (bucket_id = 'vehicle-images' and (select public.is_staff()));

-- =====================================================================
-- Seed: the 6 vehicles in the customer Figma (set real prices/stock numbers in the admin)
-- =====================================================================
insert into public.vehicles (model, year, category, seats, status, summary) values
  ('Fortuner',      2026, 'SUV',    7, 'Available', 'A spacious SUV designed for versatile journeys.'),
  ('Vios',          2026, 'Sedan',  5, 'Available', 'A practical sedan for comfortable everyday driving.'),
  ('Hilux',         2026, 'Pickup', 5, 'Available', 'Capability for demanding work and daily utility.'),
  ('Corolla Cross', 2026, 'SUV',    5, 'Reserved',  'Confident crossover comfort with hybrid efficiency.'),
  ('Innova',        2026, 'MPV',    7, 'Available', 'Flexible space for families and passengers.'),
  ('Raize',         2026, 'SUV',    5, 'Available', 'A compact SUV made for life in the city.');

-- =====================================================================
-- NOTES
-- 1. Auth > Providers > Email: keep "Confirm email" ENABLED (staff linking relies on it).
-- 2. First admin: create the user in Auth > Users (confirmed), then run:
--      insert into public.staff (full_name, email, role, access_level)
--      values ('Your Name', 'you@example.com', 'Owner', 'admin');
--    Re-save the user (or confirm the email again) so the link trigger fires,
--    or set staff.user_id / status = 'Active' by hand once.
-- 3. Test-drive requests go through the Next.js server route, which verifies the
--    customer session and rate limits before writing with the server-only service role key.
-- 4. For an existing project, run supabase/hardening.sql before deploying code.
-- 5. Never expose the service_role key to the browser.
-- =====================================================================

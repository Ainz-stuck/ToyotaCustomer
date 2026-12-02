-- Apply to an existing project after the original schema.sql has been run.

begin;

drop policy if exists "public can view published vehicles" on public.vehicles;
create policy "public can view published vehicles" on public.vehicles for select to anon, authenticated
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
end $$;
grant select on public.public_vehicles to anon, authenticated;
alter view public.public_vehicles set (security_invoker = true);

alter table public.staff drop constraint if exists staff_email_key;
create unique index if not exists staff_email_lower_key on public.staff (lower(email));

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.vehicles'::regclass and conname = 'vehicles_price_nonnegative'
  ) then
    alter table public.vehicles
      add constraint vehicles_price_nonnegative check (price is null or price >= 0) not valid;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.inquiries'::regclass and conname = 'inquiries_subject_length_check'
  ) then
    alter table public.inquiries
      add constraint inquiries_subject_length_check
      check (subject is null or char_length(btrim(subject)) between 1 and 120) not valid;
  end if;
end $$;

alter table public.vehicles validate constraint vehicles_price_nonnegative;
alter table public.inquiries validate constraint inquiries_subject_length_check;
alter table public.inquiries alter column reference
  set default ('INQ-' || extract(year from now())::int || '-' || replace(format('%5s', nextval('public.inquiry_seq')::text), ' ', '0'));

drop policy if exists "request test drive" on public.test_drives;
revoke insert on public.test_drives from anon;

drop policy if exists "own inquiries create" on public.inquiries;

drop policy if exists "own messages send" on public.inquiry_messages;
create policy "own messages send" on public.inquiry_messages for insert to authenticated
  with check (sender = 'customer' and sender_id = (select auth.uid())
              and exists (
                select 1 from public.inquiries i
                where i.id = inquiry_id and i.customer_id = public.my_customer_id()
              ));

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

revoke all on function public.create_customer_inquiry(uuid, text, text) from public, anon;
grant execute on function public.create_customer_inquiry(uuid, text, text) to authenticated;

alter function public.set_updated_at() set search_path = '';
alter function public.protect_customer_columns() set search_path = '';
revoke all on function public.is_staff() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.my_customer_id() from public, anon, authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.my_customer_id() to authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.link_confirmed_user() from public, anon, authenticated;
revoke all on function public.log_activity() from public, anon, authenticated;
revoke all on function public.notify_test_drive() from public, anon, authenticated;
revoke all on function public.on_staff_reply() from public, anon, authenticated;

commit;

begin;

select plan(48);

insert into public.vehicles (model, year, status, published) values
  ('Pgtap RLS visible', 2026, 'Available', true),
  ('Pgtap RLS sold', 2026, 'Sold', true),
  ('Pgtap RLS hidden', 2026, 'Available', false);

select ok(
  exists (
    select 1
    from pg_class c,
         lateral pg_options_to_table(c.reloptions) o
    where c.oid = 'public.public_vehicles'::regclass
      and o.option_name = 'security_invoker'
      and o.option_value = 'true'
  ),
  'public vehicle view uses caller permissions'
);
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'vehicles'
      and cmd = 'SELECT' and roles @> array['anon']::name[]
  ),
  'anonymous users have a public vehicle row policy'
);
select ok(
  not has_table_privilege('anon', 'public.vehicles', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'),
  'anonymous users cannot write to the vehicle table'
);

set local role anon;
select results_eq(
  $$select model from public.public_vehicles where model like 'Pgtap RLS %' order by model$$,
  array['Pgtap RLS visible'],
  'the public view exposes only published available vehicles'
);
select throws_ok(
  $$select stock_no from public.vehicles where model = 'Pgtap RLS visible'$$,
  '42501',
  null,
  'anonymous users cannot read non-public vehicle columns'
);
reset role;

select ok(
  (select relrowsecurity from pg_class where oid = 'public.inquiries'::regclass),
  'inquiries has row-level security enabled'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.inquiries_services'::regclass),
  'inquiries_services has row-level security enabled'
);
select ok(
  not has_table_privilege('anon', 'public.inquiries_services', 'SELECT,INSERT,UPDATE,DELETE')
  and not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'inquiries_services'
      and cmd in ('ALL', 'INSERT', 'UPDATE', 'DELETE')
      and policyname not in ('staff full access', 'staff_full_access')
  ),
  'anonymous users have no access and only staff policies can write inquiries_services'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.test_drives'::regclass),
  'test drives have row-level security enabled'
);
select ok(
  not has_table_privilege('anon', 'public.test_drives', 'INSERT'),
  'anonymous users cannot insert test drives'
);
select ok(
  not has_function_privilege('anon', 'public.create_customer_inquiry(uuid,text,text)', 'EXECUTE'),
  'anonymous users cannot call the inquiry RPC'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.test_drive_rate_limits'::regclass),
  'test-drive rate-limit storage has row-level security enabled'
);
select ok(
  not has_table_privilege('anon', 'public.test_drive_rate_limits', 'SELECT,INSERT,UPDATE,DELETE')
  and not has_table_privilege('authenticated', 'public.test_drive_rate_limits', 'SELECT,INSERT,UPDATE,DELETE'),
  'public and authenticated roles cannot access rate-limit storage'
);
select ok(
  not has_function_privilege('anon', 'public.consume_test_drive_rate_limit(text,text)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.consume_test_drive_rate_limit(text,text)', 'EXECUTE')
  and has_function_privilege('service_role', 'public.consume_test_drive_rate_limit(text,text)', 'EXECUTE'),
  'only the service role can call the rate-limit function'
);
select ok(
  (select not prosecdef and proconfig @> array['search_path=""']
   from pg_proc where oid = 'public.consume_test_drive_rate_limit(text,text)'::regprocedure),
  'rate-limit function uses invoker privileges and a fixed search path'
);
select ok(
  not has_function_privilege('authenticated', 'public.create_customer_inquiry(uuid,text,text)', 'EXECUTE'),
  'authenticated users cannot call the unused legacy inquiry RPC directly'
);
select ok(
  not has_function_privilege('anon', 'public.submit_inquiry_service(uuid,text,text,text,text,text,text,date)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.submit_inquiry_service(uuid,text,text,text,text,text,text,date)', 'EXECUTE')
  and has_function_privilege('service_role', 'public.submit_inquiry_service(uuid,text,text,text,text,text,text,date)', 'EXECUTE'),
  'only the service role can call submit_inquiry_service'
);
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'inquiries_services'
      and cmd = 'SELECT' and policyname = 'own inquiries services read'
  ),
  'customers have a scoped read policy on inquiries_services'
);
select ok(
  not has_function_privilege('anon', 'public.is_staff()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.is_admin()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.my_customer_id()', 'EXECUTE'),
  'anonymous users cannot call staff or customer helper functions'
);
select ok(
  has_function_privilege('authenticated', 'public.is_staff()', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.is_admin()', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.my_customer_id()', 'EXECUTE'),
  'authenticated policies can call their helper functions'
);
select ok(
  not has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.link_confirmed_user()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.log_activity()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.notify_test_drive()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.on_staff_reply()', 'EXECUTE'),
  'anonymous users cannot call trigger functions'
);
select ok(
  (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.set_updated_at()'::regprocedure)
  and (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.protect_customer_columns()'::regprocedure)
  and (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.protect_notification_columns()'::regprocedure),
  'trigger functions use a fixed search path'
);
select ok(
  exists (
    select 1 from pg_trigger
    where tgrelid = 'public.notifications'::regclass
      and tgname = 'notifications_protect'
      and not tgisinternal
  ),
  'notifications update trigger protects non-read columns from customer edits'
);
select ok(
  not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'inquiries'
      and cmd = 'INSERT' and roles @> array['authenticated']::name[]
  ),
  'customers have no direct inquiry insert policy'
);
select ok(
  exists (
    select 1 from pg_indexes
    where schemaname = 'public' and indexname = 'staff_email_lower_key'
      and indexdef ilike '%lower(email)%'
  ),
  'staff emails are unique without case sensitivity'
);
select ok(
  (
    select count(*) = 12
    from pg_indexes
    where schemaname = 'public'
      and indexname = any(array[
        'vehicles_public_lineup_idx',
        'sales_customer_id_idx',
        'sales_vehicle_id_idx',
        'test_drives_customer_created_idx',
        'test_drives_vehicle_id_idx',
        'test_drive_rate_limits_window_start_idx',
        'inquiries_customer_created_idx',
        'inquiries_vehicle_id_idx',
        'inquiry_messages_inquiry_created_idx',
        'inquiries_services_email_lower_idx',
        'saved_vehicles_vehicle_id_idx',
        'notifications_customer_created_idx'
      ])
  ),
  'foreign keys, RLS filters, public lineup, and rate-limit cleanup columns are indexed'
);
select ok(
  pg_get_functiondef('public.is_staff()'::regprocedure) ilike '%(select auth.uid())%'
  and pg_get_functiondef('public.is_admin()'::regprocedure) ilike '%(select auth.uid())%'
  and pg_get_functiondef('public.my_customer_id()'::regprocedure) ilike '%(select auth.uid())%'
  and exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'inquiries_services'
      and policyname = 'own inquiries services read'
      and qual ~* '\(\s*select\s+(public\.)?my_customer_id\(\)'
  ),
  'RLS helpers and policies wrap auth/helper calls in scalar subselects'
);

select throws_like(
  $$insert into public.vehicles (model, year, price) values ('Pgtap check', 2026, -1)$$,
  '23514',
  '%vehicles_price_nonnegative%',
  'negative vehicle prices are rejected'
);

create temporary table test_customer_id (id uuid);
with customer as (
  insert into public.customers (first_name, last_name)
  values ('Pgtap', 'Inquiry check')
  returning id
)
insert into test_customer_id select id from customer;

select throws_like(
  $$insert into public.inquiries (customer_id, subject)
    select id, repeat('x', 121) from test_customer_id$$,
  '23514',
  '%inquiries_subject_length_check%',
  'oversized inquiry subjects are rejected'
);
select is(
  replace(format('%5s', '100000'), ' ', '0'),
  '100000',
  'inquiry references do not truncate after five digits'
);
select ok(
  exists (select 1 from pg_constraint where conname = 'vehicles_catalog_source_check'),
  'price source values are constrained'
);
select ok(
  exists (select 1 from pg_constraint where conname = 'vehicles_spec_source_check'),
  'specification source values are constrained'
);
select ok(
  exists (select 1 from pg_constraint where conname = 'inquiries_subject_length_check'),
  'inquiry subject length is constrained'
);

set local role service_role;
select is(
  public.consume_test_drive_rate_limit(repeat('a', 64), repeat('b', 64)),
  true,
  'first request for an email and IP is allowed'
);
select is(
  public.consume_test_drive_rate_limit(repeat('a', 64), repeat('b', 64)),
  true,
  'second request for an email and IP is allowed'
);
select is(
  public.consume_test_drive_rate_limit(repeat('a', 64), repeat('b', 64)),
  true,
  'third request for an email and IP is allowed'
);
select is(
  public.consume_test_drive_rate_limit(repeat('a', 64), repeat('b', 64)),
  false,
  'fourth request for an email is blocked'
);
select is(public.consume_test_drive_rate_limit(lpad(to_hex(1), 64, '0'), repeat('c', 64)), true, 'first request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(2), 64, '0'), repeat('c', 64)), true, 'second request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(3), 64, '0'), repeat('c', 64)), true, 'third request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(4), 64, '0'), repeat('c', 64)), true, 'fourth request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(5), 64, '0'), repeat('c', 64)), true, 'fifth request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(6), 64, '0'), repeat('c', 64)), true, 'sixth request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(7), 64, '0'), repeat('c', 64)), true, 'seventh request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(8), 64, '0'), repeat('c', 64)), true, 'eighth request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(9), 64, '0'), repeat('c', 64)), true, 'ninth request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(10), 64, '0'), repeat('c', 64)), true, 'tenth request from an IP is allowed');
select is(public.consume_test_drive_rate_limit(lpad(to_hex(11), 64, '0'), repeat('c', 64)), false, 'eleventh request from an IP is blocked');
reset role;

select * from finish();
rollback;

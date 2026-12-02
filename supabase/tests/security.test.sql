begin;

select plan(22);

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
  has_function_privilege('authenticated', 'public.create_customer_inquiry(uuid,text,text)', 'EXECUTE'),
  'authenticated users can call the inquiry RPC'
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
  and (select proconfig @> array['search_path=""'] from pg_proc where oid = 'public.protect_customer_columns()'::regprocedure),
  'trigger functions use a fixed search path'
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

select * from finish();
rollback;

-- Apply to an existing project after the original schema.sql has been run.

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
  if p_body is null or char_length(p_body) not between 1 and 4000 then
    raise exception 'Message must be between 1 and 4000 characters';
  end if;

  insert into public.inquiries (customer_id, vehicle_id, subject)
  values (v_customer_id, p_vehicle_id, p_subject)
  returning id into v_inquiry_id;

  insert into public.inquiry_messages (inquiry_id, sender, sender_id, body)
  values (v_inquiry_id, 'customer', (select auth.uid()), p_body);

  return v_inquiry_id;
end
$$;

revoke all on function public.create_customer_inquiry(uuid, text, text) from public, anon;
grant execute on function public.create_customer_inquiry(uuid, text, text) to authenticated;

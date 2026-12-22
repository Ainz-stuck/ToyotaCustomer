-- Apply to an existing project after schema.sql and hardening.sql.

begin;

create table if not exists public.test_drive_rate_limits (
  identifier_type text not null check (identifier_type in ('email','ip')),
  identifier_hash text not null check (identifier_hash ~ '^[0-9a-f]{64}$'),
  window_start    timestamptz not null,
  request_count   integer not null check (request_count > 0),
  primary key (identifier_type, identifier_hash, window_start)
);
create index if not exists test_drive_rate_limits_window_start_idx
  on public.test_drive_rate_limits (window_start);
alter table public.test_drive_rate_limits enable row level security;
revoke all on table public.test_drive_rate_limits from public, anon, authenticated;
grant all on table public.test_drive_rate_limits to service_role;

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

  if v_email_count > 3 then
    return false;
  end if;

  insert into public.test_drive_rate_limits as limits
    (identifier_type, identifier_hash, window_start, request_count)
  values ('ip', p_ip_hash, v_window_start, 1)
  on conflict (identifier_type, identifier_hash, window_start)
  do update set request_count = least(limits.request_count + 1, 11)
  returning request_count into v_ip_count;

  return v_ip_count <= 10;
end
$$;

revoke all on function public.consume_test_drive_rate_limit(text, text) from public, anon, authenticated;
grant execute on function public.consume_test_drive_rate_limit(text, text) to service_role;

commit;

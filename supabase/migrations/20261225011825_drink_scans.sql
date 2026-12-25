-- Camera scanner. What the AI saw is kept apart from what the user confirmed, so
-- recognition can be measured and never changes a drink by itself. Photos are not stored.
create table public.drink_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'read', 'no_drink', 'failed')),
  model text not null,
  -- The AI's answer: brand, name, flavour, size and the catalogue products it matched
  result jsonb check (pg_column_size(result) <= 4000),
  -- The catalogue or custom product the user logged. Null when nothing was logged.
  confirmed_product_id text check (char_length(confirmed_product_id) between 1 and 80)
);
create index drink_scans_user_idx on public.drink_scans (user_id, created_at);
alter table public.drink_scans enable row level security;
revoke all on public.drink_scans from anon, authenticated;
grant select, delete, update (confirmed_product_id) on public.drink_scans to authenticated;
grant select, insert, update on public.drink_scans to service_role;

create policy "Read own scans" on public.drink_scans for select to authenticated using ((select auth.uid()) = user_id);
create policy "Confirm own scans" on public.drink_scans for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own scans" on public.drink_scans for delete to authenticated using ((select auth.uid()) = user_id);

-- Every scan costs money. Counted apart from drink_scans, so that deleting scans or an
-- account doesn't give new ones. Earlier days are removed as soon as a new day starts.
create table private.scan_usage (
  day date not null,
  user_id uuid not null,
  scans integer not null default 0,
  primary key (day, user_id)
);

-- Reserves one scan. Returns its id, or which limit was reached.
create function public.start_scan(p_user_id uuid, p_model text, p_user_limit integer, p_total_limit integer)
returns table (scan_id uuid, blocked text)
language plpgsql security definer set search_path = '' as $$
declare
  today constant date := (now() at time zone 'utc')::date;
begin
  -- One at a time, so parallel requests can't slip past a limit.
  perform pg_advisory_xact_lock(hashtextextended('scan_usage', 0));
  delete from private.scan_usage where day < today;
  if coalesce((select scans from private.scan_usage where day = today and user_id = p_user_id), 0) >= p_user_limit then
    return query select null::uuid, 'user'::text;
    return;
  end if;
  if coalesce((select sum(scans) from private.scan_usage where day = today), 0) >= p_total_limit then
    return query select null::uuid, 'total'::text;
    return;
  end if;
  insert into private.scan_usage as u (day, user_id, scans) values (today, p_user_id, 1)
  on conflict (day, user_id) do update set scans = u.scans + 1;
  return query
    insert into public.drink_scans (user_id, model) values (p_user_id, p_model) returning id, null::text;
end $$;
comment on function public.start_scan is 'Only for the scan-drink Edge Function.';
revoke execute on function public.start_scan(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.start_scan(uuid, text, integer, integer) to service_role;

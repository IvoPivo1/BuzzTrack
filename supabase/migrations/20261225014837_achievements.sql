-- Achievements for the collection. Like the collection itself they are worked out from the
-- drink log, so they can't be faked and they follow every correction. The app works them out
-- the same way, in src/domain/achievements.ts. Change both together.
create function private.earned_achievements(uid uuid) returns table (achievement_id text, unlocked_at timestamptz)
language sql stable set search_path = '' as $$
  with found as (
    -- One row per product, under the brand of its latest entry.
    select min(consumed_at) as at,
      (array_agg(product ->> 'brand' order by local_date desc, local_time desc, consumed_at desc))[1] as brand
    from public.drink_entries
    where user_id = uid and deleted_at is null
    group by coalesce(product_id, custom_product_id, concat(product ->> 'brand', '|', product ->> 'name'))
  ), steps as (
    select 'products' as counts, row_number() over (order by at) as n, at from found
    union all
    select 'monster', row_number() over (order by at), at from found where brand = 'Monster Energy'
    union all
    select 'brands', row_number() over (order by min(at)), min(at) from found group by brand
  )
  select a.id, steps.at
  from (values
    ('first-discovery', 'products', 1),
    ('brand-explorer', 'brands', 5),
    ('monster-collector', 'monster', 10),
    ('variety-hunter', 'products', 25),
    ('energy-expert', 'products', 50),
    ('collector', 'products', 100)
  ) as a (id, counts, goal)
  join steps on steps.counts = a.counts and steps.n = a.goal;
$$;

create function private.refresh_achievements(uid uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.user_achievements
  where user_id = uid and achievement_id not in (select achievement_id from private.earned_achievements(uid));
  insert into public.user_achievements as mine (user_id, achievement_id, unlocked_at)
  select uid, achievement_id, unlocked_at from private.earned_achievements(uid)
  -- While an account is being deleted its drinks can outlive the user for a moment.
  where exists (select 1 from public.users where id = uid)
  on conflict (user_id, achievement_id) do update set unlocked_at = excluded.unlocked_at
  where mine.unlocked_at is distinct from excluded.unlocked_at;
$$;

-- As before, plus the last line. The triggers on drink_entries call this after every change.
create or replace function private.recount_collection(uid uuid, pids text[], cids text[]) returns void
language sql security definer set search_path = '' as $$
  delete from public.user_product_collection
  where user_id = uid and (product_id = any (pids) or custom_product_id = any (cids));
  insert into public.user_product_collection
    (user_id, product_id, custom_product_id, first_discovered_date, last_consumed_date, total_count)
  select user_id, product_id, custom_product_id, min(local_date), max(local_date), count(*)
  from public.drink_entries
  where user_id = uid and deleted_at is null and (product_id = any (pids) or custom_product_id = any (cids))
  group by user_id, product_id, custom_product_id;
  select private.refresh_achievements(uid);
$$;

revoke execute on function private.earned_achievements(uuid), private.refresh_achievements(uuid) from public, anon, authenticated;
comment on table public.user_achievements is 'Kept up to date from drink_entries by a trigger. Read only for the app.';

-- Everyone who already has drinks gets what they earned.
select private.refresh_achievements(id) from public.users;

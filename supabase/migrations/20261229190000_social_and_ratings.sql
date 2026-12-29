-- Version 1.1: an owner badge, the favourite drink, a bedtime, star ratings, what friends drink today with
-- reactions, and tips about missing drinks. Everything is added next to what is there, so version 1.0 of the
-- app keeps working. Nothing is shared with friends until someone switches it on.

------------------------------------------------------------------ profile

-- Only set by hand, see "Owner badge" in the README. The app has no right to write it, so nobody can give it to themselves.
alter table public.users add column badge text check (badge in ('owner'));

alter table public.user_preferences
  -- null lets the app show the drink that was logged most. Only a drink someone picked is shown to friends.
  add column favourite_product_id text check (char_length(favourite_product_id) between 1 and 80),
  -- null turns the sleep warning off.
  add column bedtime text default '23:00' check (bedtime ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  add column share_today boolean not null default false,
  add column share_ratings boolean not null default false;
grant update (favourite_product_id, bedtime, share_today, share_ratings) on public.user_preferences to authenticated;

------------------------------------------------------------------ ratings

-- Synced like the drinks. A rating that was taken back keeps its row, without stars.
create table public.product_ratings (
  user_id uuid not null references public.users (id) on delete cascade,
  -- Also the user's own drinks, so there is no link to the catalogue.
  product_id text not null check (char_length(product_id) between 1 and 80),
  stars smallint check (stars between 1 and 5),
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null default 0,
  primary key (user_id, product_id),
  check ((deleted_at is null) = (stars is not null))
);
create index product_ratings_rev_idx on public.product_ratings (user_id, rev);
create trigger a_newest before insert or update on public.product_ratings for each row execute function private.newest_edit_wins();
create trigger b_number before insert or update on public.product_ratings for each row execute function private.number_change();

alter table public.product_ratings enable row level security;
revoke all on public.product_ratings from anon, authenticated;
grant select, insert, update on public.product_ratings to authenticated;
create policy "Read own ratings" on public.product_ratings for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own ratings" on public.product_ratings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own ratings" on public.product_ratings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

------------------------------------------------------------------ friends

create function private.are_friends(a uuid, b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from private.friendships f where f.accepted_at is not null
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a)));
$$;

-- As before, with the badge and the favourite someone picked. The badge also shows on a request, so nobody
-- can pass for the owner by using the same name.
drop function public.list_friends();
create function public.list_friends()
returns table (user_id uuid, state text, display_name text, avatar text, found integer, badge text, favourite_product_id text)
language sql stable security definer set search_path = '' as $$
  select u.id, f.state, private.shown_name(u.display_name),
    case when f.state = 'friend' then u.avatar end,
    case when f.state = 'friend' then (
      select count(*)::integer from public.user_product_collection c
      join public.products p on p.id = c.product_id and p.active
      where c.user_id = u.id) end,
    u.badge,
    case when f.state = 'friend' then (
      select p.id from public.user_preferences s join public.products p on p.id = s.favourite_product_id
      where s.user_id = u.id) end
  from (
    select case when requester_id = auth.uid() then addressee_id else requester_id end as other_id,
      case when accepted_at is not null then 'friend' when requester_id = auth.uid() then 'outgoing' else 'incoming' end as state
    from private.friendships where auth.uid() in (requester_id, addressee_id)
  ) f join public.users u on u.id = f.other_id;
$$;

-- One reaction per person and drink.
create table private.reactions (
  owner_id uuid not null,
  entry_id text not null,
  user_id uuid not null references public.users (id) on delete cascade,
  emoji text not null check (emoji in ('yum', 'love', 'laugh', 'wow', 'eyes', 'sleepy')),
  created_at timestamptz not null default now(),
  primary key (owner_id, entry_id, user_id),
  foreign key (owner_id, entry_id) references public.drink_entries (user_id, id) on delete cascade
);
create index reactions_user_idx on private.reactions (user_id);
create index reactions_created_idx on private.reactions (created_at);
revoke all on private.reactions from public, anon, authenticated;

-- The drinks that may be seen by friends: from the catalogue, logged for the last day, by someone who shares them.
create function private.shared_drinks(p_owner uuid)
returns table (entry_id text, product_id text, local_date date, consumed_at timestamptz)
language sql stable set search_path = '' as $$
  select e.id, e.product_id, e.local_date, e.consumed_at
  from public.drink_entries e join public.user_preferences s on s.user_id = e.user_id and s.share_today
  where e.user_id = p_owner and e.deleted_at is null and e.product_id is not null
    and e.consumed_at > now() - interval '24 hours';
$$;

-- What friends had today, and the caller's own shared drinks with the reactions to them. Not the time, caffeine,
-- price, note or a drink someone added themselves. `p_day` is today where the caller is.
-- Reactions say who they are from only on the caller's own drinks.
create function public.friends_today(p_day date)
returns table (user_id uuid, entry_id text, product_id text, reactions jsonb)
language sql stable security definer set search_path = '' as $$
  select people.id, d.entry_id, d.product_id, coalesce((
      select jsonb_agg(jsonb_build_object(
        'emoji', r.emoji, 'by', case when auth.uid() in (people.id, r.user_id) then r.user_id end) order by r.created_at)
      from private.reactions r
      where r.owner_id = people.id and r.entry_id = d.entry_id and private.are_friends(people.id, r.user_id)
    ), '[]')
  from (
    select auth.uid() as id
    union all
    select case when requester_id = auth.uid() then addressee_id else requester_id end
    from private.friendships where accepted_at is not null and auth.uid() in (requester_id, addressee_id)
  ) people cross join lateral private.shared_drinks(people.id) d
  where d.local_date = p_day
  order by d.consumed_at desc
  limit 300;
$$;

-- Sets, changes or takes back the caller's reaction. Returns false when the drink is no longer shared with them.
create function public.react_to_drink(p_user_id uuid, p_entry_id text, p_emoji text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  -- Reactions belong to today's drinks, so old ones go.
  delete from private.reactions where created_at < now() - interval '2 days';
  if not private.are_friends(auth.uid(), p_user_id)
    or not exists (select 1 from private.shared_drinks(p_user_id) d where d.entry_id = p_entry_id) then
    return false;
  end if;
  if p_emoji is null then
    delete from private.reactions where owner_id = p_user_id and entry_id = p_entry_id and user_id = auth.uid();
  else
    insert into private.reactions (owner_id, entry_id, user_id, emoji) values (p_user_id, p_entry_id, auth.uid(), p_emoji)
    on conflict (owner_id, entry_id, user_id) do update set emoji = excluded.emoji, created_at = now();
  end if;
  return true;
end $$;

-- The stars friends gave a drink from the catalogue, from those who share them.
create function public.friend_ratings(p_product_id text) returns table (user_id uuid, display_name text, stars smallint)
language sql stable security definer set search_path = '' as $$
  select u.id, private.shown_name(u.display_name), r.stars
  from private.friendships f
  join public.users u on u.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  join public.user_preferences s on s.user_id = u.id and s.share_ratings
  join public.product_ratings r on r.user_id = u.id and r.product_id = p_product_id and r.deleted_at is null
  where f.accepted_at is not null and auth.uid() in (f.requester_id, f.addressee_id)
    and exists (select 1 from public.products where id = p_product_id);
$$;

------------------------------------------------------------ missing drinks

-- Read by the developer in the Supabase dashboard, see "Missing drinks" in the README.
create table private.missing_drinks (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  brand text not null check (char_length(brand) between 1 and 40),
  name text not null check (char_length(name) between 1 and 50),
  details text not null default '' check (char_length(details) <= 200),
  created_at timestamptz not null default now()
);
create index missing_drinks_user_idx on private.missing_drinks (user_id, created_at);
revoke all on private.missing_drinks from public, anon, authenticated;

-- Returns: sent, or limit after ten in a day.
create function public.suggest_drink(p_brand text, p_name text, p_details text default '') returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(concat('missing', auth.uid()), 0));
  if (select count(*) from private.missing_drinks where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then
    return 'limit';
  end if;
  insert into private.missing_drinks (user_id, brand, name, details) values (auth.uid(), trim(p_brand), trim(p_name), trim(p_details));
  return 'sent';
end $$;

------------------------------------------------------------------ access

revoke execute on function private.are_friends(uuid, uuid), private.shared_drinks(uuid) from public, anon, authenticated;
revoke execute on function public.list_friends(), public.friends_today(date), public.react_to_drink(uuid, text, text),
  public.friend_ratings(text), public.suggest_drink(text, text, text) from public, anon, authenticated;
grant execute on function public.list_friends(), public.friends_today(date), public.react_to_drink(uuid, text, text),
  public.friend_ratings(text), public.suggest_drink(text, text, text) to authenticated;

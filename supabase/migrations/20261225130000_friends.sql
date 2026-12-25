-- Friends. Both tables live in the private schema, so the app reaches them only through the
-- functions below. What people see of each other is decided in list_friends (name, picture and
-- how many cans they found) and friend_collection (which cans).

-- Whoever has someone's code can send them a request. Kept apart from the user id so it can be replaced.
create table private.friend_codes (
  user_id uuid primary key references public.users (id) on delete cascade,
  code text not null unique
);

create table private.friendships (
  requester_id uuid not null references public.users (id) on delete cascade,
  addressee_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- null while the request waits for an answer
  accepted_at timestamptz,
  primary key (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
-- One row per pair, whoever asked.
create unique index friendships_pair_idx on private.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on private.friendships (addressee_id);
revoke all on private.friend_codes, private.friendships from public, anon, authenticated;

-- 8 characters out of 32 without 0, 1, I and O: about a million million codes, too many to guess.
create function public.new_friend_code() returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  random bytea;
  made text;
begin
  loop
    random := uuid_send(gen_random_uuid());
    -- Bytes 6 and 8 of a uuid are partly fixed, so they are skipped.
    select string_agg(substr(alphabet, 1 + get_byte(random, i) % 32, 1), '') into made
    from unnest(array[0, 1, 2, 3, 4, 5, 9, 10]) as i;
    begin
      insert into private.friend_codes as mine (user_id, code) values (auth.uid(), made)
      on conflict (user_id) do update set code = excluded.code;
      return made;
    exception when unique_violation then
      -- Someone else has this code. Try another.
    end;
  end loop;
end $$;
comment on function public.new_friend_code is 'Replaces the code of the signed-in user. The old one stops working.';

create function public.my_friend_code() returns text
language sql security definer set search_path = '' as $$
  select coalesce((select code from private.friend_codes where user_id = auth.uid()), public.new_friend_code());
$$;

-- Sends a request, or accepts the one that person already sent.
-- Returns: requested, waiting, accepted, already, self, unknown or full.
create function public.add_friend(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me constant uuid := auth.uid();
  other uuid;
  found_row private.friendships;
begin
  select user_id into other from private.friend_codes where code = p_code;
  if other is null then return 'unknown'; end if;
  if other = me then return 'self'; end if;
  -- One at a time per pair, so two people adding each other at once become friends.
  perform pg_advisory_xact_lock(hashtextextended(concat('friends', least(me, other), greatest(me, other)), 0));
  select * into found_row from private.friendships
  where (requester_id = me and addressee_id = other) or (requester_id = other and addressee_id = me);
  if found_row.accepted_at is not null then return 'already'; end if;
  if found_row.requester_id = me then return 'waiting'; end if;
  if found_row.requester_id = other then
    update private.friendships set accepted_at = now() where requester_id = other and addressee_id = me;
    return 'accepted';
  end if;
  if exists (
    select 1 from unnest(array[me, other]) as person
    where (select count(*) from private.friendships where person in (requester_id, addressee_id)) >= 100) then
    return 'full';
  end if;
  insert into private.friendships (requester_id, addressee_id) values (me, other);
  return 'requested';
end $$;

-- Returns false when there is no such request any more.
create function public.accept_friend(p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.friendships set accepted_at = coalesce(accepted_at, now())
  where requester_id = p_user_id and addressee_id = auth.uid();
  return found;
end $$;

create function public.remove_friend(p_user_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from private.friendships
  where (requester_id = p_user_id and addressee_id = auth.uid()) or (requester_id = auth.uid() and addressee_id = p_user_id);
$$;
comment on function public.remove_friend is 'Ends a friendship, declines a request or takes one back.';

create function public.list_friends()
returns table (user_id uuid, state text, display_name text, avatar text, found integer)
language sql stable security definer set search_path = '' as $$
  select u.id, f.state, u.display_name,
    -- Someone who has not answered yet shows only their name.
    case when f.state <> 'outgoing' then u.avatar end,
    case when f.state = 'friend' then (
      select count(*)::integer from public.user_product_collection c
      join public.products p on p.id = c.product_id and p.active
      where c.user_id = u.id) end
  from (
    select case when requester_id = auth.uid() then addressee_id else requester_id end as other_id,
      case when accepted_at is not null then 'friend' when requester_id = auth.uid() then 'outgoing' else 'incoming' end as state
    from private.friendships where auth.uid() in (requester_id, addressee_id)
  ) f join public.users u on u.id = f.other_id;
$$;

create function public.count_friend_requests() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from private.friendships where addressee_id = auth.uid() and accepted_at is null;
$$;

-- Which catalogue drinks a friend found. Not when, how often, or the drinks they added themselves.
create function public.friend_collection(p_user_id uuid) returns table (product_id text)
language sql stable security definer set search_path = '' as $$
  select c.product_id from public.user_product_collection c
  where c.user_id = p_user_id and c.product_id is not null and exists (
    select 1 from private.friendships f where f.accepted_at is not null
      and ((f.requester_id = auth.uid() and f.addressee_id = p_user_id)
        or (f.requester_id = p_user_id and f.addressee_id = auth.uid())));
$$;

revoke execute on function public.new_friend_code(), public.my_friend_code(), public.add_friend(text), public.accept_friend(uuid),
  public.remove_friend(uuid), public.list_friends(), public.count_friend_requests(), public.friend_collection(uuid)
  from public, anon, authenticated;
grant execute on function public.new_friend_code(), public.my_friend_code(), public.add_friend(text), public.accept_friend(uuid),
  public.remove_friend(uuid), public.list_friends(), public.count_friend_requests(), public.friend_collection(uuid)
  to authenticated;

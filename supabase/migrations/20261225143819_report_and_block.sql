-- Blocking and reporting people, and hiding offensive names. The App Store asks for all three
-- when people see each other's names and pictures. Nothing that is already stored changes.

create table private.blocks (
  blocker_id uuid not null references public.users (id) on delete cascade,
  blocked_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);
create index blocks_blocked_idx on private.blocks (blocked_id);

-- Read by the developer in the Supabase dashboard, see "Reports" in the README. The name and picture are
-- copied, because the person can change them before anyone looks.
create table private.reports (
  id bigint generated always as identity primary key,
  reported_id uuid not null references public.users (id) on delete cascade,
  reporter_id uuid references public.users (id) on delete set null,
  reason text not null check (reason in ('name', 'picture', 'other')),
  display_name text not null,
  avatar text,
  created_at timestamptz not null default now(),
  unique (reported_id, reporter_id)
);
create index reports_reporter_idx on private.reports (reporter_id);

-- Leave out words that are also first names, such as Dick and Kike. `anywhere` also finds the word inside
-- a longer one, so it is only for words that no real name contains.
create table private.blocked_words (word text primary key check (word ~ '^[a-z]+$'), anywhere boolean not null default false);
insert into private.blocked_words (word, anywhere) values
  ('fuck', true), ('nigger', true), ('nigga', true), ('faggot', true), ('hitler', true), ('motherfuck', true),
  ('knulla', true), ('javlaneger', true),
  ('cunt', false), ('whore', false), ('slut', false), ('bitch', false), ('shit', false), ('asshole', false),
  ('penis', false), ('vagina', false), ('porn', false), ('porno', false), ('rape', false), ('rapist', false), ('pedo', false),
  ('pedophile', false), ('nazi', false), ('kkk', false), ('retard', false), ('fag', false), ('tranny', false),
  ('fitta', false), ('kuk', false), ('hora', false), ('horunge', false), ('neger', false), ('blatte', false), ('bog', false),
  ('bogjavel', false), ('pedofil', false), ('valdtakt', false);

revoke all on private.blocks, private.reports, private.blocked_words from public, anon, authenticated;

-- The name other people see: empty when it holds a blocked word, which the app shows as "Someone without a name".
create function private.shown_name(p_name text) returns text
language sql stable set search_path = '' as $$
  with plain as (
    -- Without accents, and with the digits people swap for letters.
    select translate(lower(p_name), 'åäáàâãöøóòôéèêëíìîïúùûü01345@$!', 'aaaaaaoooooeeeeiiiiuuuuoieasasi') as name
  )
  select case when exists (
    select 1 from plain, private.blocked_words w
    where name ~ ('(^|[^a-z])' || w.word || '($|[^a-z])')
      -- Also when it is spelled with spaces or dots between the letters.
      or regexp_replace(name, '[^a-z]', '', 'g') = w.word
      or (w.anywhere and strpos(regexp_replace(name, '[^a-z]', '', 'g'), w.word) > 0)
  ) then '' else p_name end;
$$;
revoke execute on function private.shown_name(text) from public, anon, authenticated;

-- Ends any friendship or request and keeps the person from asking again. With a reason it also files a report.
-- Only for someone in the caller's list. Returns false when they are no longer there.
create function public.block_person(p_user_id uuid, p_reason text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  me constant uuid := auth.uid();
begin
  -- The same lock as add_friend, so a request can't slip in between.
  perform pg_advisory_xact_lock(hashtextextended(concat('friends', least(me, p_user_id), greatest(me, p_user_id)), 0));
  delete from private.friendships
  where (requester_id = me and addressee_id = p_user_id) or (requester_id = p_user_id and addressee_id = me);
  if not found then return false; end if;
  insert into private.blocks (blocker_id, blocked_id) values (me, p_user_id) on conflict do nothing;
  if p_reason is not null then
    insert into private.reports as r (reported_id, reporter_id, reason, display_name, avatar)
    select id, me, p_reason, display_name, avatar from public.users where id = p_user_id
    on conflict (reported_id, reporter_id) do update
    set reason = excluded.reason, display_name = excluded.display_name, avatar = excluded.avatar, created_at = now();
  end if;
  return true;
end $$;

create function public.unblock_person(p_user_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from private.blocks where blocker_id = auth.uid() and blocked_id = p_user_id;
$$;
comment on function public.unblock_person is 'Lets the person send a request again. It does not bring the friendship back.';

create function public.list_blocked() returns table (user_id uuid, display_name text)
language sql stable security definer set search_path = '' as $$
  select u.id, private.shown_name(u.display_name)
  from private.blocks b join public.users u on u.id = b.blocked_id where b.blocker_id = auth.uid();
$$;

-- As before, and now with blocks. Someone who was blocked gets the same answer as for a wrong code.
-- Returns: requested, waiting, accepted, already, self, unknown, full or blocked.
create or replace function public.add_friend(p_code text) returns text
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
  if exists (select 1 from private.blocks where blocker_id = other and blocked_id = me) then return 'unknown'; end if;
  if exists (select 1 from private.blocks where blocker_id = me and blocked_id = other) then return 'blocked'; end if;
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

-- As before, with offensive names hidden, and pictures only between friends. A picture can't be
-- checked for offensive content here, so nobody gets to show one to a person who has not said yes.
create or replace function public.list_friends()
returns table (user_id uuid, state text, display_name text, avatar text, found integer)
language sql stable security definer set search_path = '' as $$
  select u.id, f.state, private.shown_name(u.display_name),
    case when f.state = 'friend' then u.avatar end,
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

revoke execute on function public.block_person(uuid, text), public.unblock_person(uuid), public.list_blocked() from public, anon, authenticated;
grant execute on function public.block_person(uuid, text), public.unblock_person(uuid), public.list_blocked() to authenticated;

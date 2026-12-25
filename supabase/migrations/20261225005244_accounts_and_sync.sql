-- BuzzTrack accounts, drink log and sync. Why it looks like this: docs/decisions.md

-- Nothing in public is reachable from the app unless a grant below says so.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Helpers live outside the schema the API exposes.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Every saved row takes the next number. Phones ask for "everything after the last number I saw".
create sequence private.sync_rev;

------------------------------------------------------------------ tables

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  created_at timestamptz not null default now(),
  edited_at timestamptz not null default 'epoch'
);

create table public.user_preferences (
  user_id uuid primary key references public.users (id) on delete cascade,
  caffeine_reference_mg integer not null default 400 check (caffeine_reference_mg between 50 and 400),
  currency text not null default 'SEK' check (currency ~ '^[A-Z]{3}$'),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  edited_at timestamptz not null default 'epoch'
);

create table public.products (
  id text primary key check (char_length(id) between 1 and 80 and id not like 'custom-%'),
  brand text not null check (char_length(brand) between 1 and 80),
  name text not null check (char_length(name) between 1 and 80),
  flavour text not null default '',
  code text not null default '?',
  volume_ml numeric(6, 1) not null check (volume_ml > 0),
  -- null means "not known", 0 means caffeine free
  caffeine_mg numeric(6, 1) check (caffeine_mg >= 0),
  caffeine_per_100ml numeric(6, 2) generated always as (round(caffeine_mg / volume_ml * 100, 2)) stored,
  default_price_sek numeric(8, 2) check (default_price_sek >= 0),
  image_url text,
  art jsonb not null,
  category text not null default 'energy' check (category in ('energy', 'performance', 'functional')),
  active boolean not null default true,
  caffeine_checked boolean not null default false,
  rev bigint not null default 0
);
comment on column public.products.active is 'Set to false to retire a product. Deleting the row would leave it on phones that already have it.';
create index products_rev_idx on public.products (rev);

-- In both tables below, deleting a row in the app sets deleted_at and empties the content,
-- so the user's other phones learn about the deletion.
create table public.custom_products (
  user_id uuid not null references public.users (id) on delete cascade,
  id text not null check (id like 'custom-%' and char_length(id) <= 80),
  brand text check (char_length(brand) between 1 and 80),
  name text check (char_length(name) between 1 and 80),
  flavour text not null default '' check (char_length(flavour) <= 80),
  code text not null default '?' check (char_length(code) <= 8),
  volume_ml numeric(6, 1) check (volume_ml > 0 and volume_ml <= 2000),
  caffeine_mg numeric(6, 1) check (caffeine_mg between 0 and 1000),
  default_price_sek numeric(8, 2) check (default_price_sek between 0 and 10000),
  image_url text check (char_length(image_url) <= 500),
  art jsonb check (pg_column_size(art) <= 1000),
  category text not null default 'energy' check (category in ('energy', 'performance', 'functional')),
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null default 0,
  primary key (user_id, id),
  check (deleted_at is not null or num_nulls(brand, name, volume_ml, art) = 0)
);
create index custom_products_rev_idx on public.custom_products (user_id, rev);

create table public.drink_entries (
  user_id uuid not null references public.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  product_id text references public.products (id) on delete set null,
  custom_product_id text,
  -- Name and look at the time of logging, so history survives catalogue changes
  product jsonb check (pg_column_size(product) <= 4000),
  consumed_at timestamptz,
  -- The calendar day and clock time where it was logged. Statistics group by these.
  local_date date,
  local_time time(0),
  volume_ml numeric(6, 1) check (volume_ml > 0 and volume_ml <= 2000),
  caffeine_mg numeric(6, 1) check (caffeine_mg between 0 and 1000),
  price numeric(8, 2) check (price between 0 and 10000),
  currency text not null default 'SEK' check (currency ~ '^[A-Z]{3}$'),
  note text check (char_length(note) <= 1000),
  edited_at timestamptz not null,
  deleted_at timestamptz,
  rev bigint not null default 0,
  primary key (user_id, id),
  foreign key (user_id, custom_product_id) references public.custom_products (user_id, id)
    on delete set null (custom_product_id),
  check (num_nonnulls(product_id, custom_product_id) <= 1),
  check (deleted_at is not null or num_nulls(product, consumed_at, local_date, local_time, volume_ml, note) = 0)
);
create index drink_entries_rev_idx on public.drink_entries (user_id, rev);
create index drink_entries_product_idx on public.drink_entries (product_id, user_id);
create index drink_entries_custom_product_idx on public.drink_entries (user_id, custom_product_id);

create table public.user_product_collection (
  user_id uuid not null references public.users (id) on delete cascade,
  product_id text references public.products (id) on delete cascade,
  custom_product_id text,
  first_discovered_date date not null,
  last_consumed_date date not null,
  total_count integer not null check (total_count > 0),
  foreign key (user_id, custom_product_id) references public.custom_products (user_id, id) on delete cascade,
  check (num_nonnulls(product_id, custom_product_id) = 1),
  unique nulls not distinct (user_id, product_id, custom_product_id)
);
comment on table public.user_product_collection is 'Kept up to date from drink_entries by a trigger. Read only for the app.';
create index user_product_collection_product_idx on public.user_product_collection (product_id);
create index user_product_collection_custom_idx on public.user_product_collection (user_id, custom_product_id);

create table public.user_achievements (
  user_id uuid not null references public.users (id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

---------------------------------------------------------------- triggers

-- A phone clock may be a little ahead, never far ahead: otherwise its edits would win for ever.
create function private.newest_edit_wins() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.edited_at := least(new.edited_at, clock_timestamp() + interval '5 minutes');
  if tg_op = 'UPDATE' and new.edited_at < old.edited_at then
    return null;
  end if;
  return new;
end $$;

-- The lock is held until commit, so one user's numbers become visible in order and a phone
-- can never read past a change that is still being saved.
create function private.number_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  new.rev := nextval('private.sync_rev');
  return new;
end $$;

create function private.number_product() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.rev := nextval('private.sync_rev');
  return new;
end $$;

create function private.tidy_drink_entry() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.deleted_at is not null then
    new.product_id := null; new.custom_product_id := null; new.product := null; new.consumed_at := null;
    new.local_date := null; new.local_time := null; new.volume_ml := null; new.caffeine_mg := null;
    new.price := null; new.note := null;
    return new;
  end if;
  -- A link to a product that is gone must not stop the drink from being saved.
  if new.product_id is not null and not exists (select 1 from public.products where id = new.product_id) then
    new.product_id := null;
  end if;
  if new.custom_product_id is not null and not exists (
    select 1 from public.custom_products
    where user_id = new.user_id and id = new.custom_product_id and deleted_at is null) then
    new.custom_product_id := null;
  end if;
  return new;
end $$;

create function private.tidy_custom_product() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.deleted_at is not null then
    new.brand := null; new.name := null; new.flavour := ''; new.code := '?'; new.volume_ml := null;
    new.caffeine_mg := null; new.default_price_sek := null; new.image_url := null; new.art := null;
  end if;
  return new;
end $$;

-- Triggers of one kind run in alphabetical order.
create trigger a_newest before insert or update on public.users for each row execute function private.newest_edit_wins();
create trigger a_newest before insert or update on public.user_preferences for each row execute function private.newest_edit_wins();
create trigger a_newest before insert or update on public.custom_products for each row execute function private.newest_edit_wins();
create trigger a_newest before insert or update on public.drink_entries for each row execute function private.newest_edit_wins();
create trigger b_number before insert or update on public.custom_products for each row execute function private.number_change();
create trigger b_number before insert or update on public.drink_entries for each row execute function private.number_change();
create trigger b_number before insert or update on public.products for each row execute function private.number_product();
create trigger c_tidy before insert or update on public.custom_products for each row execute function private.tidy_custom_product();
create trigger c_tidy before insert or update on public.drink_entries for each row execute function private.tidy_drink_entry();

-- Recounts from the log instead of adding one, so the collection cannot drift from it.
create function private.recount_collection(uid uuid, pids text[], cids text[]) returns void
language sql security definer set search_path = '' as $$
  delete from public.user_product_collection
  where user_id = uid and (product_id = any (pids) or custom_product_id = any (cids));
  insert into public.user_product_collection
    (user_id, product_id, custom_product_id, first_discovered_date, last_consumed_date, total_count)
  select user_id, product_id, custom_product_id, min(local_date), max(local_date), count(*)
  from public.drink_entries
  where user_id = uid and deleted_at is null and (product_id = any (pids) or custom_product_id = any (cids))
  group by user_id, product_id, custom_product_id;
$$;

create function private.collect_inserted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.recount_collection(user_id, array_agg(distinct product_id), array_agg(distinct custom_product_id))
  from new_rows group by user_id;
  return null;
end $$;

create function private.collect_updated() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.recount_collection(user_id, array_agg(distinct product_id), array_agg(distinct custom_product_id))
  from (select user_id, product_id, custom_product_id from new_rows
        union all select user_id, product_id, custom_product_id from old_rows) r
  group by user_id;
  return null;
end $$;

create function private.collect_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.recount_collection(user_id, array_agg(distinct product_id), array_agg(distinct custom_product_id))
  from old_rows group by user_id;
  return null;
end $$;

create trigger collect_inserted after insert on public.drink_entries
  referencing new table as new_rows for each statement execute function private.collect_inserted();
create trigger collect_updated after update on public.drink_entries
  referencing old table as old_rows new table as new_rows for each statement execute function private.collect_updated();
create trigger collect_deleted after delete on public.drink_entries
  referencing old table as old_rows for each statement execute function private.collect_deleted();

create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id) values (new.id);
  insert into public.user_preferences (user_id) values (new.id);
  return new;
end $$;
create trigger create_profile after insert on auth.users for each row execute function private.create_profile();

create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
comment on function public.delete_account is 'Deletes the signed-in user. Everything they own goes with them.';

revoke execute on all functions in schema private from public, anon, authenticated;

---------------------------------------------------------------- access

alter table public.users enable row level security;
alter table public.user_preferences enable row level security;
alter table public.products enable row level security;
alter table public.custom_products enable row level security;
alter table public.drink_entries enable row level security;
alter table public.user_product_collection enable row level security;
alter table public.user_achievements enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on function public.delete_account() from public, anon, authenticated;

grant select on public.products to anon, authenticated;
grant select on public.users, public.user_preferences, public.user_product_collection, public.user_achievements to authenticated;
grant update (display_name, edited_at) on public.users to authenticated;
grant update (caffeine_reference_mg, currency, theme, edited_at) on public.user_preferences to authenticated;
grant select, insert, update on public.custom_products, public.drink_entries to authenticated;
grant execute on function public.delete_account() to authenticated;

create policy "Everyone reads the catalogue" on public.products for select to anon, authenticated using (true);

create policy "Read own profile" on public.users for select to authenticated using ((select auth.uid()) = id);
create policy "Change own profile" on public.users for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Read own preferences" on public.user_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy "Change own preferences" on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Read own products" on public.custom_products for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own products" on public.custom_products for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own products" on public.custom_products for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Read own drinks" on public.drink_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "Log own drinks" on public.drink_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own drinks" on public.drink_entries for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Read own collection" on public.user_product_collection for select to authenticated using ((select auth.uid()) = user_id);
create policy "Read own achievements" on public.user_achievements for select to authenticated using ((select auth.uid()) = user_id);

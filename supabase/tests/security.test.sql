-- Runs with `npx supabase test db`. Everything is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(52);

create function pg_temp.sign_in(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.sign_out() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;
create function pg_temp.log_drink(uid uuid, entry text, prod text, day date, at timestamptz default now(), vol int default 500)
returns void language sql as $$
  insert into public.drink_entries
    (user_id, id, product_id, product, consumed_at, local_date, local_time, volume_ml, caffeine_mg, price, note, edited_at)
  values (uid, entry, prod, '{"name":"x"}', day::timestamptz, day, '12:00', vol, 160, 17.9, 'secret', at)
  on conflict (user_id, id) do update set
    product_id = excluded.product_id, product = excluded.product, consumed_at = excluded.consumed_at,
    local_date = excluded.local_date, local_time = excluded.local_time, volume_ml = excluded.volume_ml,
    caffeine_mg = excluded.caffeine_mg, price = excluded.price, note = excluded.note,
    edited_at = excluded.edited_at, deleted_at = null;
$$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

select is((select count(*)::int from users where id::text like '%-00000000000_'), 2, 'signing up creates a profile');
select is((select count(*)::int from user_preferences where user_id::text like '%-00000000000_'), 2, 'signing up creates preferences');
select cmp_ok((select count(*)::int from products), '>=', 72, 'the catalogue is filled');
select is((select caffeine_per_100ml from products where id = 'monster-original-green-500'), 32.00, 'caffeine per 100 ml is calculated');
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 0, 'every table has row level security');

-- User A writes.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'e1', 'monster-original-green-500', '2026-03-01')$$, 'A can log a drink');
select lives_ok($$select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'e2', 'monster-original-green-500', '2026-02-01')$$, 'A can log another');
select lives_ok($$insert into custom_products (user_id, id, brand, name, volume_ml, art, edited_at)
  values ('00000000-0000-0000-0000-00000000000a', 'custom-1', 'Home', 'Brew', 330, '{}', now())$$, 'A can add a drink');
select results_eq(
  $$select total_count, first_discovered_date, last_consumed_date from user_product_collection$$,
  $$values (2, date '2026-02-01', date '2026-03-01')$$, 'the collection has one row per product with its dates');

-- Links to products that do not exist are dropped instead of blocking the drink.
select lives_ok($$select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'e3', 'no-such-product', '2026-03-02')$$, 'an unknown product does not block a drink');
select is((select product_id from drink_entries where id = 'e3'), null, 'an unknown product link is cleared');

-- The newest edit wins, whatever order edits arrive in.
select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'e1', 'red-bull-original-250', '2026-03-01', now() - interval '1 hour', 250);
select is((select volume_ml::int from drink_entries where id = 'e1'), 500, 'an older edit is ignored');
select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'e1', 'red-bull-original-250', '2026-03-01', now() + interval '1 second', 250);
select is((select volume_ml::int from drink_entries where id = 'e1'), 250, 'a newer edit is saved');
select results_eq(
  $$select product_id, total_count from user_product_collection order by product_id$$,
  $$values ('monster-original-green-500', 1), ('red-bull-original-250', 1)$$, 'changing the drink moves it in the collection');
select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'e4', null, '2026-03-01', '2999-01-01');
select cmp_ok((select edited_at from drink_entries where id = 'e4'), '<=', clock_timestamp() + interval '5 minutes', 'a phone clock in the future is corrected');

-- Deleting keeps only a marker.
update drink_entries set deleted_at = now(), edited_at = now() + interval '2 seconds' where id = 'e2';
select results_eq($$select product, note, price, local_date from drink_entries where id = 'e2'$$,
  $$values (null::jsonb, null::text, null::numeric, null::date)$$, 'a deleted drink keeps no content');
select is((select count(*)::int from user_product_collection where product_id = 'monster-original-green-500'), 0, 'deleting the last one leaves the collection');

select throws_ok($$select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'bad', null, '2026-03-01', now(), -5)$$, '23514', null, 'a negative volume is refused');
select throws_ok($$select pg_temp.log_drink('00000000-0000-0000-0000-00000000000b', 'x', null, '2026-03-01')$$, '42501', null, 'A cannot write a drink for B');
select throws_ok($$insert into custom_products (user_id, id, brand, name, volume_ml, art, edited_at)
  values ('00000000-0000-0000-0000-00000000000b', 'custom-2', 'x', 'x', 330, '{}', now())$$, '42501', null, 'A cannot add a drink for B');
select throws_ok($$update drink_entries set user_id = '00000000-0000-0000-0000-00000000000b' where id = 'e1'$$, '42501', null, 'A cannot hand a drink to B');
select throws_ok($$update user_product_collection set total_count = 99$$, '42501', null, 'the collection cannot be faked');
select throws_ok($$insert into user_achievements (user_id, achievement_id) values ('00000000-0000-0000-0000-00000000000a', 'x')$$, '42501', null, 'achievements cannot be faked');
select throws_ok($$update products set caffeine_mg = 1$$, '42501', null, 'the catalogue cannot be changed');
select throws_ok($$insert into products (id, brand, name, volume_ml, art) values ('x', 'x', 'x', 1, '{}')$$, '42501', null, 'the catalogue cannot be added to');
select throws_ok($$delete from products$$, '42501', null, 'the catalogue cannot be deleted');
select lives_ok($$update users set display_name = 'Ada', edited_at = now()$$, 'A can change their name');

-- User B sees nothing of A's.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from drink_entries), 0, 'B sees none of A''s drinks');
select is((select count(*)::int from custom_products), 0, 'B sees none of A''s own products');
select is((select count(*)::int from user_product_collection), 0, 'B sees none of A''s collection');
select is((select array_agg(display_name) from users), array[''], 'B sees only their own profile');
select is((select count(*)::int from user_preferences), 1, 'B sees only their own preferences');
select lives_ok($$select pg_temp.log_drink('00000000-0000-0000-0000-00000000000b', 'e1', null, '2026-03-01')$$, 'B can use an id that A uses');

-- Scans: written by the server, confirmed and deleted by their owner.
reset role;
select is((select blocked from start_scan('00000000-0000-0000-0000-00000000000a', 'm', 2, 3)), null, 'a first scan is allowed');
select isnt((select scan_id from start_scan('00000000-0000-0000-0000-00000000000a', 'm', 2, 3)), null, 'a second scan gets an id');
select is((select blocked from start_scan('00000000-0000-0000-0000-00000000000a', 'm', 2, 3)), 'user', 'the limit per user holds');
select is((select blocked from start_scan('00000000-0000-0000-0000-00000000000b', 'm', 2, 3)), null, 'another user can still scan');
select is((select blocked from start_scan('00000000-0000-0000-0000-00000000000b', 'm', 2, 3)), 'total', 'the limit for everyone holds');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from drink_scans), 1, 'B sees only their own scans');
select lives_ok($$update drink_scans set confirmed_product_id = 'red-bull-original-250'$$, 'B can confirm a scan');
select throws_ok($$update drink_scans set result = '{}'$$, '42501', null, 'what the AI saw cannot be changed');
select throws_ok($$insert into drink_scans (user_id, model) values ('00000000-0000-0000-0000-00000000000b', 'm')$$, '42501', null, 'scans cannot be faked');
select throws_ok($$select start_scan('00000000-0000-0000-0000-00000000000b', 'm', 99, 99)$$, '42501', null, 'the app cannot start scans past the limits');
select lives_ok($$delete from drink_scans$$, 'B can delete their scans');
reset role;
select is((select count(*)::int from drink_scans where user_id = '00000000-0000-0000-0000-00000000000a' and confirmed_product_id is null), 2, 'A''s scans are untouched');
select is((select blocked from start_scan('00000000-0000-0000-0000-00000000000b', 'm', 1, 99)), 'user', 'deleting scans does not reset the limit');

-- Nobody signed in.
select pg_temp.sign_out();
select cmp_ok((select count(*)::int from products), '>', 0, 'the catalogue is public');
select throws_ok($$select * from drink_entries$$, '42501', null, 'drinks are closed without an account');
select throws_ok($$select delete_account()$$, '42501', null, 'deleting an account needs one');

-- Deleting an account removes everything that belongs to it and nothing else.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select lives_ok($$select delete_account()$$, 'A can delete their account');
reset role;
select is(
  (select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from users where id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from drink_entries where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from custom_products where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from user_product_collection where user_id = '00000000-0000-0000-0000-00000000000a'),
  0, 'nothing of A is left');
select is((select count(*)::int from drink_entries where user_id = '00000000-0000-0000-0000-00000000000b'), 1, 'B is untouched');

select * from finish();
rollback;

-- Runs with `npx supabase test db`. Everything is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(148);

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
select cmp_ok((select count(*)::int from products), '>=', 188, 'the catalogue is filled');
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
select lives_ok($$update users set avatar = 'data:image/jpeg;base64,/9j/AAAA', edited_at = now()$$, 'A can add a picture');
select throws_ok($$update users set avatar = 'https://example.com/a.jpg'$$, '23514', null, 'a picture cannot be a link');
select throws_ok($$update users set avatar = 'data:image/jpeg;base64,' || repeat('A', 60000)$$, '23514', null, 'a picture cannot be large');
select throws_ok($$update users set created_at = now()$$, '42501', null, 'the rest of the profile cannot be changed');

-- Achievements follow the number of different drinks and nothing else.
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000c', 'c@example.com');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
create function pg_temp.earned() returns text[] language sql as $$
  select coalesce(array_agg(achievement_id order by achievement_id), '{}') from user_achievements;
$$;
select is(pg_temp.earned(), '{}', 'a new user has no achievements');
insert into drink_entries (user_id, id, product_id, product, consumed_at, local_date, local_time, volume_ml, note, edited_at)
  select '00000000-0000-0000-0000-00000000000c', 'm' || n, id, jsonb_build_object('brand', brand, 'name', name),
    timestamptz '2026-01-01 12:00Z' + n * interval '1 day', date '2026-01-01' + n::int, '12:00', 500, '', now()
  from (select *, row_number() over (order by id) as n from products where brand = 'Monster Energy') p where n <= 9;
select is(pg_temp.earned(), '{first-discovery}', 'nine Monsters are not ten');
insert into drink_entries (user_id, id, product_id, product, consumed_at, local_date, local_time, volume_ml, note, edited_at)
  select user_id, 'again' || n, product_id, product, consumed_at, local_date, local_time, volume_ml, note, edited_at
  from drink_entries, generate_series(1, 40) n where id = 'm1';
select is(pg_temp.earned(), '{first-discovery}', 'drinking the same one again earns nothing');
insert into drink_entries (user_id, id, product_id, product, consumed_at, local_date, local_time, volume_ml, note, edited_at)
  select '00000000-0000-0000-0000-00000000000c', 'n' || n, id, jsonb_build_object('brand', brand, 'name', name),
    timestamptz '2026-02-01 12:00Z' + n * interval '1 day', date '2026-02-01' + n::int, '12:00', 500, '', now()
  -- One more Monster, then the others brand by brand in turn, so that every brand is among them.
  from (select *, row_number() over (order by turn > 1 or brand <> 'Monster Energy', turn, brand) as n
    from (select *, row_number() over (partition by brand order by id) as turn from products
      where id not in (select product_id from drink_entries where product_id is not null)) q) p where n <= 41;
select is(pg_temp.earned(), '{brand-explorer,energy-expert,first-discovery,monster-collector,variety-hunter}', '50 drinks earn five achievements');
select is((select unlocked_at from user_achievements where achievement_id = 'monster-collector'), timestamptz '2026-02-02 12:00Z', 'it is dated by the drink that reached the goal');
update drink_entries set deleted_at = now(), edited_at = now() + interval '2 seconds' where id = 'n1';
select ok(not pg_temp.earned() @> '{energy-expert}', 'deleting a drink takes back what it earned');
select throws_ok($$delete from user_achievements$$, '42501', null, 'achievements cannot be removed by the app');
select throws_ok($$select private.refresh_achievements('00000000-0000-0000-0000-00000000000c')$$, '42501', null, 'the app cannot call the helper');

-- User B sees nothing of A's.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from drink_entries), 0, 'B sees none of A''s drinks');
select is((select count(*)::int from custom_products), 0, 'B sees none of A''s own products');
select is((select count(*)::int from user_product_collection), 0, 'B sees none of A''s collection');
select is((select count(*)::int from user_achievements), 0, 'B sees none of the achievements of others');
select is((select array_agg(display_name) from users), array[''], 'B sees only their own profile');
select is((select count(*)::int from users where avatar is not null), 0, 'B does not see the picture of A');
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

-- Friends: only through a code, and nothing is shared before the other person says yes.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
create temp table codes as select my_friend_code() as b, null::text as old;
select matches((select b from codes), '^[2-9A-HJ-NP-Z]{8}$', 'B gets a friend code');
select is(my_friend_code(), (select b from codes), 'the code stays the same');
select is(add_friend((select b from codes)), 'self', 'nobody befriends themselves');
select is(add_friend('ZZZZ'), 'unknown', 'a wrong code finds nobody');
select throws_ok($$select * from private.friendships$$, '42501', null, 'the app cannot read the table of friendships');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(add_friend((select b from codes)), 'requested', 'A can ask B');
select is(add_friend((select b from codes)), 'waiting', 'asking twice changes nothing');
select is(accept_friend('00000000-0000-0000-0000-00000000000b'), false, 'A cannot accept for B');
select results_eq($$select state, avatar, found from list_friends()$$, $$values ('outgoing', null::text, null::int)$$, 'A sees no picture or cans of B yet');
select is((select count(*)::int from friend_collection('00000000-0000-0000-0000-00000000000b')), 0, 'a request opens nothing');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is(count_friend_requests(), 1, 'B has one request');
select results_eq($$select state, display_name, avatar is not null, found from list_friends()$$, $$values ('incoming', 'Ada', false, null::int)$$, 'B sees who asks, without a picture');
select is((select count(*)::int from friend_collection('00000000-0000-0000-0000-00000000000a')), 0, 'B sees no cans before accepting');
select is(accept_friend('00000000-0000-0000-0000-00000000000a'), true, 'B can accept');
select is(count_friend_requests(), 0, 'an accepted request is no longer waiting');
select results_eq($$select state, avatar is not null, found from list_friends()$$, $$values ('friend', true, 1)$$, 'friends see the picture and how many cans were found');
select results_eq($$select product_id from friend_collection('00000000-0000-0000-0000-00000000000a')$$, $$values ('red-bull-original-250')$$, 'friends see which cans');
select is((select count(*)::int from drink_entries where user_id <> '00000000-0000-0000-0000-00000000000b'), 0, 'the drink log stays closed to friends');
select is((select count(*)::int from users), 1, 'the profile table stays closed to friends');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from list_friends()), 0, 'C sees no friendships of others');
select is((select count(*)::int from friend_collection('00000000-0000-0000-0000-00000000000a')), 0, 'C sees nothing of A');
select lives_ok($$select remove_friend('00000000-0000-0000-0000-00000000000a')$$, 'removing a stranger does nothing');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from list_friends()), 1, 'C could not end the friendship of others');
update codes set old = b, b = new_friend_code();
select is(add_friend((select old from codes)), 'unknown', 'a replaced code stops working');
select remove_friend('00000000-0000-0000-0000-00000000000a');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from friend_collection('00000000-0000-0000-0000-00000000000b')) + (select count(*)::int from list_friends()), 0, 'removing ends it for both');
-- Two people who ask each other become friends. A keeps one friend, so deleting A must clean up.
select add_friend((select b from codes));
create temp table code_a as select my_friend_code() as a;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is(add_friend((select a from code_a)), 'accepted', 'asking back accepts');
select is(add_friend((select a from code_a)), 'already', 'friends are already friends');

-- Blocking and reporting. B is signed in and a friend of A.
select is(block_person('00000000-0000-0000-0000-00000000000c', 'other'), false, 'only people in your list can be blocked');
select throws_ok($$select block_person('00000000-0000-0000-0000-00000000000a', 'boring')$$, '23514', null, 'a report needs a known reason');
select is(block_person('00000000-0000-0000-0000-00000000000a', 'name'), true, 'B can report and block A');
select is((select count(*)::int from list_friends()), 0, 'blocking ends the friendship');
select results_eq($$select user_id, display_name from list_blocked()$$, $$values ('00000000-0000-0000-0000-00000000000a'::uuid, 'Ada')$$, 'B sees whom they blocked');
select is(add_friend((select a from code_a)), 'blocked', 'B has to unblock A first');
select throws_ok($$select * from private.reports$$, '42501', null, 'the app cannot read reports');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is(add_friend((select b from codes)), 'unknown', 'a blocked person finds nobody');
select is((select count(*)::int from list_blocked()), 0, 'A is not told');
select unblock_person('00000000-0000-0000-0000-00000000000a');
select is(add_friend((select b from codes)), 'unknown', 'A cannot lift the block of B');
reset role;
select results_eq($$select reported_id, reporter_id, reason, display_name, avatar is not null from private.reports$$,
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid, '00000000-0000-0000-0000-00000000000b'::uuid, 'name', 'Ada', true)$$, 'the report keeps what was shown');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select unblock_person('00000000-0000-0000-0000-00000000000a');
select is(add_friend((select a from code_a)), 'requested', 'after unblocking B can ask again');
select is(block_person('00000000-0000-0000-0000-00000000000a'), true, 'blocking works without a report');
select unblock_person('00000000-0000-0000-0000-00000000000a');
select add_friend((select a from code_a));
reset role;
select is((select count(*)::int from private.reports), 1, 'a block alone files no report');
select is((select string_agg(private.shown_name(n), ',' order by i) from unnest(array['Ada', 'Dick Björk', 'F.U.C.K', 'xXfuckXx', 'N4z1', 'Nazir', 'Siriporn', 'Åsa 😀', 'h0r@']) with ordinality as t (n, i)),
  'Ada,Dick Björk,,,,Nazir,Siriporn,Åsa 😀,', 'offensive names are hidden and ordinary ones are not');

-- Nobody signed in.
select pg_temp.sign_out();
select cmp_ok((select count(*)::int from products), '>', 0, 'the catalogue is public');
select throws_ok($$select * from drink_entries$$, '42501', null, 'drinks are closed without an account');
select throws_ok($$select delete_account()$$, '42501', null, 'deleting an account needs one');
select throws_ok($$select list_friends()$$, '42501', null, 'friends need an account');
select throws_ok($$select add_friend('x')$$, '42501', null, 'adding a friend needs an account');
select throws_ok($$select block_person('00000000-0000-0000-0000-00000000000a')$$, '42501', null, 'blocking needs an account');

-- Version 1.1. The badge, sharing today's drinks, reactions, ratings and tips about missing drinks.
reset role;
update users set badge = 'owner' where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select throws_ok($$update users set badge = 'owner'$$, '42501', null, 'nobody can give themselves the badge');
select results_eq($$select state, badge, favourite_product_id from list_friends()$$, $$values ('incoming', 'owner', null::text)$$, 'the badge also shows on a request');
select accept_friend('00000000-0000-0000-0000-00000000000b');
select pg_temp.log_drink('00000000-0000-0000-0000-00000000000a', 'today', 'red-bull-original-250', current_date);
update drink_entries set consumed_at = now() - interval '1 minute', edited_at = now() + interval '1 second' where id = 'today';
insert into product_ratings (user_id, product_id, stars, edited_at) values
  ('00000000-0000-0000-0000-00000000000a', 'red-bull-original-250', 4, now()), ('00000000-0000-0000-0000-00000000000a', 'custom-1', 5, now());
select throws_ok($$insert into product_ratings (user_id, product_id, stars, edited_at) values ('00000000-0000-0000-0000-00000000000b', 'red-bull-original-250', 1, now())$$,
  '42501', null, 'nobody can rate for someone else');
select throws_ok($$insert into product_ratings (user_id, product_id, stars, edited_at) values ('00000000-0000-0000-0000-00000000000a', 'x', 6, now())$$,
  '23514', null, 'there are five stars');
update product_ratings set stars = 1, edited_at = now() - interval '1 hour' where product_id = 'red-bull-original-250';
select is((select stars::int from product_ratings where product_id = 'red-bull-original-250'), 4, 'an older rating does not replace a newer one');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from friends_today(current_date)), 0, 'drinks are not shared until someone chooses to');
select is((select count(*)::int from friend_ratings('red-bull-original-250')), 0, 'nor are ratings');
select is((select count(*)::int from product_ratings), 0, 'the ratings table stays closed to friends');
select is(react_to_drink('00000000-0000-0000-0000-00000000000a', 'today', 'yum'), false, 'a drink that is not shared gets no reaction');

select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update user_preferences set share_today = true, share_ratings = true, favourite_product_id = 'red-bull-original-250', edited_at = now() + interval '1 second';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select favourite_product_id from list_friends()), 'red-bull-original-250', 'friends see the favourite someone picked');
select results_eq($$select user_id, entry_id, product_id, reactions from friends_today(current_date)$$,
  $$values ('00000000-0000-0000-0000-00000000000a'::uuid, 'today', 'red-bull-original-250', '[]'::jsonb)$$, 'friends see a shared drink');
select is((select count(*)::int from friends_today(current_date - 1)), 0, 'only of the day they ask for');
select results_eq($$select display_name, stars::int from friend_ratings('red-bull-original-250')$$, $$values ('Ada', 4)$$, 'friends see shared ratings');
select is((select count(*)::int from friend_ratings('custom-1')), 0, 'but not of a drink someone added themselves');
select throws_ok($$select react_to_drink('00000000-0000-0000-0000-00000000000a', 'today', 'boo')$$, '23514', null, 'only the known reactions work');
select is(react_to_drink('00000000-0000-0000-0000-00000000000a', 'today', 'yum'), true, 'a friend can react');
select is(react_to_drink('00000000-0000-0000-0000-00000000000a', 'today', 'wow'), true, 'and change it');
select is(react_to_drink('00000000-0000-0000-0000-00000000000b', 'today', 'wow'), false, 'not to a drink of their own');
select throws_ok($$select * from private.reactions$$, '42501', null, 'the app cannot read the table of reactions');
select throws_ok($$select * from private.shared_drinks('00000000-0000-0000-0000-00000000000a')$$, '42501', null, 'nor go around the check for friends');
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
select is((select reactions from friends_today(current_date)), '[{"by": "00000000-0000-0000-0000-00000000000b", "emoji": "wow"}]'::jsonb, 'A sees who reacted, once');

-- C is a friend of A but not of B, and must not learn who B is.
reset role;
insert into private.friendships (requester_id, addressee_id, accepted_at) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a', now());
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000c');
select is((select reactions from friends_today(current_date)), '[{"by": null, "emoji": "wow"}]'::jsonb, 'other friends see the reaction without a name');
select remove_friend('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from friends_today(current_date)) + (select count(*)::int from friend_ratings('red-bull-original-250')), 0, 'after the friendship nothing is shared');
select is(react_to_drink('00000000-0000-0000-0000-00000000000a', 'today', 'yum'), false, 'and nobody else can react');

-- A drink someone added themselves, and one from two days ago, stay private.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update drink_entries set consumed_at = now() - interval '25 hours', edited_at = now() + interval '2 seconds' where id = 'today';
select is((select count(*)::int from friends_today(current_date)), 0, 'a drink stops being shared after a day');
update drink_entries set consumed_at = now(), product_id = null, custom_product_id = 'custom-1', edited_at = now() + interval '3 seconds' where id = 'today';
select is((select count(*)::int from friends_today(current_date)), 0, 'a drink of their own stays private');
update drink_entries set product_id = 'red-bull-original-250', custom_product_id = null, edited_at = now() + interval '4 seconds' where id = 'today';
select is((select count(*)::int from friends_today(current_date)), 1, 'and is shared again as a catalogue drink');
update user_preferences set share_today = false, edited_at = now() + interval '2 seconds';
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from friends_today(current_date)), 0, 'switching sharing off hides it at once');

select is(suggest_drink(' Hell ', 'Classic'), 'sent', 'a missing drink can be sent in');
select throws_ok($$select suggest_drink(' ', 'x')$$, '23514', null, 'it needs a brand');
select is((select string_agg(distinct suggest_drink('Hell', 'n' || i), ',') from generate_series(1, 9) i), 'sent', 'ten a day are fine');
select is(suggest_drink('Hell', 'more'), 'limit', 'an eleventh is not');
select throws_ok($$select * from private.missing_drinks$$, '42501', null, 'the app cannot read what others sent in');
select pg_temp.sign_out();
select throws_ok($$select friends_today(current_date)$$, '42501', null, 'today needs an account');
select throws_ok($$select suggest_drink('a', 'b')$$, '42501', null, 'sending in a drink needs an account');
select throws_ok($$select * from product_ratings$$, '42501', null, 'ratings are closed without an account');

-- So that deleting A has a reaction of A and a tip to clean up.
reset role;
insert into private.missing_drinks (user_id, brand, name) values ('00000000-0000-0000-0000-00000000000a', 'x', 'y');
insert into private.reactions (owner_id, entry_id, user_id, emoji)
  select user_id, id, '00000000-0000-0000-0000-00000000000a', 'yum' from drink_entries where user_id = '00000000-0000-0000-0000-00000000000b' limit 1;

-- Deleting an account removes everything that belongs to it and nothing else.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');
update drink_entries set product_id = null, custom_product_id = 'custom-1', edited_at = now() + interval '3 seconds' where id = 'e1';
select is(pg_temp.earned(), '{first-discovery}', 'a drink of your own counts too');
select lives_ok($$select delete_account()$$, 'A can delete their account');
reset role;
select is(
  (select count(*)::int from auth.users where id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from users where id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from drink_entries where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from custom_products where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from user_product_collection where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from user_achievements where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from private.friend_codes where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from private.friendships)
  + (select count(*)::int from private.blocks)
  + (select count(*)::int from private.reports)
  + (select count(*)::int from product_ratings where user_id = '00000000-0000-0000-0000-00000000000a')
  + (select count(*)::int from private.reactions)
  + (select count(*)::int from private.missing_drinks where user_id = '00000000-0000-0000-0000-00000000000a'),
  0, 'nothing of A is left');
select is((select count(*)::int from drink_entries where user_id = '00000000-0000-0000-0000-00000000000b'), 1, 'B is untouched');

select * from finish();
rollback;

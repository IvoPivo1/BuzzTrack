# Decisions

**The phone comes first, the account follows.** Every screen reads the copy on the phone
and every change is saved there first (`src/data/localRepository.ts`). `src/sync` then
sends changes to Supabase and fetches what other phones saved. Logging a drink therefore
never waits for a connection.

**An account is optional.** Drinks logged without one move into it at the first sign-in.
Sample drinks never do. Signing out removes the account's drinks from the phone, after
checking that everything was sent.

**The newest edit wins, record by record.** Each change carries the time it was made. The
database ignores an edit older than the one it has. A phone never dates a change earlier
than something it has already seen, so a slow clock can't make its edits disappear, and
the database corrects clocks that run far ahead.

**Phones ask for "everything after number N".** Each saved row takes the next number from
one sequence. Writes for one user are lined up by a lock, so a phone can never read past a
change that is still being saved. Timestamps can't promise that.

**Deleted records leave a marker without content**, so other phones learn about the
deletion. Everything reading `drink_entries` directly must skip rows with `deleted_at`.

**Security is in the database.** Tables start closed. Row Level Security limits each user to
their own rows, and the catalogue, collection and achievements are read only for the app.
The key inside the app is public by design. The rules are tested in
`supabase/tests/security.test.sql`.

**The catalogue updates without an app update.** The phone fetches only changed products and
starts from the bundled `catalogue.ts`. Retire a product with `active = false` instead of
deleting it.

**Entries carry their own values.** Name, volume, caffeine and price are copied on to
each entry when it is logged. Editing or deleting a product never rewrites history.

**Days are stored, not computed.** An entry keeps the instant in UTC and also the local
date and time where it was logged. Statistics group by the local date, so travel,
daylight saving and New Year's Eve cannot move a drink.

**Unknown is not zero.** Missing caffeine or price is `null`. Sums leave those entries
out and the screen says how many were left out. `0` means caffeine free or free of charge.

**Money is summed in öre** to avoid rounding drift.

**The collection is derived from the log.** It cannot disagree with it. The app counts it
on the phone, so it is right without a connection. In the database, triggers recount
`user_product_collection` whenever entries change.

**Averages start at the first logged drink**, not at the start of the period. Weekly and
monthly averages appear only after 7 and 28 days.

**The caffeine level stops at 400 mg**, the daily amount EFSA finds no concern for
healthy adults (Scientific Opinion on the safety of caffeine, 2015). It is the user's own
marker, and the app says so. Nothing rewards drinking more.

**Cans are illustrations.** Brand photos need a licence. `imageUrl` on a product replaces
the drawing as soon as one exists.

**The centre button logs by hand.** It becomes Scan when the camera arrives in Phase 3,
with this list as the fallback.

**`victory-native` is held at 42.** From version 43 it needs a Skia package that Expo Go
does not include. Expo SDK 58 bundles `@shopify/react-native-skia` 2.14. On the web, Skia
loads on demand (`LazyBarPlot.web.tsx`).

**Sample drinks are marked.** They fill the app on first launch, carry `isSample`, and can
be removed without touching real entries.

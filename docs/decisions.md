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

**Achievements are derived too**, from the number of different drinks and brands, never from how
many drinks or how much caffeine. Deleting a drink takes back what it earned. The rules exist
twice, in `src/domain/achievements.ts` for the phone and in the `achievements` migration for
`user_achievements`, so change both together. Own drinks count towards achievements, but not
towards the catalogue percentage.

**Sample drinks leave the collection at the first real drink**, so finding cans starts at zero.

**A discovery is celebrated only on the phone that logs it**, and never when drinks arrive
through sync. The celebration is drawn over the app in the root layout, not as a `Modal`,
because iOS can't open one while the log sheet is still closing.

**Flavours are grouped by words** (`flavourFamilies`), so a drink added to the catalogue lands in
the right filter without extra data. There is no sugar free filter: the catalogue doesn't say it
for every drink, and a filter that misses some would mislead.

**Averages start at the first logged drink**, not at the start of the period. Weekly and
monthly averages appear only after 7 and 28 days.

**A running period is compared with the same days of the one before**, never with a whole week, month
or year. When the log doesn't reach back that far, there is no comparison.

**The Wrapped is worked out from the log and not stored.** Every year is therefore always there, also
on a new phone, and correcting a drink corrects its recap. Only the catalogue percentage of an old
year can change, because the catalogue grows. Someone who wants to keep a recap as it was saves the
picture.

**The Wrapped never fills a gap.** It needs three drinks. A slide without figures is left out, a tie is
told as a tie, and there is no favourite when nothing was repeated. Sample and real drinks never mix
in it, and a sample says so on every slide and on the picture.

**The Wrapped shows caffeine, it doesn't celebrate it.** No records, ranks or praise for more.

**The Wrapped moves by itself only for those who want that.** It waits for people who use a screen
reader or prefer less motion, and everyone can pause it.

**The recap picture is made on the phone** from the poster on the last slide, and handed to the
phone's own share sheet. Nothing is uploaded. Saving asks only for permission to add photos.

**The caffeine level stops at 400 mg**, the daily amount EFSA finds no concern for
healthy adults (Scientific Opinion on the safety of caffeine, 2015). It is the user's own
marker, and the app says so. Nothing rewards drinking more.

**Cans are illustrations.** Brand photos need a licence. `imageUrl` on a product replaces
the drawing as soon as one exists.

**The AI suggests, the user decides.** A scan always ends on a confirmation screen, with
other likely products and the full list one tap away. Logging by hand never needs the camera,
a connection or an account.

**The AI never supplies caffeine.** It is not asked for it. It picks from the catalogue, and the
values come from there. A size printed on the can rescales them, a size judged by eye is ignored.
A drink outside the catalogue becomes the user's own product, and they type in the caffeine.

**Scanning goes through our server** (`supabase/functions/scan-drink`), because the AI key
must not be inside the app. Only `recognise.ts` knows the provider, OpenAI.
`SCAN_MODEL` switches the model without a deploy.

**Every scan costs money, so scans need an account and have daily limits:** 40 per user and 300
in total, set in `scan-drink/index.ts`. The database counts them, one at a time, in a table that
deleting scans or an account doesn't reset.

**Photos are not stored.** The phone shrinks them, the function passes them on and forgets
them. OpenAI is told not to store them either, but may keep its abuse logs for up to 30 days.
The scanner tells the user where the photo goes.

**What the AI saw is stored apart from what the user logged.** `drink_scans.result` can't be
changed by the app; `confirmed_product_id` is what they logged. Together they show how often
the AI is right, and on which cans it isn't.

**The whole catalogue is sent with each scan.** That is the most accurate way and cheap with a
few hundred products. With thousands, ask for the brand first and send only its products.

**`victory-native` is held at 42.** From version 43 it needs a Skia package that Expo Go
does not include. Expo SDK 58 bundles `@shopify/react-native-skia` 2.14. On the web, Skia
loads on demand (`LazyBarPlot.web.tsx`).

**The web version opens the camera itself** (`LiveCamera.web.tsx`). `expo-camera` takes what the browser
gives, often 640 by 480, which is too little to read a can. Photos are also shrunk without a full-size
copy there, because Safari limits how large a canvas can be.

**The profile picture is a small text value in the profile row**, not a file in Supabase Storage. At 240
pixels it is about 10 kB. The existing sync, access rules and account deletion then cover it, and no
picture can be left behind or reached by a guessed address.

**Friends find each other with a code, not by name or email.** Nobody can be searched for, and a leaked code
can be replaced. A request always has to be accepted.

**Friends see name, picture, a favourite someone picked and which catalogue cans were found.** Today's drinks and
ratings only from people who switched that on, and never the time, caffeine, money, notes or own drinks. This is
decided in the database functions `list_friends`, `friend_collection`, `friends_today` and `friend_ratings`, so
sharing more or less means changing those, `src/domain/privacy.ts` and the texts in `src/features/friends`.
Friends are listed by name, never ranked.

**Blocking someone is silent, and reporting always blocks.** Someone who was blocked gets the same answer as for a
wrong code. Offensive names are hidden where others see them and not refused when they are saved, because
a refused name would stop that person's phone from syncing. Pictures can't be checked for offensive content
without sending them to another service, so they are only shown once both people have said yes.

**Friends are the one part that needs a connection.** Their data belongs to them, so it is fetched each time and
not kept on the phone. The tables are in the `private` schema, and the app reaches them only through functions.

**Reminders are made by the phone**, not sent from a server, so they need no push service and work
without an account. The settings stay on the phone, because permission is given per phone. The texts ask
to log, never to drink. `expo-notifications` loads only when someone uses reminders.

**An export leaves through the phone's share sheet.** The spreadsheet uses semicolons and decimal commas,
which Excel expects on European computers. The JSON file holds everything.

**The privacy policy has one source,** `src/domain/privacy.ts`, for the app and the web page.

**iPhone and Android phones first.** The app runs on iPads in iPhone size. Real iPad support can be added
later, but the App Store doesn't allow taking it away again.

**Sample drinks are marked.** They fill the app on first launch, carry `isSample`, and can
be removed without touching real entries.

**The app was called BuzzTrack until December 2026.** Another drink tracker on the App Store has that name.
The name comes from `app.json`; `appName.test.ts` finds the few files that need it changed by hand.
Storage keys, the Expo `slug` and the local Supabase `project_id` keep the old one, because changing
the first two would leave the drinks and sign-in already on people's phones behind. Users see none of them.
The repository kept its name too, so the web addresses did not change.

**The website is a promo page, and the web version lives in `/app` on the same address.** A browser keeps
drinks and the sign-in per domain, so a subdomain would have signed everyone out. Home Screen
icons saved before the move still open the top of the site, which sends them on to `/app`.

**There is no leaderboard, and friends never see a total.** Ranking people by cans would reward drinking more.

**Sharing starts with a question, not a switch that is already on.** People with friends are asked once
(`SharingAsk.tsx`). Version 1.0 promised that friends never see when someone drinks, so it needs a yes.

**Reactions are six fixed emoji.** Without text there is nothing to moderate. They are named only for the person who
got them, because two friends of the same person may not know each other.

**Money is never converted.** A price keeps the currency it was paid in. Sums only count the chosen currency and say
how many drinks were left out, as they do for unknown prices. Rates would need a service and change old totals.

**The owner badge is a column the app has no right to write.** Checking a name or email in the app could be faked.

**The sleep note informs and never blocks.** It appears from six hours before the chosen bedtime when the last hours
add up to 100 mg or more. It gives no medical advice, and the profile can switch it off.

**A month's Wrapped is the yearly one with a shorter period** and fewer slides, worked out from the log.

**The widgets get finished texts from the app** (`src/domain/widget.ts`) and never the log. They also get an empty
day for midnight, so they start over without the app. iPhone only, until there is an Android release.

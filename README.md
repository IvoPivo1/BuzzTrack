# Buzzotek

An energy drink tracker that is also a collection game. Log what you drink, see
caffeine and spending add up, and fill a shelf with every can you try.

Built with Expo SDK 58, React Native, TypeScript, Expo Router, Reanimated and
Victory Native. Runs on iOS and Android, and in a browser for previews.

## Run it

You need [Node.js](https://nodejs.org) 22.13 or newer and the Expo Go app on your
phone.

```
npm install
npm start
```

Scan the QR code with the camera (iPhone) or with Expo Go (Android). The phone and
the computer must be on the same Wi-Fi. Press `w` to open it in a browser instead.

| Command | What it does |
| --- | --- |
| `npm test` | Calculation, catalogue and form tests |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm run test:cloud` | Sync and the scan function against a real Supabase, see `supabase/tests` |
| `npx supabase test db` | Database rules: who can read and change what |
| `npm run build:web` | Builds the whole website: the promo page and the web version in `/app` |
| `npm run site` | Makes the privacy, account deletion and support pages in `public`, which the website serves |
| `npm run brand` | Renders the logo and app icons from the paths in `src/components/brand/mark.ts` |

## Accounts and sync

Copy `.env.example` to `.env` and fill in the two values from your Supabase project. Without
them the app still works, keeps everything on the phone and hides accounts.

To develop against a local copy of the backend, start Docker and run `npx supabase start`.
Emails it sends appear at http://127.0.0.1:54324.

A hosted project also needs, under Authentication in the Supabase dashboard:

- Your own SMTP server. The built-in one only writes to members of your Supabase team.
- The emails in `supabase/templates`, for "Confirm signup" and "Reset password". They carry the
  code the app asks for. On the free plan they can be edited once SMTP is set up.
- A minimum password length of 8.

## The camera scanner

The scanner needs the function in `supabase/functions/scan-drink` and an OpenAI API key. Add the
key in the Supabase dashboard under Edge Functions > Secrets, as `OPENAI_API_KEY`. Never put it in
`.env`, which ends up inside the app.

`supabase/tests/scan.test.ts` runs the function against a stand-in for the AI, and explains how to
start it. To see how often the real AI is right, compare `result` with `confirmed_product_id` in
the `drink_scans` table.

## Store builds

Builds are made on Expo's servers (EAS), so an iPhone build needs no Mac. `eas.json` has two profiles:
`preview` makes a file to install directly on an Android phone, `production` is for the stores.

Once per project, with `.env` filled in:

```
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest env:push --environment production --path .env
```

The last line gives the build servers the two public Supabase values. `.env` is not in the repository, and
a build without them stops with a message, because the app would have no accounts or scanner. Then:

```
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform all --profile production
npx eas-cli@latest submit --platform ios
```

The texts, privacy answers and age answers for both stores are in [docs/store-listing.md](docs/store-listing.md).
The app ids `com.buzzotek.app` in `app.json` can't be changed after the first release.

## Website

https://buzzotek.app is a promo page, written by hand in `site/`. The browser version of the app, for people
without an iPhone, is at https://buzzotek.app/app. It used to be at the top, so `vercel.json` forwards its old
addresses. Keep that for `/friends`: the invites that the iPhone app sends use it. `vercel.json` also holds everything Vercel needs: import
the repository there and add the two values from `.env.example` as environment variables. Every merge to
`main` then updates the site. Reminders and making the Wrapped picture only exist in the phone app.

`npm run build:web` makes the same files in `dist`.

## Reports

People can report a friend's name or picture. Nothing announces a report, so look regularly: Apple asks for
timely answers. In the Supabase dashboard, open the SQL editor:

```sql
select * from private.reports order by created_at;
-- Take away an offensive name and picture. The second line makes this win over the copy on the person's phone.
update public.users set display_name = '', avatar = null, edited_at = now() where id = '<reported_id>';
update public.user_preferences set edited_at = now() where user_id = '<reported_id>';
-- Done with it.
delete from private.reports where id = <id>;
```

To keep someone out, ban the user under Authentication > Users. Words that hide a name are in
`private.blocked_words` and can be changed without a new version of the app.

## Missing drinks

Tips from "My drink is missing" land in a table. Look at what is asked for most:

```sql
select brand, name, count(*), string_agg(nullif(details, ''), ' / ') from private.missing_drinks
group by brand, name order by count(*) desc;
-- Added or not wanted.
delete from private.missing_drinks where brand = '<brand>' and name = '<name>';
```

## Owner badge

The badge beside a name belongs to an account and can only be given here:

```sql
update public.users set badge = 'owner', edited_at = now() where id = '<user id from Authentication > Users>';
```

## Widgets

`src/features/widgets` holds the iPhone widgets. They need a real build: Expo Go has none, and the app skips them
there. A widget appears after the app has been opened once. The first build with them asks to create
an app group and a second app id, `com.buzzotek.app.widgets`. Answer yes to both.

## Where things are

```
src/app          Screens. Every file is a route.
src/features     Parts that belong to one screen or flow.
src/components   Reusable parts: ui, drinks, charts, forms, brand.
src/domain       Types and calculations. Plain TypeScript, fully tested.
src/data         Catalogue, sample drinks and storage on the phone.
src/sync         Keeps the phone and the account equal. Plain TypeScript, fully tested.
src/cloud        Supabase: sign-in, the scanner and the calls sync needs.
src/state        App state on top of the storage.
src/theme        Colours, type, spacing and haptics.
site             The promo page at buzzotek.app.
supabase         Database tables, access rules, the scan function, emails and their tests.
```

Design and architecture choices are explained in [docs/decisions.md](docs/decisions.md).

## Status

Version 1.0 is on the App Store. Version 1.1 needs the newest migration in the database before anyone gets it.

Buzzotek is not affiliated with any drink brand. Brand names are used only to
identify products, and the can pictures are our own illustrations. Caffeine values
come from the sources named in `src/data/catalogue.ts` and need a check against the
manufacturers' labels.

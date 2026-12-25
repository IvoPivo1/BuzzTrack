# Decisions

**Storage sits behind one interface.** `src/data/repository.ts` lists everything the
app needs from storage. Phase 1 uses `localRepository.ts`. The Supabase version
implements the same interface and is switched in `src/data/index.ts`; screens do not
change.

**Entries carry their own values.** Name, volume, caffeine and price are copied on to
each entry when it is logged. Editing or deleting a product never rewrites history.

**Days are stored, not computed.** An entry keeps the instant in UTC and also the local
date and time where it was logged. Statistics group by the local date, so travel,
daylight saving and New Year's Eve cannot move a drink.

**Unknown is not zero.** Missing caffeine or price is `null`. Sums leave those entries
out and the screen says how many were left out. `0` means caffeine free or free of charge.

**Money is summed in öre** to avoid rounding drift.

**The collection is derived from the log.** It cannot disagree with it. Phase 2 stores
it in `user_product_collection` as the spec asks, maintained from entries.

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

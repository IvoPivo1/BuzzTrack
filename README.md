# BuzzTrack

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
| `npm run brand` | Renders the logo and app icons from the paths in `src/components/brand/mark.ts` |

## Where things are

```
src/app          Screens. Every file is a route.
src/features     Parts that belong to one screen or flow.
src/components   Reusable parts: ui, drinks, charts, forms, brand.
src/domain       Types and calculations. Plain TypeScript, fully tested.
src/data         Catalogue, sample drinks and storage.
src/state        App state on top of the storage.
src/theme        Colours, type, spacing and haptics.
```

Design and architecture choices are explained in [docs/decisions.md](docs/decisions.md).

## Status

Phase 1 of 6, foundation and MVP. Data is stored on the phone. Accounts and sync
(Phase 2), the camera scanner (Phase 3), locked cans and achievements (Phase 4) and
the yearly recap (Phase 5) come next.

BuzzTrack is not affiliated with any drink brand. Brand names are used only to
identify products, and the can pictures are our own illustrations. Caffeine values
come from the sources named in `src/data/catalogue.ts` and need a check against the
manufacturers' labels before a public release.

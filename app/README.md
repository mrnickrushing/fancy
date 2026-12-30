# Oh! You Fancy Focaccia — the order book, on a phone

Amanda's admin, as an app. It talks to the same Express + Postgres server the
website runs on, and shows the same order book as `/admin` — accept an order at
the market without opening a laptop, and hear about a new one the moment it
arrives.

It is an **owner's app**. Customers order from the website; nothing here is for
them.

## What it does

| | |
|---|---|
| **Today** | What is waiting on you, what is wanted today, what is still owed, and the next thirty days |
| **Orders** | The whole book — search, filter by status, sort; write an order in by hand |
| **Order detail** | Accept or decline, set the total, record payments as they come in, send the confirmation or a receipt, write a one-off email, edit the details, cancel or delete |
| **Customers** | Who keeps coming back, what they have spent, and every order they have placed |
| **Days off** | Block a range and it disappears from the order form |
| **Bill of fare** | Prices, descriptions, and what is available this week — the same menu the website reads |
| **Reviews** | Nothing reaches the website until it is approved here |
| **Settings** | Notice period, deposit, the wording about paying, the email outbox, your password |

New website orders arrive as a push notification.

## How it is built

Expo with `expo-router` and TypeScript. `@tanstack/react-query` keeps what the
server said; everything else is the platform's own — `fetch` for requests,
`useSyncExternalStore` for the signed-in state, `expo-secure-store` for the
keychain, `@expo/vector-icons`' Feather set for the glyphs. The three faces are
the website's own — Bodoni Moda, EB Garamond, Italianno — and `kit/ink.ts`
holds the colours.

The look is a printed bill of fare: a script masthead over a double rule,
ruled ledger rows, leader dots running to the figures, and stamped buttons.

```
rooms/                    expo-router routes (the router root, set in app.json)
  _layout.tsx             fonts, react-query, the sign-in gate, update check
  door.tsx                sign-in
  (counter)/              Today · Orders · Customers · Days off · More
                          (bill of fare, reviews and settings, reached from More)
  ticket/[number].tsx     one order: its track, then Bread · Money · Letters · Details
  regular/[key].tsx       one customer and their history
  write-in.tsx            an order taken in person: the basket, then who and when
  fresh.tsx               the version, and checking for an update
kit/
  wire.ts                 the requests, and the pass they carry
  bakehouse.ts            every server call, named for what it does
  larder.ts               the react-query hooks
  keyring.ts              signing in and out, kept in the keychain
  bells.ts                push notifications
  shapes.ts               what the server sends
  reckon · calendar · journey · bench · sift · pictures
                          money, days, an order's stages, what to bake next,
                          search and sorting, which photo goes with a bake —
                          the parts worth testing (kit.test.ts)
  ink.ts                  colours, faces, spacing
  ui/                     Paper, Stamp, Field, Sheet, Bits, Crest, Veil
```

## Signing in

There is no separate sign-in endpoint. The server checks HTTP Basic on every
`/api/admin` request, so a successful read *is* the sign-in, and the credentials
have to be kept — they live in the keychain by way of `expo-secure-store`.

Use the same username and password as the website's admin page. Changing the
password in Settings changes it in both places at once, and signs out any
browser session that was open.

## Running it

```bash
cd app
npm install
npx expo start
```

Press `i`, `a`, or scan the code with Expo Go. The app talks to the live
bakery unless `EXPO_PUBLIC_API_URL` says otherwise — set it to
`http://localhost:3000` to work against the website running on this computer
(see `.env.example`). `npx expo start --web` draws the pages in a browser for
looking at; there the sign-in lasts as long as the tab.

## Checks

```bash
npm run typecheck
npm test           # vitest, over kit/kit.test.ts
npx expo-doctor
```

## Building and shipping

| | |
|---|---|
| Expo project | `@rushingtechnologies/ohyoufancyfocaccia-admin` (`05ee10d4-e4eb-4a78-a1ca-d6d35874adbf`) |
| Bundle identifier | `com.nickrushing.ohyoufancyfocaccia`, iOS and Android alike |
| App Store Connect | Apple ID `6811223231`, listed as **Bread Lady** |
| Apple team | `PH4AKDQ4Q7` |
| OTA channel | `production`, `runtimeVersion` following `appVersion` |

iOS is the shipping target. `app.json` carries an Android block and every
screen is cross-platform, but nothing is registered in Play Console and
`eas.json` has only the iOS production profile. Adding them later costs a key and a
profile, not a rewrite.

The store listing is **Bread Lady**, and `expo.name` matches it, so the name
under the icon on Amanda's phone is the name in the App Store. The repository,
the slug and the bundle identifier all still say `ohyoufancyfocaccia`; they are
identifiers rather than names, and renaming a slug or a bundle id costs more
than it is worth.

The App ID carries the **Push Notifications** capability, which is what lets
Expo mint a token for it. Its Broadcast sub-capability is deliberately off.

```bash
cd app
eas build --platform ios --profile production            # build
eas build --platform ios --profile production --auto-submit  # build and send to TestFlight
eas update --channel production --message "..."          # OTA, no review
```

The first build asks for signing credentials. `ios.credentialsSource` is
`remote`, so EAS keeps the distribution certificate and the push key; it needs
to authenticate with Apple once to create them.

Once a new version can be downloaded from the App Store, set `IOS_APP_VERSION` on
the website's Railway service to it (see `DEPLOY.md`). Older copies then stop at a
"There's an update!" page (`kit/ui/NewEdition.tsx`) until they are updated.

Before shipping:

```bash
npm run typecheck && npm test && npx expo-doctor
```

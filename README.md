# Vega Rey AI

A minimal chat client for iOS and Android. Two screens carry the whole product:
a chat thread, and a drawer of recent chats.

Built with Expo (React Native) and TypeScript. It runs **with no backend** — out
of the box, replies are generated on-device and streamed through the same
pipeline a real model would use, so every screen is usable before an API exists.

```bash
npm install
npx expo start               # press a / i, or scan the QR with Expo Go
```

---

## What's in it

| | |
|---|---|
| **Streaming replies** | Token-by-token over SSE, with stop and retry |
| **Recent chats** | Drawer grouped by date and searchable; long-press a row to pin or delete |
| **Attachments** | Photo library, camera, and arbitrary files — copied into app-owned storage |
| **Model switcher** | Changed inline from the composer, not buried in settings |
| **Offline-first** | SQLite on device; threads and messages survive a restart |
| **Light + dark** | Follows the system, every value from one token file |
| **Markdown replies** | Headings, lists, code blocks, tables, inline code |

Replies are set in [Newsreader](https://fonts.google.com/specimen/Newsreader) at
a reading measure; the chrome stays sans. The intent is that the answer is the
only thing on screen asking to be read.

## Project status

This is a **complete front end against a mock backend**. Nothing is stubbed in
the UI — streaming, persistence, attachments and error states all work. What
isn't here is a server.

| Area | State |
|---|---|
| Chat, threads, settings, attachments | Done |
| Streaming + SSE parser | Done, exercised by a local mock |
| Real backend | Not included — one env var away (below) |
| Attachment **upload** | Not implemented. Metadata goes over the wire; bytes stay on device |
| Auth | A token store and a stub `useSession`; wire to your own sign-in |
| Server-side thread sync | `src/api/endpoints/threads.ts` exists, unused — the app runs from local SQLite |

## Requirements

- Node 22.13+ (Expo 58 declares `^22.13 || ^24.3 || ^26 || >=27`)
- [Expo Go](https://expo.dev/go) on a phone, or an Android/iOS emulator

## Connecting a backend

```bash
cp .env.example .env     # EXPO_PUBLIC_API_URL=https://api.example.com
npx expo start
```

With `EXPO_PUBLIC_API_URL` unset the app stays in mock mode. Set it and the same
code path switches to your server — no other change.

The app sends `POST /v1/chat/stream` and expects `text/event-stream` back. The
parser accepts any of these event shapes and stops on `data: [DONE]`:

```jsonc
{"delta": "..."}
{"text": "..."}
{"content": "..."}
{"choices": [{"delta": {"content": "..."}}]}      // OpenAI-style
```

## Scripts

These are the canonical commands. `package.json` also defines `npm start`,
`npm test`, `npm run typecheck` and `npm run lint` as aliases — note that
`npm start` passes `-c`, so it clears the Metro cache every time.

```bash
npx expo start               # dev server
npx expo start --android     # or --ios, --web
npx expo start --clear       # same, but wipe the Metro cache first

npx jest                     # 62 tests, 13 suites
npx tsc --noEmit             # typecheck
npx expo lint                # lint
npx expo-doctor              # dependency + config health
```

## Layout

```
app/        routes only — each file reads params and renders a feature screen
src/
  features/ chat, threads, settings, auth — screens plus their own components
  api/      HTTP client, SSE parser, endpoints
  db/       SQLite schema, append-only migrations, repositories
  store/    zustand stores (chat, threads, settings)
  ui/       design-system primitives and icons, no app logic
  theme/    tokens and the light/dark provider
  lib/      small pure helpers
```

The rule that keeps it from rotting: **`app/` holds routes, `src/features/`
holds screens.** Features never import from each other — anything two of them
share moves up into `src/ui`, `src/lib` or `src/store`.

## Engineering notes

Things here that are non-obvious, and the reason behind each.

**Routing has a render test, on purpose.** expo-router v6 renders only the
screens a drawer or tabs layout *declares*. An undeclared route leaves the
navigator blank while the app still typechecks, bundles and starts — nothing
but a render test catches it. Add a route under `app/(app)/` and you must
declare it in [`app/(app)/_layout.tsx`](app/%28app%29/_layout.tsx) too.
See [`__tests__/routing.render.test.tsx`](__tests__/routing.render.test.tsx).

**Streaming doesn't re-render the list.** React Native's global `fetch` buffers
the whole body, so streaming uses `expo/fetch`, whose `response.body` is a real
`ReadableStream`. The in-flight reply is kept out of the message list — it lives
in `chatStore.streamText`, and only `StreamingMessage` subscribes, so an
arriving token re-renders one bubble. Auto-scroll runs off a store subscription
that scrolls imperatively and coalesces to one scroll per frame, costing zero
re-renders, and stops following the moment you scroll away from the bottom.

**Android is edge-to-edge, so the window doesn't resize for the keyboard.**
Since SDK 54 the system dispatches insets and the app must consume them;
`KeyboardAvoidingView` doesn't, so a bottom-pinned composer ends up behind the
keys. [`useKeyboardInsets`](src/features/chat/hooks/useKeyboardInsets.ts) uses
Reanimated's `useAnimatedKeyboard` instead, shrinking the thread on the UI
thread. Reanimated marks that hook deprecated in favour of
`react-native-keyboard-controller`, which ships native code and therefore
cannot run in Expo Go — switch once this moves to a development build.

**Fonts are loaded per cut, not per family.** `@expo-google-fonts/newsreader`'s
root index re-exports all fourteen cuts as `require()`d assets and Metro cannot
shake a `require` out, so importing it ships ~1.7 MB to render four.
[`src/theme/fontAssets.ts`](src/theme/fontAssets.ts) imports each cut by
subpath and is typed so that naming a cut in the tokens without loading it is a
compile error — otherwise Android silently renders the regular weight.

**Persistence degrades instead of crashing.** `expo-sqlite` runs
`requireNativeModule('ExpoSQLite')` at module scope, so on a runtime without it
the throw happens while the root layout is still evaluating and takes the whole
app down. [`src/db/sqlite.ts`](src/db/sqlite.ts) loads it behind a guard; every
repository short-circuits on `persistenceAvailable`, so the app runs fully in
memory and only loses saved history.

**All design values live in one file.** Colour, spacing, radius, type and motion
come from [`src/theme/tokens.ts`](src/theme/tokens.ts) and nothing else
hardcodes them. User turns are right-aligned blocks, assistant turns are
full-bleed text under a rule — containers on one side only is what stops a
thread reading like a messenger app.

## Platforms

`a` (Android) and `i` (iOS) are the real targets. `w` opens a browser preview,
useful without an emulator, but with **no persistence**: SQLite on web is WASM
in a worker needing `SharedArrayBuffer`, which requires cross-origin isolation
the dev server doesn't set. The UI works fully; nothing survives a reload.

## Native builds

```bash
npx expo prebuild                             # generates ios/ and android/
npx eas-cli@latest build -p android --profile preview
```

## Troubleshooting

**`Cannot find native module 'ExpoSQLite'`** — the runtime lacks a native module
the JS asked for. The app still runs, without saved history. In order: restart
with `npx expo start --clear`; reinstall Expo Go so its SDK matches this
project's; failing that, use a development build, which compiles exactly the
modules the project declares rather than relying on a prebuilt shell.

**A new screen renders blank** — it probably isn't declared in
[`app/(app)/_layout.tsx`](app/%28app%29/_layout.tsx). See *Engineering notes*.

## License

MIT — see [LICENSE](LICENSE).

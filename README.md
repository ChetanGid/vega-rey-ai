# Vega Rey AI — mobile app

Native iOS + Android chat client, built with Expo (React Native) and TypeScript.
Minimal by design: the chat screen and the recent-chats drawer are the whole app.

## Run it

```bash
npm install
npm start            # then press i / a, or scan the QR with Expo Go
```

With no `EXPO_PUBLIC_API_URL` set the app runs in **mock mode**: replies are
generated on the device and streamed through the same pipeline a real model
would use, so every screen is usable before the backend exists.

To point it at a real backend:

```bash
cp .env.example .env     # set EXPO_PUBLIC_API_URL=https://api.example.com
npm start
```

The app expects `POST /v1/chat/stream` to return `text/event-stream`. The parser
accepts `{"delta":"..."}`, `{"text":"..."}`, `{"content":"..."}` or the
OpenAI-style `{"choices":[{"delta":{"content":"..."}}]}`, and stops on
`data: [DONE]`.

## Checks

```bash
npm run typecheck    # tsc --noEmit
npm test             # jest
```

`__tests__/routing.render.test.tsx` mounts the real route tree. Keep it:
**expo-router v6 renders only the screens a drawer or tabs layout declares.**
An undeclared route leaves the navigator blank while the app still typechecks,
bundles and starts — so the only thing that catches it is a render test. If you
add a route under `app/(app)/`, declare it in
[app/(app)/_layout.tsx](app/(app)/_layout.tsx) too.

## Platforms

`npm start` then `a` (Android) or `i` (iOS) is the real target. `w` opens a
browser preview, which is useful on a machine with no emulator but has **no
persistence**: SQLite on web runs as WASM in a worker needing
`SharedArrayBuffer`, which requires cross-origin isolation the dev server does
not set. So `persistenceAvailable` in
[src/db/sqlite.ts](src/db/sqlite.ts) is false there and every repository call
short-circuits — the UI works fully, nothing survives a reload.

## Native builds

```bash
npx expo prebuild                      # generates ios/ and android/
npx eas build -p android --profile preview
```

## Layout

```
app/        routes only — each file reads params and renders a feature screen
src/
  features/ chat, threads (recents), settings, auth — screens + their components
  api/      HTTP client, SSE stream parser, endpoints
  db/       SQLite schema, migrations, repositories
  store/    zustand stores (chat, threads, settings)
  ui/       design-system primitives + icons, no app logic
  theme/    tokens and the light/dark provider
  lib/      small pure helpers
```

The rule that keeps this from rotting: **`app/` holds routes, `src/features/`
holds screens.** Anything two features share moves up into `src/ui`, `src/lib`
or `src/store` — features never import from each other.

## Keyboard handling (Android edge-to-edge)

From SDK 54 Android is always edge-to-edge, which means the window **does not
resize** when the keyboard opens — the system dispatches insets and the app must
consume them. React Native's own `KeyboardAvoidingView` doesn't, so a composer
pinned to the bottom ends up hidden behind the keys.

[useKeyboardInsets](src/features/chat/hooks/useKeyboardInsets.ts) handles it with
Reanimated's `useAnimatedKeyboard`: the thread area shrinks by the keyboard
height on the UI thread, and the composer drops its gesture-bar inset while the
keyboard covers that strip.

Reanimated marks that hook deprecated in favour of
`react-native-keyboard-controller`, which is the better long-term answer. It is
deliberately **not** used here: it ships native code, so it cannot run in Expo
Go. Switch to it once this app moves to a development build.

## Design notes

- All colour, spacing, radius, type and motion values live in
  [src/theme/tokens.ts](src/theme/tokens.ts). Nothing else hardcodes them.
- User turns are right-aligned tinted bubbles; assistant turns are full-bleed
  text with no bubble. Bubbles on one side only is what stops the thread reading
  like a messenger app.
- The accent colour appears on the send button and active states, nowhere else.
- Motion is ~140–260ms and flat, rather than the platform's default spring.

## How streaming stays smooth

React Native's global `fetch` buffers the whole response body, so streaming uses
`expo/fetch`, whose `response.body` is a real `ReadableStream`.

The in-flight reply is **not** stored in the message list. It lives in
`chatStore.streamText`, and only `StreamingMessage` subscribes to it — so a token
arriving re-renders one bubble instead of the list. Auto-scroll is driven by a
store subscription in `useAutoScroll`, which scrolls imperatively and coalesces
to one scroll per frame, so following the stream costs no re-renders at all.
It stops following as soon as you scroll away from the bottom.

## What's deliberately left for you

- `src/features/auth/` is a token store plus a stub `useSession` — wire it to
  your real sign-in.
- `src/api/endpoints/threads.ts` syncs threads server-side; the app currently
  works entirely from local SQLite.
- Attachments, voice input and message editing have no UI yet.

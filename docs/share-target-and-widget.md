# Share target and home widget — what is here and what is not

This note exists because one of the nine features on this branch cannot be
finished in JavaScript, and a half-built version that looked finished would be
worse than a clear account of where it stops.

## What works now

A screen at `/share` that takes text, shows it, and offers:

- **Ask in a new chat** — opens a new thread with the text quoted in the
  composer and the cursor below it.
- **Add to a project** — the same, filed under a project so its instructions
  apply.

It does not send anything. Shared text is rarely the question; it is what the
question is about, so the composer is left open to type it.

Reachable two ways:

- the deep link `vegarey://share?text=...`, which works today in Expo Go and in
  any build — `android.intentFilters` in `app.json` declares it, and the
  `scheme` was already set;
- from anywhere in the app that wants to hand a quote to a new chat, through
  `useDraftStore`.

Try it with the dev server running:

```sh
npx uri-scheme open "vegarey://share?text=Rounding%20half%20to%20even" --android
npx uri-scheme open "vegarey://share?text=Rounding%20half%20to%20even" --ios
```

Covered by `__tests__/share.test.ts`: the cap, blank input, duplicate query
parameters, line-ending normalisation, and the draft being consumed exactly
once.

## What is not here

**Appearing in the system share sheet.** When another app shares text it sends
an Android `ACTION_SEND` intent, or on iOS calls a Share Extension. Neither
arrives as a URL, so neither can reach a React Native screen without native
code:

- Android needs an `ACTION_SEND` / `text/plain` intent filter **and** native
  code to read `Intent.EXTRA_TEXT` and hand it to JS. The declarative
  `intentFilters` field cannot express the second part.
- iOS needs a Share Extension: a separate target, with its own bundle id,
  entitlements and app group, that writes the shared text where the app can
  read it.

**The home screen widget.** WidgetKit on iOS and an App Widget provider on
Android. Both are native by definition — there is no JavaScript in a widget.

## Why that stops here

All three need a config plugin plus Swift and Kotlin, and then a development
build (`npx expo run:android`, `eas build --profile development`) to run at
all. Expo Go ships a fixed set of native modules and cannot load them.

Nothing on this machine can build or run that, so the code could be written but
not compiled, not launched, and not tested — it would be committed on the claim
that it works. The rest of the branch is verified; this would not be, and it
would not be obvious from the outside which was which.

## Picking it up

1. `npx expo prebuild` to generate `android/` and `ios/`, or write a config
   plugin so continuous native generation keeps producing them.
2. Android: add the `ACTION_SEND` filter to the manifest and a small activity
   or module that forwards `EXTRA_TEXT` to `vegarey://share?text=...`. The
   screen it lands on already exists.
3. iOS: add a Share Extension target writing to a shared app group, and read it
   on launch.
4. Widgets: a WidgetKit extension and an `AppWidgetProvider`, each opening
   `vegarey://` — which is all the widget in the mockup did.

The receiving end is done, so step 2 and 3 only have to deliver a string to a
URL that already works.

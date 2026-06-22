# PrepBuddy — Mobile (Android & iOS) Build Guide

PrepBuddy is now a hybrid app: the **same React + Vite + Supabase codebase** powers
the web preview *and* native Android & iOS apps via **Capacitor 6**.

> ✅ 100% of your existing screens, business logic, Supabase auth, database,
> RLS, edge functions, OCR & PDF pipeline are preserved. The mobile app is the
> same web app, wrapped in a native shell with native plugins for camera,
> haptics, status bar, splash screen, share sheet and keyboard handling.

---

## 1. Prerequisites

| Tool | Min Version | Notes |
|------|-------------|-------|
| **Node.js** | **20 LTS** (works with Capacitor 6) | The preview ships with Node 20. For Capacitor 8 upgrade later you'd need Node 22+. |
| **Yarn** | 1.x | The project uses `yarn`. |
| **Android Studio** | Iguana (2023.2.1) or newer | Includes Android SDK 34, Gradle 8.x. |
| **JDK** | 17 | Bundled with recent Android Studio. |
| **Xcode** | 15 or newer | Only required for iOS. macOS only. |
| **CocoaPods** | 1.14+ | Install with `sudo gem install cocoapods`. iOS only. |

---

## 2. One-time setup

```bash
cd frontend
yarn install --ignore-engines      # installs all web + Capacitor deps
yarn build                         # builds the Vite app into ./dist
npx cap sync                       # copies dist into android/ and ios/
```

The Android and iOS native projects are already generated in this repo at
`frontend/android/` and `frontend/ios/` — they're checked into git so your build
machine doesn't need to regenerate them.

---

## 3. Daily workflow

Whenever you change web code (React / Tailwind / TS):

```bash
yarn build && npx cap sync     # or just: yarn cap:sync
```

To open the native IDE:

```bash
yarn cap:android   # opens Android Studio
yarn cap:ios       # opens Xcode (macOS only)
```

To run on a physical device or emulator from the CLI:

```bash
yarn cap:run:android
yarn cap:run:ios
```

---

## 4. App identity

Configured in `capacitor.config.ts`:

```
appId:    com.prepbuddy.app     # bundle ID used on both stores
appName:  PrepBuddy
webDir:   dist
```

To change the bundle ID later: edit `capacitor.config.ts`, then run
`npx cap sync`. For Android you may also need to refactor the Java package
in Android Studio.

---

## 5. App icons & splash screen

Drop two source assets into `frontend/resources/`:

- `icon.png` — **1024×1024 px** square, no rounded corners (the OS adds them).
- `splash.png` — **2732×2732 px** with the logo centered in the middle 30%.

Then regenerate all sizes for every platform:

```bash
yarn cap:assets
```

The script writes correctly-sized icons and splash images into both
`android/app/src/main/res/` and `ios/App/App/Assets.xcassets/`.

---

## 6. Building a release

### Android — Google Play AAB

```bash
yarn build && npx cap sync android
cd android
./gradlew bundleRelease
# → android/app/build/outputs/bundle/release/app-release.aab
```

Then sign it with your upload keystore and upload via Play Console.
[Official guide](https://capacitorjs.com/docs/android/deploying-to-google-play)

### iOS — App Store IPA

```bash
yarn build && npx cap sync ios
yarn cap:ios       # opens Xcode
```

In Xcode:

1. Select the `App` target.
2. Set your Team and Bundle Identifier under *Signing & Capabilities*.
3. Choose **Any iOS Device (arm64)** in the destination dropdown.
4. **Product → Archive**.
5. Distribute via App Store Connect.

[Official guide](https://capacitorjs.com/docs/ios/deploying-to-app-store)

---

## 7. Native plugins in use

| Plugin | Used for |
|--------|----------|
| `@capacitor/app` | Hardware back button on Android, app state events. |
| `@capacitor/camera` | "Take photo" + "Pick from gallery" on the Home screen. |
| `@capacitor/filesystem` | Save exported quiz PDFs to Documents folder. |
| `@capacitor/haptics` | Tactile feedback on answer submit & MCQ selection. |
| `@capacitor/keyboard` | Auto-resize content, hide bottom tab bar when typing. |
| `@capacitor/preferences` | Reserved for native settings cache (future). |
| `@capacitor/share` | Native share sheet for results / PDFs (future). |
| `@capacitor/splash-screen` | Branded launch screen. |
| `@capacitor/status-bar` | Violet status bar matching the brand. |
| `@capacitor/browser` | In-app browser for Supabase OAuth on iOS. |
| `@capacitor/network` | Reserved for offline UX (future). |

All plugins gracefully **no-op on the web** thanks to the `isNative()` guard in
`src/lib/platform.ts`, so the browser preview keeps working identically.

---

## 8. Supabase + OAuth on native

The Supabase client already uses `localStorage` for session persistence
(`src/integrations/supabase/client.ts`), which works inside the Capacitor
WebView. The publishable key and URL are read from `frontend/.env`:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

These get baked into the bundle at build time, so make sure they're correct
**before** running `yarn build`.

For **Google OAuth** redirects to work inside the WebView, add
`com.prepbuddy.app://` (or your custom scheme) to the Supabase project's
allowed redirect URLs.

---

## 9. Common gotchas

| Symptom | Fix |
|---------|-----|
| White screen after launch | Forgot to `npx cap sync` after `yarn build`. |
| `class file has wrong version` | Use **JDK 17**, not 21 — check Android Studio's SDK settings. |
| Camera button does nothing | The camera permission was denied — uninstall & reinstall to re-prompt. |
| iOS build can't find pods | `cd ios/App && pod install` after a clean `cap sync`. |
| Bottom nav covers content | Already handled by `index.css` `padding-bottom`. If you added a new page wrapper without `<main>`, copy the existing pattern. |

---

## 10. What changed in the codebase

Files added:

- `capacitor.config.ts`
- `src/lib/platform.ts` — native vs. web detection
- `src/lib/haptics.ts` — Capacitor Haptics wrapper
- `src/lib/nativeCapture.ts` — native camera / gallery → `File`
- `src/components/mobile/BottomNav.tsx` — persistent bottom tab nav
- `src/components/mobile/MobileBootstrap.tsx` — status bar, back-button, splash-hide
- `public/manifest.webmanifest` — also makes the web app installable as a PWA

Files modified (additive only — no functionality removed):

- `src/App.tsx` — mounts MobileBootstrap + BottomNav
- `src/index.css` — safe-area, tap-target, native-shell tweaks
- `src/components/quiz/FileUpload.tsx` — camera / gallery buttons on mobile
- `src/components/quiz/QuizEngine.tsx` — haptic feedback on submit / select
- `src/pages/Index.tsx` — compact mobile header (bottom nav handles the rest)
- `index.html` — viewport `viewport-fit=cover`, theme color, PWA manifest link
- `package.json` — `cap:*` scripts

Nothing was removed. The Supabase client, auth hook, quiz generator,
PDF/OCR pipeline, leaderboard, scoreboard, history, and profile pages are
unchanged.

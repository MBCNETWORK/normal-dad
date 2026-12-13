# Capacitor (iOS) notes

Needs: a Mac with Xcode, an Apple Developer account (US$99/yr), Node 20+. Capacitor iOS = WKWebView in a native Xcode project.

## One-time setup
```bash
npm i @capacitor/core @capacitor/ios
npm i -D @capacitor/cli
npx cap init "Normal Dad" com.mindandbodyofchrist.normaldad --web-dir=dist   # use your real bundle id
npm i @capacitor/haptics @capacitor/app @capacitor/splash-screen @capacitor/status-bar
npx cap add ios
```
Example `capacitor.config.ts` (cap init generates it; adjust):
```ts
import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.mindandbodyofchrist.normaldad',
  appName: 'Normal Dad',
  webDir: 'dist',
  ios: { contentInset: 'never', backgroundColor: '#0b0d12' },
  // NEVER set server.url to a remote site for release builds - app must bundle its code (Guideline 2.5.2 / 4.2).
};
export default config;
```

## Every build
```bash
BASE_PATH=/ npm run build   # Capacitor serves from capacitor://localhost, so base must be '/' or './'
npx cap sync ios
npx cap open ios            # Xcode: set Team + signing, bundle id, version/build, icons (1024 App Store icon), launch screen
```
Xcode: select a real device -> Run. Then Product > Archive > Distribute App > App Store Connect. Test via TestFlight before submitting.

## Pass Guideline 4.2 (not "a repackaged website") - ship at least these native bits
- Game Center (leaderboards/achievements) via a plugin or a small custom Swift plugin
- Haptics (`@capacitor/haptics`) on collect/hit/UI
- StoreKit IAP (e.g. remove ads / cosmetic pack) if you monetize - digital goods must use IAP
- Fully offline play, local save, native splash, safe-area-aware UI, proper icon/launch screen
- Real game depth: progression, multiple levels, lasting replay value; polished App Store screenshots
- Never load the game from a remote URL; bundle everything in the app

## iOS web-view gotchas
- Audio: resume AudioContext on first touch (done in src/audio.js); set Info.plist audio session if you need playback with the silent switch on.
- Safe areas: use env(safe-area-inset-*) (done in index.html); viewport-fit=cover.
- Orientation: set in Xcode target > Deployment Info (and Info.plist UISupportedInterfaceOrientations).
- Service worker is not needed inside Capacitor; harmless but you can skip registering when `Capacitor.isNativePlatform()`.
- Disable pinch-zoom/rubber-banding (done via CSS/meta). Add `UIRequiresFullScreen` for iPad if you don't support multitasking.

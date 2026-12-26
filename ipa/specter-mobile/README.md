# Specter Mobile — native iOS build (Capacitor 9)

Capacitor 9.2.1 shells `../specter-simulator` into a real iPhone app: an Xcode project using Swift Package Manager (no CocoaPods), iOS 16+, iPhone, portrait, dark UI, full-screen `WKWebView`, its own app icon and launch screen. The native project is committed under `ios/`, so `npx cap add ios` is never needed.

- Bundle ID: `com.specter.walletsimulator`
- Display name: `Specter Wallet`
- Native entry: `app.html` (`server.appStartPath`), copied to `ios/App/App/public/` by `npx cap sync ios`
- Everything is local. No real keys, chains, or transactions. **SIMULATION ONLY.**

## Option A — GitHub Actions builds the IPA (no Mac needed)

The workflow lives at the repository root: `.github/workflows/ios-ipa.yml`.

1. Create a new GitHub repository and upload this bundle's contents so the repo root contains `.github/`, `specter-mobile/`, and `specter-simulator/`.
2. Push to `main` (or open **Actions → Build iOS IPA → Run workflow**). The job runs on `macos-latest` with Node 24 and Xcode:
   `npm ci` → `npx cap sync ios` → `bash scripts/build-ipa.sh` → uploads the `Specter-unsigned-ipa` artifact.
3. Open the finished workflow run and download **Artifacts → Specter-unsigned-ipa** (a zip containing `Specter-unsigned.ipa`).
4. Sign and install it on your iPhone from Windows with **Sideloadly** (sideloadly.io) or **AltStore / SideStore** (altstore.io):
   - Install Sideloadly, connect the iPhone by cable, drag `Specter-unsigned.ipa` in, enter your Apple ID, click Start.
   - First time on the phone: enable **Settings → Privacy & Security → Developer Mode** (reboot when asked), then trust the developer certificate under **Settings → General → VPN & Device Management**.
   - The Apple ID is used only by Sideloadly/AltStore to request a signing certificate from Apple; it never touches this project.

**Signing limits.** The IPA is unsigned — it is a build, not an installable App Store package. With a free Apple ID, Sideloadly/AltStore signs it for **7 days** (up to 3 sideloaded apps) and you re-sign after expiry (AltStore refreshes over Wi-Fi via AltServer). The paid Apple Developer Program ($99/year) gives 1-year development signing, TestFlight, and App Store distribution.

## Option B — Mac + Xcode (signed install, TestFlight, App Store)

Requires macOS with Xcode (App Store version, iOS 16+ SDK) and Node.js 24+.

```bash
cd specter-mobile
npm install
npx cap sync ios
open ios/App/App.xcodeproj
```

1. Select the **App** target → **Signing & Capabilities** → enable **Automatically manage signing** → choose your Team (add an Apple ID in Xcode → Settings → Accounts).
2. If `com.specter.walletsimulator` is already taken by another team, change `appId` in `capacitor.config.json` to a unique bundle ID, run `npx cap sync ios` again, and reopen the project.
3. Pick your iPhone as the run destination and press **Run (⌘R)**. The first launch on a device needs Developer Mode enabled and the developer certificate trusted (see above).

**TestFlight / App Store (paid program):** set the destination to **Any iOS Device (arm64)** → **Product → Archive** → **Distribute App → App Store Connect → Upload**. Each upload needs a higher build number (`CURRENT_PROJECT_VERSION` in `ios/App/App.xcodeproj/project.pbxproj`, Debug and Release target configs). TestFlight internal testers can install without App Review; external testers and the App Store require review. `Info.plist` already sets `ITSAppUsesNonExemptEncryption = false`.

**Local IPA from the command line (macOS):**

```bash
cd specter-mobile
npm install
npx cap sync ios
npm run ios:ipa        # -> build/Specter-unsigned.ipa
```

`scripts/build-ipa.sh` runs an unsigned Release device build (`xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphoneos -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO`) and zips `Payload/App.app` into `build/Specter-unsigned.ipa`. It refuses to run on non-macOS hosts.

## Updating the app

- Web changes live in `../specter-simulator/`. Native loads `app.html`; `index.html` is the marketing shell. Commit the change and push — CI re-syncs and rebuilds. For a local build always run `npx cap sync ios` first.
- `npx cap sync ios` regenerates `ios/App/App/public/`, `ios/App/App/capacitor.config.json`, `ios/App/App/config.xml`, `ios/capacitor-cordova-ios-plugins/`, `ios/App/CapApp-SPM/symlinks/` and `ios/App/CapApp-SPM/Package.swift`. Those generated paths are gitignored; do not commit them.
- After editing `appName` or `appId` in `capacitor.config.json`, `cap sync ios` rewrites `CFBundleDisplayName` in `Info.plist` and `PRODUCT_BUNDLE_IDENTIFIER` in `project.pbxproj`.
- Browser/PWA cache: after editing CSS or HTML in `specter-simulator/`, bump the `?v=` stylesheet query and the `CACHE` name in `sw.js` (currently `?v=8`, `specter-sim-v12`). The native bundle does not use the service worker.
- Web `localStorage` data (profile, session, wallet state) persists inside the app's `WKWebView` data store between launches and is removed when the app is uninstalled.

## Native project notes

| Item | Value |
| --- | --- |
| Capacitor | 9.2.1 (`@capacitor/core`, `@capacitor/ios`, `@capacitor/cli`, `@capacitor/android`) |
| Toolchain | Node.js ≥ 24 (Capacitor CLI requirement), Xcode 16+ |
| iOS target | 16.0, Swift Package Manager (`ios/App/CapApp-SPM`), buildable scheme `App` (shared) |
| Devices | iPhone only (`TARGETED_DEVICE_FAMILY = 1`), portrait only |
| UI | `UIUserInterfaceStyle = Dark`, `UIStatusBarStyle = UIStatusBarStyleLightContent`; `ios.backgroundColor = #121212` behind the web view to avoid a white launch flash |
| Entry | `capacitor.config.json` → `server.appStartPath: "app.html"`, `webDir: "../specter-simulator"` |
| Icon | `AppIcon.appiconset/AppIcon-512@2x.png` — 1024×1024, opaque RGB (no alpha), full-bleed night gradient + `#AB9FF2` ghost |
| Launch screen | `LaunchScreen.storyboard` + `Splash.imageset` — 2732×2732, `#121212` with centered ghost |
| Safe areas | Auth screens already pad with `env(safe-area-inset-*)`; the wallet top bar and toasts got the same treatment in `css/base.css` (resolves to 0 px on desktop) |
| Asset files | Regenerate with `powershell -ExecutionPolicy Bypass -File scripts/generate-assets.ps1` (Windows PowerShell + System.Drawing) |

## Files

- `package.json`, `package-lock.json` — Capacitor 9.2.1 dependencies and scripts (`sync`, `ios`, `ios:ipa`).
- `capacitor.config.json` — app ID, name, web directory, start path, iOS background color.
- `ios/` — committed Xcode project (`App.xcodeproj`, `App/` sources, asset catalog, shared `App` scheme, `CapApp-SPM` package).
- `scripts/build-ipa.sh` — unsigned Release IPA builder (macOS).
- `scripts/generate-assets.ps1` — icon + splash generator.
- `../.github/workflows/ios-ipa.yml` — GitHub Actions workflow (must stay at the repository root).

## Not verified on this machine

This project was assembled on Windows. `npm ci` and `npx cap sync ios` (Node 24.24.0, Capacitor 9.2.1) were verified, the Xcode project/plist/scheme were parsed and checked, and the IPA script passes ShellCheck. `xcodebuild` itself only runs on macOS — the first real compile happens in the GitHub Actions run (or on a Mac).

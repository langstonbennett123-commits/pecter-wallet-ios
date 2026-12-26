# Specter Wallet — iOS IPA bundle

This folder is a ready-to-push repository for building the **Specter Wallet** native iOS app (Capacitor 9, Swift Package Manager) into an IPA on GitHub Actions — no Mac required.

## Layout

| Path | What it is |
| --- | --- |
| `specter-simulator/` | The static web wallet (dependency-free, local-only, `SIMULATION ONLY`). `app.html` is the native entry; `index.html` is the browser shell/PWA. |
| `specter-mobile/` | Capacitor 9.2.1 wrapper: `capacitor.config.json`, committed Xcode project under `ios/` (bundle ID `com.specter.walletsimulator`, display name “Specter Wallet”, iPhone, portrait, iOS 16+), app icon, launch screen, `scripts/build-ipa.sh`, `scripts/generate-assets.ps1`. |
| `.github/workflows/ios-ipa.yml` | GitHub Actions workflow **Build iOS IPA**: `macos-latest` + Node 24 → `npm ci` → `npx cap sync ios` → `bash scripts/build-ipa.sh` → artifact `Specter-unsigned-ipa`. |

**App-only (no fake phone):** In native mode (`window.Capacitor`) the `app-only` class is added automatically, which removes the device mock frame and runs full-screen edge-to-edge with safe-area padding — it's a real app, not a phone mockup. Browser/PWA mode is unchanged.

## Get the IPA

1. Create a new GitHub repository and upload the **contents of this bundle** so the repo root holds `.github/`, `specter-mobile/`, and `specter-simulator/`.
2. Push to `main` (or open **Actions → Build iOS IPA → Run workflow**).
3. Open the finished run → **Artifacts → Specter-unsigned-ipa** → unzip to get `Specter-unsigned.ipa`.
4. On Windows, install it on your iPhone with **Sideloadly** (sideloadly.io) or **AltStore / SideStore** (altstore.io) using your Apple ID. Enable **Developer Mode** and trust the developer certificate on the phone the first time.

The artifact is an **unsigned** build. Free Apple IDs sign sideloaded apps for 7 days (AltStore refreshes over Wi-Fi); TestFlight and App Store distribution need the paid Apple Developer Program and a signed archive from Xcode.

Full details — Mac/Xcode route, signing, TestFlight, updating the web app, native notes — are in [`specter-mobile/README.md`](specter-mobile/README.md).

## Web preview

Open `specter-simulator/index.html` in a browser (or serve the folder with any static server and open `app.html`). Everything is local: no real keys, chains, or transactions. Not affiliated with Phantom.

#!/usr/bin/env bash
# Builds an unsigned Specter Wallet IPA on macOS with Xcode command line tools.
# Run from anywhere: bash scripts/build-ipa.sh  (or: npm run ios:ipa)
# Output: build/Specter-unsigned.ipa  (Payload/App.app inside a zip)
#
# The web bundle must already be synced into ios/App/App/public (npx cap sync ios).
# Sign the unsigned IPA on Windows with Sideloadly/AltStore, or build a signed
# archive from Xcode (see README.md).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MOBILE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${MOBILE_DIR}"

BUILD_DIR="${MOBILE_DIR}/build"
DERIVED_DATA="${BUILD_DIR}/DerivedData"
PRODUCT_DIR="${DERIVED_DATA}/Build/Products/Release-iphoneos"
APP_PATH="${PRODUCT_DIR}/App.app"
PAYLOAD_DIR="${BUILD_DIR}/Payload"
IPA_PATH="${BUILD_DIR}/Specter-unsigned.ipa"
SCHEME="App"
PROJECT="ios/App/App.xcodeproj"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "build-ipa.sh requires macOS with Xcode installed (current OS: $(uname -s))." >&2
  echo "On Windows, push the repo to GitHub and run the 'Build iOS IPA' workflow (see README.md)." >&2
  exit 1
fi

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "xcodebuild not found. Install Xcode from the App Store and run: sudo xcode-select -s /Applications/Xcode.app" >&2
  exit 1
fi

if [[ ! -d "node_modules/@capacitor/ios" ]]; then
  echo "Missing node_modules/@capacitor/ios. Run 'npm ci' (or 'npm install') in ${MOBILE_DIR} first." >&2
  exit 1
fi

if [[ ! -f "ios/App/App/public/app.html" ]]; then
  echo "Web bundle not synced. Run 'npx cap sync ios' in ${MOBILE_DIR} first." >&2
  exit 1
fi

if [[ ! -f "${PROJECT}/project.pbxproj" ]]; then
  echo "Missing Xcode project at ${PROJECT}." >&2
  exit 1
fi

echo "==> Xcode: $(xcodebuild -version | tr '\n' ' ')"
echo "==> Building ${SCHEME} (Release, iphoneos, unsigned)…"

rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}"

# Unsigned device build: no team, no certificate, no provisioning profile needed.
# CODE_SIGNING_ALLOWED=NO keeps Xcode from trying to sign with the template's
# automatic signing settings; SPM resolves @capacitor/ios from node_modules.
xcodebuild \
  -project "${PROJECT}" \
  -scheme "${SCHEME}" \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -derivedDataPath "${DERIVED_DATA}" \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY="" \
  DEVELOPMENT_TEAM="" \
  build

if [[ ! -d "${APP_PATH}" ]]; then
  echo "Build finished but ${APP_PATH} was not produced." >&2
  exit 1
fi

if [[ ! -f "${APP_PATH}/Info.plist" || ! -x "${APP_PATH}/App" ]]; then
  echo "${APP_PATH} does not look like an app bundle (Info.plist / App executable missing)." >&2
  exit 1
fi

# IPA layout: Payload/App.app. `ditto` preserves symlinks, permissions and extended attributes.
mkdir -p "${PAYLOAD_DIR}"
ditto "${APP_PATH}" "${PAYLOAD_DIR}/App.app"

rm -f "${IPA_PATH}"
(cd "${BUILD_DIR}" && zip -qry "${IPA_PATH}" "Payload")

IPA_BYTES="$(stat -f%z "${IPA_PATH}")"
echo "==> IPA ready: ${IPA_PATH} ($((IPA_BYTES / 1024)) KiB)"
echo "==> Install: sign with Sideloadly/AltStore using your Apple ID, or open in Xcode for a signed run."

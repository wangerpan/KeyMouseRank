#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PLIST_PATH="$ROOT_DIR/App/Info.plist"
VERSION="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$PLIST_PATH" 2>/dev/null || echo '1.0.0')"
if [[ -z "$VERSION" ]]; then
  VERSION="1.0.0"
fi

DIST_DIR="$ROOT_DIR/dist"
BUILD_DIR="$DIST_DIR/.build"
STAGING_DIR="$DIST_DIR/.dmg_staging"
ZIP_NAME="KeyMouseRank-${VERSION}-universal.zip"
DMG_NAME="KeyMouseRank-${VERSION}-universal.dmg"

rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR" "$BUILD_DIR" "$STAGING_DIR"

cleanup_temp() {
  rm -rf "$BUILD_DIR" "$STAGING_DIR"
}
trap cleanup_temp EXIT

echo "==> Building KeyMouseRank ${VERSION} (Release, Universal arm64 + x86_64)..."
xcodebuild \
  -project KeyMouseRank.xcodeproj \
  -scheme KeyMouseRank \
  -configuration Release \
  -derivedDataPath "$BUILD_DIR" \
  ARCHS="arm64 x86_64" \
  ONLY_ACTIVE_ARCH=NO \
  CODE_SIGN_IDENTITY="-" \
  CODE_SIGN_STYLE=Manual \
  clean build

APP_PATH="$BUILD_DIR/Build/Products/Release/KeyMouseRank.app"
if [[ ! -d "$APP_PATH" ]]; then
  echo "Error: Built app not found at $APP_PATH" >&2
  exit 1
fi

BIN_PATH="$APP_PATH/Contents/MacOS/KeyMouseRank"
LIPO_OUTPUT="$(lipo -info "$BIN_PATH")"
echo "==> Architectures: $LIPO_OUTPUT"
if ! grep -qw "arm64" <<<"$LIPO_OUTPUT" || ! grep -qw "x86_64" <<<"$LIPO_OUTPUT"; then
  echo "Error: Binary is not universal (missing arm64 or x86_64)" >&2
  exit 1
fi

echo "==> Verifying code signature..."
codesign --verify --deep --strict "$APP_PATH"

echo "==> Creating ZIP archive: $ZIP_NAME"
ditto -c -k --sequesterRsrc --keepParent "$APP_PATH" "$DIST_DIR/$ZIP_NAME"

echo "==> Staging DMG contents..."
ditto "$APP_PATH" "$STAGING_DIR/KeyMouseRank.app"
ln -s /Applications "$STAGING_DIR/Applications"

echo "==> Creating DMG image: $DMG_NAME"
DMG_CREATED=0
for attempt in 1 2 3; do
  if hdiutil create \
    -volname "KeyMouseRank ${VERSION}" \
    -srcfolder "$STAGING_DIR" \
    -ov -format UDZO \
    "$DIST_DIR/$DMG_NAME"; then
    DMG_CREATED=1
    break
  fi
  echo "hdiutil create attempt $attempt failed, retrying in 2s..." >&2
  sleep 2
done
if [[ "$DMG_CREATED" -ne 1 ]]; then
  echo "Error: Failed to create DMG after 3 attempts" >&2
  exit 1
fi

echo "==> Generating SHA256SUMS.txt..."
(
  cd "$DIST_DIR"
  shasum -a 256 "$DMG_NAME" "$ZIP_NAME" > SHA256SUMS.txt
)

cleanup_temp
trap - EXIT

echo "==> Packaging complete:"
ls -lh "$DIST_DIR"
cat "$DIST_DIR/SHA256SUMS.txt"

#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
node build.mjs --check
out=${1:-"$PWD/../../../dist/烦恼粉碎机-V6/松口气.app"}
if [[ -e "$out" ]]; then
    echo "目标已存在，请指定新的 .app 路径" >&2
    exit 1
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
dir="$tmp/松口气 6.app/Contents"
mkdir -p "$dir/MacOS" "$dir/Resources"
for arch in arm64 x86_64; do
    xcrun swiftc -D POCKET_STANDALONE -parse-as-library -O -target "${arch}-apple-macosx13" Pocket.swift -o "$tmp/$arch"
done
lipo -create "$tmp/arm64" "$tmp/x86_64" -output "$dir/MacOS/Pocket"
cp "../烦恼粉碎机-第六版.html" "$dir/Resources/desk.html"
cp ../v5/Pocket.icns "$dir/Resources/Pocket.icns"
cat > "$dir/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>local.keymouserank.worrycrusher.v6</string>
<key>CFBundleIconFile</key><string>Pocket</string>
<key>CFBundleExecutable</key><string>Pocket</string>
<key>CFBundleName</key><string>松口气</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.6.0</string>
<key>CFBundleVersion</key><string>6</string>
<key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSUIElement</key><true/>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign -s - --force "$tmp/松口气 6.app"
codesign --verify --deep --strict "$tmp/松口气 6.app"
mkdir -p "$(dirname "$out")"
ditto "$tmp/松口气 6.app" "$out"
echo "$out"

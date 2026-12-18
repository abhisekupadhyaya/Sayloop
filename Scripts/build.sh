#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(uname)" != Darwin ]]; then
    echo "Building Sayloop requires macOS with Xcode." >&2
    exit 1
fi

app="$PWD/dist/Sayloop.app"
resources="$app/Contents/Resources"
mkdir -p "$app/Contents/MacOS" "$resources"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
for arch in arm64 x86_64; do
    swift build -c release --arch "$arch" --product Sayloop
    bin="$(swift build -c release --arch "$arch" --show-bin-path)"
    cp "$bin/Sayloop" "$scratch/Sayloop-$arch"
done
lipo -create "$scratch"/Sayloop-* -output "$app/Contents/MacOS/Sayloop"
lipo "$app/Contents/MacOS/Sayloop" -verify_arch arm64 x86_64
install -m 644 Resources/Info.plist "$app/Contents/Info.plist"
install -m 644 LICENSE "$resources/LICENSE"
xcrun coremlc compile Models/Accent.mlpackage "$scratch"
mkdir -p "$resources/Accent.mlmodelc"
rsync -a --delete "$scratch/Accent.mlmodelc/" "$resources/Accent.mlmodelc/"
install -m 644 Models/README.md "$resources/ModelNotes.md"
install -m 644 Models/LICENSE "$resources/ModelLicense"
mkdir -p "$resources/Web"
rsync -a --delete --exclude '.DS_Store' Resources/Web/ "$resources/Web/"
mkdir "$scratch/AppIcon.iconset"
for size in 16 32 128 256 512; do
    sips -z "$size" "$size" Resources/AppIcon.png --out "$scratch/AppIcon.iconset/icon_${size}x${size}.png" >/dev/null
    double=$((size * 2))
    sips -z "$double" "$double" Resources/AppIcon.png --out "$scratch/AppIcon.iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$scratch/AppIcon.iconset" -o "$resources/AppIcon.icns"
install -m 644 "$scratch/AppIcon.iconset/icon_128x128.png" "$resources/SidebarMark.png"
codesign --force --sign "${SIGNING_IDENTITY:--}" "$app"
codesign --verify --strict "$app"
ditto -c -k --keepParent "$app" dist/Sayloop-macOS.zip
echo "$app"

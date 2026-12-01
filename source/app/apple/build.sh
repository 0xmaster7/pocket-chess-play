#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
test "$(uname -s)" = Darwin
test -s build/play/index.html
work="$PWD/build/apple"
release="$PWD/build/play-release"
mkdir -p "$work" "$release"

case "${1:-}" in
    macos)
        app="$work/dmg/Pocket Chess.app"
        mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
        xcrun --sdk macosx clang -Os -fobjc-arc -arch arm64 -arch x86_64 \
            -mmacosx-version-min=12.3 -framework Cocoa -framework WebKit \
            app/apple/main.m -o "$app/Contents/MacOS/PocketChess"
        cp build/play/index.html "$app/Contents/Resources/"
        python3 app/apple/plist.py macos "$app/Contents/Info.plist"
        codesign --force --sign - "$app"
        codesign --verify --strict "$app"
        ln -sfn /Applications "$work/dmg/Applications"
        hdiutil create -ov -format UDZO -volname "Pocket Chess" -srcfolder "$work/dmg" \
            "$release/pocket-chess-macos.dmg"
        hdiutil verify "$release/pocket-chess-macos.dmg"
        ;;
    ios)
        app="$work/ipa/Payload/PocketChess.app"
        mkdir -p "$app"
        xcrun --sdk iphoneos clang -Os -fobjc-arc -arch arm64 -miphoneos-version-min=15.4 \
            -framework UIKit -framework WebKit -framework CoreGraphics \
            app/apple/main.m -o "$app/PocketChess"
        cp build/play/index.html "$app/"
        python3 app/apple/plist.py ios "$app/Info.plist"
        codesign --force --sign - "$app"
        (cd "$work/ipa" && zip -qr "$release/pocket-chess-altstore.ipa" Payload)
        ;;
    *) echo 'Usage: sh app/apple/build.sh macos|ios' >&2; exit 2;;
esac

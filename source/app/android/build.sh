#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
: "${ANDROID_JAR:?Set ANDROID_JAR to an Android 35 android.jar}"
: "${ANDROID_BUILD_TOOLS:?Set ANDROID_BUILD_TOOLS to the Android build-tools directory}"
: "${POCKET_ANDROID_KEYSTORE:?Set POCKET_ANDROID_KEYSTORE to the signing keystore}"
: "${POCKET_ANDROID_PASSWORD_FILE:?Set POCKET_ANDROID_PASSWORD_FILE to the keystore password file}"
work="$PWD/build/android"
mkdir -p "$work/classes" "$work/dex" "$work/res/drawable" "$work/assets" build/play-release
cp build/play/index.html "$work/assets/"
cp app/web/icon-192.png "$work/res/drawable/pocket_icon.png"
javac --release 8 -cp "$ANDROID_JAR" -d "$work/classes" app/android/MainActivity.java
"$ANDROID_BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 23 --output "$work/dex" "$work"/classes/com/pocketchess/offline/*.class
"$ANDROID_BUILD_TOOLS/aapt" package -f -M app/android/AndroidManifest.xml -S "$work/res" \
    -A "$work/assets" -I "$ANDROID_JAR" -F "$work/unsigned.apk"
(cd "$work/dex" && zip -q -j "$work/unsigned.apk" classes.dex)
"$ANDROID_BUILD_TOOLS/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
"$ANDROID_BUILD_TOOLS/apksigner" sign --ks "$POCKET_ANDROID_KEYSTORE" \
    --ks-pass "file:$POCKET_ANDROID_PASSWORD_FILE" --ks-key-alias pocket-chess \
    --out build/play-release/pocket-chess-android.apk "$work/aligned.apk"
"$ANDROID_BUILD_TOOLS/apksigner" verify --min-sdk-version 23 build/play-release/pocket-chess-android.apk

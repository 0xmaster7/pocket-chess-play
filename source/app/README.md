# Play Pocket Chess offline

The game bundles chess.js 1.4.0 for move legality and the Pocket Classic Stockfish 11-derived engine compiled to WebAssembly. One browser worker runs the search on the device. The browser and packaged apps share the same board, game history, strength controls, and local save. The [native Linux benchmarks](../bench/level8-classic-confirmation/) used a separate executable.

On the web, download `pocket-chess.html` and open it in a modern browser for offline play. The hosted site also caches its game page in browsers that support service workers. The Android APK targets API 23 and later with a WebAssembly-capable Android System WebView. The Windows x64 executable extracts the bundled page and opens it in the default browser. It needs a WebAssembly-capable browser already installed.

## Rebuild the web game

Install Emscripten, Node.js with npm, and Python 3. From the repository root:

```sh
sh app/web/build-engine.sh
mkdir -p build/chessjs
(cd build/chessjs && npm pack chess.js@1.4.0 && tar xf chess.js-1.4.0.tgz)
python3 app/web/package.py build/chessjs/package
```

The self-contained page is `build/play/index.html`. To serve it, include the icons, manifest, and service worker next to it. The source distribution includes the chess.js package and its BSD license. The WebAssembly build preserves the [upstream authors and GPL terms](../variants/classic/README.md).

## Package the apps

- **Windows x64.** Install MinGW-w64 with its resource compiler and run `sh app/windows/build.sh`.
- **Android.** Use JDK 21, Android 35's `android.jar`, and Android build-tools 35.0.0. Set `ANDROID_JAR`, `ANDROID_BUILD_TOOLS`, `POCKET_ANDROID_KEYSTORE`, and `POCKET_ANDROID_PASSWORD_FILE`, then run `sh app/android/build.sh`. The keystore alias is `pocket-chess`. Keep the signing key to publish compatible updates.
- **Apple.** The source includes wrappers and packaging scripts for Xcode command-line tools on macOS. Copy the generated `build/play/index.html` to the Mac checkout, then run `sh app/apple/build.sh macos` or `sh app/apple/build.sh ios`. The macOS build uses ad-hoc signing. The iOS package requires device signing and provisioning through the sideloading tool.

Packages are written to `build/play-release/`.

# Pocket Classic

Pocket Classic is a compact offline build of [Stockfish 11](https://github.com/official-stockfish/Stockfish/tree/sf_11), pinned to commit `c3483fa9a7d7c0ffa9fcc32b467ca844cfb63790`. The Stockfish developers wrote its chess rules, move search, and classical evaluation. The original Pocket Chess build uses Weiss 1.4 and is built from the repository root.

Pocket Classic removes Stockfish 11's Syzygy file reader and its search and UCI integration, defaults to a 1 MiB search cache, and builds with size optimization. It keeps the built-in pawn endgame logic. The evaluation is compiled into the engine as code and fixed tables. No neural weights or external chess data are required.

The Pocket Chess project modified this source on 2026-11-29. This derivative is distributed under GPL-3.0-or-later. See [the license](Copying.txt), [upstream authors](AUTHORS), and the notices in the source.

## Rebuild

The measured Linux binary uses GCC 13.3.0 and requires x86-64 BMI2 and POPCNT support. From the repository root, in a fresh build directory:

```sh
make -C variants/classic/src -j2 build ARCH=x86-64-bmi2 \
  EXTRACXXFLAGS="-ffunction-sections -fdata-sections -fno-unwind-tables -fno-asynchronous-unwind-tables" \
  EXTRALDFLAGS="-Wl,--gc-sections -s"
```

The output is `variants/classic/src/stockfish`. An `ARCH=x86-64` build can be used for machines without those instructions. The reported benchmark applies to the BMI2 build.

For Android, set `NDK_BIN` to the r27c NDK LLVM toolchain's `bin` directory. These commands produce standalone binaries for Android API 23 and later.

```sh
mkdir -p build
common="-std=c++11 -DNDEBUG -Os -flto=thin -fno-exceptions -ffunction-sections -fdata-sections"
link="-fno-unwind-tables -fno-asynchronous-unwind-tables -static -Wl,--gc-sections,--thinlto-jobs=1 -s"
"$NDK_BIN/aarch64-linux-android23-clang++" $common -DIS_64BIT $link variants/classic/src/*.cpp -pthread -o build/pocket-classic-arm64
"$NDK_BIN/armv7a-linux-androideabi23-clang++" $common $link variants/classic/src/*.cpp -pthread -o build/pocket-classic-armv7
```

Both Android binaries passed legal-move smoke checks under QEMU. Phone speed and match strength on physical Android hardware remain unmeasured.

The app's WebAssembly build adds a single-worker adapter and synchronous cache initialization. These changes were made on 2026-12-01 and apply to the browser build. [App source and build instructions](../../app/README.md)

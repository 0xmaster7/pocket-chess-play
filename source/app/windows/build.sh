#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
test -s build/play/index.html
mkdir -p build/play-release
printf '1 RCDATA "build/play/index.html"\n' > build/play/pocket.rc
x86_64-w64-mingw32-windres --input build/play/pocket.rc --output build/play/pocket-resource.o
x86_64-w64-mingw32-g++ -Os -s -static -municode -mwindows app/windows/launcher.cpp \
    build/play/pocket-resource.o -lshell32 -o build/play-release/pocket-chess-windows-x64.exe

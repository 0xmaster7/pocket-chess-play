#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
mkdir -p build/play
set -- $(find variants/classic/src -maxdepth 1 -name "*.cpp" ! -name "main.cpp" ! -name "benchmark.cpp" | sort)
# uci.cpp retains a benchmark command, so link its position fixtures as well.
em++ -std=c++11 -Os -flto -fno-exceptions -DNDEBUG -DIS_64BIT -DPOCKET_WEB \
  -Ivariants/classic/src "$@" variants/classic/src/benchmark.cpp app/web/engine.cpp \
  -s WASM=1 -s SINGLE_FILE=1 -s MODULARIZE=1 -s EXPORT_NAME=PocketModule \
  -s ENVIRONMENT=web,worker,node -s NO_EXIT_RUNTIME=1 -s TOTAL_STACK=2097152 \
  -s ALLOW_MEMORY_GROWTH=1 -s EXPORTED_FUNCTIONS="['_pocket_init','_pocket_new_game','_pocket_move']" \
  -s EXPORTED_RUNTIME_METHODS="['cwrap']" --no-entry -o build/play/engine.js

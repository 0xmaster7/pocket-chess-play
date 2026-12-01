#!/usr/bin/env python3
"""Assemble one HTML file with chess rules and a WebAssembly engine."""
import json
import shutil
import sys
from pathlib import Path

web = Path(__file__).resolve().parent
root = web.parents[1]
chess = Path(sys.argv[1]).resolve()
out = root / "build" / "play"
html = (web / "index.html").read_text()
library = (chess / "dist/cjs/chess.js").read_text().replace("</script", "<\\/script")
engine = (out / "engine.js").read_text()
js = (web / "app.js").read_text()
html = html.replace("/* CHESS_LIBRARY */", "const Chess = (() => { const exports = {};\n" + library + "\nreturn exports.Chess; })();")
html = html.replace("/* ENGINE_PAYLOAD */", "const POCKET_ENGINE = " + json.dumps(engine).replace("<", "\\u003c") + ";")
html = html.replace("/* APP_SOURCE */", js)
(out / "index.html").write_text(html)
for name in ("sw.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"):
    shutil.copyfile(web / name, out / name)

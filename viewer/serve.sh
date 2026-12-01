#!/usr/bin/env sh
cd "$(dirname "$0")/.." || exit 1
python3 viewer/generate_manifest.py
echo "Open http://127.0.0.1:8765/viewer/"
python3 -m http.server 8765ss
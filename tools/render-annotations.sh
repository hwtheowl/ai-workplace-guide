#!/usr/bin/env bash
# Render annotated captures with headless Edge: tools/render-annotations.sh <key> [<key>...]
# Reads crop size from tools/annotations.js, writes assets/img/<key>.png.
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd -W 2>/dev/null || pwd)"
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
BASE="$(mktemp -d)"
mkdir -p "$ROOT/assets/img"
for key in "$@"; do
  size="$(node -e "global.window={};require('$ROOT/tools/annotations.js');const c=window.ANNOT['$key'].crop;console.log(c.w+','+c.h)")"
  out="$ROOT/assets/img/$key.png"
  rm -f "$out"
  # A separate profile per image: a second launch on a busy profile hands off and renders nothing.
  "$EDGE" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --user-data-dir="$BASE/$key" --window-size="$size" \
    --screenshot="$out" "file:///$ROOT/tools/annotate.html?k=$key" >/dev/null 2>&1 || true
  for _ in 1 2 3 4 5 6 7 8 9 10; do [ -s "$out" ] && break; sleep 1; done
  [ -s "$out" ] || { echo "FAILED $key" >&2; exit 1; }
  echo "rendered assets/img/$key.png ($size)"
done
rm -rf "$BASE" 2>/dev/null || true

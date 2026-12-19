#!/bin/bash
# make43.sh — turn a square 1:1 game icon into a 4:3 card image by
# stretching the outermost 1px column on each side. Original never modified.
# usage: make43.sh IN.png OUT.png [width_px]
set -euo pipefail
IN="$1"; OUT="$2"; W="${3:-1080}"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
magick "$IN" -resize "${W}x${W}" "$TMP/sq.png"
H=$(magick identify -format '%h' "$TMP/sq.png")
TOT=$(( W * 4 / 3 )); PAD=$(( (TOT - W) / 2 ))
magick "$TMP/sq.png" -crop 1x${H}+0+0 +repage "$TMP/l.png"
magick "$TMP/sq.png" -crop 1x${H}+$((W-1))+0 +repage "$TMP/r.png"
magick "$TMP/l.png" -resize ${PAD}x${H}! "$TMP/le.png"
magick "$TMP/r.png" -resize ${PAD}x${H}! "$TMP/re.png"
magick "$TMP/le.png" "$TMP/sq.png" "$TMP/re.png" +append "$OUT"

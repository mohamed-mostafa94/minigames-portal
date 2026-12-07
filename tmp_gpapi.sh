#!/bin/bash
set -u
mkdir -p /tmp/gpapi
: > /tmp/gpapi/errs.txt
cut -f1 /tmp/gp_list.txt | while read -r slug; do
  curl -s -A 'Mozilla/5.0' -H 'Origin: https://play.gamepix.com' -H 'Referer: https://play.gamepix.com/' \
    "https://api.gamepix.com/v3/games/ns/$slug/player" -o "/tmp/gpapi/$slug.json"
done
echo "done: $(ls /tmp/gpapi/*.json | wc -l)"

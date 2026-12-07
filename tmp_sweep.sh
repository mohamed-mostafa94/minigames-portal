#!/bin/bash
set -u
cd /tmp
mkdir -p pages
curl -s -A 'Mozilla/5.0' https://boxgames-f0s.pages.dev/sitemap.xml | grep -o '<loc>[^<]*</loc>' | sed 's/<[^>]*>//g' | grep '/game/' > games.txt
echo "game urls: $(wc -l < games.txt)"
cat games.txt | xargs -P 20 -I{} sh -c 'slug=$(echo "{}" | sed "s|.*/game/||;s|/\$||"); curl -s -A "Mozilla/5.0" "{}" -o "/tmp/pages/$slug.html"'
echo "fetched: $(ls pages | wc -l)"

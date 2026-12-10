#!/usr/bin/env python3
"""The info table directly under the game, on every game page, in the page's language.

Built from the page's own aside rows - category, players, platform, price, controls - so the
table states nothing the page does not already say, and a row the publisher did not list is
left out rather than filled. The publisher row comes from the frame's own embed host.

This runs late, after b2.py has assembled the page: anything inserted before that step is
dropped when b2 rebuilds the body from the parts it knows.

    python3 tools/gen/add_info_table.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("en", "ar", "fr")
PAGES = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
PUB = {"en": "Publisher", "ar": "\u0627\u0644\u0646\u0627\u0634\u0631", "fr": "\u00c9diteur"}
CAP = {"en": "Game information", "ar": "\u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0627\u0644\u0644\u0639\u0628\u0629",
       "fr": "Informations sur le jeu"}
DROP = ("Not listed by the publisher", "\u063a\u064a\u0631 \u0645\u0630\u0643\u0648\u0631 \u0645\u0646 \u0627\u0644\u0646\u0627\u0634\u0631",
        "Non pr\u00e9cis\u00e9 par l'\u00e9diteur")
ROW = re.compile(r'<div class="info-row"><b>(.*?)</b><span>(.*?)</span></div>', re.S)
CELL = "padding:8px 12px;text-align:start;vertical-align:top;border-top:1px solid var(--line)"


def table(lang, rows):
    body = []
    for i, (a, b) in enumerate(rows):
        first = "" if i == 0 else ""
        body.append('<tr><th scope="row" style="%s;font-weight:600;color:var(--dim);'
                    'white-space:nowrap;width:38%%%s">%s</th><td style="%s;color:var(--txt)">%s</td></tr>'
                    % (CELL, "" if i else ";border-top:0", a, CELL, b))
    return ('<table class="b2-info" style="width:min(calc(100%% - 24px),760px);margin:10px auto 0;'
            'border-collapse:collapse;background:#fff;border:1px solid var(--line);'
            'border-radius:12px;overflow:hidden;font-size:14px">'
            '<caption style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">%s</caption>'
            '<tbody>%s</tbody></table>' % (CAP[lang], "".join(body)))


def main():
    made = kept = 0
    for lang in LANGS:
        for p in sorted((ROOT / PAGES[lang]).glob("*/index.html")):
            s = p.read_text(encoding="utf-8")
            if 'class="b2-info"' in s or '<div class="b2-gh">' not in s:
                kept += 1
                continue
            aside = re.search(r'<aside class="side">.*?</aside>', s, re.S)
            rows = [(a, b) for a, b in ROW.findall(aside.group(0) if aside else "")
                    if b.strip() not in DROP]
            host = re.search(r'play\.gamepix\.com|from-box-games|/play/\?g=', s)
            rows.append((PUB[lang], "GamePix" if host and host.group(0) == "play.gamepix.com" else "Box Games"))
            s = s.replace('<div class="b2-gh">', table(lang, rows) + '<div class="b2-gh">', 1)
            p.write_text(s, encoding="utf-8")
            made += 1
    print("info table: %d pages gained it, %d already had it or have no game card" % (made, kept))


main()

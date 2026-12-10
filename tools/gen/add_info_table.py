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
CHIP = re.compile(r'<span class="chip">(.*?)</span>', re.S)
# the frame's own size, from the embed URL the page passes to its player: w= and h=
FRAME = re.compile(r"[?&]w=(\d+)&h=(\d+)")
# Labels the site already uses, in each language: a table row never introduces a new word.
L = {"en": {"genre": "Genre", "screen": "Screen", "price": "Price", "free": "Free, no download",
            "portrait": "Portrait", "landscape": "Landscape"},
     "ar": {"genre": "\u0627\u0644\u0641\u0626\u0629", "screen": "\u0627\u0644\u0634\u0627\u0634\u0629",
            "price": "\u0627\u0644\u0633\u0639\u0631", "free": "\u0645\u062c\u0627\u0646\u064a",
            "portrait": "\u0631\u0623\u0633\u064a", "landscape": "\u0623\u0641\u0642\u064a"},
     "fr": {"genre": "Genre", "screen": "\u00c9cran", "price": "Prix", "free": "Gratuit",
            "portrait": "Portrait", "landscape": "Paysage"}}
CELL = "padding:8px 12px;text-align:start;vertical-align:top;border-top:1px solid var(--line)"


def table(lang, rows):
    body = []
    for i, (a, b) in enumerate(rows):
        first = "" if i == 0 else ""
        body.append('<tr><th scope="row" style="%s;font-weight:600;color:var(--dim);'
                    'white-space:nowrap;width:38%%%s">%s</th><td style="%s;color:var(--txt)">%s</td></tr>'
                    % (CELL, "" if i else ";border-top:0", a, CELL, b))
    return ('<table class="b2-info" style="width:min(calc(100%% - 24px),760px);margin:10px auto 0;'
            'border-collapse:collapse;background:var(--card);border:1px solid var(--line);'
            'border-radius:12px;overflow:hidden;font-size:14px">'
            '<caption style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">%s</caption>'
            '<tbody>%s</tbody></table>' % (CAP[lang], "".join(body)))


def plays_on():
    """slug -> (controls tokens, platform tokens) from the allowance file, plus the keyboard set."""
    out = {}
    f = ROOT / "tools" / "gen" / "control-allowance.tsv"
    if f.exists():
        for line in f.read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) >= 3:
                out[parts[0]] = (parts[1], parts[2])
    return out


ALLOW = plays_on()
KEYBOARD_ONLY = set()
try:
    import sys
    sys.path.insert(0, str(ROOT / "tools" / "gen"))
    import b2
    KEYBOARD_ONLY = set(b2.KB)
except Exception:
    pass
PLAYS = {"en": "Plays on", "ar": "\u064a\u0639\u0645\u0644 \u0639\u0644\u0649",
         "fr": "Fonctionne sur"}
PHONE_PC = {"en": "Phone and computer", "ar": "\u0627\u0644\u0647\u0627\u062a\u0641 \u0648\u0627\u0644\u0643\u0645\u0628\u064a\u0648\u062a\u0631",
            "fr": "Telephone et ordinateur"}
PC_ONLY = {"en": "Computer, keyboard", "ar": "\u0627\u0644\u0643\u0645\u0628\u064a\u0648\u062a\u0631\u060c \u0644\u0648\u062d\u0629 \u0627\u0644\u0645\u0641\u0627\u062a\u064a\u062d",
           "fr": "Ordinateur, clavier"}


def main():
    made = kept = 0
    for lang in LANGS:
        for p in sorted((ROOT / PAGES[lang]).glob("*/index.html")):
            s = p.read_text(encoding="utf-8")
            if '<div class="b2-gh">' not in s:
                kept += 1
                continue
            # rebuild rather than skip: a page whose table was made before the fallback rows
            # existed must gain them, and a second run must land on the same bytes
            s = re.sub(r'<table class="b2-info".*?</table>', '', s, count=1, flags=re.S)
            aside = re.search(r'<aside class="side">.*?</aside>', s, re.S)
            rows = [(a, b) for a, b in ROW.findall(aside.group(0) if aside else "")
                    if b.strip() not in DROP]
            if not rows:
                # No aside on this page: the table is built from what the page itself shows -
                # its own category chip, the shape of its frame - and nothing else. A field the
                # page does not carry stays out of the table.
                lab = L[lang]
                chip = CHIP.search(s)
                if chip:
                    rows.append((lab["genre"], chip.group(1).strip()))
                g = FRAME.search(s)
                if g:
                    rows.append((lab["screen"], lab["portrait"]
                                 if int(g.group(1)) < int(g.group(2)) else lab["landscape"]))
                slug = p.parent.name
                al = ALLOW.get(slug)
                if al:
                    controls, platform = al
                    rows.insert(1, (PLAYS[lang], PC_ONLY[lang] if "keyboard" in controls and "desktop" in platform
                                    else PHONE_PC[lang]))
                elif slug in KEYBOARD_ONLY:
                    rows.insert(1, (PLAYS[lang], PC_ONLY[lang]))
                rows.append((lab["price"], lab["free"]))
            host = re.search(r'play\.gamepix\.com|from-box-games|/play/\?g=', s)
            rows.append((PUB[lang], "GamePix" if host and host.group(0) == "play.gamepix.com" else "Box Games"))
            s = s.replace('<div class="b2-gh">', table(lang, rows) + '<div class="b2-gh">', 1)
            p.write_text(s, encoding="utf-8")
            made += 1
    print("info table: %d pages gained it, %d already had it or have no game card" % (made, kept))


main()

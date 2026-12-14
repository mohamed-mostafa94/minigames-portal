#!/usr/bin/env python3
"""Keep the CONTROLS cell in the fact strip short enough to sit in a column.

On a phone a long value in that cell turns the column into one word per line and the
table grows past the fold. The cell holds a label; the full lines live in the
controls panel under the table. Anything still over ten words is given the whole row.

    python3 tools/gen/fix_controls_cell.py [--dry]
"""
import html
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
STRIP = re.compile(r'<div class="b2-fx"[^>]*>((?:<div[^>]*><b>.*?</b><span>.*?</span></div>)+)</div>', re.S)
CELL = re.compile(r'(?s)<div([^>]*)><b>(.*?)</b><span>(.*?)</span></div>')
MAX = 10


def shorten(text):
    for sep in (":", ";", "·", ".", ","):
        if sep in text:
            head = text.split(sep)[0].strip()
            if len(head.split()) >= 4:
                text = head
                break
    words = text.split()
    return " ".join(words[:MAX]) + ("…" if len(words) > MAX else "")


def thin(slug):
    """True when any language of this game is under the publish bar.

    The gate measures the game, not the page: touching one language puts all three in
    front of it, so a game with one thin language is left alone until it is written.
    """
    for root in ("game", "ar/game", "fr/game"):
        p = ROOT / root / slug / "index.html"
        if not p.exists():
            return True
        page = p.read_text(encoding="utf-8")
        a = page.find('<div class="article">')
        b = page.find('<div class="faq"', a)
        if a < 0 or len(re.sub(r"<[^>]+>", " ", page[a:b if b > 0 else len(page)]).split()) < 550:
            return True
    return False


def main():
    dry = "--dry" in sys.argv
    changed = 0
    skipped = []
    for root in ("game", "ar/game", "fr/game"):
        for p in sorted((ROOT / root).glob("*/index.html")):
            page = p.read_text(encoding="utf-8")
            if thin(p.parent.name):
                skipped.append(str(p))
                continue
            m = STRIP.search(page)
            if not m:
                continue
            cells = list(CELL.finditer(m.group(1)))
            if not cells:
                continue
            last = cells[-1]
            value = html.unescape(last.group(3))
            if len(value.split()) <= MAX and "grid-column" not in last.group(1):
                continue
            short = shorten(value)
            wide = ' style="grid-column:1/-1"' if len(short.split()) > MAX else ""
            new_cell = '<div%s><b>%s</b><span>%s</span></div>' % (wide, last.group(2), html.escape(short))
            block = m.group(1)
            block2 = block[:last.start()] + new_cell + block[last.end():]
            page2 = page[:m.start(1)] + block2 + page[m.end(1):]
            if not dry:
                p.write_text(page2, encoding="utf-8")
            changed += 1
    print("controls cells shortened: %d | pages under the word bar, left alone: %d" % (changed, len(skipped)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

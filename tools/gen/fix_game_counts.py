#!/usr/bin/env python3
"""Make every game count on a listing page agree with the list under it.

The numbers in the lead line and in the category chips were typed by the retired b2
builder, so publishing a game left "469 games" over a grid of 470. Each number is now
counted from the grid it describes: the total from the listing's own cards, each chip
from the category page that chip opens. Idempotent.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LISTS = ["index.html", "games/index.html", "ar/index.html", "fr/index.html",
         "ar/games/index.html", "fr/games/index.html", "computer-games/index.html",
         "ar/computer-games/index.html", "fr/computer-games/index.html"]
HREF = re.compile(r'href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"')


def grid_slugs(s):
    return set(HREF.findall(s))


def cat_count(href):
    p = ROOT / href.strip("/") / "index.html"
    if not p.exists():
        return None
    return len(grid_slugs(p.read_text(encoding="utf-8")))


HOME = {"index.html", "ar/index.html", "fr/index.html"}


def site_total():
    return len(grid_slugs((ROOT / "games/index.html").read_text(encoding="utf-8")))


def fix(path):
    p = ROOT / path
    s = p.read_text(encoding="utf-8")
    # A home page shows a chosen shelf, so its own grid count is not the site total: the line
    # has to agree with the "All games" chip beside it, which is the site total.
    total = site_total() if path in HOME else len(grid_slugs(s))
    out = s
    lead = re.search(r'<div class="b2-lead">.*?</div>', out, re.S)
    if lead and total:
        fixed = re.sub(r"<b>\d+</b>", "<b>%d</b>" % total, lead.group(0), count=1)
        out = out[:lead.start()] + fixed + out[lead.end():]
    chips = re.search(r'<div class="b2-chips">.*?</div>', out, re.S)
    if chips:
        block = chips.group(0)

        def sub(m):
            n = cat_count(m.group(1))
            return m.group(0) if n is None else m.group(0).replace(
                "<b>%s</b>" % m.group(2), "<b>%d</b>" % n)

        block2 = re.sub(r'<a class="b2-ch[^"]*" href="(/[a-z0-9/-]+/)"><span>[^<]*</span><b>(\d+)</b></a>',
                        sub, block)
        out = out[:chips.start()] + block2 + out[chips.end():]
    if out != s:
        p.write_text(out, encoding="utf-8")
        print("%-22s total %d (rewritten)" % (path, total))
    else:
        print("%-22s total %d (unchanged)" % (path, total))


for f in LISTS:
    if (ROOT / f).exists():
        fix(f)

# Every shelf page carries the same lead line, so its number has to come from its own grid.
shelves = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.glob("*/category/*/index.html"))
shelves += sorted(p.relative_to(ROOT).as_posix() for p in ROOT.glob("category/*/index.html"))
for f in shelves:
    if f.startswith("dist/") or f.startswith("tmpcopy/"):
        continue
    if (ROOT / f).exists():
        fix(f)

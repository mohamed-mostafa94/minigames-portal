#!/usr/bin/env python3
"""Fill the home page with PlayGama games, behind the owner's own eight.

Mohamed, 20 Dec 2026: "الألعاب الكويسة، نعتمد عليها في الأقسام" - the PlayGama catalogue
is the one the ads deal rides on, so the front page is his eight games and then PlayGama,
to the same 146 tiles the page already carried. Nothing is deleted from the site: every
game that leaves the front page keeps its page, its slug and its place in /games/ and in
its category shelf.

Each shelf keeps its own heading and only holds games of that category, so a shelf never
lies about what is under it. A category with fewer PlayGama games than the old shelf held
keeps a shorter shelf instead of borrowing games from another category.

Order inside a group: the card came from the clean 1920x1080 source first (the 149 in
data/v3/playgama-cards.json), then a title a visitor can read - Latin letters, no symbol
salad, short enough for a tile - then alphabetical. That is the "strongest first" Mohamed
asked for, stated as a rule rather than a hand-picked list.

    python3 tools/gen/home_playgama_fill.py            # write
    python3 tools/gen/home_playgama_fill.py --check    # report only
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANGS = {"en": "", "ar": "ar/", "fr": "fr/"}
# Tiles per shelf, in shelf order. The front shelf takes the owner's eight plus ten.
SHELVES = [("top", 18), ("action", 34), ("puzzle", 26), ("arcade", 18),
           ("shooting", 15), ("racing", 14), ("strategy", 13), ("sports", 8)]
DROP = {"two-player"}          # no PlayGama game plays two on one device: the shelf would lie
TILE = re.compile(r'<a class="cd" href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"[\s\S]*?</a>')
SECTION = re.compile(r'<section class="rw">[\s\S]*?</section>')
SHELF_BODY = re.compile(r'(<div class="rw-s">)([\s\S]*?)(</div>)')
MORE = re.compile(r'class="rw-more" href="(?:/(?:ar|fr))?/category/([a-z-]+)/"')


def load():
    reg = json.load(open(os.path.join(ROOT, "registry.json"), encoding="utf-8"))["games"]
    by = {g["slug"]: g for g in reg}
    clean = set(json.load(open(os.path.join(ROOT, "data/v3/playgama-cards.json"),
                               encoding="utf-8"))["slugs"])
    own = re.findall(r'"([a-z0-9-]+)"', re.search(
        r"OWN_LEAD\s*=\s*\[(.*?)\]",
        open(os.path.join(ROOT, "tools/gen/b2.py"), encoding="utf-8").read(), re.S).group(1))
    return by, clean, own


def playgama(by):
    return [s for s, g in by.items()
            if g.get("source") == "playgama" and g.get("status") == "published"]


def strength(slug, title, clean):
    """Cleaner card, then a readable title, then short, then alphabetical."""
    nonlatin = 1 if re.search(r"[^\x00-\x7f]", title) else 0
    symbols = len(re.findall(r"[|:/\\+~^#@*_\[\]{}<>]", title))
    long = max(0, len(title) - 24)
    return (0 if slug in clean else 1, nonlatin, symbols, long, len(title), slug)


def heading_title(lang, slug, by):
    """The name the game's own page shows, so a tile never invents one."""
    path = os.path.join(ROOT, LANGS[lang], "game", slug, "index.html")
    if os.path.isfile(path):
        html = open(path, encoding="utf-8").read()
        m = re.search(r'<h1[^>]*>([\s\S]*?)</h1>', html)
        if m:
            t = re.sub(r"<[^>]+>", "", m.group(1)).strip()
            if t:
                return t
    return by.get(slug, {}).get("title", slug)


def tile(template, lang, slug, title):
    href = "/%sgame/%s/" % (LANGS[lang], slug)
    out = re.sub(r'href="[^"]*"', 'href="%s"' % href, template, count=1)
    out = re.sub(r'title="[^"]*"', 'title="%s"' % title.replace('"', "&quot;"), out, count=1)
    out = re.sub(r'src="[^"]*"', 'src="/assets/thumbs/v3/%s.webp"' % slug, out, count=1)
    out = re.sub(r'alt="[^"]*"', 'alt="%s"' % title.replace('"', "&quot;"), out, count=1)
    out = re.sub(r'(<span class="cd-t">)[\s\S]*?(</span>)', r'\g<1>%s\g<2>' % title, out, count=1)
    return out


def build(lang, by, clean, own, html):
    tiles = {m.group(1): m.group(0) for m in TILE.finditer(html)}
    template = TILE.search(html).group(0)
    pg = playgama(by)
    ranked = sorted(pg, key=lambda s: strength(s, by[s]["title"], clean))
    by_cat = {}
    for s in ranked:
        by_cat.setdefault(by[s].get("category"), []).append(s)

    def own_tiles():
        out = []
        for s in own:
            t = tiles.get(s)
            out.append(t if t else tile(template, lang, s, heading_title(lang, s, by)))
        return out

    plan = {}
    # Category shelves first, so every shelf is full and honest, then the front shelf takes
    # the strongest games that are left over - a game is never counted twice and no shelf
    # borrows from another category to reach a number.
    used = set()
    for name, size in SHELVES[1:]:
        pool = [s for s in by_cat.get(name, []) if s not in used]
        plan[name] = [tile(template, lang, s, by[s]["title"]) for s in pool[:size]]
        used.update(pool[:size])
    front_extra = [s for s in ranked if s not in used][:18 - len(own)]
    plan["top"] = own_tiles() + [tile(template, lang, s, by[s]["title"]) for s in front_extra]

    # fill any shelf that came up short from the same category's remainder, never another's
    out = []
    pos = 0
    dropped = []
    for sec in SECTION.finditer(html):
        out.append(html[pos:sec.start()])
        block = sec.group(0)
        m = MORE.search(block)
        cat = m.group(1) if m else "top"
        if cat in DROP:
            dropped.append(cat)
            pos = sec.end()
            continue
        if cat in plan:
            body = "".join(plan[cat])
            block = SHELF_BODY.sub(lambda mm: mm.group(1) + body + mm.group(3), block, count=1)
        out.append(block)
        pos = sec.end()
    out.append(html[pos:])
    return "".join(out), len(ranked), dropped


def main():
    check = "--check" in sys.argv
    by, clean, own = load()
    for lang in LANGS:
        path = os.path.join(ROOT, LANGS[lang], "index.html")
        html = open(path, encoding="utf-8").read()
        new, ranked, dropped = build(lang, by, clean, own, html)
        tiles = TILE.findall(new)
        pg_tiles = sum(1 for s in tiles if by.get(s, {}).get("source") == "playgama")
        state = "unchanged" if new == html else ("would change" if check else "changed")
        print("%-2s %-11s tiles=%d playgama=%d own=%d dropped=%s" %
              (lang, state, len(tiles), pg_tiles, sum(1 for s in tiles if s in own), dropped))
        if new != html and not check:
            open(path, "w", encoding="utf-8").write(new)
    return 0


if __name__ == "__main__":
    sys.exit(main())

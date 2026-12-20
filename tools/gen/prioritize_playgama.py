#!/usr/bin/env python3
"""Put the PlayGama games in front of the others, everywhere a list is shown.

Mohamed, 20 Dec 2026: "ادي الأولوية لألعاب بلاي جاما لأن احنا معتمدين عليها دلوقتي
في الإعلانات". Priority, not removal: every tile that is on the page stays on the
page, in the same markup, with the same slug - only its position changes. Game
pages are not in this pass at all.

The order is a stable three-way partition of each run of tiles: the owner's own
games first in the owner's own order (b2.py OWN_LEAD, which already leads every
list the builder makes), then the PlayGama games, then everything else. Each group
keeps its internal order, so running it twice changes nothing and a game that
arrives later lands inside its own group instead of jumping the queue.

    python3 tools/gen/prioritize_playgama.py            # write
    python3 tools/gen/prioritize_playgama.py --check    # report only
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANGS = ["", "ar", "fr"]
SECTIONS = ["action", "arcade", "puzzle", "racing", "shooting", "sports", "strategy",
            "two-player"]
TILE = re.compile(r'<a class="cd" href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"[\s\S]*?</a>')


def pages():
    for lang in LANGS:
        pre = (lang + "/") if lang else ""
        yield os.path.join(pre, "index.html")
        yield os.path.join(pre, "games", "index.html")
        for sec in SECTIONS:
            yield os.path.join(pre, "category", sec, "index.html")


def own_lead():
    """The owner's own games, in his order - read from b2.py so there is one list, not two."""
    src = open(os.path.join(ROOT, "tools/gen/b2.py"), encoding="utf-8").read()
    m = re.search(r"OWN_LEAD\s*=\s*\[(.*?)\]", src, re.S)
    return re.findall(r'"([a-z0-9-]+)"', m.group(1)) if m else []


def playgama_slugs():
    reg = json.load(open(os.path.join(ROOT, "registry.json"), encoding="utf-8"))
    return {g["slug"] for g in reg["games"]
            if g.get("source") == "playgama" and g.get("status") == "published"}


def reorder(html, pg, lead):
    """Stable partition of every run of tiles: PlayGama first, everything else after."""
    out = []
    pos = 0
    run = []
    moved = 0

    rank = {slug: i for i, slug in enumerate(lead)}

    def flush():
        nonlocal moved
        if len(run) > 1:
            own = sorted([t for t in run if t[0] in rank], key=lambda t: rank[t[0]])
            first = [t for t in run if t[0] in pg and t[0] not in rank]
            rest = [t for t in run if t[0] not in pg and t[0] not in rank]
            order = own + first + rest
            if [t[0] for t in order] != [t[0] for t in run]:
                moved += 1
                for slug, text in order:
                    out.append(text)
                return
        for _slug, text in run:
            out.append(text)

    for m in TILE.finditer(html):
        between = html[pos:m.start()]
        if run and between.strip():
            flush()
            run = []
        out.append(between)
        run.append((m.group(1), m.group(0)))
        pos = m.end()
    if run:
        flush()
    out.append(html[pos:])
    return "".join(out), moved


def main():
    check = "--check" in sys.argv
    pg = playgama_slugs()
    lead = own_lead()
    changed = 0
    runs = 0
    for rel in pages():
        path = os.path.join(ROOT, rel)
        if not os.path.isfile(path):
            continue
        html = open(path, encoding="utf-8").read()
        new, moved = reorder(html, pg, lead)
        if new != html:
            changed += 1
            runs += moved
            if not check:
                open(path, "w", encoding="utf-8").write(new)
    verb = "would change" if check else "changed"
    print("playgama-first: %d page(s) %s, %d shelf(es) reordered" % (changed, verb, runs))
    return 0


if __name__ == "__main__":
    sys.exit(main())

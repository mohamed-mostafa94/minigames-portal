#!/usr/bin/env python3
"""Drop every /games/ catalogue entry whose game page is not on disk.

The ItemList JSON-LD on /games/ is what Google reads as the list of games, so an entry
there is a promise that a page exists. When the owner retires a game the page goes but
the entry has survived twice (Domino Legend had to be removed by hand), and a visitor
arriving from a search result lands on the 404 page. This prunes the list to the pages
that are actually in the tree and closes the positions up so it stays 1..n.

Idempotent: a second run finds nothing to drop.
"""
import json
import pathlib
import re
import sys
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ("games/index.html", "ar/games/index.html", "fr/games/index.html")
RX = re.compile(r'(<script type="application/ld\+json">)(\{"@context":"https://schema.org","@type":"ItemList".*?)(</script>)', re.S)


def has_page(url: str) -> bool:
    u = urlsplit(url)
    if u.hostname not in (None, "boxgames.online"):
        return True
    m = re.fullmatch(r"/(?:(ar|fr)/)?game/([a-z0-9-]+)/?", u.path)
    if not m:
        return True
    return (ROOT / (m[1] or "") / "game" / m[2] / "index.html").is_file()


def fix(path):
    p = ROOT / path
    if not p.exists():
        return "missing page"
    s = p.read_text(encoding="utf-8")
    m = RX.search(s)
    if not m:
        return "no ItemList"
    data = json.loads(m.group(2))
    items = data.get("itemListElement", [])
    keep = [i for i in items if has_page(i.get("url", ""))]
    dropped = [i.get("url", "") for i in items if not has_page(i.get("url", ""))]
    if not dropped:
        return "clean, %d entries" % len(items)
    for n, it in enumerate(keep, 1):
        it["position"] = n
    data["itemListElement"] = keep
    out = s[:m.start(2)] + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + s[m.end(2):]
    p.write_text(out, encoding="utf-8")
    return "dropped %d (%s), %d left" % (len(dropped), ", ".join(u.rsplit("/", 2)[-2] for u in dropped), len(keep))


def main():
    bad = 0
    for path in PAGES:
        print("fix_games_itemlist: %s %s" % (path, fix(path)))
    return bad


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Domino Legend comes out of the catalogue list on /games/.

It is the same game as Domino Battle in a red skin, its own page 301s to /games/ and it is not in
the sitemap, so the only thing left was a catalogue entry pointing at a page that redirects back
to the list it sits on. The entry goes, and the positions after it close up so the list stays
1..n.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ("games/index.html", "ar/games/index.html", "fr/games/index.html")
SLUG = "domino-legend"


def fix(path):
    p = ROOT / path
    s = p.read_text(encoding="utf-8")
    m = re.search(r'(<script type="application/ld\+json">)(\{"@context":"https://schema.org","@type":"ItemList".*?)(</script>)', s, re.S)
    if not m:
        return "no ItemList"
    data = json.loads(m.group(2))
    items = [i for i in data.get("itemListElement", []) if "/game/%s/" % SLUG not in i.get("url", "")]
    if len(items) == len(data.get("itemListElement", [])):
        return "not listed"
    for n, it in enumerate(items, 1):
        it["position"] = n
    data["itemListElement"] = items
    out = s[:m.start(2)] + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + s[m.end(2):]
    p.write_text(out, encoding="utf-8")
    return "removed, %d entries left" % len(items)


def main():
    for path in PAGES:
        print("remove_domino_legend: %s %s" % (path, fix(path)))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""twitter:description must repeat the page's own meta description.

A share preview reads twitter:description, and on 419 pages it held a raw Python dict instead of
a sentence: "{'en': 'Alien Bouncing', 'ar': 'Alien Bouncing', 'fr': 'Alien Bouncing'} لعبة ...".
The page's meta description is already correct in its own language, so the fix is to copy that
attribute value over verbatim: same escaping, same language, nothing invented.

Idempotent: a page whose twitter:description already equals its meta description is not touched.
Run it after any step that writes metadata.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ("game", "ar/game", "fr/game", "ar", "fr", "")
DESC = re.compile(r'<meta name="description" content="([^"]*)"', re.I)
TW = re.compile(r'(<meta name="twitter:description" content=")([^"]*)(")', re.I)


def main():
    changed = 0
    broken = []
    for base in PAGES:
        d = ROOT / base if base else ROOT
        for p in sorted(d.glob("*/index.html")):
            s = p.read_text(encoding="utf-8", errors="replace")
            head = s[:s.find("</head>")] if "</head>" in s else s
            d_m = DESC.search(head)
            tw_m = TW.search(head)
            if not tw_m:
                continue
            if not d_m:
                broken.append(str(p))
                continue
            good = d_m.group(1)
            if tw_m.group(2) == good:
                continue
            s2 = s[:tw_m.start(2)] + good + s[tw_m.end(2):]
            p.write_text(s2, encoding="utf-8")
            changed += 1
    print("twitter:description: %d pages rewritten" % changed)
    if broken:
        print("NO meta description on %d pages: %s" % (len(broken), broken[:5]))


if __name__ == "__main__":
    main()

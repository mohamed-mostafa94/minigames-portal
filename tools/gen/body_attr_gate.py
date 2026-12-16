#!/usr/bin/env python3
"""Every <body> attribute that a stylesheet keys on must exist on the pages it is meant for.

Measured on 16 Dec 2026: the /game/fragen/ prototype lived entirely behind `body[data-poki]` in
overrides.css. A later full-site rebuild wrote the page out without `data-poki`, the attribute
disappeared silently, and the layout went back to the old narrow frame with nobody noticing - the
CSS was there the whole time and simply matched nothing.

So: read every `body[data-*]` selector out of assets/overrides.css, and for each attribute check
that at least one built page carries it. An attribute that matches zero pages means a layout is
dead in production; that is a block, not a note.

  python3 tools/gen/body_attr_gate.py            # every page in the tree
  python3 tools/gen/body_attr_gate.py --changed  # only the game pages this push touches
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CSS = ROOT / "assets" / "overrides.css"
PAGES = ROOT / "tools" / "gen" / "body_attr_gate_pages.txt"


def wanted():
    css = CSS.read_text(encoding="utf-8", errors="ignore")
    return sorted(set(re.findall(r"body\[data-([a-z0-9-]+)\]", css)))


def pages():
    if not PAGES.exists():
        return sorted(ROOT.glob("**/index.html"))
    out = []
    for line in PAGES.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            p = ROOT / line
            if p.exists():
                out.append(p)
    return out


def main(argv):
    attrs = wanted()
    if not attrs:
        print("body-attr gate: overrides.css keys on no body attribute")
        return 0
    hits = {a: [] for a in attrs}
    for p in pages():
        s = p.read_text(encoding="utf-8", errors="ignore")
        m = re.search(r"<body([^>]*)>", s)
        if not m:
            continue
        tag = m.group(1)
        for a in attrs:
            if re.search(r"data-%s\b" % re.escape(a), tag):
                hits[a].append(str(p.relative_to(ROOT)))
    bad = 0
    for a in attrs:
        if hits[a]:
            shown = ", ".join(hits[a][:4]) + (" ..." if len(hits[a]) > 4 else "")
            print("OK    body[data-%s]  %d page(s): %s" % (a, len(hits[a]), shown))
        else:
            print("FAIL  body[data-%s]  matches NO page: the layout it styles is dead in production" % a)
            bad += 1
    if bad:
        print("body-attr gate: %d dead layout(s)" % bad)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

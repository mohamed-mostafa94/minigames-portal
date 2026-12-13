#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The written bodies for the list pages, held as data instead of as edits to the HTML.

A tag page is generated: its paragraph comes from b2.PROSE (tools/gen/b2.py) and any hand edit to
the file is gone at the next build. So the bodies the content desk writes live in
tools/gen/list_page_bodies.json - one entry per page, a list of heading/paragraph blocks - and this
script puts them on the page under the game grid, after the page's own short line.

Idempotent: it rebuilds the article block from the JSON every run, so a second run lands on the
same bytes and a page that was regenerated gets its body back.

    python3 tools/gen/apply_list_page_bodies.py [--dry]
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
BODIES = ROOT / "tools" / "gen" / "list_page_bodies.json"
GRID = re.compile(r'<div class="b2-g"[^>]*>')
SECTION = re.compile(r'<section class="b2-art"><div class="article">.*?</div></section>', re.S)
LEAD = re.compile(r'<p class="b2-catprose">.*?</p>', re.S)
FOOT = '<div class="homefoot">'


def build_section(lead, blocks):
    out = ['<section class="b2-art"><div class="article">']
    if lead:
        out.append(lead)
        out.append("\n")
    for i, b in enumerate(blocks):
        if b.get("h"):
            out.append("<h2 class=\"sec\">%s</h2>\n" % b["h"])
        if b.get("p"):
            out.append('<p class="b2-catprose">%s</p>' % b["p"])
            out.append("\n" if i + 1 < len(blocks) else "")
    out.append("</div></section>")
    return "".join(out)


def main():
    dry = "--dry" in sys.argv
    data = json.loads(BODIES.read_text(encoding="utf-8"))
    done = missing = 0
    for key, entry in sorted(data.items()):
        p = ROOT / key / "index.html"
        if not p.exists():
            print("missing page: %s" % key)
            missing += 1
            continue
        s = p.read_text(encoding="utf-8")
        foot = s.find(FOOT)
        if foot < 0:
            print("no footer: %s" % key)
            missing += 1
            continue
        head, tail = s[:foot], s[foot:]
        m = GRID.search(head)
        if not m:
            print("no grid: %s" % key)
            missing += 1
            continue
        end = head.index("</div>", m.start()) + len("</div>")
        grid = head[m.start():end]
        before, after = head[:m.start()], head[end:]
        # the page's own short line, wherever it currently sits
        sec = SECTION.search(after)
        lead = ""
        if sec:
            lm = LEAD.search(sec.group(0))
            lead = lm.group(0) if lm else ""
            after = after[:sec.start()] + after[sec.end():]
        else:
            lm = LEAD.search(before)
            if lm:
                lead = lm.group(0)
                before = before[:lm.start()] + before[lm.end():]
        new = before + grid + build_section(lead, entry["blocks"]) + after + tail
        if not dry and new != s:
            p.write_text(new, encoding="utf-8")
        done += 1
    print("%s: %d page(s) carry a written body, %d missing"
          % ("dry run" if dry else "applied", done, missing))


if __name__ == "__main__":
    main()

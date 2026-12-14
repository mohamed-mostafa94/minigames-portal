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
SECTION = re.compile(r'<section class="(?:b2-art|b2-body)"><div class="article">.*?</div></section>', re.S)
LEAD = re.compile(r'<p class="b2-catprose">.*?</p>', re.S)
FOOT = '<div class="homefoot">'


# The body sits under the grid in its own class. It must not borrow the card class "b2-art":
# that class carries the fallback-tile background, and the tile drew a purple cube behind the
# prose - the element the owner photographed over the text on 14 Dec.
BODY_CSS = ('<style data-listbody>'
            '.b2-body{max-width:760px;margin:16px auto 0;padding:0 12px;font-size:13.5px;'
            'line-height:1.65;color:var(--mut);background:none}'
            '.b2-body .article{max-width:78ch;margin:0 auto}'
            '.b2-body h2{font-size:15px;line-height:1.3;margin:18px 0 6px;color:var(--txt)}'
            '.b2-body p{margin:0 0 10px}'
            '@media(min-width:760px){.b2-body{padding:0 24px}}'
            '</style>')


def build_section(lead, blocks):
    out = ['<section class="b2-body"><div class="article">']
    seen = set()
    if lead:
        out.append(lead)
        out.append("\n")
        seen.add(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", lead)).strip())
    for i, b in enumerate(blocks):
        if b.get("h"):
            out.append("<h2 class=\"sec\">%s</h2>\n" % b["h"])
        if b.get("p"):
            # a block may repeat the page's own paragraph; print each distinct text once
            # (Main, 14 Dec 2026: 1,394 duplicate paragraphs shipped this way)
            key = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", b["p"])).strip()
            if key in seen:
                continue
            seen.add(key)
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
        if entry.get("lede"):
            lead = '<p class="b2-catprose">%s</p>' % entry["lede"]
        # Fixed point (Main, 14 Dec 2026 10:48): the pass added one more copy of the page's
        # paragraph on every run, because it removed one section and left any others. Strip
        # every prose section and every stray prose paragraph first, then write the one body
        # this page should have. Running it twice now produces the same file.
        ANY_SEC = re.compile(r'<section class="b2-(?:body|art)">.*?</section>', re.S)
        before = ANY_SEC.sub("", before)
        after = ANY_SEC.sub("", after)
        before = LEAD.sub("", before)
        after = LEAD.sub("", after)
        new = before + (lead + "\n" if lead else "") + grid + build_section("", entry["blocks"]) + after + tail
        if BODY_CSS not in new:
            new = new.replace("</head>", BODY_CSS + "\n</head>", 1)
        if not dry and new != s:
            p.write_text(new, encoding="utf-8")
        done += 1
    print("%s: %d page(s) carry a written body, %d missing"
          % ("dry run" if dry else "applied", done, missing))


if __name__ == "__main__":
    main()

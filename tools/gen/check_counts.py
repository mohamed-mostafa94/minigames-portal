#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One check that a number on a page equals the games listed under it.

Two writers put numbers on these pages: b2.chips during a build and sync_counts.py after it.
Both read the catalogue while the grids list something else, so the two drift apart and a page
ends up promising 491 games over a grid of 468. This check compares every visible count with
the list on the same page (and, for a chip, with the list on the page it opens) and exits 1 on
the first page that disagrees, so a build can refuse to publish instead of shipping a number
nobody checked.

    python3 tools/gen/check_counts.py [--quiet]
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import b2  # noqa: E402

ROOT = b2.ROOT
HREF = re.compile(r'href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"')
LEAD = re.compile(r'<div class="b2-lead"><p><b>(\d+)</b>')
CHIP = re.compile(r'<a class="b2-ch[^"]*" href="((?:/(?:ar|fr))?/(?:games|category/[a-z-]+|computer-games)/)">'
                  r'\s*<span>[^<]*</span><b>(\d+)</b>')


def _containers(s):
    """The listing containers on a page: every div.b2-g and the home page's box-games row.

    Anything else that links a game (the related-tag strip, the random-link pill in the footer)
    is navigation, not a listing, and counting it would report a false mismatch."""
    out = []
    for m in re.finditer(r'<div class="b2-g"[^>]*>', s):
        i = m.end() - 1
        depth = 0
        j = i
        while j < len(s):
            if s.startswith("<div", j):
                depth += 1
            elif s.startswith("</div>", j):
                depth -= 1
                if depth == 0:
                    break
            j += 1
        out.append(s[i:j + 6])
    for m in re.finditer(r'<section class="feat">(.*?)</section>', s, re.S):
        out.append(m.group(1))
    return out


def listed(page):
    """The games a page actually offers, read from its listing containers only."""
    s = page.read_text(encoding="utf-8")
    return set(HREF.findall("".join(_containers(s))))


def pages():
    out = []
    for pre in ("", "ar/", "fr/"):
        for rel in ("index.html", "games/index.html", "computer-games/index.html"):
            p = ROOT / pre / rel
            if p.exists():
                out.append(p)
        for d in sorted((ROOT / pre / "category").glob("*/index.html")):
            out.append(d)
        for d in sorted((ROOT / pre / "tag").glob("*/index.html")):
            out.append(d)
    for rel in ("ar/games-without-download/index.html", "fr/jeux-en-ligne-pc/index.html"):
        p = ROOT / rel
        if p.exists():
            out.append(p)
    return out


def main(argv):
    quiet = "--quiet" in argv
    problems = []
    for page in pages():
        s = page.read_text(encoding="utf-8")
        rel = page.relative_to(ROOT)
        count = len(listed(page))
        m = LEAD.search(s)
        if m and int(m.group(1)) != count:
            problems.append("%s: lead says %s, page lists %d" % (rel, m.group(1), count))
        for href, num in CHIP.findall(s):
            target = ROOT / href.strip("/") / "index.html"
            if not target.exists():
                continue
            want = len(listed(target))
            if int(num) != want:
                problems.append("%s: chip %s says %s, that page lists %d" % (rel, href, num, want))
    # every catalogue game must have a tile on the front page of each language
    for pre in ("", "ar/", "fr/"):
        page = ROOT / pre / "index.html"
        if not page.exists():
            continue
        have = listed(page)
        missing = [g["slug"] for g in b2.ORDER if g["slug"] not in have]
        if missing:
            problems.append("%s: %d catalogue game(s) with no tile: %s"
                            % (pre or "en/", len(missing), ", ".join(missing[:6])))
    if problems:
        for p in problems[:40]:
            print("COUNT FAIL " + p)
        print("check_counts: %d problem(s)" % len(problems))
        return 1
    if not quiet:
        print("check_counts: %d page(s), every number matches the list under it" % len(pages()))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

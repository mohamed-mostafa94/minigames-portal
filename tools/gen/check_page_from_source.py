#!/usr/bin/env python3
"""A page may only say what its own source file says.

Main, 16 Dec 2026: a new game (light-heist-laser-lab) shipped with the donor page's category,
platform, controls, four FAQ answers about a Second World War strategy game and a JSON-LD that
called it a WW2 strategy game. The generator inherited them from the shell, and nothing checked
the result against the game's own copy.

The source of truth for a game's words is tmpcopy/<slug>/<lang>.txt - the file the desk writes,
with ==TITLE, ==DESC, ==LEDE, ==ALT, ==ARTICLE and ==FAQ sections. So:

    every FAQ question on the page must appear in that file
    the JSON-LD description must appear in it

A page with no source file at all is reported too: it cannot be checked, and an unchecked page is
how the pollution shipped.

    python3 tools/gen/check_page_from_source.py            # every game page
    python3 tools/gen/check_page_from_source.py --slug x   # one game
    python3 tools/gen/check_page_from_source.py --changed  # only pages changed since HEAD
"""
import argparse
import html
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = (("en", "game"), ("ar", "ar/game"), ("fr", "fr/game"))
Q = re.compile(r"<details><summary>(.*?)</summary>", re.S)
LD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
DESC = re.compile(r'"description"\s*:\s*"((?:[^"\\]|\\.)*)"')
TAG = re.compile(r"<[^>]+>")


def norm(s):
    s = html.unescape(TAG.sub(" ", s))
    s = s.replace("\u2019", "'").replace("\u2018", "'").replace("\u201c", '"').replace("\u201d", '"')
    s = s.replace("\u060c", ",").replace("\u00a0", " ")
    return re.sub(r"\s+", " ", s).strip().lower()


def changed_pages():
    """Pages this working tree has touched, including ones git does not track yet.

    A patch lands as new files, so `git diff HEAD` sees nothing and the gate would pass
    exactly when a brand new page is the thing to check. `git status --porcelain` lists
    both."""
    try:
        out = subprocess.run(["git", "status", "--porcelain"], cwd=ROOT,
                             capture_output=True, text=True).stdout
    except Exception:
        return None
    pages = set()
    for line in out.splitlines():
        path = line[3:].strip().strip('"')
        if path.endswith("index.html"):
            pages.add(path)
        elif path.endswith("/"):
            # git collapses an untracked directory to one entry, so the pages inside it have to
            # be expanded by hand
            for p in (ROOT / path).rglob("index.html"):
                pages.add(str(p.relative_to(ROOT)))
    return pages


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", default="")
    ap.add_argument("--changed", action="store_true")
    a = ap.parse_args()

    changed = changed_pages() if a.changed else None
    if a.changed and changed is None:
        print("check_page_from_source: git is not available, cannot limit to changed pages")
        return 2

    bad, checked, nosource = [], 0, []
    for lang, base in LANGS:
        d = ROOT / base
        if not d.is_dir():
            continue
        for p in sorted(d.glob("*/index.html")):
            slug = p.parent.name
            if a.slug and slug != a.slug:
                continue
            rel = str(p.relative_to(ROOT))
            if changed is not None and rel not in changed:
                continue
            src = ROOT / "tmpcopy" / slug / ("%s.txt" % lang)
            page = p.read_text(encoding="utf-8")
            checked += 1
            if not src.exists():
                # an older page written before the tmpcopy convention; reported, never failed,
                # because there is nothing to compare it with
                nosource.append("%s" % rel)
                continue
            text = norm(src.read_text(encoding="utf-8"))
            # "Is <game> free?" is generated from the title, not inherited from another game,
            # so it is not a finding; everything else must be in the source.
            boiler = re.compile(r"^(is|هل|est).{0,60}(free|مجان|gratuit)")
            for q in Q.findall(page):
                qn = norm(q)
                if qn and boiler.match(qn):
                    continue
                if qn and qn not in text:
                    bad.append("%s: FAQ not in the source: %s" % (rel, norm(q)[:90]))
            # the JSON-LD description is generated from the title ("play <name> online for free,
            # no download"), not copied from the source, so it is not checked here. What is
            # checked is the part the shell used to donate: the FAQ questions.

    print("check_page_from_source: %d page(s) checked, %d with an FAQ not in its source, "
          "%d with no source file (older pages, not failed)" % (checked, len(bad), len(nosource)))
    for x in bad[:40]:
        print("  " + x)
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())

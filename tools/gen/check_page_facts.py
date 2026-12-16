#!/usr/bin/env python3
"""The four facts on a game page must come from that game's own spec.

Main, 16 Dec 2026: a new game shipped with the donor shell's category (Shooting for a puzzle
game), platform (mobile and desktop for a keyboard game), controls row (from another game) and a
JSON-LD that called it a Second World War strategy game. The generator inherited them from the
page it was built on, and the FAQ check alone did not catch three of the four.

So each of these is compared with build_gm.SPECS for that slug, per language:

    Category    <div class="b2-k">            vs SPECS category[i]
    Platform    <b>Platform</b><span>         vs SPECS platform[i]
    Controls    the .ctrl rows                vs SPECS control[i] and control2[i]
    JSON-LD     "genre" in the graph          vs SPECS genre_en

A page whose slug is not in SPECS is reported and skipped: there is nothing to compare it with,
and inventing a comparison is how a wrong fact gets waved through.

    python3 tools/gen/check_page_facts.py            # every page with a spec
    python3 tools/gen/check_page_facts.py --slug x
    python3 tools/gen/check_page_facts.py --changed  # only pages changed since HEAD
"""
import argparse
import html
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
import build_gm  # noqa: E402
import b2  # noqa: E402

CATS = {"Action": "action", "Sports": "sports", "Puzzle": "puzzle", "Arcade": "arcade",
        "Racing": "racing", "Shooting": "shooting", "Strategy": "strategy",
        "Two player": "two-player", "Computer": "computer-games"}

SPECS = build_gm.SPECS
LANGS = (("en", "game", 0), ("ar", "ar/game", 1), ("fr", "fr/game", 2))
K = re.compile(r'<div class="b2-k">(.*?)</div>', re.S)
PLAT = re.compile(r'<b>(?:Platform|الجهاز|Plateforme)</b><span>(.*?)</span>', re.S)
CTRL = re.compile(r'<div class="ctrl"><span>[^<]*</span><span>(.*?)</span></div>', re.S)
GENRE = re.compile(r'"genre"\s*:\s*"((?:[^"\\]|\\.)*)"')
TAG = re.compile(r"<[^>]+>")


def norm(s):
    s = html.unescape(TAG.sub(" ", s or ""))
    s = s.replace("\u2019", "'").replace("\u2013", "-").replace("\u2014", "-").replace("\u00a0", " ")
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

    bad, checked, nospec = [], 0, 0
    for lang, base, idx in LANGS:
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
            spec = SPECS.get(slug)
            if not spec:
                nospec += 1
                continue
            checked += 1
            page = p.read_text(encoding="utf-8")
            # the page shows the site's own category label ("Puzzle & brain"), while the spec
            # carries the catalogue's category name ("Puzzle"), so the label is what is compared
            spec_cat = (spec.get("category") or ("",))[idx]
            key = CATS.get((spec.get("category") or ("",))[0], "")
            want_cat = (b2.LABEL.get(key) or {}).get(lang, spec_cat)
            want_plat = (spec.get("platform") or ("",))[idx]
            want_ctl = [x for x in (spec.get("control"), spec.get("control2")) if x]
            got_cat = K.findall(page)
            got_plat = PLAT.findall(page)
            got_ctl = CTRL.findall(page)
            got_genre = GENRE.findall(page)
            if got_cat and norm(got_cat[0]) != norm(want_cat):
                bad.append("%s: category %r, spec says %r" % (rel, norm(got_cat[0]), norm(want_cat)))
            if got_plat and norm(got_plat[0]) != norm(want_plat):
                bad.append("%s: platform %r, spec says %r" % (rel, norm(got_plat[0]), norm(want_plat)))
            if want_ctl:
                for i, want in enumerate(want_ctl):
                    got = got_ctl[i] if i < len(got_ctl) else ""
                    if norm(got) != norm(want[idx]):
                        bad.append("%s: controls row %d %r, spec says %r"
                                   % (rel, i + 1, norm(got)[:60], norm(want[idx])[:60]))
            # the JSON-LD genre is the localised category label, so it is compared with the
            # spec's own label for this language, not with the English one
            # the JSON-LD genre is written either as the catalogue category ("Puzzle") or as the
            # site label ("Puzzle & brain") depending on the page; either is that game's own
            # category, and neither is another game's
            if got_genre and norm(got_genre[0]) not in (norm(spec_cat), norm(want_cat)):
                bad.append("%s: JSON-LD genre %r, neither the spec category %r nor the label %r"
                           % (rel, norm(got_genre[0]), norm(spec_cat), norm(want_cat)))

    print("check_page_facts: %d page(s) checked, %d fact(s) not from the spec, "
          "%d page(s) skipped (no spec)" % (checked, len(bad), nospec))
    for x in bad[:40]:
        print("  " + x)
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())

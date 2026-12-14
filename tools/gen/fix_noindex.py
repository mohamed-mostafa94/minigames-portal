#!/usr/bin/env python3
"""Publish a game page as soon as it has earned it, and keep a thin one hidden.

Thirty-eight game pages were live, listed, counted, and carrying noindex because nothing had
been written on them: a visitor could play the game, a crawler was told to ignore the page. The
rule is now the same for every page and nobody has to remember it:

    three languages, each with at least MIN_WORDS words in the article and at least
    MIN_FIGURES real play figures  ->  index,follow, and the sitemap lists it
    anything less                  ->  noindex,follow, and the page stays out of the sitemap

The numbers come from preflight.check_lang, which is the same measurement the push gate uses,
so a page cannot pass this and fail there. Run it before make_sitemaps.py: the sitemap reads
each page's own robots meta, so flipping the flag first is what puts the URL in.

  python3 tools/gen/fix_noindex.py            # flip what has earned it
  python3 tools/gen/fix_noindex.py --check    # exit 1 if a page has earned it and is still hidden
"""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import preflight  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("en", "ar", "fr")
PAGE = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')
INDEX = "index,follow,max-image-preview:large,max-snippet:-1"
NOINDEX = "noindex,follow,max-image-preview:large,max-snippet:-1"
HOLD = pathlib.Path(__file__).with_name("noindex_hold.json")


def held_slugs():
    """Slugs a person has decided must stay hidden even if they pass the gate.

    The gate answers "is there enough written here?". It cannot answer "should this page be
    shown at all?" - a game that does not start, or a page waiting on a decision, is that
    second question, and the answer lives in noindex_hold.json with its reason.
    """
    if not HOLD.exists():
        return {}
    data = json.loads(HOLD.read_text(encoding="utf-8"))
    # Two kinds of hold, both hidden: a decision (the game does not start, too many ads,
    # desktop only) and a content hold (short or missing a language). The second kind is
    # released by debt_check.py the moment the page passes the gate, so it must count here
    # until then, otherwise a held page could earn the index by being hidden.
    out = dict(data.get("held", {}))
    for slug, reason in (data.get("content_holds") or {}).items():
        out.setdefault(slug, reason)
    return out


def set_robots(path, value):
    html = path.read_text(encoding="utf-8")
    m = ROBOTS.search(html)
    if not m:
        return False
    if m.group(1) == value:
        return False
    path.write_text(html[:m.start(1)] + value + html[m.end(1):], encoding="utf-8")
    return True


def earned(slug):
    """True when the page passes the content gate in every language it is published in.

    A page recorded in word_debt or missing_lang_debt passes the *push* gate so that a technical
    change can ship, but it has not earned indexing: the debt is a licence to touch the page, not
    a licence to show it. Without this the 31 empty shells went from noindex to index the day the
    debt lists were added.
    """
    if (preflight.word_debt().get(slug) or preflight.missing_lang_debt().get(slug)):
        return False
    for lang in LANGS:
        # asked as a published page, so a hidden page cannot earn the flag by being hidden:
        # the figure rule it is exempt from while hidden is the one this decides on
        ok, problems, facts = preflight.check_lang(lang, slug, as_published=True)
        # the robots flag is what this script owns; every other problem is a content problem
        others = [p for p in problems if "robots" not in p]
        if others:
            return False
    return True


def main():
    check = "--check" in sys.argv
    data = preflight.catalogue_slugs()
    hold = held_slugs()
    flips, stuck, kept = [], [], []
    for slug in sorted(data):
        paths = [ROOT / (PAGE[l] % slug) for l in LANGS]
        if not all(p.exists() for p in paths):
            continue
        hidden = []
        for p in paths:
            m = ROBOTS.search(p.read_text(encoding="utf-8"))
            hidden.append(bool(m and "noindex" in m.group(1)))
        if slug in hold:
            # a held page is hidden whether or not it has earned the gate; the hold wins
            for p in paths:
                set_robots(p, NOINDEX)
            kept.append(slug)
            continue
        if not any(hidden):
            continue
        if earned(slug):
            if check:
                flips.append(slug)
            else:
                for p in paths:
                    set_robots(p, INDEX)
                flips.append(slug)
        else:
            stuck.append(slug)
    if check:
        for s in flips:
            print("EARNED BUT HIDDEN: %s" % s)
        print("fix_noindex --check: %d page(s) earned indexing, %d still short" % (len(flips), len(stuck)))
        return 1 if flips else 0
    for s in flips:
        print("indexed: %s (three languages, gate passed)" % s)
    for s in kept:
        print("held noindex: %s (%s)" % (s, hold[s]))
    print("fix_noindex: %d page(s) now indexable, %d held by decision, %d still noindex"
          % (len(flips), len(kept), len(stuck)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

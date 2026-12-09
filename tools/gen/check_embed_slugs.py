#!/usr/bin/env python3
"""Every published game page must embed its own game, on the publisher's own host.

A page that shows a visitor a different game than the one it is about is worse than a slow page,
so this checks the two things the page itself can be wrong about:

  * the frame URL names the page's own slug
  * the frame host is one of the two approved publisher hosts

    python3 tools/gen/check_embed_slugs.py            # report
    python3 tools/gen/check_embed_slugs.py --assert   # exit 1 on any failure
"""
import re
import sys
import pathlib
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[2]
HOSTS = ("play.gamepix.com", "html5.gamemonetize.games")
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}


def frame_url(page):
    m = re.search(r'data-src="([^"]*play-ext[^"]*)"', page)
    if not m:
        return None
    q = urllib.parse.parse_qs(urllib.parse.urlparse(m.group(1).replace("&amp;", "&")).query)
    inner = q.get("u", [""])[0]
    return urllib.parse.unquote(inner) or None


def main():
    want_assert = "--assert" in sys.argv
    bad_slug, bad_host, no_frame, unmapped, checked = [], [], [], [], 0
    for lang, tpl in PATH.items():
        for p in sorted((ROOT / (tpl % "x")).parent.parent.glob("*/index.html")):
            slug = p.parent.name
            page = p.read_text(encoding="utf-8")
            url = frame_url(page)
            checked += 1
            if not url:
                no_frame.append("%s/%s" % (lang, slug))
                continue
            host = urllib.parse.urlparse(url).netloc
            if host not in HOSTS:
                bad_host.append("%s/%s: %s" % (lang, slug, host))
            elif host == "play.gamepix.com" and "/%s/" % slug not in url:
                bad_slug.append("%s/%s: %s" % (lang, slug, url))
            elif host == "html5.gamemonetize.games":
                # GameMonetize addresses a game by an opaque hash, so the slug cannot be read out
                # of the URL: those pages are listed until the hash-to-slug table exists.
                unmapped.append("%s/%s" % (lang, slug))
    print("embed slugs: %d pages checked, %d wrong game, %d wrong host, %d no frame, %d hash-only"
          % (checked, len(bad_slug), len(bad_host), len(no_frame), len(unmapped)))
    for label, rows in (("WRONG GAME", bad_slug), ("WRONG HOST", bad_host), ("NO FRAME", no_frame)):
        for r in rows[:15]:
            print("  %s %s" % (label, r))
    if want_assert and (bad_slug or bad_host or no_frame):
        raise SystemExit(1)


if __name__ == "__main__":
    main()

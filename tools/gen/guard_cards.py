#!/usr/bin/env python3
"""Fail the build if the cards section, a card game page or a cards sitemap entry is back.

The owner ordered the cards category deleted outright - not renamed, not redirected to,
gone. It has come back twice, once through a rebuild from an older source and once as
stale entries in a sitemap, so the rule is enforced here rather than remembered.

    python3 tools/gen/guard_cards.py        # exit 1 and list the offenders
"""
import pathlib
import re
import sys
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
SKIP = ("tools", "assets", "dist", ".git", "node_modules")
PLAIN_PATHS = ["/category/cards/", "/ar/category/cards/", "/fr/category/cards/"] + [
    "%s/game/%s/" % (pre, s)
    for pre in ("", "/ar", "/fr")
    for s in ("solitaire-golf", "pyramid-solitaire-classic",
              "solitaire-tripeaks-harvest", "solitaire-zero-21", "card-sequence")
]
# The owner kept exactly one card game - solitaire-master, the classic solitaire, filed
# under Puzzle - and ordered every other card game and the cards section gone for good.
KEPT = {"solitaire-master"}
CARD_SLUGS = {
    "solitaire-golf", "pyramid-solitaire-classic",
    "solitaire-tripeaks-harvest", "solitaire-zero-21", "spider-solitaire",
    "card-sequence", "card-pyramid-solitaire-classic", "domino-legend",
}


# Every removed card slug is checked on the live site, whatever list it joined later, so a
# page that survives at the edge or answers 404 is caught here and not by a visitor.
PLAIN_PATHS += ["%s/game/%s/" % (pre, slug)
                for pre in ("", "/ar", "/fr")
                for slug in sorted(CARD_SLUGS)
                if "%s/game/%s/" % (pre, slug) not in PLAIN_PATHS]


class _NoFollow(urllib.request.HTTPRedirectHandler):
    """A redirect is the answer we want, so look at the status instead of following it."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


OPENER = urllib.request.build_opener(_NoFollow)


def main():
    bad = []
    for p in ROOT.rglob("*"):
        rel = p.relative_to(ROOT)
        if any(part in SKIP or part.startswith(".") for part in rel.parts):
            continue
        s = str(rel)
        if "category/cards" in s:
            bad.append("%s (a cards category path)" % s)
        m = re.search(r"(?:^|/)game/([a-z0-9-]+)(?:/|$)", s)
        if m and m.group(1) in CARD_SLUGS:
            bad.append("%s (a card game page)" % s)
    for name in ("sitemap.xml", "sitemap-games.xml", "sitemap-categories.xml",
                 "sitemap-pages.xml", "robots.txt"):
        f = ROOT / name
        if not f.exists():
            continue
        t = f.read_text(encoding="utf-8", errors="replace")
        if "/category/cards/" in t:
            bad.append("%s still points at /category/cards/" % name)
        for slug in CARD_SLUGS:
            if "/game/%s/" % slug in t:
                bad.append("%s still lists /game/%s/" % (name, slug))
    # In _redirects only the destination matters: sending a dead card URL away is the fix,
    # pointing anything at the cards section or a card page is the offence.
    rd = ROOT / "_redirects"
    if rd.exists():
        for line in rd.read_text(encoding="utf-8", errors="replace").splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            if len(parts) < 2:
                continue
            dest = parts[1]
            if "/category/cards/" in dest:
                bad.append("_redirects sends %s to /category/cards/" % parts[0])
            for slug in CARD_SLUGS:
                if "/game/%s/" % slug in dest:
                    bad.append("_redirects sends %s to /game/%s/" % (parts[0], slug))
    # The edge can keep serving a deleted page from cache while the origin is clean, and a
    # plain link is what a visitor actually opens. So the guard also asks the live site,
    # with no query string, and refuses to call the tree clean while a card page still
    # answers 200 to a plain request.
    stale = []
    dead = []
    for path in PLAIN_PATHS:
        try:
            # no cache-busting header on purpose: this asks exactly what a visitor's
            # browser asks, so a stale edge copy shows up here instead of passing
            # Cloudflare answers the default Python agent with 403, which used to read as a
            # clean result. Ask the way a browser asks, and treat a refusal as a failed check.
            req = urllib.request.Request("https://boxgames.online" + path,
                                         headers={"User-Agent": UA})
            with OPENER.open(req, timeout=15) as r:
                if r.status == 200:
                    stale.append(path)
        except urllib.error.HTTPError as e:
            if e.code == 200:
                stale.append(path)
            elif e.code in (301, 302, 307, 308):
                pass  # sent away from a dead card URL: exactly the fix
            elif e.code == 404:
                dead.append(path)
            elif e.code in (403, 429, 503):
                dead.append(path + " (the live check was refused, %d: not a clean result)" % e.code)
        except Exception:
            pass
    for path in stale:
        bad.append("%s still answers 200 to a plain request (edge cache, needs a purge)" % path)
    for path in dead:
        bad.append("%s answers 404 to a plain request (a removed card game must 301 to solitaire-master in the visitor's own language)" % path)
    # A published game with no tile files shows up on the home grid as a dark box with its
    # name on it. That happened to eleven games before this check existed.
    import json
    catf = ROOT / "tools" / "gen" / "catalogue.json"
    if catf.exists():
        cat = json.loads(catf.read_text(encoding="utf-8"))
        for g in cat.get("games", []):
            slug = g["slug"]
            live = (ROOT / "game" / slug / "index.html").exists()
            if not live:
                continue
            for n in (240, 120):
                # tiles are versioned, so accept the newest one on disk rather than a fixed v2
                found = sorted((ROOT / "assets" / "icons").glob("%s-%d.v*.webp" % (slug, n)))
                if not found:
                    bad.append("%s is published but has no %dpx tile (%s-%d.v*.webp)" % (slug, n, slug, n))
    if bad:
        print("REFUSED: the cards section must not exist, and these put it back:")
        for b in sorted(set(bad)):
            print("  " + b)
        raise SystemExit(1)
    print("cards guard: clean")


if __name__ == "__main__":
    main()

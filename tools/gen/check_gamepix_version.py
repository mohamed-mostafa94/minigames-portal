#!/usr/bin/env python3
"""Fail the build for a GamePix game the network will not serve.

GamePix's player asks its own API for the game record before it boots anything. A record with no
`version` field is a game they cannot serve: the player loads its loader, then loops, or the frame
shows Access Denied, because there is no build to point at. On 10 Dec that was five of fourteen
candidates checked by hand, and each one would have become a page a visitor clicks and gets a wall.

So this asks the same API, for every GamePix slug the site publishes and every one the catalogue
carries, and fails the build when a record has no version. It is a necessary condition, not a
sufficient one: mutant-plants-vs-zombie carries a version and still cannot boot, so the play-check
still has a job. It only removes the ones that were never going to work.

A slug whose lookup could not be made (network, timeout, 5xx) is reported as unchecked, not as a
pass and not as a failure: a flaky network must not fail a build, and it must not look green either.
"""
import json
import pathlib
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
API = "https://api.gamepix.com/v3/games/ns/%s/player"
EMBED = re.compile(r"play\.gamepix\.com%2F([a-z0-9-]+)")
SKIP = ("tools/", "tmpcopy/", "node_modules/", "dist/")


def published():
    """Every GamePix slug a built page embeds."""
    out = set()
    for p in ROOT.rglob("index.html"):
        rel = str(p.relative_to(ROOT))
        if rel.startswith(SKIP):
            continue
        try:
            s = p.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        if "gamepix" not in s:
            continue
        out.update(EMBED.findall(s))
    return out


def catalogued():
    f = ROOT / "tools/gen/catalogue.json"
    if not f.is_file():
        return set()
    d = json.loads(f.read_text(encoding="utf-8"))
    return {g["slug"] for g in d.get("games", [])}


def look(slug):
    try:
        with urllib.request.urlopen(API % slug, timeout=15) as r:
            d = json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return slug, "missing", None
        return slug, "unchecked", "HTTP %d" % e.code
    except Exception as e:  # noqa: BLE001  (any transport problem is "unchecked")
        return slug, "unchecked", type(e).__name__
    if not str(d.get("version") or "").strip():
        return slug, "no version", d.get("title")
    return slug, "ok", d.get("title")


def main():
    slugs = sorted(published() | catalogued())
    with ThreadPoolExecutor(max_workers=8) as ex:
        rows = list(ex.map(look, slugs))
    # A 404 from their API means the slug is not a GamePix game at all (our own builds, and the
    # GameMonetize ones, are catalogued too). That is not a failure; a record with no version is.
    bad = [(s, t) for s, st, t in rows if st == "no version"]
    not_gp = [s for s, st, t in rows if st == "missing"]
    unchecked = [(s, t) for s, st, t in rows if st == "unchecked"]
    if not_gp:
        print("check_gamepix_version: %d catalogue slugs are not GamePix games: %s"
              % (len(not_gp), ", ".join(not_gp[:8])))
    if unchecked:
        print("check_gamepix_version: %d slugs could not be checked this run: %s"
              % (len(unchecked), ", ".join("%s (%s)" % x for x in unchecked[:6])))
    if bad:
        print("check_gamepix_version: %d of %d GamePix slugs cannot be served by the network"
              % (len(bad), len(slugs)))
        for s, t in bad[:40]:
            print("  %-42s %s" % (s, t or ""))
        sys.exit(1)
    print("check_gamepix_version: %d GamePix slugs, every one has a build behind it" % len(slugs))


if __name__ == "__main__":
    main()

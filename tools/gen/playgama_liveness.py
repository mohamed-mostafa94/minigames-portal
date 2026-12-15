#!/usr/bin/env python3
"""A Playgama game that no longer exists must not keep a page on the site.

Four games (midnight-house, rope-chef, spin-unlock, teleport-blade-ninja-strike) were removed
from Playgama and their API answered 404 while our pages still said "Play now" - a page whose
game cannot load is worse than no page (Main, 15 Dec 2026).

This asks the publisher's own API for every Playgama slug in the catalogue and reports the ones
that answer 404. It changes nothing: the retirement is still a decision recorded in
retired_games.json, and this script is what puts the slugs in front of a person to record.

    python3 tools/gen/playgama_liveness.py            # every slug, ~1 request each
    python3 tools/gen/playgama_liveness.py --limit 40 # a batch, for a wake
"""
import json
import pathlib
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
CATALOGUE = ROOT / "tools" / "gen" / "playgama_catalogue.json"
API = "https://playgama.com/api/v1/games/%s"
UA = {"User-Agent": "Mozilla/5.0"}


def state(slug):
    req = urllib.request.Request(API % slug, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return slug, r.status
    except urllib.error.HTTPError as e:
        return slug, e.code
    except Exception as e:                     # a timeout is not a 404: report it separately
        return slug, "ERR:%s" % type(e).__name__


def main():
    limit = None
    if "--limit" in sys.argv:
        limit = int(sys.argv[sys.argv.index("--limit") + 1])
    slugs = [g["slug"] for g in json.loads(CATALOGUE.read_text(encoding="utf-8"))]
    if limit:
        slugs = slugs[:limit]
    dead, errors = [], []
    with ThreadPoolExecutor(max_workers=8) as pool:
        for slug, code in pool.map(state, slugs):
            if code == 404:
                dead.append(slug)
            elif code != 200:
                errors.append((slug, code))
    print("checked %d | 404: %d | other errors: %d" % (len(slugs), len(dead), len(errors)))
    for s in dead:
        print("DEAD %s - the publisher's API answers 404; retire it" % s)
    for s, c in errors[:10]:
        print("ERR  %s - %s (not a 404, do not retire on this)" % (s, c))
    return 1 if dead else 0


if __name__ == "__main__":
    sys.exit(main())

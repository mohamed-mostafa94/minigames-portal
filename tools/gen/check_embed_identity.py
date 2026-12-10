"""Every page embeds its own game, and no two pages embed the same one.

The test the parent asked for, and the reason it is written this way: a slug-in-URL assertion
passes on 367 GamePix pages and fails forever on the 6 GameMonetize ones, whose URL is a hash
that cannot be name-matched to a slug. A check that fails on correct pages gets switched off.

So two rules, both of which hold for both publishers:
  1. distinctness: no two published pages may carry the same game URL. This is the failure that
     actually hurts - two pages offering one game.
  2. naming: where the URL carries a game name, that name must be the page's own slug. A
     name-bearing URL is one whose path segment after the host matches a slug we publish.
A GameMonetize hash is not name-bearing, so rule 2 does not apply to it.
"""
import json
import pathlib
import re
import sys
from urllib.parse import unquote

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = re.compile(r'id="gameFrame"[^>]*data-src="([^"]+)"')
U = re.compile(r'[?&]u=([^&"]+)')
SELF = re.compile(r'/play/\?g=([a-z0-9-]+)')


def slugs():
    cat = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
    rows = cat if isinstance(cat, list) else cat["games"]
    return {r["slug"] for r in rows}


def embed_of(path):
    t = path.read_text(encoding="utf-8", errors="ignore")
    m = SRC.search(t)
    if not m:
        return None
    src = m.group(1)
    u = U.search(src)
    if u:
        return unquote(u.group(1))
    # our own games run from /play/?g=<key>: same-origin, no publisher, still one game per page
    s = SELF.search(src)
    return "self:" + s.group(1) if s else None


def main():
    known = slugs()
    seen = {}
    problems = []
    pages = 0
    for p in sorted((ROOT / "game").iterdir()):
        f = p / "index.html"
        if not f.exists():
            continue
        url = embed_of(f)
        if not url:
            problems.append("%s: no play-ext embed" % p.name)
            continue
        pages += 1
        if url in seen:
            problems.append("%s and %s embed the same game URL" % (seen[url], p.name))
        seen.setdefault(url, p.name)
        if url.startswith("self:"):
            key = url[5:]
            if key in known and key != p.name:
                problems.append("%s runs %s, another page's slug" % (p.name, key))
            continue
        m = re.search(r'/([a-z0-9][a-z0-9-]*)/embed', url)
        if m:
            named = m.group(1)
            if named in known and named != p.name:
                problems.append("%s embeds %s, another page's slug" % (p.name, named))
    if problems:
        for x in problems[:20]:
            print("FAIL", x)
        print("check_embed_identity: %d problems across %d pages" % (len(problems), pages))
        sys.exit(1)
    print("check_embed_identity: %d pages, %d distinct embeds, every name-bearing URL names its own slug"
          % (pages, len(seen)))


if __name__ == "__main__":
    main()

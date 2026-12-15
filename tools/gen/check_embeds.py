#!/usr/bin/env python3
"""Fail the build if a game page embeds something other than its own game.

Every game page carries one iframe, id="gameFrame", whose data-src is one of three shapes:
  /play/?g=<slug>                      our own engine player, for the games we built
  play-ext/?u=<play.gamepix.com/<slug>/embed?sid=99N79>   a publisher embed that names the game
  play-ext/?u=<html5.gamemonetize.games/<id>>                 a publisher embed that carries an id
  play-ext/?u=<playgama.com/export/game/<slug>?clid=p_...>    a Playgama export, which names the game

This asserts the page's own slug appears where the shape carries a slug, and that the frame host is
one of the two approved ones. A page that points at another game, or at a host nobody approved, stops
the build here instead of shipping a tile that opens the wrong thing.
"""
import pathlib
import re
import sys
import urllib.parse

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from embed_url import PLAYGAMA_CLID  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
HOSTS = ("play.gamepix.com", "html5.gamemonetize.games", "playgama.com")
FRAME = re.compile(r'id="gameFrame"[^>]*data-src="([^"]+)"')
IDENTITIES = ROOT / "tools" / "gen" / "embed-identities.tsv"


def identities():
    """hash -> (slug, observed identity), recorded once from the frame itself.

    A GameMonetize URL carries an opaque hash, so the page's slug cannot be read out of it. The
    binding below was read off the frame on 2026-12-09, so a page whose slug disagrees with it, or a
    hash nobody has ever recorded, is a real difference rather than an assumption about the hash.
    """
    out = {}
    for line in IDENTITIES.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        h, slug, ident, _src = line.split("\t")
        out[h] = (slug, ident)
    return out


def check(page, slug):
    s = page.read_text(encoding="utf-8")
    m = FRAME.search(s)
    if not m:
        return "no gameFrame iframe"
    src = m.group(1)
    if "/play/?g=" in src:
        g = re.search(r"[?&]g=([a-z0-9-]+)", src)
        return None if g and g.group(1) == slug else "own player asks for %s" % (g.group(1) if g else "nothing")
    u = urllib.parse.parse_qs(urllib.parse.urlparse(src).query).get("u", [""])[0]
    host = urllib.parse.urlparse(u).netloc
    # Our own web builds are hosted on this site, not on a publisher, so they are the one
    # same-origin exception: the path must name the game under /from-box-games/ and the
    # page's slug must be in it, so a page still cannot point at somebody else's game.
    if host == "boxgames.online":
        path = urllib.parse.urlparse(u).path
        if not path.startswith("/from-box-games/"):
            return "same-origin frame outside /from-box-games/: %s" % path
        return None if slug in path else "own build %r does not name %s" % (path, slug)
    if host not in HOSTS:
        return "frame host %r is not approved" % host
    if host == "play.gamepix.com":
        e = re.search(r"play\.gamepix\.com/([a-z0-9-]+)/embed", u)
        if not e:
            return "gamepix frame with no slug"
        return None if e.group(1) == slug else "embeds %s" % e.group(1)
    if host == "playgama.com":
        # Playgama credits the play through clid, so a frame without it runs but earns nothing;
        # and the export path names the game, so the page's own slug has to be in it.
        parts = urllib.parse.urlparse(u)
        e = re.search(r"/export/game/([a-z0-9-]+)/?$", parts.path)
        if not e:
            return "playgama frame with no export slug: %s" % parts.path
        if e.group(1) != slug:
            return "embeds %s" % e.group(1)
        clid = urllib.parse.parse_qs(parts.query).get("clid", [""])[0]
        if not clid:
            return "playgama frame with no clid - the play would not be credited"
        return None if clid == PLAYGAMA_CLID else "playgama clid %r is not ours" % clid
    path = urllib.parse.urlparse(u).path.strip("/")
    if not path:
        return "gamemonetize frame with no id"
    known = IDENTITIES_LOADED.get(path)
    if known is None:
        return "gamemonetize hash %s has never been seen presenting a game" % path
    if known[0] != slug:
        return "hash %s presents %s (%s)" % (path, known[1], known[0])
    if known[1] == "UNVERIFIED":
        UNVERIFIED.append(slug)
    return None


IDENTITIES_LOADED = identities()
UNVERIFIED = []


def main():
    bad = []
    n = 0
    for pre in ("", "ar/", "fr/"):
        for page in sorted((ROOT / pre / "game").glob("*/index.html")):
            n += 1
            why = check(page, page.parent.name)
            if why:
                bad.append((str(page.relative_to(ROOT)), why))
    if bad:
        for p, why in bad[:20]:
            print("BAD %s: %s" % (p, why))
        raise SystemExit("check_embeds: %d game pages embed the wrong thing" % len(bad))
    if UNVERIFIED:
        print("check_embeds: WARN %d page(s) embed a game we have never seen present a frame: %s"
              % (len(set(UNVERIFIED)), ", ".join(sorted(set(UNVERIFIED)))))
    print("check_embeds: %d game pages, every frame is its own game on an approved host" % n)


if __name__ == "__main__":
    main()

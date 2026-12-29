import re
#!/usr/bin/env python3
"""The one list a page may not be published past.

Two kinds of exclusion, both permanent until a person removes them:

  held     a slug a person held back by name (noindex_hold.json's "held"), with a reason.
  themes   a subject the owner refuses on the site: religious-occasion games (Christmas, Santa,
           Easter, Halloween, Diwali, Hanukkah, Ramadan/Eid as the game's occasion). A slug that
           carries one of these words is refused whatever the desks write. Islamic content that
           is not an occasion game is not excluded - that is the owner's existing rule.

The owner's rule for pictures is not a theme and cannot be read from a slug: women may not appear
in the site's pictures or video. A game whose art shows female characters is held by name, with
that reason in noindex_hold.json - idol-livestream-doll-dress-up and my-town-home-family-playhouse
on 15 Dec 2026 were the first two. A slug cannot say whether its art has a person in it, so the
desk that opens the screenshot is what catches these, and the hold is what stops the build.

Read by the build, by publish_ready and by games_registry, so no path can publish one.
"""
import json
import pathlib

HOLD = pathlib.Path(__file__).with_name("noindex_hold.json")
THEMES = ("christmas", "santa", "easter", "halloween", "diwali", "hanukkah",
          "ramadan", "eid", "كريسماس", "سانتا", "عيد الميلاد", "الهالوين", "هالوين",
          "ديوالي", "حانوكا", "رمضان", "العيد",
          # Main, 17 Dec 2026: music is off Mohamed's sites. The matched word is what gets written
          # into the record, so a false catch shows up in the report instead of disappearing.
          "music", "dance", "song", "rhythm", "melody", "incredibox",
          # Mohamed, 29 Dec 2026: cards are off the site too ("الورق ممنوع برضه"), which replaces the
          # line in CONTENT_POLICY.md that allowed them. Mahjong is not a card game and is not here.
          "solitaire", "poker", "blackjack", "rummy", "klondike", "freecell", "card-game", "cards")
# "sprunki" is not a theme: 17 Dec 2026 the word caught sprunki-collect-all-characters, a 2D
# platformer that only uses Sprunki characters, and its own description says so. The music game
# sprunki-2c27-1 is held by its own record, and its title carries "Incredibox" which still matches.


def _data():
    try:
        return json.loads(HOLD.read_text(encoding="utf-8"))
    except Exception:
        return {}


def held(slug):
    return slug in (_data().get("held") or {})


def theme(slug):
    s = (slug or "").lower()
    for t in THEMES:
        if t in s:
            return t
    return None


def blocked(slug):
    """(True, reason) when this slug may not be published."""
    if held(slug):
        return True, (_data().get("held") or {}).get(slug) or "held"
    t = theme(slug)
    if t:
        return True, "excluded theme: matched %r in the slug - the owner excludes these" % t
    return False, ""

def retired_by_redirect(slug):
    """True when _redirects sends this game's URL somewhere else with a 301.

    Main, 17 Dec 2026: grass-cutting-puzzle answers 301 to lawn-mower-puzzle (which is live and
    indexed), so its noindex block is correct and its reason lives in _redirects, not in
    noindex_hold.json. A retired URL is a reason, so a checker needs no held entry for it.
    """
    try:
        text = (pathlib.Path(__file__).resolve().parents[2] / "_redirects").read_text(encoding="utf-8")
    except OSError:
        return False
    pat = re.compile(r"^/(?:ar/|fr/)?game/%s\*?\s+\S+\s+301\s*$" % re.escape(slug), re.M)
    return bool(pat.search(text))

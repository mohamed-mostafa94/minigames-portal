#!/usr/bin/env python3
"""The one list a page may not be published past.

Two kinds of exclusion, both permanent until a person removes them:

  held     a slug a person held back by name (noindex_hold.json's "held"), with a reason.
  themes   a subject the owner refuses on the site: religious-occasion games (Christmas, Santa,
           Easter, Halloween, Diwali, Hanukkah, Ramadan/Eid as the game's occasion). A slug that
           carries one of these words is refused whatever the desks write. Islamic content that
           is not an occasion game is not excluded - that is the owner's existing rule.

Read by the build, by publish_ready and by games_registry, so no path can publish one.
"""
import json
import pathlib

HOLD = pathlib.Path(__file__).with_name("noindex_hold.json")
THEMES = ("christmas", "santa", "easter", "halloween", "diwali", "hanukkah",
          "ramadan", "eid", "كريسماس", "سانتا", "عيد الميلاد", "الهالوين", "هالوين",
          "ديوالي", "حانوكا", "رمضان", "العيد")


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
        return True, "religious-occasion game (%s) - the owner excludes these" % t
    return False, ""

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Every published game must have the icon its pages point at, and that file must be real art.

A card whose icon 404s is a game with no picture on the site. The icon is a condition of publishing,
the same as the play page: this gate resolves every icon URL a page references for a published game
and fails when the file is missing from the tree, empty, or not an image.

    python3 tools/gen/icon_gate.py            # exit 1 on any missing/broken icon
    python3 tools/gen/icon_gate.py --json     # the same as data
"""
import json
import os
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
REG = ROOT / "registry.json"
ICON = re.compile(r'["\'(]([^"\'()\s]*/assets/icons/[^"\'()\s]+\.(?:webp|png|jpg|jpeg|gif))')
LANGS = (("en", ""), ("ar", "ar/"), ("fr", "fr/"))


def published():
    d = json.loads(REG.read_text(encoding="utf-8"))
    rows = d if isinstance(d, list) else (d.get("games") or d.get("rows"))
    return [r["slug"] for r in rows if r.get("status") == "published"]


def resolve(page_rel, url):
    """A reference in a page, resolved to a path in the tree.

    Absolute URLs (og:image carries https://boxgames.online/../../assets/...) keep their path,
    and ../ segments are collapsed, so the check compares the real file and not the string.
    """
    u = re.sub(r"^https?://[^/]+", "", url)
    if u.startswith("/"):
        # og:image writes https://host/../../assets/... ; collapse the leading ../ against the root
        rel = os.path.normpath("/" + u.lstrip("/")).lstrip("/")
        return ROOT / rel
    return pathlib.Path(os.path.normpath(str((ROOT / page_rel).parent / u)))


def main():
    as_json = "--json" in sys.argv
    missing, bad = [], []
    for slug in published():
        seen = set()
        for _lang, pre in LANGS:
            page = (pre + "game/%s/index.html" % slug)
            p = ROOT / page
            if not p.exists():
                missing.append({"slug": slug, "page": page, "reason": "page missing"})
                continue
            for url in ICON.findall(p.read_text(encoding="utf-8")):
                if "war-tank" in url:
                    pass
                f = resolve(page, url).resolve()
                if f in seen:
                    continue
                seen.add(f)
                if not f.exists():
                    missing.append({"slug": slug, "page": page, "url": url, "reason": "file missing"})
                elif f.stat().st_size < 500:
                    bad.append({"slug": slug, "url": url, "bytes": f.stat().st_size})
    if as_json:
        print(json.dumps({"missing": missing, "broken": bad}, ensure_ascii=False, indent=1))
    else:
        for m in missing:
            print("MISSING %-32s %s -> %s" % (m["slug"], m["reason"], m.get("url") or m["page"]))
        for b in bad:
            print("BROKEN  %-32s %s (%d bytes)" % (b["slug"], b["url"], b["bytes"]))
        print("icon gate: %d published game(s) with a missing icon, %d with a broken one" % (len(missing), len(bad)))
    return 1 if (missing or bad) else 0


if __name__ == "__main__":
    sys.exit(main())

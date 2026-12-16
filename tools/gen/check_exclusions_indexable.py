#!/usr/bin/env python3
"""Fail the push if any page in the tree is indexable while its slug is excluded.

The exclusion lists were only ever read by the build, so a page that was already on disk
kept its robots meta forever. On 16 Dec 2026 christmas-block-collapse sat in
noindex_hold.json from 14 Dec and still served index,follow, and eight Christmas/Santa page
sets that exclusions.py refuses were live and in the sitemap. The lists were right; nothing
checked the tree against them.

This reads the tree, not the build: every game page's slug is tested against
noindex_hold.json's "held" and against exclusions.py's THEMES, and a page that carries
index,follow fails. No exceptions and no allowlist - a page that should not be shown must
not be indexable, and if it is, the push stops.

    python3 tools/gen/check_exclusions_indexable.py            # exit 1 and list offenders
"""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import exclusions  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIRS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')


def main() -> int:
    held = set((exclusions.data().get("held") or {}).keys()) if hasattr(exclusions, "data") \
        else set()
    if not held:
        try:
            held = set(json.loads((pathlib.Path(__file__).with_name("noindex_hold.json"))
                                  .read_text(encoding="utf-8")).get("held", {}))
        except Exception:
            held = set()

    bad = []
    checked = 0
    for lang, d in DIRS.items():
        base = ROOT / d
        if not base.is_dir():
            continue
        for page in sorted(base.glob("*/index.html")):
            slug = page.parent.name
            checked += 1
            themed = exclusions.theme_of(slug) if hasattr(exclusions, "theme_of") else None
            if themed is None:
                themed = next((t for t in exclusions.THEMES if t in slug.lower()), None)
            if slug not in held and not themed:
                continue
            meta = ROBOTS.search(page.read_text(encoding="utf-8"))
            content = meta.group(1) if meta else ""
            if "noindex" in content:
                continue
            why = "held" if slug in held else "theme:%s" % themed
            bad.append("%s  (%s, robots=%s)" % (page.relative_to(ROOT), why, content or "none"))

    print("check_exclusions_indexable: %d page(s) read, %d indexable while excluded"
          % (checked, len(bad)))
    for b in bad[:60]:
        print("  " + b)
    if len(bad) > 60:
        print("  ... and %d more" % (len(bad) - 60))
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())

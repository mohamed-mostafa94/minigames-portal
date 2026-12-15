#!/usr/bin/env python3
"""A page that has earned index must not serve noindex. One rule, one owner.

14 Dec 2026 (Main 12:37): the robots tag had two writers that disagreed. block_from_page recorded
the tag it found on the page (so a page hidden for one transient reason stayed hidden for ever),
build_from_block wrote that back on every rebuild, and fix_noindex computed the truth from the
content gate. This check makes the disagreement impossible to ship.

    python3 tools/gen/noindex_gate.py            # exit 1 when a page has earned index and is hidden
    python3 tools/gen/noindex_gate.py --fix      # flip those pages
"""
import argparse, contextlib, io, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from block_from_page import _earned_index  # noqa: E402

ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')
INDEX = "index,follow,max-image-preview:large,max-snippet:-1"
NOINDEX = "noindex,follow,max-image-preview:large,max-snippet:-1"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fix", action="store_true")
    a = ap.parse_args()
    held = set(json.loads((HERE / "noindex_hold.json").read_text(encoding="utf-8")).get("held", {}))
    slugs = sorted({p.parent.name for p in (ROOT / "game").glob("*/index.html")})
    with contextlib.redirect_stdout(io.StringIO()):
        earned = {s: _earned_index(s) for s in slugs}
    bad = []
    # Every language of the page carries its own robots tag, and a page built while its copy was
    # short keeps that tag on the next rebuild. Scanning only /game/<slug>/ left the Arabic and
    # French pages noindex after they passed the gate, which then put a noindex URL in the sitemap.
    for s in slugs:
        for lang_dir in ("game", "ar/game", "fr/game"):
            path = ROOT / lang_dir / s / "index.html"
            if not path.exists():
                continue
            html = path.read_text(encoding="utf-8", errors="ignore")
            m = ROBOTS.search(html)
            if earned[s] and m and "noindex" in m.group(1) and s not in held:
                bad.append("%s/%s" % (lang_dir, s))
                if a.fix:
                    path.write_text(html[:m.start(1)] + INDEX + html[m.end(1):], encoding="utf-8")
    # The other direction: a slug exclusions.py refuses is never index, whatever its text says.
    # The registry, the build and the pages all read the same list, so they cannot disagree.
    import exclusions
    forced = 0
    for s in slugs:
        if not exclusions.blocked(s)[0]:
            continue
        for lang_dir in ("game", "ar/game", "fr/game"):
            path = ROOT / lang_dir / s / "index.html"
            if not path.exists():
                continue
            html = path.read_text(encoding="utf-8", errors="ignore")
            m = ROBOTS.search(html)
            if m and "noindex" not in m.group(1):
                forced += 1
                if a.fix:
                    path.write_text(html[:m.start(1)] + NOINDEX + html[m.end(1):], encoding="utf-8")
    if forced:
        print("noindex gate: %d page(s) of excluded games forced back to noindex%s"
              % (forced, "" if a.fix else " (dry run)"))
    print("noindex gate: %d game page(s) checked, %d earned index but hidden" % (len(slugs), len(bad)))
    for s in bad[:20]:
        print("   %s" % s)
    return 1 if bad and not a.fix else 0


if __name__ == "__main__":
    sys.exit(main())

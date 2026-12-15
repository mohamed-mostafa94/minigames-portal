#!/usr/bin/env python3
"""Put each page's robots meta in line with its own data block.

The block is the source: tools/gen/games/<slug>.json carries `indexable`. A page whose
block says false must serve `noindex,follow`, and the other way round. This step exists
because a page can sit for days serving the opposite of what its block says - the audit
reads the block, the visitor's browser reads the HTML, and the two disagree.

Idempotent: a page already in line is not rewritten.

  python3 tools/gen/apply_robots.py            # apply
  python3 tools/gen/apply_robots.py --check    # report only, exit 1 if any page is out of line
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
LANGS = ("", "ar/", "fr/")
META = '<meta name="robots" content="%s,follow,max-image-preview:large,max-snippet:-1">'


def main(argv):
    check_only = "--check" in argv
    changed = []
    out_of_line = []
    blocks = sorted((ROOT / "tools" / "gen" / "games").glob("*.json"))
    for bp in blocks:
        try:
            block = json.loads(bp.read_text(encoding="utf-8"))
        except Exception as e:
            print("unreadable block %s: %s" % (bp.name, e))
            continue
        slug = block.get("slug") or bp.stem
        # A slug exclusions.py refuses is noindex whatever its block says. The build and the
        # noindex gate already enforce that, but this check compared the page with the block alone
        # and so counted a correctly excluded page as out of line - the gate punished the exclusion
        # it had itself applied (Main, 15 Dec 2026). The exclusion wins here too.
        import exclusions
        excluded, why = exclusions.blocked(slug)
        want = "index" if (block.get("indexable", True) and not excluded) else "noindex"
        for lang in LANGS:
            p = ROOT / lang / "game" / slug / "index.html"
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            m = re.search(r'<meta name="robots" content="([^"]*)"', s)
            have = "noindex" if (m and "noindex" in m.group(1)) else "index"
            if have == want:
                continue
            out_of_line.append("%s (block says %s%s, page says %s)"
                               % (p.relative_to(ROOT), want,
                                  " - excluded: " + why if excluded else "", have))
            if check_only:
                continue
            if m:
                s = s[:m.start()] + META % want + s[m.end():]
            else:
                s = s.replace("</head>", META % want + "\n</head>", 1)
            p.write_text(s, encoding="utf-8")
            changed.append(str(p.relative_to(ROOT)))
    for line in out_of_line[:15]:
        print("  out of line: " + line)
    if check_only:
        print("apply_robots --check: %d page(s) out of line with their block" % len(out_of_line))
        return 1 if out_of_line else 0
    print("apply_robots: %d page(s) written, %d block(s) read" % (len(changed), len(blocks)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

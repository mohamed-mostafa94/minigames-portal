#!/usr/bin/env python3
"""One page in five was pointing at a bundle name that does not exist, e.g.
assets/site.<hash>.jscdce221b9, so the script never loaded and Play did nothing.
This runs after the fingerprint steps and points every page at the real bundle name,
keeping any ?v= query exactly as it was."""
import hashlib, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "assets" / "site.js"
NAME = "assets/site.%s.js" % hashlib.sha1(SRC.read_bytes()).hexdigest()[:10]
BAD = re.compile(r'assets/site(?:\.[0-9a-f]{10})?\.js[a-f0-9]*(\?v=\d+)?')
JUNK = re.compile(r'assets/site\.[0-9a-f]{10}\.js[a-f0-9]+')


def main() -> int:
    fixed = wrong = pages = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "tmpcopy"}:
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if "assets/site" not in t:
            continue
        pages += 1
        new = BAD.sub(lambda m: NAME + (m.group(1) or ""), t)
        if new != t:
            p.write_text(new, encoding="utf-8")
            fixed += 1
        if JUNK.search(new):
            wrong += 1
    print("fix_asset_refs: %s, %d of %d pages repointed, %d still wrong" % (NAME, fixed, pages, wrong))
    return 0 if not wrong else 1


if __name__ == "__main__":
    raise SystemExit(main())

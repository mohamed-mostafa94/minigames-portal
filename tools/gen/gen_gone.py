"""Keep the 410 list in functions/_middleware.js in step with removed_slugs.json.

The middleware is what answers 410 for a game we took down on purpose. The list was
hand-copied once, so a later removal (grow-a-garden-obby) still answered 404. This
rewrites the GONE set from the single source of truth on every build.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
MW = ROOT / "functions" / "_middleware.js"
SLUGS = ROOT / "tools" / "gen" / "removed_slugs.json"
LINE = re.compile(r'^const GONE = new Set\(\[.*?\]\);$', re.S | re.M)


# The middleware was removed on 15 Dec 2026 (every page view cost one Workers request).
# The 410 list is no longer projected anywhere; removed_slugs.json is the record.
if not MW.exists():
    print("gen_gone: functions/_middleware.js is gone; nothing to project")
    raise SystemExit(0)

def main():
    slugs = json.loads(SLUGS.read_text())
    body = json.dumps(sorted(slugs), ensure_ascii=False)
    src = MW.read_text()
    new = "const GONE = new Set(%s);" % body
    if not LINE.search(src):
        raise SystemExit("no GONE line in %s" % MW)
    out = LINE.sub(lambda m: new, src, count=1)
    if out == src:
        print("already in step: %d slugs" % len(slugs))
        return
    MW.write_text(out)
    print("GONE rewritten: %d slugs" % len(slugs))


main()

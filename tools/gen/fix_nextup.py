#!/usr/bin/env python3
"""Rewrite each game page's "Next up" list from the current ORDER.

b2.py can only reshape an old-shape page, so the pages already in the new template
(the ten built last night included) cannot go through build_game again. Their only
order-dependent block is this list, so it is rebuilt here with the same markup and
the same selection rule build_game uses.
"""
import importlib.util, re, pathlib, sys

spec = importlib.util.spec_from_file_location("b2", "tools/gen/b2.py")
b2 = importlib.util.module_from_spec(spec)
sys.argv = ["b2.py", "none"]
spec.loader.exec_module(b2)

ORDER, GAMES, LABEL, esc = b2.ORDER, b2.GAMES, b2.LABEL, b2.esc
IMG = ('<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"'
       ' data-src="/assets/icons/%s-120.v2.webp" alt="" width="38" height="38" fetchpriority="low" decoding="async">')

changed = 0
missing = []
for lang, pre in (("en", ""), ("ar", "ar/"), ("fr", "fr/")):
    for g in GAMES:
        p = pathlib.Path("%sgame/%s/index.html" % (pre, g["slug"]))
        if not p.exists():
            missing.append(str(p))
            continue
        s = p.read_text(encoding="utf-8")
        cat = g["cat"]
        same = [x for x in ORDER if x["cat"] == cat and x["slug"] != g["slug"]]
        if len(same) < 12:
            seen = {g["slug"]} | {x["slug"] for x in same}
            same += [x for x in ORDER if x["slug"] not in seen][:12 - len(same)]
        block = '<div class="b2-nx">%s</div>' % "".join(
            '<a href="/game/%s/">%s<span><b>%s</b><i>%s</i></span></a>'
            % (x["slug"], IMG % x["slug"], esc(x["name"][lang]), LABEL[cat][lang])
            for x in same)
        new, n = re.subn(r'<div class="b2-nx">.*?</div>', lambda m: block, s, count=1, flags=re.S)
        if not n:
            missing.append(str(p) + " (no b2-nx block)")
            continue
        if new != s:
            p.write_text(new, encoding="utf-8")
            changed += 1
print("next-up blocks rewritten:", changed)
if missing:
    print("not touched:", len(missing))
    for m in missing[:12]:
        print("  ", m)

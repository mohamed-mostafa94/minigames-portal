#!/usr/bin/env python3
"""Split a page's CSS so the first paint parses less.

The head of a listing page is 61 KB, 55 KB of it inline CSS in ten style blocks. Nothing can paint
until that CSS is parsed, which is the white gap he filmed. Most of those rules style elements that
are not on the page at all (the old game/article styles, the product-page styles), so they cost parse
time and change nothing.

On the pilot page every rule whose classes do not appear anywhere in the page is moved to a single
style block at the end of the body. Rules that touch the page stay exactly where they were, in the same
order, so the cascade on this page is unchanged. A page background is also set at the very top of the
head, so any gap that remains is the site's own colour and never white.

PILOT: only ar/index.html until the measurement and the frames are approved.
"""
import re, pathlib, sys

# 18 Dec 2026 (Main): this pass is retired. It moved rules out of their @media wrappers into a
# deferred block, and ar/index.html drew ten columns at every width above 760 for three weeks while
# the file looked correct. It also measured no gain that anyone kept. Running it now is an error,
# not a no-op, so nobody revives it by accident.
if "--force" not in sys.argv:
    raise SystemExit("fix_critical_css is retired (Main, 18 Dec 2026): it loses @media wrappers. "
                     "Do not re-run it; see tools/gen/density_ladder.py for the layout rules.")

ROOT = pathlib.Path(__file__).resolve().parents[2]
PILOT = ("ar/index.html",)
BGFIRST = ('<style data-fx="bgfirst">html{background:#F4F5F7}'
           'html[data-theme="dark"]{background:#0B1220}</style>')
MARK = 'data-fx="defer"'


def split_rules(css):
    out, depth, cur = [], 0, ""
    for ch in css:
        cur += ch
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                out.append(cur)
                cur = ""
    if cur.strip():
        out.append(cur)
    return out


def main():
    total_before = total_after = 0
    for rel in PILOT:
        p = ROOT / rel
        s = p.read_text(encoding="utf-8")
        if MARK in s:
            continue
        body_start = s.find("</head>")
        head, body = s[:body_start], s[body_start:]
        classes = set()
        for m in re.findall(r'class="([^"]*)"', body):
            classes.update(m.split())
        keep_css, defer = [], []
        for m in re.finditer(r"<style([^>]*)>(.*?)</style>", head, re.S):
            attrs, css = m.group(1), m.group(2)
            if attrs.strip():  # a named or marked block keeps its place
                continue
            total_before += len(css)
            kept = []
            for rule in split_rules(css):
                sel = rule.split("{")[0]
                if sel.strip().startswith("@") or "{" not in rule:
                    kept.append(rule)
                    continue
                cls = set(re.findall(r"\.([A-Za-z0-9_-]+)", sel))
                if cls and not (cls & classes):
                    defer.append(rule)
                else:
                    kept.append(rule)
            new_css = "".join(kept)
            total_after += len(new_css)
            head = head.replace(m.group(0), "<style%s>%s</style>" % (attrs, new_css), 1)
        if not defer:
            continue
        head = head.replace("</head>", "</head>", 1)
        head = BGFIRST + head
        s = head + body.replace("</body>", '<style data-fx="defer">%s</style></body>' % "".join(defer), 1)
        p.write_text(s, encoding="utf-8")
        print("%s: inline CSS %d -> %d bytes, %d bytes deferred" % (rel, total_before, total_after, sum(len(d) for d in defer)))


if __name__ == "__main__":
    main()

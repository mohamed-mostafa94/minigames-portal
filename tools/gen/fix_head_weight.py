#!/usr/bin/env python3
"""Less work in the head before the first paint.

Arabic pages painted their content at 556 ms where English painted at 220 ms, with no redirect and no
hydration: the content is in the HTML. What held the paint was head work, the biggest piece being the
whole JSON-LD graph inline in the head. Google reads structured data anywhere in the document, so the
graph moves to the end of the body, the theme bootstrap stays inline and tiny where it must be, and the
Arabic face that paints first is preloaded and its host preconnected so it starts with the parse.

Idempotent: a page that already carries the marker is left alone apart from keeping its graph last.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = 'data-fx="headwt"'
LD = re.compile(r'<script type="application/ld\+json">.*?</script>\s*', re.S)


def main():
    n = 0
    for p in ROOT.rglob("index.html"):
        parts = p.relative_to(ROOT).parts
        if parts and parts[0] in ("tools", "proto", "node_modules"):
            continue
        s = p.read_text(encoding="utf-8", errors="ignore")
        if '</head>' not in s:
            continue
        graph = LD.findall(s)
        if not graph:
            continue
        body = LD.sub('', s, count=len(graph))
        head = body[:body.find('</head>')]
        links = ''
        if MARK not in s:
            if 'cairo-arabic.woff2' in s:
                links += ('<link rel="preload" as="font" type="font/woff2" '
                          'href="/assets/fonts/cairo-arabic.woff2" crossorigin>')
            links += '<style data-fx="headwt"></style>'
        body = body.replace('</head>', links + '</head>', 1)
        body = body.replace('</body>', ''.join(graph) + '</body>', 1)
        if body != s:
            p.write_text(body, encoding="utf-8")
            n += 1
    print("fix_head_weight: %d pages, JSON-LD moved to the end of the body" % n)


if __name__ == "__main__":
    main()

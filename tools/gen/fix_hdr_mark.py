#!/usr/bin/env python3
"""Put the cube in the header, left of the wordmark, in the same link.

The mark is the owner's concept B: purple cube, teal top face. It goes inside
the wordmark link so the whole lockup is one tap target, 22px at phone widths
and 24px above them, aria-hidden because the wordmark carries the name.

This step also carries the search field's fit at phone widths, now that the
colour control has left the header: a real minimum width, a magnifier that
cannot shrink to nothing, a placeholder at full opacity, and language pills
narrow enough to leave the field room.

Idempotent: the mark is inserted once, the style block is replaced in place.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]

MARK = ('<img class="b2-bmk" src="/assets/mark.svg" alt="" aria-hidden="true" '
        'width="22" height="22" decoding="async">')

STYLE = """<style id="hdr-mark">
.b2-bm,.b2-mk{display:inline-flex;align-items:center;gap:8px}
.b2-bmk{width:22px;height:22px;flex:0 0 22px;display:block}
@media (min-width:561px){.b2-bmk{width:24px;height:24px;flex:0 0 24px}}
@media (max-width:560px){
 .b2-hd{gap:8px;padding:0 12px}
 .b2-hd .b2-srch{flex:1 1 auto;min-width:96px;padding:0 8px;gap:6px;border-radius:8px}
 .b2-hd .b2-srch svg{flex:0 0 14px}
 .b2-hd .b2-sq::placeholder{opacity:1}
 .b2-hd .b2-lgs{gap:4px}
 .b2-hd .b2-lg{min-width:28px;padding:0 5px}
 .b2-gbar{gap:8px;padding:0 10px}
 .b2-gbar .b2-lg{min-width:28px;padding:0 5px}
}
</style>"""

OLD_STY = re.compile(r'<style id="hdr-mark">.*?</style>', re.S)
LINK = re.compile(r'(<a class="b2-(?:bm|mk)"[^>]*>)(?!<img class="b2-bmk")')


def main():
    pages = added = 0
    for p in sorted(ROOT.rglob("*.html")):
        if any(part in (".git", "node_modules") for part in p.parts):
            continue
        s = p.read_text(encoding="utf-8")
        if 'class="b2-bm"' not in s and 'class="b2-mk"' not in s:
            continue
        pages += 1
        n = s
        if '<style id="hdr-mark">' in n:
            n = OLD_STY.sub(lambda m: STYLE, n, count=1)
        else:
            n = n.replace("</head>", STYLE + "</head>", 1)
        n2 = LINK.sub(lambda m: m.group(1) + MARK, n)
        if n2 != n:
            added += n2.count(MARK) - n.count(MARK)
            n = n2
        if n != s:
            p.write_text(n, encoding="utf-8")
    print("fix_hdr_mark: %d pages with a wordmark, mark inserted %d" % (pages, added))


if __name__ == "__main__":
    main()

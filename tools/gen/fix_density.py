"""One desktop density for every grid on the site - and a check that the density that wins is the
one this file asks for.

The card ladder in b2.py stops at three across, and the ten-across rule that was written for
desktop never reached the browser: the style element it sits in drops it, so a 1440 window drew
three 465px cards. This pass writes the density as its own style block at the end of the page,
where nothing can shadow it, and every grid picks it up.

18 Dec 2026 (Main): the first version of this pass was a check that did not check. It looked for
its own marker, found it, and printed "0 added, 0 replaced" while the rule that was actually
winning drew ten 114px cards at 1280 - the ladder it wrote had been superseded by a later
`repeat(10)` on the page. A pass that asks "is my rule present" answers a question nobody asked.
This version reads every `.b2-g` grid-template-columns rule in the page in document order, takes
the one that wins at each breakpoint, and compares the column count to the target; --check fails
when any breakpoint disagrees, and the rewrite puts the target back.

Target (Main, 18 Dec 2026): six across from 1280 up, so a 1280 window draws a 197px card and a
1440 window ~223. The old 1024 rule of eight across stays.
"""
import pathlib
import re
import sys

# The ladder. Every breakpoint states its own padding and gap so the expected card width can be
# worked out here instead of being guessed in a browser.
LADDER = [
    # (min-width, columns, horizontal padding, column gap). min-width 0 is the base rule.
    (0, 2, 12, 10),
    (760, 4, 12, 10),
    (1280, 6, 24, 10),
]
MARK = '<style data-fx="density">'


def block():
    parts = []
    for minw, cols, pad, gap in LADDER:
        rules = ('.b2-g{grid-template-columns:repeat(%d,minmax(0,1fr));gap:%dpx %dpx;padding:0 %dpx 16px}'
                 % (cols, gap + 2, gap, pad))
        if minw == 0:
            # The base rule, outside any media query: the phone layout is the default, not an
            # afterthought bolted onto a desktop grid.
            parts.append(rules + '.b2-g .b2-c .b2-nm{font-size:11.5px}')
        else:
            parts.append('@media(min-width:%dpx){%s}' % (minw, rules))
    return MARK + ''.join(parts) + '</style>'


CSS = block()

# A page-level rule that sets the columns of .b2-g: the pass has to know about every one of them,
# because the last one in document order is the one the browser uses.
# The selector has to BE .b2-g (or .b2-g.something), not a longer selector list that happens to
# mention it: `[^{}]*` used to run across `,.feat-row` and read the feature row's ten columns as
# the grid's (three homepages reported 10 columns at every breakpoint after the rewrite).
GRID_RULE = re.compile(r'\.b2-g(?:\.[a-zA-Z0-9_-]+)?\s*\{[^{}]*grid-template-columns\s*:\s*([^;}]+)')
COLS = re.compile(r'repeat\(\s*(\d+)\s*,')


def expected_card(minw, cols, pad, gap, viewport=None):
    """Card width at a viewport, from the numbers this file writes."""
    vw = viewport if viewport is not None else minw
    return (vw - 2 * pad - (cols - 1) * gap) / cols


MEDIA_OR_RULE = re.compile(r'@media([^{]*)\{((?:[^{}]|\{[^{}]*\})*)\}|\.b2-g\b[^{}]*\{[^{}]*\}')


def winning_columns(html, breakpoint):
    """The column count a browser would use at this breakpoint, from the page's own CSS.

    Document order matters and so does the cascade: a plain rule and a media rule both set the
    same property, and the later one wins. Walking the CSS in source order is the only way to
    read the value the browser ends up with - reading "the media rules" and then "the plain
    rules" gives the base rule the last word at every width, which is what a first draft of this
    function did (it reported 2 columns at 1280 on pages that draw 6)."""
    count = None
    for style in re.finditer(r'<style[^>]*>(.*?)</style>', html, re.S):
        css = style.group(1)
        for m in MEDIA_OR_RULE.finditer(css):
            if m.group(1) is not None:
                media, body = m.group(1), m.group(2)
                mins = [int(x) for x in re.findall(r'min-width:\s*(\d+)px', media)]
                maxs = [int(x) for x in re.findall(r'max-width:\s*(\d+)px', media)]
                if mins and breakpoint < max(mins):
                    continue
                if maxs and breakpoint > min(maxs):
                    continue
                text = body
            else:
                text = m.group(0)
            g = GRID_RULE.search(text)
            if g:
                c = COLS.search(g.group(1))
                if c:
                    count = int(c.group(1))
    return count


def main():
    check = '--check' in sys.argv
    added = replaced = bad = 0
    failures = []
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] in ('dist', 'proto', 'tools', 'node_modules'):
            continue
        s = p.read_text(encoding='utf-8')
        if 'b2-g' not in s:
            continue
        i = s.find(MARK)
        if check:
            for minw, cols, pad, gap in LADDER:
                got = winning_columns(s, minw)
                if got != cols:
                    bad += 1
                    failures.append('%s @%d: %s columns, wanted %d' % (p, minw, got, cols))
            continue
        if i >= 0:
            # Move it, do not just rewrite it in place: on the three homepages the block sat
            # before a page rule that also set the columns, so rewriting in place left the last
            # word with the rule it was written to beat. Last in the document wins.
            j = s.find('</style>', i) + len('</style>')
            new = (s[:i] + s[j:]).replace('</body>', CSS + '</body>', 1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</body>', CSS + '</body>', 1), encoding='utf-8')
            added += 1
    if check:
        for f in failures[:20]:
            print('DENSITY MISMATCH: ' + f)
        if bad:
            print('density check: %d breakpoint mismatch(es)' % bad)
            return 1
        print('density check: every grid draws the target column count at every breakpoint')
        return 0
    print('density rule added: %d replaced: %d' % (added, replaced))
    print('target: ' + ', '.join('%s: %d across, card %.0fpx'
                                 % ('base' if m == 0 else '>=%dpx' % m, c,
                                    expected_card(m, c, pad, gap, 390 if m == 0 else m))
                                 for m, c, pad, gap in LADDER))
    return 0


if __name__ == '__main__':
    sys.exit(main())

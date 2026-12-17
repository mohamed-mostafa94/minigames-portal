"""The card density, edited where it already lives.

Main, 18 Dec 2026: the ladder belongs in the rule that draws the grid, not in a second block that
has to beat it. The previous pass added `<style data-fx="density">` and, to win the cascade, put it
last in the document - so a category page painted three 414px cards, then relaid out to six 197px
cards when the parser reached the end of an 11,000px page: one layout shift of 0.45 against a 0.1
budget. This pass changes the values in `tools/gen/b2.py`'s own rules instead, so the page has one
set of numbers from the first paint, and removes that block.

The rules it edits, all written by b2.py:

  base            .b2-g{display:grid;grid-template-columns:repeat(3,...)}     -> 2 across
  >=760px         .b2-g{grid-template-columns:repeat(10,...)}                 -> 4 across
  >=1280px        (added right after the >=760 rule)                          -> 6 across
  760-960px       .b2-g{grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}  -> removed
                  It starts at 760 like the rule above it and comes later, so at 768 it won and
                  drew eight or nine 110px cards.
  phone           .b2-g>.b2-c{flex:1 1 calc(33.333% - 6px);...}               -> 50% basis, so
                  two per row is the arithmetic and not the remainder of a wrap

A rule may only be edited together with the @media that wraps it. On 14 Dec a pass moved rules out
of their @media wrappers into a deferred block, and `ar/index.html` drew ten columns at every width
above 760 for three weeks while the file looked correct. `--check` walks the page's CSS in document
order with a stack of open media queries, so a rule that lost its wrapper is caught here.

    python3 tools/gen/density_ladder.py           # edit every page in place
    python3 tools/gen/density_ladder.py --check    # exit 1 if a page disagrees
"""
import pathlib
import re
import sys

BLOCK = re.compile(r'<style data-fx="density">.*?</style>', re.S)

EDITS = [
    ('.b2-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 12px 14px}',
     '.b2-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:0 12px 14px}'),
    (' .b2-g{grid-template-columns:repeat(10,minmax(0,1fr));gap:14px 12px;padding:0 24px 24px}',
     ' .b2-g{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 12px;padding:0 24px 24px}'
     ' @media(min-width:1280px){.b2-g{grid-template-columns:repeat(6,minmax(0,1fr))}}'),
    (' @media(min-width:760px) and (max-width:960px){.b2-g{grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}}\n',
     ''),
    ('.b2-g>.b2-c{flex:1 1 calc(33.333% - 6px);max-width:calc(50% - 4px);min-width:0}',
     '.b2-g>.b2-c{flex:1 1 calc(50% - 4px);max-width:calc(50% - 4px);min-width:0}'),
]

TARGET = {0: 2, 760: 4, 1280: 6}
GRID_RULE = re.compile(r'\.b2-g(?:\.[a-zA-Z0-9_-]+)?\s*\{[^{}]*grid-template-columns\s*:\s*([^;}]+)')
COLS = re.compile(r'repeat\(\s*(\d+)\s*,')
# A media query, a closing brace, or ANY rule block. The generic rule matters: a rule that is not
# .b2-g still ends with a brace, and letting that brace match the bare `}` alternative pops a media
# level that never closed - which reads the 760 rule as applying at 390.
TOKEN = re.compile(r'@media([^{]*)\{|[^{}]+\{[^{}]*\}|\}')


def pages():
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] in ('dist', 'proto', 'tools', 'node_modules'):
            continue
        s = p.read_text(encoding='utf-8', errors='ignore')
        if '.b2-g' in s:
            yield p, s


def _applies(media, breakpoint):
    mins = [int(x) for x in re.findall(r'min-width:\s*(\d+)px', media)]
    maxs = [int(x) for x in re.findall(r'max-width:\s*(\d+)px', media)]
    if mins and breakpoint < max(mins):
        return False
    if maxs and breakpoint > min(maxs):
        return False
    return True


def winning_columns(html, breakpoint):
    """The column count a browser uses at this breakpoint, read in document order."""
    count = None
    for style in re.finditer(r'<style[^>]*>(.*?)</style>', html, re.S):
        stack = []
        for m in TOKEN.finditer(style.group(1)):
            tok = m.group(0)
            if tok.startswith('@media'):
                stack.append(_applies(m.group(1), breakpoint))
            elif tok == '}':
                if stack:
                    stack.pop()
            else:
                if not all(stack) or '.b2-g' not in tok:
                    continue
                g = GRID_RULE.search(tok)
                if g:
                    c = COLS.search(g.group(1))
                    if c:
                        count = int(c.group(1))
    return count


def main():
    check = '--check' in sys.argv
    changed = stale = 0
    failures = []
    for p, s in pages():
        if check:
            if all(winning_columns(s, bp) is None for bp in TARGET):
                continue  # a page with no .b2-g grid rule of its own (the game builds) is not ours
            for bp, want in TARGET.items():
                got = winning_columns(s, bp)
                if got != want:
                    stale += 1
                    failures.append('%s @%d: %s columns, wanted %d' % (p, bp, got, want))
            continue
        new = BLOCK.sub('', s)
        for old, rep in EDITS:
            new = new.replace(old, rep)
        if new != s:
            p.write_text(new, encoding='utf-8')
            changed += 1
    if check:
        for f in failures[:15]:
            print('DENSITY MISMATCH: ' + f)
        if stale:
            print('density: %d breakpoint mismatch(es)' % stale)
            return 1
        print('density: every grid draws 2 / 4 / 6 at 390 / 768 / 1280')
        return 0
    print('density: %d page(s) rewritten in place' % changed)
    return 0


if __name__ == '__main__':
    sys.exit(main())

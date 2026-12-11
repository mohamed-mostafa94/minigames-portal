"""The strip under the game must not repeat the table.

It was built when the table had three rows, so it carried the facts the table
lacked. Now that each page has its own rows back, the strip says the same values
a second time, two centimetres lower on the same screen.

A cell is kept only when its value is not already in the table. A page whose
table covers every fact loses the strip entirely; the pages with only three rows
keep it, because there it still adds something.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
CELL = re.compile(r'<div><b>([^<]*)</b><span>([^<]*)</span></div>')
TD = re.compile(r'<td style="[^"]*">([^<]*)</td>')
TH = re.compile(r'<th scope="row"[^>]*>([^<]*)</th>')
START = '<div class="b2-fx">'
OLD_GRID = ".b2-fx{grid-template-columns:repeat(5,minmax(0,1fr))"
NEW_GRID = ".b2-fx{grid-template-columns:repeat(auto-fit,minmax(0,1fr))"


def strip_span(s, start):
    """The strip's own closing tag, found by counting divs."""
    i = start
    depth = 0
    while i < len(s):
        if s.startswith("<div", i):
            depth += 1
            i += 4
        elif s.startswith("</div>", i):
            depth -= 1
            i += 6
            if depth == 0:
                return start, i
        else:
            i += 1
    return None


def main():
    changed = hidden = 0
    for lang in ("", "ar/", "fr/"):
        for page in sorted((ROOT / lang / "game").glob("*/index.html")):
            s = old = page.read_text(encoding="utf-8")
            if OLD_GRID in s:
                # Five fixed columns leave empty tracks when the strip has fewer cells,
                # and an empty track paints as a grey box.
                s = s.replace(OLD_GRID, NEW_GRID)
            at = s.find(START)
            if at < 0:
                continue
            bounds = strip_span(s, at)
            if not bounds:
                continue
            a, b = bounds
            block = s[a:b]
            # the table's values, from the info table above the strip
            table = {v.strip().lower() for v in TD.findall(s[:at])}
            labels = {l.strip().lower() for l in TH.findall(s[:at])}
            cells = CELL.findall(block)
            if not cells:
                continue
            block_nopad = block.replace('<div class="b2-fxpad" aria-hidden="true"></div>', '')
            # A cell goes if the table already carries the fact, whether the wording
            # matches (same value) or only the fact does (same label, different phrasing).
            keep = [c for c in cells
                    if c[1].strip().lower() not in table and c[0].strip().lower() not in labels]
            # Pin the column count to the number of cells that survived: the stylesheet
            # asks for three, and an empty track paints as a grey box.
            block_nopad = block_nopad.replace(
                START, '<div class="b2-fx" style="grid-template-columns:repeat(%d,minmax(0,1fr))">' % max(1, len(keep)), 1)
            if len(keep) == len(cells):
                out = s[:a] + block_nopad + s[b:]
                if out != old:
                    page.write_text(out, encoding="utf-8")
                    changed += 1
                continue
            if not keep:
                s = s[:a] + s[b:]
                hidden += 1
            else:
                body = "".join('<div><b>%s</b><span>%s</span></div>' % c for c in keep)
                # No spacer: with fewer cells it renders as an empty grey box.
                s = (s[:a] + '<div class="b2-fx" style="grid-template-columns:repeat(%d,minmax(0,1fr))">' % len(keep)
                     + body + "</div>" + s[b:])
            if s != old:
                page.write_text(s, encoding="utf-8")
                changed += 1
    print("facts strip: %d pages trimmed, %d strips removed" % (changed, hidden))


if __name__ == "__main__":
    main()

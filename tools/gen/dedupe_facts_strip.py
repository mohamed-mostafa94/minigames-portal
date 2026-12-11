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
START = '<div class="b2-fx">'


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
            cells = CELL.findall(block)
            if not cells:
                continue
            keep = [c for c in cells if c[1].strip().lower() not in table]
            if len(keep) == len(cells):
                continue
            if not keep:
                s = s[:a] + s[b:]
                hidden += 1
            else:
                body = "".join('<div><b>%s</b><span>%s</span></div>' % c for c in keep)
                body += '<div class="b2-fxpad" aria-hidden="true"></div>'
                s = s[:a] + START + body + "</div>" + s[b:]
            if s != old:
                page.write_text(s, encoding="utf-8")
                changed += 1
    print("facts strip: %d pages trimmed, %d strips removed" % (changed, hidden))


if __name__ == "__main__":
    main()

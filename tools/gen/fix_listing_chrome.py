"""Listing chrome: the intro sits above the grid, and the bottom bar keeps four items.

Two things the owner saw on the games list:

1. The intro paragraph was a child of the card grid, so it landed between two rows
   of cards - it looked like the grid broke. It belongs above the grid, under the
   title and the counter.
2. Computer games left the bottom bar for the last chip in the category row, which
   is where it now lives. Four items remain, so the bar's fixed three columns are
   pinned to four: otherwise the last item wraps to a second row.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
GRID = '<div class="b2-g"'
SUB = re.compile(r'<p class="b2-sub">.*?</p>', re.S)
BNAV = re.compile(r'(<nav class="bnav"[^>]*>)(.*?)(</nav>)', re.S)
ITEM = re.compile(r'<a [^>]*href="[^"]*computer-games/"[^>]*>.*?</a>', re.S)


def pages():
    """Every page: the bottom bar is on all of them, the grid only on the lists."""
    out = []
    for p in sorted(ROOT.rglob("*.html")):
        if ".git" in p.parts or "tools" in p.parts:
            continue
        out.append(p)
    return out


def main():
    moved = trimmed = 0
    for page in pages():
        s = old = page.read_text(encoding="utf-8")

        # 1. the intro paragraph, out of the grid and above it
        at = s.find(GRID)
        if at >= 0:
            m = SUB.search(s, at)
            if m:
                para = m.group(0)
                s = s[:m.start()] + s[m.end():]
                at = s.find(GRID)
                s = s[:at] + para + s[at:]
                moved += 1

        # 2. the bottom bar: Computer games is a chip now, not a tab
        m = BNAV.search(s)
        if m and ITEM.search(m.group(2)):
            body = ITEM.sub("", m.group(2))
            count = len(re.findall(r"<(?:a|button)\b", body))
            opening = m.group(1)
            if "style=" in opening:
                opening = re.sub(r'style="[^"]*"', 'style="grid-template-columns:repeat(%d,1fr)"' % count, opening)
            else:
                opening = opening.replace("<nav class=\"bnav\"",
                                          "<nav class=\"bnav\" style=\"grid-template-columns:repeat(%d,1fr)\"" % count, 1)
            s = s[:m.start()] + opening + body + m.group(3) + s[m.end():]
            trimmed += 1

        if s != old:
            page.write_text(s, encoding="utf-8")
    print("listing chrome: %d intros moved above the grid, %d bottom bars trimmed" % (moved, trimmed))


if __name__ == "__main__":
    main()

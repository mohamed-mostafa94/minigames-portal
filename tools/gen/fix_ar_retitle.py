"""Arabic re-titling: the searched Arabic phrase in the title and the h1, the English name once in
the body.

The copy writer's catalogue (37 rows: 36 game pages and the ألغاز وذكاء shelf) is the single source
for these pages, and the owner's rule is that a game people search for in Arabic carries its Arabic
name in the title, with the English name appearing once in the body. The old Arabic pages led with
the English name - "العب Snake", "العب 2048" - so an Arabic search had nothing to match.

The strings live in ar_retitle.json so they are one table rather than 37 page edits, and this runs
in the build steps so a rebuild cannot lose them.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ARABIC = re.compile(r"[\u0600-\u06FF]")
ROWS = json.loads((ROOT / "tools" / "gen" / "ar_retitle.json").read_text(encoding="utf-8"))


def esc(s):
    return html.escape(s, quote=False)


def main():
    changed = 0
    missing = []
    for row in ROWS:
        p = ROOT / row["file"]
        if not p.exists():
            missing.append(row["file"])
            continue
        s = old = p.read_text(encoding="utf-8")
        s, n_t = re.subn(r"<title>.*?</title>", "<title>%s</title>" % esc(row["ar_title"]), s,
                         count=1, flags=re.S)
        s, n_h = re.subn(r"(<h1[^>]*>).*?(</h1>)",
                         lambda m: m.group(1) + esc(row["ar_h1"]) + m.group(2), s, count=1, flags=re.S)
        for name, n in (("title", n_t), ("h1", n_h)):
            if n != 1:
                raise SystemExit("%s: %s not found exactly once" % (row["file"], name))

        # the intro paragraph's class differs by page (b2-glede on most game pages, a plain
        # "lede" on the ones build_gm wrote without the shell pass, b2-catprose on the shelf)
        for cls in (row["glede"], "b2-glede", "lede", "b2-catprose"):
            m = re.search(r'(<p class="%s">)(.*?)(</p>)' % cls, s, re.S)
            if m:
                break
        if not m:
            raise SystemExit("%s: no intro paragraph found" % row["file"])
        body = m.group(2)
        line = esc(row["ar_body_line"])
        if row["kind"] == "category":
            # a shelf has no product name to introduce, so the catalogue line replaces the
            # shelf paragraph rather than stacking on top of it
            new_body = line
        else:
            # the English name belongs in the body once. Where the page's own hook also used the
            # English title, the catalogue carries a reworded hook and that is what follows the line.
            hook = row.get("ar_hook")
            if hook:
                new_body = line + " " + esc(hook)
            else:
                # The English name belongs in the body once. Strip any run of it the page already
                # carries before putting a single copy in front: this step runs on every build, and
                # the old check only caught a body that started with the line, so a page built
                # thirty times ended up carrying thirty copies of the name in front of its text.
                # The Arabic sentence is what belongs under the heading, with the English name
                # once in front of it. Everything Latin stacked ahead of the first Arabic letter
                # is the accumulated junk, so the paragraph is rebuilt from that letter onwards.
                m_ar = ARABIC.search(body)
                if m_ar:
                    rest = body[m_ar.start():]
                else:
                    rest = body
                    while rest.startswith(line):
                        rest = rest[len(line):].lstrip()
                new_body = rest if line in rest else line + " " + rest
        s = s[:m.start()] + m.group(1) + new_body + m.group(3) + s[m.end():]
        if s != old:
            p.write_text(s, encoding="utf-8")
            changed += 1
    # kh-safe 2026-12-16 (Main): a catalogue row with no Arabic page yet is a data gap for the
    # desk, not a reason to stop the build. The row is named, the rest of the pass completes.
    if missing:
        print("ar retitle: %d catalogue row(s) with no Arabic page: %s"
              % (len(missing), ", ".join(missing[:8])))
    print("ar retitle: %d pages, %d changed" % (len(ROWS), changed))


if __name__ == "__main__":
    main()

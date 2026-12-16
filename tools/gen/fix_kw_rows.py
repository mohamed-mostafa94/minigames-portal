"""Put the approved keyword rows on the twelve listing pages.

The owner mapped a title, an h1 and a phrase the opening paragraph has to carry for each of
these pages (9 Dec 2026). The strings live in kw_rows.json so they are one table, not twelve
page edits: b2.py rebuilds these pages from a frozen source on every build, so anything typed
straight into the built file is gone next time.

The rule is the owner's: the searched phrase belongs in the title, in the h1 and once in the
opening paragraph, in that language's own words rather than a translation of the English.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ROWS = json.loads((ROOT / "tools" / "gen" / "kw_rows.json").read_text(encoding="utf-8"))


def esc(s):
    return html.escape(s, quote=False)


def main():
    changed = 0
    missing = []
    skipped = []
    for row in ROWS:
        p = ROOT / row["path"]
        if not p.exists():
            missing.append(row["path"])
            continue
        s = old = p.read_text(encoding="utf-8")

        s, n_t = re.subn(r"<title>.*?</title>", "<title>%s</title>" % esc(row["title"]), s,
                         count=1, flags=re.S)
        s, n_h = re.subn(r"(<h1[^>]*>).*?(</h1>)", lambda m: m.group(1) + esc(row["h1"]) + m.group(2),
                         s, count=1, flags=re.S)
        s, n_p = re.subn(r'(<p class="%s">).*?(</p>)' % row["intro_class"],
                         lambda m: m.group(1) + esc(row["intro_text"]) + m.group(2),
                         s, count=1, flags=re.S)
        # kh-safe 2026-12-16 (Main): a repair step must be safe to run on a page that is already
        # right. A slot that is not there exactly once is reported, not fatal: the page is left
        # untouched and the build continues.
        absent = [name for name, n in (("title", n_t), ("h1", n_h), ("intro", n_p)) if n != 1]
        if absent:
            skipped.append("%s (%s)" % (row["path"], ", ".join(absent)))
            continue
        if s != old:
            p.write_text(s, encoding="utf-8")
            changed += 1
    if missing:
        raise SystemExit("REFUSED: pages absent: %s" % ", ".join(missing))
    if skipped:
        print("kw rows: skipped %d page(s) with no matching slot: %s" % (len(skipped), ", ".join(skipped[:5])))
    print("kw rows: %d pages, %d changed" % (len(ROWS), changed))


if __name__ == "__main__":
    main()

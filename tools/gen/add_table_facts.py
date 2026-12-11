"""Put each page's own facts back in its info table.

The unification gave every page the same three rows - Genre, Price, Publisher -
and dropped the facts the page used to carry: Players, Platform, Best score,
Controls, Device, and game-specific rows like "Two grid sizes". A visitor lost
information; the table looked tidier and said less.

The values come from tools/gen/table_facts.json, extracted from the pages as they
were before the unification (commit 986afcf338). Nothing is invented: a game the
old tree never described keeps the three rows it has.

Idempotent: the rows are rebuilt from the file on every run, so a second run
writes the same bytes.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
FACTS = json.load(open(ROOT / "tools/gen/table_facts.json", encoding="utf-8"))
TBODY = re.compile(r'(<tbody>)(.*?)(</tbody>)', re.S)
TH_STYLE = re.compile(r'<th scope="row" style="([^"]*)"')
TD_STYLE = re.compile(r'<td style="([^"]*)"')
PUB = re.compile(r'<th scope="row"[^>]*>([^<]*)</th><td[^>]*>([^<]*)</td>')


def rows_html(facts, th, td, publisher):
    out = []
    for i, (label, value) in enumerate(facts):
        s_th = th.replace(";border-top:0", "") if i else th
        out.append('<tr><th scope="row" style="%s">%s</th><td style="%s">%s</td></tr>'
                   % (s_th, label, td, value))
    have = {l.strip().lower() for l, _ in facts}
    if publisher and publisher[0].strip().lower() not in have:
        out.append('<tr><th scope="row" style="%s">%s</th><td style="%s">%s</td></tr>'
                   % (th.replace(";border-top:0", ""), publisher[0], td, publisher[1]))
    return "".join(out)


def main():
    changed = 0
    for lang in ("", "ar/", "fr/"):
        code = {"": "en", "ar/": "ar", "fr/": "fr"}[lang]
        for page in sorted((ROOT / lang / "game").glob("*/index.html")):
            slug = page.parent.name
            facts = (FACTS.get(slug) or {}).get(code)
            if not facts:
                continue
            s = old = page.read_text(encoding="utf-8")
            m = TBODY.search(s)
            if not m:
                continue
            body = m.group(2)
            th = TH_STYLE.search(body)
            td = TD_STYLE.search(body)
            if not th or not td:
                continue
            publisher = None
            for lab, val in PUB.findall(body):
                if lab.strip().lower() in ("publisher", "الناشر", "éditeur"):
                    publisher = (lab, val)
            s = s[:m.start(2)] + rows_html(facts, th.group(1), td.group(1), publisher) + s[m.end(2):]
            if s != old:
                page.write_text(s, encoding="utf-8")
                changed += 1
    print("table facts: %d pages rebuilt from their own old rows" % changed)


if __name__ == "__main__":
    main()

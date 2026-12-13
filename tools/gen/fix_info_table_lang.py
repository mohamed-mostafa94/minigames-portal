#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The game-info table under the game, in the page's own language.

game_info.json holds the rows per language. The pages that carry this table are written once and
not rebuilt by build_and_check.sh, so the English rows sat inside /ar/ and /fr/ until this ran.
Idempotent: it replaces the whole table, so a second run lands on the same bytes.

    python3 tools/gen/fix_info_table_lang.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
INFO = json.loads((ROOT / "tools" / "gen" / "game_info.json").read_text(encoding="utf-8"))
PAGES = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
TD = 'padding:8px 12px;text-align:start;vertical-align:top;border-top:1px solid var(--line);color:var(--txt)'
TH = ('padding:8px 12px;text-align:start;vertical-align:top;border-top:1px solid var(--line);'
      'font-weight:600;color:var(--dim);white-space:nowrap;width:38%')


def table(rows):
    body = "".join('<tr><th scope="row" style="%s">%s</th><td style="%s">%s</td></tr>'
                   % (TH, a, TD, b) for a, b in rows)
    return ('<table class="b2-info" style="width:min(calc(100%% - 24px),760px);margin:10px auto 0;'
            'border-collapse:collapse;background:var(--card);border:1px solid var(--line);'
            'border-radius:12px;overflow:hidden;font-size:14px"><tbody>%s</tbody></table>' % body)


def main():
    n = 0
    for slug, per in INFO.items():
        for lang, d in PAGES.items():
            p = ROOT / d / slug / "index.html"
            if not p.exists():
                continue
            rows = per.get(lang) or per.get("en")
            s = p.read_text(encoding="utf-8")
            s2, k = re.subn(r'<table class="b2-info".*?</table>', lambda m: table(rows), s, count=1, flags=re.S)
            if k != 1:
                print("no table: %s/%s" % (d, slug))
                continue
            if s2 != s:
                p.write_text(s2, encoding="utf-8")
                n += 1
            print("%s/%s: %d rows" % (d, slug, len(rows)))
    print("info table localized: %d page(s) changed" % n)


if __name__ == "__main__":
    main()

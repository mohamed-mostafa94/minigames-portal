#!/usr/bin/env python3
"""A row that says "Not listed by the publisher" is worse than no row: it is an empty field with
an excuse in it. Where the publisher gave no player count, the row goes.

The three fallback strings are the ones build_gm.py writes for the three languages. A page whose
Players row carries one of them loses the whole row - label and value - and keeps every other row.

Idempotent.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
FALLBACK = ("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur")


def main() -> int:
    n = 0
    for base in ("game", "ar/game", "fr/game"):
        for f in (ROOT / base).glob("*/index.html"):
            s = f.read_text(encoding="utf-8")
            if not any(v in s for v in FALLBACK):
                continue
            s2 = s
            for v in FALLBACK:
                if v in s2:
                    s2 = re.sub(r"\s*<(dt|div|span|p|strong)>\s*(?:Players|اللاعبون|Joueurs)\s*</\1>\s*"
                                r"<(dd|div|span|p)>\s*" + re.escape(v) + r"\s*</\2>", "", s2)
                    s2 = re.sub(r"<(li|tr)[^>]*>[^<]*" + re.escape(v) + r"[^<]*</\1>", "", s2)
            if s2 != s:
                f.write_text(s2, encoding="utf-8")
                n += 1
    print("fix_players_row: %d pages" % n)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

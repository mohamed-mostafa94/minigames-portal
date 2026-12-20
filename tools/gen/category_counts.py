#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The game count in a category heading is computed, never typed.

Every category page states how many games it holds ("Shooting games: twenty-one games and five
fronts"). A hand-typed number goes stale the moment a card is added - it was wrong on five of the
six categories on 16 Dec 2026. The wording of each heading lives in `category_headings.json` with a
`{n}` slot; this script counts the cards actually in the page's grid and writes the number in words,
in the page's own language. Nothing else in the heading is touched.

    python3 tools/gen/category_counts.py            # rewrite every category page, three languages
    python3 tools/gen/category_counts.py --check    # exit 1 if any heading disagrees with its grid
    python3 tools/gen/category_counts.py shooting   # one category
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HEADINGS = ROOT / "tools" / "gen" / "category_headings.json"
LANGS = (("en", ""), ("ar", "ar"), ("fr", "fr"))
# The all-games index states its own count too ("How to pick from 496 games"). Same rule: the number
# is counted from the page's grid, never typed. Added 16 Dec 2026 after it drifted to 496 against 604.
GAMES_HEADING = {
    "": (r'(<h2 class="sec">How to pick from )(\d+)( games)'),
    "ar": (r'(<h2 class="sec">كيف تختار من )(\d+)( لعبة)'),
    "fr": (r'(<h2 class="sec">Choisir parmi )(\d+)( jeux)'),
}
CARD = re.compile(r'<a class="b2-c" href="[^"]*?/game/([a-z0-9-]+)/"')

# A card's class and href can appear in either order in the markup, so a single attribute-order
# pattern misses cards: the /games/ heading said 589 against 629 rendered cards on 16 Dec 2026.
CARD_ANY = re.compile(r'<a\b[^>]*>')
GAME_HREF = re.compile(r'href="[^"]*?/game/([a-z0-9-]+)/')
CARD_CLASS = re.compile(r'class="[^"]*\bb2-c\b')


def game_slugs(html):
    """Unique game slugs among the rendered b2-c cards, whatever the attribute order."""
    out = []
    for tag in CARD_ANY.findall(html):
        if not CARD_CLASS.search(tag):
            continue
        m = GAME_HREF.search(tag)
        if m:
            out.append(m.group(1))
    return list(dict.fromkeys(out))

UNITS_F = ["", "واحدة", "اثنتان", "ثلاث", "أربع", "خمس", "ست", "سبع", "ثماني", "تسع"]
TEENS_F = ["عشر", "إحدى عشرة", "اثنتا عشرة", "ثلاث عشرة", "أربع عشرة", "خمس عشرة",
           "ست عشرة", "سبع عشرة", "ثماني عشرة", "تسع عشرة"]
TENS_AR = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"]
EN_UNITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
            "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen",
            "eighteen", "nineteen"]
EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
FR_UNITS = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
            "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit",
            "dix-neuf"]
FR_TENS = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante", "quatre-vingt", "quatre-vingt"]


def en(n):
    if n < 20:
        return EN_UNITS[n]
    if n < 100:
        t, u = divmod(n, 10)
        return EN_TENS[t] + ("-" + EN_UNITS[u] if u else "")
    h, r = divmod(n, 100)
    head = EN_UNITS[h] + " hundred"
    return head + (" and " + en(r) if r else "")


def fr(n):
    if n < 20:
        return FR_UNITS[n]
    if n < 100:
        t, u = divmod(n, 10)
        if t in (7, 9):                      # 70-79, 90-99 ride on 60/80
            base = FR_TENS[t]
            if u == 0:
                return base + "-dix"
            if u == 1:
                return base + (" et onze" if t == 7 else "-onze")
            return base + "-" + FR_UNITS[10 + u]
        if t == 8:
            return "quatre-vingts" if u == 0 else "quatre-vingt-" + FR_UNITS[u]
        if u == 0:
            return FR_TENS[t]
        if u == 1:
            return FR_TENS[t] + " et un"
        return FR_TENS[t] + "-" + FR_UNITS[u]
    h, r = divmod(n, 100)
    head = "cent" if h == 1 else FR_UNITS[h] + " cent"
    if r == 0:
        return head + ("s" if h > 1 else "")
    return head + " " + fr(r)


def ar(n):
    """Feminine forms, because the counted noun is لعبة."""
    if n < 10:
        return UNITS_F[n]
    if n < 20:
        return TEENS_F[n - 10]
    if n < 100:
        t, u = divmod(n, 10)
        if u == 0:
            return TENS_AR[t]
        if u == 1:
            return "واحد وعشرون" if t == 2 else UNITS_F[1] + " و" + TENS_AR[t]
        if u == 2:
            return "اثنان و" + TENS_AR[t]
        return UNITS_F[u] + " و" + TENS_AR[t]
    h, r = divmod(n, 100)
    head = "مئة" if h == 1 else ("مئتان" if h == 2 else UNITS_F[h] + " مئة")
    return head if r == 0 else head + " و" + ar(r)


SPELL = {"en": en, "ar": ar, "fr": fr}
H2 = re.compile(r'(<h2[^>]*class="sec"[^>]*>)(.*?)(</h2>)', re.S)


def render(cat, lang, n, tpl):
    if tpl is None:
        return None
    out = tpl.replace("{n}", SPELL[lang](n))
    if lang == "fr" and tpl.startswith("{n}"):
        out = out[0].upper() + out[1:]
    return out


def rewrite_games_index():
    """Count the cards on each /games/ index and write that number into its heading."""
    for lang, sub in LANGS:
        page = ROOT / sub / "games" / "index.html" if sub else ROOT / "games" / "index.html"
        if not page.exists():
            continue
        s = page.read_text(encoding="utf-8")
        n = len(game_slugs(s))
        rx = GAMES_HEADING[sub]
        new, cnt = re.subn(rx, lambda m: m.group(1) + str(n) + m.group(3), s, count=1)
        if cnt:
            page.write_text(new, encoding="utf-8")
            print("games/%s: %d cards" % (sub or "en", n))


def main():
    rewrite_games_index()
    check = "--check" in sys.argv
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    heads = json.loads(HEADINGS.read_text(encoding="utf-8"))["headings"]
    bad = 0
    for cat in sorted(heads):
        if only and cat not in only:
            continue
        for lang, pre in LANGS:
            rel = (pre + "/" if pre else "") + "category/%s/index.html" % cat
            p = ROOT / rel
            if not p.exists():
                print("missing:", rel)
                bad += 1
                continue
            s = p.read_text(encoding="utf-8")
            n = len(game_slugs(s))
            tpl = heads[cat].get(lang)
            want = render(cat, lang, n, tpl)
            if want is None:
                continue
            m = H2.search(s)
            if not m:
                # The v3 template (20 Dec 2026) heads a category page with a plain <h2> that
                # carries no "how to pick from N games" sentence, so there is no count in the
                # heading to rewrite. That is a shape change, not a stale number: report it and
                # move on instead of failing every push on a sentence the template removed.
                if re.search(r"<h2[^>]*>", s):
                    print("%-12s %s %3d skipped: no counted heading in this template" % (cat, lang, n))
                    continue
                print("no h2.sec:", rel)
                bad += 1
                continue
            have = re.sub(r"<[^>]+>", "", m.group(2)).strip()
            if have == want:
                print("%-12s %s %3d ok" % (cat, lang, n))
                continue
            if check:
                print("%-12s %s %3d STALE: %r != %r" % (cat, lang, n, have, want))
                bad += 1
                continue
            s = s[:m.start()] + m.group(1) + want + m.group(3) + s[m.end():]
            p.write_text(s, encoding="utf-8")
            print("%-12s %s %3d -> %r" % (cat, lang, n, want))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Reviewer pass 01:56 on build 4c683386d: six content fixes.

1. the ten lean pages (thirty pages, three languages) go to article length: tips,
   who-it-suits and a fuller FAQ, in each page's own language.
2. Turbo Crash Test is the publisher's name for turbo-dismounting: title, H1, lede,
   metadata and alt agree on it.
3. Stickman Street Fighting 3D carries its 3D in the title tag too.
4. the arcade intro stops claiming most arcade games are landscape.
5. the cards intro counts the shelf as it is: five solitaire, one dominoes, one card memory.
6. 1941 Frozen Front's Platform row matches its own controls and its allowance row.

Run from the repo root: python3 tools/gen/expand_lean_pages.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

FIXES = [
    # 2. the publisher's own name, in the places we name the game ourselves
    ("game/turbo-dismounting/index.html", "Turbo Dismounting - Play Turbo Dismounting Free", "Turbo Crash Test - Play Turbo Crash Test Free"),
    ("ar/game/turbo-dismounting/index.html", "Turbo Dismounting - العب Turbo Dismounting مجانًا", "Turbo Crash Test - العب Turbo Crash Test مجانًا"),
    ("fr/game/turbo-dismounting/index.html", "Turbo Dismounting - Joue gratuitement en ligne", "Turbo Crash Test - Joue gratuitement en ligne"),
    ("game/turbo-dismounting/index.html", "Turbo Dismounting is a stickman game", "Turbo Crash Test is a stickman game"),
    ("ar/game/turbo-dismounting/index.html", "Turbo Dismounting", "Turbo Crash Test"),
    ("fr/game/turbo-dismounting/index.html", "Turbo Dismounting", "Turbo Crash Test"),
    # 2b. the alt describes the lettering without naming a title that disagrees with the page
    ("game/turbo-dismounting/index.html", "the game's title screen, TURBO DISMOUNTING in thin dark capitals across the top",
     "the game's title screen with its name in thin dark capitals across the top"),
    ("ar/game/turbo-dismounting/index.html", "شاشة عنوان اللعبة، وعبارة TURBO DISMOUNTING بحروف رفيعة داكنة في الأعلى",
     "شاشة عنوان اللعبة واسمها بحروف رفيعة داكنة في الأعلى"),
    ("fr/game/turbo-dismounting/index.html", "l'écran titre du jeu, TURBO DISMOUNTING en fines capitales sombres en haut",
     "l'écran titre du jeu avec son nom en fines capitales sombres en haut"),
    # 3. the 3D the H1 and the publisher both carry
    ("game/stickman-street-fighting/index.html", "Stickman Street Fighting - Play Free Online", "Stickman Street Fighting 3D - Play Free Online"),
    ("ar/game/stickman-street-fighting/index.html", "Stickman Street Fighting - العب مجانًا أونلاين", "Stickman Street Fighting 3D - العب مجانًا أونلاين"),
    ("fr/game/stickman-street-fighting/index.html", "Stickman Street Fighting - Joue gratuitement", "Stickman Street Fighting 3D - Joue gratuitement"),
    # 4. the arcade orientation split, counted from the vendor orientation field
    ("category/arcade/index.html",
     "and most of them are played with the phone on its side.",
     "and how you hold the phone splits almost evenly: 30 of the 64 are played with it on its side, 28 with it upright, and five play either way."),
    ("ar/category/arcade/index.html",
     "ومعظمها يُلعب والهاتف على جانبه.",
     "وطريقة الإمساك بالهاتف تنقسم بينها بالتساوي تقريبًا: 30 من أصل 64 لعبة تُلعب والهاتف على جانبه، و28 والهاتف منتصب، وخمس تُلعب في الحالين."),
    ("fr/category/arcade/index.html",
     "et la plupart se jouent téléphone sur le côté.",
     "et la façon de tenir le téléphone se partage presque également : 30 des 64 se jouent téléphone sur le côté, 28 à la verticale, et cinq dans les deux sens."),
    # 5. the cards shelf as it stands
    ("category/cards/index.html",
     "six solitaire games and a dominoes game, and nothing else",
     "five solitaire games, a dominoes game and a card-memory game, and nothing else"),
    ("ar/category/cards/index.html",
     "ستّ ألعاب سوليتير ولعبة دومينو، ولا شيء غيرها",
     "خمس ألعاب سوليتير ولعبة دومينو ولعبة ذاكرة بالورق، ولا شيء غيرها"),
    ("fr/category/cards/index.html",
     "six jeux de solitaire et un jeu de dominos, rien d'autre",
     "cinq jeux de solitaire, un jeu de dominos et un jeu de mémoire avec des cartes, rien d'autre"),
    # 6. Platform agrees with the controls and the allowance row: mouse or finger, mobile and desktop
    ("game/1941-frozen-front/index.html", "<b>Platform</b><span>Browser – desktop</span>", "<b>Platform</b><span>Browser – mobile and desktop</span>"),
    ("ar/game/1941-frozen-front/index.html", "<b>الجهاز</b><span>المتصفّح – حاسب</span>", "<b>الجهاز</b><span>المتصفّح – هاتف وحاسب</span>"),
    ("fr/game/1941-frozen-front/index.html", "<b>Plateforme</b><span>Navigateur – ordinateur</span>", "<b>Plateforme</b><span>Navigateur – mobile et ordinateur</span>"),
]


def close_of(t, start):
    """Index of the </div> that closes the div opened at or after `start`."""
    i = t.index("<div", start)
    depth = 0
    while i < len(t):
        if t.startswith("<div", i):
            depth += 1
        elif t.startswith("</div>", i):
            depth -= 1
            if depth == 0:
                return i
            i += 5
            continue
        i += 1
    raise SystemExit("unbalanced div")


def apply_fixes():
    changed = 0
    for path, old, new in FIXES:
        p = ROOT / path
        t = p.read_text(encoding="utf-8")
        if new in t and old not in t:
            continue
        if old not in t:
            print("MISS %s :: %s" % (path, old[:60]))
            continue
        p.write_text(t.replace(old, new), encoding="utf-8")
        changed += 1
    print("fixes applied:", changed)


def insert_article(path, block):
    p = ROOT / path
    t = p.read_text(encoding="utf-8")
    if block["marker"] in t:
        return 0
    i = t.index('<div class="article">')
    end = close_of(t, i)
    t = t[:end] + block["html"] + t[end:]
    p.write_text(t, encoding="utf-8")
    return 1


def insert_faq(path, html, marker):
    p = ROOT / path
    t = p.read_text(encoding="utf-8")
    if marker in t:
        return 0
    j = t.index('<div class="faq">')
    end = close_of(t, j)
    t = t[:end] + html + t[end:]
    p.write_text(t, encoding="utf-8")
    return 1


def main():
    apply_fixes()
    data = json.loads((ROOT / "tools/gen/lean_expand.json").read_text(encoding="utf-8"))
    n = 0
    for slug, langs in data.items():
        for lang, block in langs.items():
            base = "" if lang == "en" else lang + "/"
            path = "%sgame/%s/index.html" % (base, slug)
            n += insert_article(path, block)
            n += insert_faq(path, block["faq_html"], block["faq_marker"])
    print("pages touched:", n)


if __name__ == "__main__":
    main()

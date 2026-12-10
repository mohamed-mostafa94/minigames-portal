#!/usr/bin/env python3
"""Build every sub-tag page: /tag/<slug>/ in English, Arabic and French.

A tag is not a category. The shell of each tag page is the category page it belongs to
in the same language (header, chips, footer, bottom nav are the ones every page already
carries); the title, description, h1, intro, breadcrumb and grid are the tag's own.
Copy is built from the tag's own label and the games behind it, so no two tag pages
share a sentence.

Data: subtags.json. Honours BG_ROOT so it can run against a copy of the live pages.
"""
import json
import os
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import b2
from fix_subtags import CSS as SUB_CSS
import build_tag

# These three tag pages were written by hand before the row existed. Their words stay
# exactly as they were; only the row, the shell header and the breadcrumb come from here.
HAND = {"box-games": build_tag.TAG, "match-3": build_tag.TAG_M3,
        "block-puzzles": build_tag.TAG_BLOCK}

ROOT = pathlib.Path(os.environ.get("BG_ROOT") or b2.ROOT)
b2.ROOT = ROOT
DATA = json.load(open(HERE / "subtags.json", encoding="utf-8"))
LANGS = ("en", "ar", "fr")
BRAND = {"en": "Box Games", "ar": "\u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632", "fr": "Box Games"}
HOME = {"en": "https://boxgames.online/", "ar": "https://boxgames.online/ar/", "fr": "https://boxgames.online/fr/"}


def href(lang, slug):
    return b2.tag_href(lang, slug)


def cat_href(lang, cat):
    return "/category/%s/" % cat if lang == "en" else "/%s/category/%s/" % (lang, cat)


def names(slugs, lang, n=3):
    got = [b2.BY[s]["name"][lang] if isinstance(b2.BY[s]["name"], dict) else b2.BY[s]["name"]
           for s in slugs if s in b2.BY]
    return got[:n], max(0, len(got) - n)


TW = {"football-games": "Football", "basketball-games": "Basketball", "box-games": "Boxing",
      "golf-games": "Golf", "bike-games": "Bike", "car-games": "Car", "war-games": "War",
      "sniper-games": "Sniper", "air-arcade-shooters": "Arcade Shooter", "tower-defense": "Tower Defense",
      "battle-simulator": "Battle Simulator", "pong-tennis": "Pong & Tennis", "duel-games": "Duel",
      "stickman-fight": "Stickman Fighting", "runner-games": "Runner", "ball-physics": "Ball & Physics",
      "war-zombies": "War & Zombie", "match-3": "Match-3", "sort-and-pour": "Sorting",
      "block-puzzles": "Block Puzzle", "mazes-paths": "Maze", "cards-and-numbers": "Card & Board",
      "escape-and-hidden": "Escape", "runners-and-jumpers": "Runner", "knight-and-adventure": "Knight & Adventure",
      "retro-and-space": "Retro & Space", "bricks-and-balls": "Brick Breaker", "stack-and-drop": "Stacking",
      "merge-and-fruit": "Merge"}


def copy_for(lang, label, slugs, slug=None):
    first, rest = names(slugs, lang)
    if lang == "en":
        tw = TW.get(slug or "", label)
        title = "Free %s Games Online, No Download | Box Games" % tw
        h1 = "%s games you can play in your browser" % tw
        desc = "%s games on Box Games: %s%s. No download, no account." % (
            label, ", ".join(first), " and %d more" % rest if rest else "")
        intro = ("The %s shelf on Box Games: %s%s. Every game opens in the page you are on, "
                 "with no download and no account." % (label, ", ".join(first),
                                                       " and %d more" % rest if rest else ""))
    elif lang == "ar":
        title = "ألعاب %s مجانية أونلاين بدون تحميل | بوكس جيمز" % label
        h1 = "ألعاب %s تُلعب في المتصفح" % label
        desc = "ألعاب %s على بوكس جيمز: %s%s. بدون تحميل وبدون حساب." % (
            label, " و".join(first), " و%d غيرها" % rest if rest else "")
        intro = ("رف %s على بوكس جيمز: %s%s. كل لعبة تفتح في الصفحة التي أنت فيها، "
                 "بلا تحميل ولا حساب." % (label, " و".join(first), " و%d غيرها" % rest if rest else ""))
    else:
        title = "Jeux de %s gratuits en ligne, sans téléchargement | Box Games" % label
        h1 = "Jeux de %s à jouer dans le navigateur" % label
        desc = "Des jeux de %s sur Box Games : %s%s. Sans téléchargement, sans compte." % (
            label, ", ".join(first), " et %d autres" % rest if rest else "")
        intro = ("L'étagère %s de Box Games : %s%s. Chaque jeu s'ouvre dans la page où tu es, "
                 "sans téléchargement ni compte." % (label, ", ".join(first),
                                                     " et %d autres" % rest if rest else ""))
    return {"title": title, "h1": h1, "desc": desc, "intro": intro}


def subrow(lang, cat, active=None, total=None):
    spec = DATA["cats"][cat]
    t = spec["label"][lang]
    parts = ['<a class="b2-ch%s" href="%s"><span>%s</span><b>%d</b></a>'
             % ("" if active else " on", cat_href(lang, cat), t,
                total if total is not None else len(spec.get("all_games", [])))]
    for tag in spec["tags"]:
        parts.append('<a class="b2-ch%s" href="%s"><span>%s</span><b>%d</b></a>'
                     % (" on" if tag["slug"] == active else "", href(lang, tag["slug"]),
                        tag["label"][lang], len(tag["games"])))
    aria = {"en": "types inside this category", "ar": "أنواع داخل القسم",
            "fr": "types de cette catégorie"}[lang]
    return ('<div class="b2-subwrap"><nav class="b2-subs" aria-label="%s"><span class="b2-sl">%s:</span>%s'
            '</nav></div>' % (aria, t, "".join(parts)))


def breadcrumb(lang, label, slug):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": BRAND[lang], "item": HOME[lang]},
                {"@type": "ListItem", "position": 2, "name": label,
                 "item": "https://boxgames.online" + href(lang, slug)}]}


def fix_head(s, lang, cat, tag):
    u = "https://boxgames.online" + href(lang, tag["slug"])
    c = tag["copy"][lang]
    s = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % c["title"], s, count=1, flags=re.S)
    for pat in (r'(<meta name="description" content=")[^"]*(")',
                r'(<meta property="og:description" content=")[^"]*(")',
                r'(<meta name="twitter:description" content=")[^"]*(")'):
        s, n = re.subn(pat, lambda m: m.group(1) + c["desc"] + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit("%s %s: desc slot %s matched %d" % (lang, tag["slug"], pat, n))
    for pat in (r'(<meta property="og:title" content=")[^"]*(")',
                r'(<meta name="twitter:title" content=")[^"]*(")'):
        s, n = re.subn(pat, lambda m: m.group(1) + c["title"] + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit("%s %s: title slot matched %d" % (lang, tag["slug"], n))
    s, n = re.subn(r'<link rel="canonical" href="[^"]+"',
                   '<link rel="canonical" href="%s"' % u, s, count=1)
    if n != 1:
        raise SystemExit("%s %s: no canonical" % (lang, tag["slug"]))
    s = re.sub(r'(<meta property="og:url" content=")[^"]+(")',
               lambda m: m.group(1) + u + m.group(2), s, count=1)
    s = re.sub(r'(<link rel="alternate" hreflang=")(en|ar|fr|x-default)(" href=")[^"]+(")',
               lambda m: m.group(1) + m.group(2) + m.group(3)
               + "https://boxgames.online" + href("en" if m.group(2) in ("en", "x-default") else m.group(2),
                                                  tag["slug"]) + m.group(4), s)
    # breadcrumb: replace any BreadcrumbList the shell carried, keep every other block
    bc = json.dumps(breadcrumb(lang, tag["label"][lang], tag["slug"]), ensure_ascii=False)
    hit = [False]

    def swap(m):
        body = m.group(1)
        if '"BreadcrumbList"' in body and not hit[0]:
            hit[0] = True
            return '<script type="application/ld+json">%s</script>' % bc
        return m.group(0)

    s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', swap, s, flags=re.S)
    if not hit[0]:
        s = s.replace("</head>", '<script type="application/ld+json">%s</script></head>' % bc, 1)
    return s


def surgical(lang, cat, tag):
    """The tags that already had a hand-written page keep it. Only the chips row and its
    CSS are added, so the diff against main is those two lines and nothing else: the copy,
    the header, the footer and the share image stay exactly as build_tag.py wrote them."""
    rel = href(lang, tag["slug"]).lstrip("/") + "index.html"
    p = ROOT / rel
    if not p.exists():
        raise SystemExit("no hand-written page for %s" % rel)
    s = p.read_text(encoding="utf-8")
    if 'data-fx="subtags"' not in s:
        s = s.replace("</head>", SUB_CSS + "</head>", 1)
    # the language swap on <body> must point at this tag, not at the shelf the page was
    # first copied from: main's own pages carry the shelf's URL
    body = re.search(r'<body[^>]*>', s)
    if body:
        fixed = re.sub(r'data-ar="[^"]*"', 'data-ar="%s"' % ("https://boxgames.online" + href("ar", tag["slug"])), body.group(0))
        fixed = re.sub(r'data-fr="[^"]*"', 'data-fr="%s"' % ("https://boxgames.online" + href("fr", tag["slug"])), fixed)
        s = s.replace(body.group(0), fixed, 1)
    # the category chip in the row carries the shelf's own count, as on every other page
    src = ROOT / (("" if lang == "en" else lang + "/") + "category/%s/index.html" % cat)
    m = re.search(r'<div class="b2-lead"><p><b>(\d+)</b>', src.read_text(encoding="utf-8"))
    fresh = subrow(lang, cat, tag["slug"], int(m.group(1)) if m else len(tag["games"]))
    have = re.search(r'<div class="b2-subwrap">.*?</nav></div>', s, re.S)
    if have:
        # a count that changed in subtags.json reaches a page that already carries a row;
        # unchanged data leaves the file byte for byte as it was
        if have.group(0) != fresh:
            s = s.replace(have.group(0), fresh, 1)
    else:
        if '<div class="b2-lead">' not in s:
            raise SystemExit("no b2-lead slot in %s" % rel)
        s = s.replace('<div class="b2-lead">', fresh + '<div class="b2-lead">', 1)
    p.write_text(s, encoding="utf-8")


def build(lang, cat, tag):
    src = (ROOT / (("" if lang == "en" else lang + "/") + "category/%s/index.html" % cat))
    if not src.exists():
        raise SystemExit("missing shell %s" % src)
    raw = src.read_text(encoding="utf-8")
    m = re.search(r'<div class="b2-lead"><p><b>(\d+)</b>', raw)
    total = int(m.group(1)) if m else len(tag["games"])
    hdr = re.search(r'<header class="b2-hd">.*?</header>', raw, re.S)
    header = hdr.group(0) if hdr else None
    if header:
        # the shell's own header, with its language links pointed at this tag
        header = re.sub(r'/(?:[a-z]{2}/)?category/%s/' % re.escape(cat),
                        lambda mm: ("/%stag/%s/" % (mm.group(0).split("category/")[0].lstrip("/"),
                                                    tag["slug"])).replace("//", "/"),
                        header)
    s = fix_head(raw, lang, cat, tag)
    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    body_open = re.sub(r'data-ar="[^"]*"', 'data-ar="%s"' % ("https://boxgames.online" + href("ar", tag["slug"])), body_open)
    body_open = re.sub(r'data-fr="[^"]*"', 'data-fr="%s"' % ("https://boxgames.online" + href("fr", tag["slug"])), body_open)
    footer = s[s.index('<footer class="foot">'):re.search(r'<nav class="bnav"', s).start()]
    # The shelf shells carry a Cards link; there is no Cards section page in any language,
    # so a tag page must not send anyone to it.
    footer = re.sub(r'\s*<a href="[^"]*category/cards/">[^<]*</a>', "", footer)
    tail = s[re.search(r'<nav class="bnav"', s).start():]
    games = [b2.BY[x] for x in tag["games"] if x in b2.BY]
    if len(games) != len(tag["games"]):
        print("  ! %s: %d of %d games have a page" % (tag["slug"], len(games), len(tag["games"])))
    t = b2.T[lang]
    c = tag["copy"][lang]
    if 'data-fx="subtags"' not in head:
        head = head.replace("</head>", SUB_CSS + "</head>", 1)
    out = [head, body_open, header or b2.head_common(lang, "tag", tag["slug"]),
           '<h1 class="b2-ph1 b2-ph1v">%s</h1>' % c["h1"],
           b2.chips(lang, cat), subrow(lang, cat, tag["slug"], total),
           '<div class="b2-lead"><p><b>%d</b> %s, %s</p><a href="%s">%s</a></div>'
           % (len(games), t["games"], t["install"],
              "/games/" if lang == "en" else "/%s/games/" % lang, t["all"]),
           '<p class="b2-catprose">%s</p>' % c["intro"],
           '<div class="b2-g">%s</div>' % "".join(b2.card(g, lang, eager=(i < 6)) for i, g in enumerate(games)),
           '<div class="homefoot">%s%s</div>' % (footer, tail)]
    b2.write_out(href(lang, tag["slug"]).lstrip("/") + "index.html", "".join(out))


def main():
    n = 0
    for cat, spec in DATA["cats"].items():
        spec["all_games"] = [s for t in spec["tags"] for s in t["games"]]
        for tag in spec["tags"]:
            for lang in LANGS:
                tag["copy"] = tag.get("copy", {})
                if tag["slug"] in HAND:
                    tag["copy"][lang] = HAND[tag["slug"]][lang]
                else:
                    tag["copy"][lang] = copy_for(lang, tag["label"][lang], tag["games"], tag["slug"])
                if tag["slug"] in HAND:
                    surgical(lang, cat, tag)
                else:
                    build(lang, cat, tag)
                n += 1
            print("%-22s %-14s %2d games" % (cat, tag["slug"], len(tag["games"])))
    print("pages written:", n)


if __name__ == "__main__":
    main()

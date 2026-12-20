#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build /games-without-download/ — the English page for the site's biggest search term.

Same shape as the Arabic page built by build_nodl_ar.py: the shell is /games/ (header, chips,
footer, the lazy-icon script); the title, description, h1, intro, the prose sections and the
12-game grid are this page's own. The three language versions are alternates of each other;
fix_nodl_hreflang.py writes those links after the builders run.

    python3 tools/gen/build_nodl_en.py
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import b2

SLUG = "games-without-download"
URL = "https://boxgames.online/%s/" % SLUG
TITLE = "Games Without Download: Play Instantly in the Browser"
DESC = ("Games without download open right in your browser: puzzles, sorting, aim and "
        "two-player games. No install, no account, pick one and play.")
H1 = "Games Without Download — Play Right in Your Browser"
SUB = ("Twelve games that open in the browser with nothing to install and no account.")

GAMES = ["monster-go", "water-sort-puzzle", "sudoku", "punch-master", "number-sum",
         "nuts-bolts-wood-screw-puzzle", "nest-quest", "pudding-monsters",
         "rolling-donut", "good-flower-master", "drop-the-number-merge-game",
         "8bit-classic-pingpong"]

PROSE = """
<h2 class="sec">What &ldquo;without download&rdquo; actually means</h2>
<p class="b2-catprose">&ldquo;Without download&rdquo; is not a slogan, it is a technical description. The game's files sit on the server, and the browser fetches only what it needs while you play. So no file lands on your device, there is nothing to install, and there is no permission asking an app to read your photos or your files. Close the page and the game closes with it.</p>

<h2 class="sec">How to play without downloading anything</h2>
<p class="b2-catprose">Three steps with no waiting in them: open the page, pick a game from the list below, and tap it. The game opens in the same page at full size. There is no long loading screen, no install button and no sign-in. The same steps, word for word, on a laptop and on a phone.</p>

<h2 class="sec">Games without download on mobile</h2>
<p class="b2-catprose">On a phone the game opens in a browser tab and moves the controls to on-screen buttons or to finger dragging. The games in this list teach themselves in the first round, and the rounds are short enough for a small screen and for the few minutes between one thing and the next. On an older phone it is the browser doing the work, not the device.</p>

<h2 class="sec">Games without download on desktop</h2>
<p class="b2-catprose">On a computer you play with the mouse or the keyboard, and you feel the difference in the games that ask for precision: aiming, sorting and the puzzles that lean on dragging. The list also holds a two-player game for one device, which works for two people on the same laptop with no account and no invitation to send.</p>

<h2 class="sec">A game without download versus one you install</h2>
<p class="b2-catprose">A game you install takes up space, waits on updates, asks for permissions, and sometimes will not run on another device because your account is tied to one machine or one system. A game in the browser has none of that: no space, no update you run yourself, and it runs on any device with a current browser — a work laptop, a borrowed phone, a machine in a shared room.</p>

<h2 class="sec">The twelve games on this page</h2>
<p class="b2-catprose">Twelve games, all without a download. Five are quiet puzzles: Sudoku, Water Sort Puzzle, Good Flower Master, Nest Quest and Screw Puzzle Master. Two are numbers and merging: Number Sums and Drop The Number. Three are movement: Monster Go, Pudding Monsters and Rolling Donut. Two are shooting and fighting: Punch Master! and 8Bit Classic PingPong, the last of which is played with a friend on the same machine. All twelve are from GamePix, free and without an account, and most are portrait, which suits a phone in one hand.</p>

<h2 class="sec">Questions people ask</h2>
<div class="faq"><details><summary>Do I need internet to play?</summary><p>Yes. The game opens from the site, so it needs a connection while you play.</p></details>
<details><summary>Does the game take up space on my device?</summary><p>No. No file is downloaded, there is nothing to install, and nothing stays behind after you close the page.</p></details>
<details><summary>Does it work on an iPhone?</summary><p>Yes, in the iPhone browser the same way it does on Android. There is no app to get from a store.</p></details>
<details><summary>Is there an account or a payment?</summary><p>No. There is no sign-up and no payment in any game on the site.</p></details>
</div>
"""


def main():
    src = (b2.ROOT / "games/index.html").read_text(encoding="utf-8")
    s = src

    s = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % TITLE, s, count=1, flags=re.S)
    for pat, val in ((r'(<meta name="description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:description" content=")[^"]*(")', DESC),
                     (r'(<meta name="twitter:description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:title" content=")[^"]*(")', TITLE),
                     (r'(<meta name="twitter:title" content=")[^"]*(")', TITLE),
                     (r'(<meta property="og:url" content=")[^"]*(")', URL),
                     (r'(<link rel="canonical" href=")[^"]*(")', URL)):
        s, n = re.subn(pat, lambda m, v=val: m.group(1) + v + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit("slot %s matched %d" % (pat, n))

    # the /games/ shell carries its own alternates; this page gets its three after the build
    s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*', "", s)

    s, n = re.subn(r'(<h1 class="b2-ph1 b2-ph1v">)[^<]*(</h1>)', lambda m: m.group(1) + H1 + m.group(2), s, count=1)
    if n != 1:
        raise SystemExit("h1 slot")
    # the shell marks "all games" as the current chip; this page is not that page
    s = s.replace('<a class="b2-ch on" href="/games/">', '<a class="b2-ch" href="/games/">', 1)

    games = [b2.BY[x] for x in GAMES]
    if len(games) != len(GAMES):
        raise SystemExit("some game has no page: %s" % [x for x in GAMES if x not in b2.BY])
    cards = "".join(b2.card(g, "en", eager=(i < 6)) for i, g in enumerate(games))

    body = ('<div class="b2-lead"><p><b>%d</b> picked games, nothing to install</p>'
            '<a href="/games/">All games</a></div>'
            '<p class="b2-sub">%s</p>' % (len(games), SUB))
    body += '<h2 class="sec">Games without download — start with one</h2>'
    body += '<div class="b2-g" id="b2g">%s</div>' % cards
    # the reading copy sits under the games: two or three lines above the grid, the body below it
    body += '<section class="b2-art"><div class="article">%s</div></section>' % PROSE

    start = s.index('<div class="b2-lead">')
    end = s.index('<div class="homefoot">')
    s = s[:start] + body + s[end:]

    out = b2.ROOT / SLUG / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")
    words = len(re.sub(r"<[^>]+>", " ", re.sub(r"<figcaption>.*?</figcaption>", "", body, flags=re.S)).split())
    print("wrote %s (%d words, %d cards)" % (out.relative_to(b2.ROOT), words, len(games)))


if __name__ == "__main__":
    main()

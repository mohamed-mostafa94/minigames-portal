#!/usr/bin/env python3
"""Tell the visitor that a GamePix game asks for one more press once it loads.

A GamePix game opens its own splash inside the frame with an "OK, PLAY NOW!" button. Pressing
Play on our page gets the visitor to that splash, and nothing moves until they press again. A
visitor who does not know that reads the page as broken and leaves. One line under the Play
button turns that into an instruction instead of a wall.

The hint is added only to pages whose game comes from GamePix, in the page's own language, and
only once: a rerun finds the span already there and skips the page.

  python3 tools/gen/add_play_hint.py
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HINT = {
    "en": "Press Play again inside the game once it loads",
    "ar": "اضغط Play مرة أخرى داخل اللعبة بعد أن تُحمَّل",
    "fr": "Appuyez encore sur Play dans le jeu une fois chargé",
}
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
SUB = re.compile(r'(<span class="play-sub">[^<]*</span>)')
MARK = 'class="play-hint"'


def lang_of(path):
    parts = path.relative_to(ROOT).parts
    return parts[0] if parts[0] in ("ar", "fr") else "en"


def main():
    changed = skipped = 0
    for lang, base in LANGS.items():
        for page in sorted((ROOT / base).glob("*/index.html")):
            html = page.read_text(encoding="utf-8")
            # the embed lives in data-src, URL-encoded; a page can mention GamePix in a
            # comment without playing a GamePix game, so read the source of the game itself
            is_gamepix = bool(re.search(r'data-src="[^"]*play\.gamepix\.com', html))
            has_hint = 'class="play-hint"' in html
            if not is_gamepix:
                if has_hint:
                    html = re.sub(r'\n[ \t]*<span class="play-hint">[^<]*</span>', '', html)
                    page.write_text(html, encoding="utf-8")
                    changed += 1
                continue
            if has_hint:
                skipped += 1
                continue
            m = SUB.search(html)
            if not m:
                continue
            span = '%s\n        <span class="play-hint">%s</span>' % (m.group(1), HINT[lang])
            page.write_text(html[:m.start(1)] + span + html[m.end(1):], encoding="utf-8")
            changed += 1
    print("add_play_hint: %d page(s) gained the hint, %d already had it" % (changed, skipped))
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Take the invented download size out of the play label on every game page.

The label reads "Play - 10 MB first time" in English, and the same with 10 ميجابايت or 10 Mo. The
figure was never measured: it is a fixed string on 221 pages in three languages, telling a phone
visitor on a slow connection the wrong thing about what they are about to download. A state word
alone is honest, so the size goes and the state stays.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGES = sorted(list((ROOT / "game").glob("*/index.html")) +
               list((ROOT / "ar" / "game").glob("*/index.html")) +
               list((ROOT / "fr" / "game").glob("*/index.html")))
LABEL = re.compile(r'class="play-label" id="playLabel"[^>]*>[^<]*')
WORDS = {"ar": "العب", "fr": "Jouer"}


def plain(page, word):
    """One word, the same in every state: a button that says Play is correct whichever state it is in."""
    def repl(m):
        return ('class="play-label" id="playLabel" data-cost="%s" data-loading="%s" '
                'data-cached="%s">%s' % (word, word, word, word))
    return LABEL.sub(repl, page)


def main():
    changed = 0
    for page in PAGES:
        s = page.read_text(encoding="utf-8")
        lang = "ar" if "/ar/" in str(page) else ("fr" if "/fr/" in str(page) else "en")
        new = plain(s, WORDS.get(lang, "Play"))
        if new != s:
            page.write_text(new, encoding="utf-8")
            changed += 1
    print("fix_play_label: %d pages rewritten" % changed)


if __name__ == "__main__":
    main()

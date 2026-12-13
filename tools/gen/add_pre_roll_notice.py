#!/usr/bin/env python3
"""Tell the visitor when the game opens with a short ad, and only then.

A pre-roll ad is not the same as a broken page, but from the outside they look alike: press Play,
and nothing happens for thirty seconds. Saying so first costs one line and turns a surprise into
an expectation. Saying it on a game that opens instantly costs credibility, so the notice follows
a measurement, not a publisher: tools/gen/pre_roll.json records, per slug, whether the game
inserted an imasdk.googleapis.com frame when it was played. That frame only exists because a
video ad put it there.

  ad=true   the notice goes under the Play button, in the page's language
  ad=false  no notice, and a stale one is removed
  absent    unknown, so no notice: the build never invents a claim about a page

  python3 tools/gen/add_pre_roll_notice.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
NOTICE = {
    "en": "This game opens with a short ad before it starts",
    "ar": "اللعبة هتبدأ بعد إعلان قصير",
    "fr": "Ce jeu commence par une courte publicité",
}
SUB = re.compile(r'(<span class="play-sub">[^<]*</span>)')
MARK = re.compile(r'\n[ \t]*<span class="play-hint play-ad">[^<]*</span>')


def main():
    data = json.load(open(ROOT / "tools/gen/pre_roll.json", encoding="utf-8"))
    with_ad = set(data.get("ad") or ())
    added = removed = 0
    for lang, base in LANGS.items():
        for page in sorted((ROOT / base).glob("*/index.html")):
            slug = page.parent.name
            html = page.read_text(encoding="utf-8")
            has = bool(MARK.search(html))
            if slug in with_ad:
                if has:
                    continue
                m = SUB.search(html)
                if not m:
                    continue
                span = '%s\n        <span class="play-hint play-ad">%s</span>' % (m.group(1), NOTICE[lang])
                page.write_text(html[:m.start(1)] + span + html[m.end(1):], encoding="utf-8")
                added += 1
            elif has:
                page.write_text(MARK.sub("", html), encoding="utf-8")
                removed += 1
    print("add_pre_roll_notice: %d notice(s) added, %d removed (%d game(s) measured with an ad)"
          % (added, removed, len(with_ad)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

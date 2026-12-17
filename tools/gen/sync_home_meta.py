#!/usr/bin/env python3
"""Keep the Arabic front page's title and description saying what the page actually holds.

/ar/ was seen 1,046 times in 28 days and clicked 17 times: 1.6% against the site's 3.3%. The
page is fine; the result snippet is not. The English front page, whose title promises a concrete
thing, sits at 11%. So the Arabic title now carries the number of games and the description
carries the reasons to click, in the first characters a phone shows.

The number is read from catalogue.json every run, so it cannot go stale as games are added: the
title is a promise the site keeps, not a number someone typed once.

  python3 tools/gen/sync_home_meta.py           # write
  python3 tools/gen/sync_home_meta.py --check    # exit 1 if the page disagrees with the catalogue
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGE = ROOT / "ar" / "index.html"


def game_count():
    """The same number the listing and the hero show: the cards on games/index.html.

    Main, 17 Dec 2026: this read catalogue.json (663 rows, four of them with no live card)
    while the site showed 658, so the Arabic title promised a number the visitor could not
    reach. fix_game_counts.site_total() already defines the site total as the listing's own
    cards; the title reads the same source now."""
    html = (ROOT / "games" / "index.html").read_text(encoding="utf-8")
    return len(set(re.findall(r'href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"', html)))


def copy_for(n):
    title = "ألعاب أونلاين مجانية: %d لعبة تلعبها في المتصفح" % n
    desc = ("%d لعبة أونلاين مجانية بدون تحميل: ألغاز وسيارات وتصويب وألعاب لاعبين، "
            "تلعبها في المتصفح على الموبايل أو الكمبيوتر، بلا حساب وبلا تثبيت. عربي وإنجليزي وفرنسي." % n)
    return title, desc


def set_meta(html, title, desc):
    """Replace the six places the snippet is written, and nothing else."""
    html = re.sub(r"<title>[^<]*</title>", "<title>%s</title>" % title, html, count=1)
    html = re.sub(r'(<meta name="description" content=")[^"]*(")',
                  lambda m: m.group(1) + desc + m.group(2), html, count=1)
    html = re.sub(r'(<meta property="og:title" content=")[^"]*(")',
                  lambda m: m.group(1) + title + m.group(2), html, count=1)
    html = re.sub(r'(<meta property="og:description" content=")[^"]*(")',
                  lambda m: m.group(1) + desc + m.group(2), html, count=1)
    html = re.sub(r'(<meta name="twitter:title" content=")[^"]*(")',
                  lambda m: m.group(1) + title + m.group(2), html, count=1)
    html = re.sub(r'(<meta name="twitter:description" content=")[^"]*(")',
                  lambda m: m.group(1) + desc + m.group(2), html, count=1)
    return html


def main():
    check = "--check" in sys.argv
    n = game_count()
    title, desc = copy_for(n)
    html = PAGE.read_text(encoding="utf-8")
    new = set_meta(html, title, desc)
    if new == html:
        print("sync_home_meta: /ar/ already carries the %d-game snippet" % n)
        return 0
    if check:
        print("STALE: /ar/ title or description does not match the %d games the site lists" % n)
        return 1
    PAGE.write_text(new, encoding="utf-8")
    print("sync_home_meta: /ar/ title %d chars, description %d chars, %d games"
          % (len(title), len(desc), n))
    return 0


if __name__ == "__main__":
    sys.exit(main())

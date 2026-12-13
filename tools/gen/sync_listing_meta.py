#!/usr/bin/env python3
"""Keep the two listing pages' snippets, which no generator owns.

b2.py builds /ar/games/ and /fr/ from an old-shape page and keeps the <head> it reads from the
commit, so a snippet corrected in the built HTML is the only copy of that correction and the next
reshape takes it back. sync_home_meta.py already does this job for /ar/; this does it for the
games index and the French front page, and runs in the same place in the chain.

Why these two:
  /ar/games/  61 impressions, 0 clicks, average position 8.1 over 3-11 Dec 2026, and the title
              carried no site name while every other Arabic page ends with one.
  /fr/        31 impressions, 0 clicks, average position 7.8 over the same window, and the title
              carried neither the site name nor the phrase French searchers type ("jeux en ligne").

Neither string carries a number, so nothing here can go stale as games are added.

  python3 tools/gen/sync_listing_meta.py           # write
  python3 tools/gen/sync_listing_meta.py --check    # exit 1 if either page disagrees
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

PAGES = {
    "ar/games/index.html": (
        "كل الألعاب: العب أونلاين بدون تنزيل في المتصفح | Box Games",
        "كل ألعاب Box Games في صفحة واحدة: ألغاز وأرقام وترتيب ألوان وسيارات وتصويب "
        "وألعاب لاعبين. بدون تنزيل وبدون حساب، اختر لعبة والعبها فورًا في المتصفح.",
    ),
    "fr/index.html": (
        "Jeux en ligne gratuits, sans téléchargement | Box Games",
        "Des jeux en ligne gratuits à lancer dans le navigateur : puzzles, réflexion, adresse "
        "et jeux à deux. Sans téléchargement et sans compte.",
    ),
}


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
    stale, written = [], 0
    for rel, (title, desc) in PAGES.items():
        p = ROOT / rel
        if not p.exists():
            raise SystemExit("REFUSED: %s does not exist" % rel)
        html = p.read_text(encoding="utf-8")
        new = set_meta(html, title, desc)
        if new == html:
            print("ok      %s" % rel)
            continue
        stale.append(rel)
        if not check:
            p.write_text(new, encoding="utf-8")
            written += 1
            print("write   %s (title %d chars, description %d chars)" % (rel, len(title), len(desc)))
    if check and stale:
        print("STALE: %s" % ", ".join(stale))
        return 1
    print("sync_listing_meta: %d of %d pages updated" % (written, len(PAGES)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

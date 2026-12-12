#!/usr/bin/env python3
"""Remove the big tile icon drawn in the middle of a poster.

Every older game page carries, inside the poster button, a logo image on top of the
poster art:

    <img loading="eager" fetchpriority="high" class="poster-logo"
         src="/assets/icons/<slug>-240.v11.png" width="240" height="240" ...>

It is an element, not part of the picture, so removing it leaves the poster art exactly
as it is and takes one line out of the page. The CSS rule that positioned it is left in
place: it matches nothing once the element is gone, and rewriting styles is a bigger
change than this one needs to be.

Idempotent: a page with no poster-logo is left alone and counted as clean.

    python3 tools/gen/remove_poster_logo.py            # report only
    python3 tools/gen/remove_poster_logo.py --apply    # write
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAT = re.compile(r'\s*<img[^>]*class="poster-logo"[^>]*>')


def main(argv):
    apply_ = "--apply" in argv
    per_lang = {}
    changed = 0
    for lang, base in (("en", "game"), ("ar", "ar/game"), ("fr", "fr/game")):
        pages = sorted((ROOT / base).glob("*/index.html"))
        hits = 0
        for p in pages:
            s = p.read_text(encoding="utf-8")
            new, n = PAT.subn("", s)
            if not n:
                continue
            hits += 1
            if apply_:
                p.write_text(new, encoding="utf-8")
        per_lang[lang] = (len(pages), hits)
        changed += hits
    for lang, (total, hits) in per_lang.items():
        print("%-3s %4d game pages, %4d with a poster-logo%s" % (lang, total, hits, "" if not apply_ else " -> removed"))
    print("total pages %s: %d" % ("changed" if apply_ else "to change", changed))


if __name__ == "__main__":
    main(sys.argv[1:])

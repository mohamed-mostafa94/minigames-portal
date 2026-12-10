#!/usr/bin/env python3
"""A page that exists in one language must exist in all three.

A single missing language is invisible: the page is fine in the two you look at, the third 404s,
and nothing in the build notices. This fails the build instead.

Two kinds of exception, each with a reason visible in the output:

  by redirect  the page has no French text by decision, so /fr/<page> answers with a
               redirect to the English page instead of a French page of English headings.
               The redirect is checked against _redirects here, so deleting it fails the
               build rather than silently turning the excuse into a 404.
  by absence   the page has no localisation by decision and no redirect: towam-privacy.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
# No French text by decision, answered by a redirect to the English page. The hub and its
# child pages were written in two languages on purpose; a French hub would be French chrome
# over English article titles, which is a page that exists to fill a slot.
BY_REDIRECT = ("games-like",)
# No localisation by decision, and no redirect either: towam-privacy stays on its own.
BY_ABSENCE = ("towam-privacy",)
# Not pages of the site: the root index is the home (its localisations are the ar/ and fr/
# directories themselves), dist is build output, and play, play-ext and arena are the bundled
# games and the technical frames that host them.
NOT_A_PAGE = ("index.html", "ar/index.html", "fr/index.html",
              "dist/", "play/", "play-ext/", "arena/")


def rel_pages(lang):
    base = ROOT if not lang else ROOT / lang
    out = set()
    for pat in ("game/*/index.html", "category/*/index.html", "tag/*/index.html", "*/index.html"):
        for p in base.glob(pat):
            out.add(str(p.relative_to(base)))
    return out


def main():
    redirects = (ROOT / "_redirects").read_text(encoding="utf-8")
    en, ar, fr = rel_pages(""), rel_pages("ar"), rel_pages("fr")
    bad, by_redirect, by_absence = [], [], []
    for rel in sorted(en | ar | fr):
        if rel.startswith(BY_REDIRECT):
            tail = rel.replace("index.html", "")
            src, dst = "/fr/" + tail, "/" + tail
            # either the exact pair or the single trailing splat that covers bare and slash form
            if ("%s %s 301" % (src, dst)) not in redirects and \
                    ("%s %s 301" % (src.rstrip("/") + "*", dst)) not in redirects:
                bad.append((rel, "en,ar", "fr", "excused by redirect but _redirects has no %s %s" % (src, dst)))
            else:
                by_redirect.append(rel)
            continue
        if rel.startswith(BY_ABSENCE):
            by_absence.append(rel)
            continue
        if rel in NOT_A_PAGE or rel.startswith(tuple(x for x in NOT_A_PAGE if x.endswith("/"))):
            continue
        have = [name for name, s in (("en", en), ("ar", ar), ("fr", fr)) if rel in s]
        if len(have) != 3:
            missing = [name for name in ("en", "ar", "fr") if name not in have]
            bad.append((rel, ",".join(have), ",".join(missing)))
    print("check_language_parity: %d page paths, %d missing a language, %d excused by redirect, "
          "%d excused by absence" % (len(en | ar | fr), len(bad), len(by_redirect), len(by_absence)))
    for rel in by_redirect:
        print("  REDIRECTED /fr/%s -> /%s" % (rel.replace("index.html", ""), rel.replace("/index.html", "")))
    for rel in by_absence:
        print("  ABSENT fr/%s by decision" % rel)
    for rel, have, missing, *why in bad:
        print("  MISSING %s has [%s] needs [%s]%s" % (rel, have, missing, (" " + why[0]) if why else ""))
    if bad:
        raise SystemExit("check_language_parity: %d pages are not in all three languages" % len(bad))


if __name__ == "__main__":
    main()

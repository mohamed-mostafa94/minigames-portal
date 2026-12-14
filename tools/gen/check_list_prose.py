#!/usr/bin/env python3
"""A list page says each of its paragraphs once, and no heading stands over nothing.

Two defects shipped on 14 Dec 2026 and both are cheap to catch after the fact:

  * `category/action` (en and fr) and `tag/box-games` printed the page's intro heading and paragraph
    above the grid AND again as the first block of the body, so every sentence of the intro was on
    the page twice. Measured before the fix: category/action 29 sentences / 27 distinct, fr 27/25,
    tag/box-games 31/27.
  * a heading whose paragraph had been dropped as a duplicate stayed behind on its own, which is
    the empty heading the owner photographed.

The cause was in the generator (`apply_list_page_bodies.py`), and it is fixed there. This gate is
the belt: it reads the built pages and fails when a list page repeats a paragraph or leaves a
heading with nothing under it.

The three home pages are in the list and the check reads them, but they carry no
b2-catprose block at all: their intro is <h1 class="b2-ph1"> and the category chips, so
the check passes there with nothing to measure. That is recorded, not fixed - a rule
written for markup a page does not have grows until it breaks something (Main, 14 Dec
2026 19:40).

  check_list_prose.py            exit 1 on a repeated paragraph or an empty heading
  check_list_prose.py --list     print the offending pages and exit 0
"""
import pathlib, re, sys, html as H

ROOT = pathlib.Path(__file__).resolve().parents[2]
def listing_pages():
    """Every listing page: each category, each tag, and the all-games list, in three languages."""
    out = []
    for lang in ("", "ar/", "fr/"):
        for kind in ("category", "tag"):
            out += [str(p.parent.relative_to(ROOT)) for p in sorted((ROOT / (lang + kind)).glob("*/index.html"))]
        for kind in ("games", "computer-games"):
            p = ROOT / (lang + kind) / "index.html"
            if p.exists():
                out.append(str(p.parent.relative_to(ROOT)))
        # The three home pages carry an intro as well, and they are the most visited pages on the
        # site, so a sentence said twice there costs more than anywhere else (Main, 14 Dec 2026
        # 19:36). The English home is the repository root, so it is named ".".
        out.append(str((ROOT / lang).relative_to(ROOT)) if lang else ".")
    return out


def norm(t):
    t = H.unescape(re.sub(r"<[^>]+>", " ", t))
    return re.sub(r"\s+", " ", t).strip().lower()


def check(path):
    if not path.exists():
        return []
    s = path.read_text(encoding="utf-8")
    out = []
    paras = [norm(p) for p in re.findall(r'<p class="b2-catprose"[^>]*>(.*?)</p>', s, re.S)]
    seen = {}
    for i, p in enumerate(paras):
        if not p:
            continue
        if p in seen:
            out.append("paragraph repeated (blocks %d and %d): %s" % (seen[p] + 1, i + 1, p[:80]))
        else:
            seen[p] = i
    for m in re.finditer(r'<h2 class="sec">(.*?)</h2>\s*(?=<h2|</div></section>)', s, re.S):
        out.append("heading with no paragraph under it: %s" % norm(m.group(1))[:80])
    return out


EMPTY = re.compile(r'<h2 class="sec">(.*?)</h2>\s*(?=<h2 class="sec">|</div></section>)', re.S)


def main():
    listing = "--list" in sys.argv
    if "--fix" in sys.argv:
        raise SystemExit("check_list_prose: --fix was removed; a tool that can delete an article "
                         "by accident does not belong in a build")
    bad = 0
    pages = listing_pages()
    for rel in pages:
        p = ROOT / rel / "index.html"
        for problem in check(p):
            bad += 1
            print("  %s: %s" % (rel, problem))
    if bad:
        print("list prose: %d problem(s)" % bad)
        return 0 if listing else 1
    print("list prose: %d list pages, no repeated paragraph, no empty heading" % len(pages))
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Remove prose that was copied onto another game's page from a different game.

Why this exists: 90 pages per language shipped carrying the 2048 article, the
2048 "How to play" section and the 2048 FAQ verbatim - /game/avatar-maker/ told
the reader about a sliding tile puzzle and answered "Is 2048 free?". The copy
arrived with 22a264a1. A block that describes another game is worse than no
block: the reader and the crawler both read it as this page's content.

What it does: groups every game page by the exact bytes of its .article block
within one language, works out which slug the block actually describes from the
poster the block's own figure loads, keeps it on that page and cuts it from the
others. The cut runs from <div class="article"> to </main>, because the copied
span continues past the article into a "How to play" section and the FAQ
heading. The page keeps its own head, stage, info table, controls and "More in"
block; the footer's language links, which rode along inside the copied span,
are repointed at this page afterwards.

    python3 tools/gen/fix_copied_articles.py            # report, change nothing
    python3 tools/gen/fix_copied_articles.py --write    # apply
    python3 tools/gen/fix_copied_articles.py --only avatar-maker,2048-cube --write

Exit code 0 when the tree is clean or the run applied its edits, 1 when the
report found copied prose and nothing was written.
"""
import argparse
import hashlib
import pathlib
import re
import sys
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[2]
TREES = [("en", ROOT / "game"), ("ar", ROOT / "ar" / "game"), ("fr", ROOT / "fr" / "game")]


def balanced_block(html, start):
    if start < 0:
        return None
    depth = 0
    for m in re.finditer(r"<div\b|</div>", html[start:]):
        if m.group(0) == "</div>":
            depth -= 1
            if depth == 0:
                return start, start + m.end()
        else:
            depth += 1
    return None


def find_block(html, cls):
    i = html.find('<div class="%s">' % cls)
    if i < 0:
        return None
    span = balanced_block(html, i)
    return html[span[0]:span[1]] if span else None


def owner_of(group_slugs, article):
    """Which slug the copied block is actually about.

    Evidence, in order: the poster the block's own figure loads, then the first
    heading. With neither, we refuse to guess and the group is left alone.
    """
    for shot in re.findall(r"assets/shots/([A-Za-z0-9-]+?)-1", article):
        flat = shot.replace("-", "").lower()
        for s in group_slugs:
            if s.replace("-", "").lower() in flat:
                return s, "figure loads %s" % shot
    h2 = re.search(r"<h2[^>]*>(.*?)</h2>", article, re.S)
    if h2:
        text = re.sub(r"<[^>]+>", " ", h2.group(1)).lower()
        for s in group_slugs:
            if s.replace("-", " ") in text or s in text:
                return s, "first heading names it"
    return None, "no evidence"


def groups_of(pages, field):
    g = defaultdict(list)
    for slug, d in pages.items():
        if d[field]:
            g[hashlib.md5(d[field].encode()).hexdigest()].append(slug)
    return g


def remove_copied(html, owner, slug):
    """Cut the copied span: from the article's opening to the close of main."""
    start = html.find('<div class="article">')
    end = html.find("</main>", start)
    if start < 0 or end < 0:
        return html
    new = html[:start] + html[end:]
    for l in ("", "/ar", "/fr"):
        new = new.replace('href="%s/game/%s/"' % (l, owner), 'href="%s/game/%s/"' % (l, slug))
    return re.sub(r"\n{3,}", "\n\n", new)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--only", default="")
    args = ap.parse_args()
    only = {s.strip() for s in args.only.split(",") if s.strip()}

    plan = []
    unresolved = []
    for lang, tree in TREES:
        pages = {}
        for p in sorted(tree.glob("*/index.html")):
            html = p.read_text(encoding="utf-8")
            pages[p.parent.name] = {"path": p, "article": find_block(html, "article")}
        for digest, slugs in groups_of(pages, "article").items():
            if len(slugs) < 2:
                continue
            owner, why = owner_of(slugs, pages[slugs[0]]["article"])
            if not owner:
                unresolved.append((lang, slugs))
                continue
            for s in slugs:
                if s != owner:
                    plan.append((lang, s, owner, len(pages[s]["article"]), why))

    for lang, slugs in unresolved:
        print("  %s: %d identical article blocks, no owner found - left alone: %s"
              % (lang, len(slugs), ", ".join(sorted(slugs)[:6])))

    if not plan:
        print("nothing to change: no two pages in a language share an article block")
        return 0

    plan.sort()
    applied = 0
    for lang, slug, owner, size, why in plan:
        if only and slug not in only:
            continue
        path = dict(TREES)[lang] / slug / "index.html"
        html = path.read_text(encoding="utf-8")
        new = remove_copied(html, owner, slug)
        if new == html:
            print("  %s %-30s SKIPPED: copied span not found" % (lang, slug))
            continue
        print("  %s %-30s cut %5d bytes of %s's prose (%s)"
              % (lang, slug, len(html) - len(new), owner, why))
        if args.write:
            path.write_text(new, encoding="utf-8")
        applied += 1

    print("\n%d page(s) %s; %d in the plan"
          % (applied, "changed" if args.write else "would change", len(plan)))
    return 0 if args.write else 1


if __name__ == "__main__":
    sys.exit(main())

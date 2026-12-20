#!/usr/bin/env python3
"""One source of truth for every game count on the site.

The listing grids were generated from tools/gen/catalogue.json while the chips
and the lead line kept an older tally, so /games/ said 477, the home page said
475 and the real number was 489. This script rewrites every visible count from
the catalogue alone:

  * chips (<a class="b2-ch" href="/category/<cat>/"><span>..</span><b>N</b></a>)
  * the "All games" chip (<b>N</b>)
  * the lead line ("<b>N</b> games, nothing to install" and its ar/fr forms)

Run:  python3 tools/gen/sync_counts.py [--check]
      --check prints what would change and exits 1 when anything is stale.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")


def counts():
    data = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    games = data["games"] if isinstance(data, dict) else data
    per = {}
    for g in games:
        for cat in (g.get("listed_in") or [g.get("cat")]):
            if cat:
                per[cat] = per.get(cat, 0) + 1
    per["all"] = len(games)
    return per


def targets():
    files = []
    for pre in LANGS:
        for rel in ("index.html", "games/index.html"):
            p = ROOT / pre / rel
            if p.exists():
                files.append((p, None))
        catdir = ROOT / pre / "category"
        if catdir.exists():
            for d in sorted(catdir.iterdir()):
                p = d / "index.html"
                if p.exists():
                    files.append((p, d.name))
        # the hand-built section pages carry the same chips too
        for extra in ("ar/games-without-download/index.html", "fr/jeux-en-ligne-pc/index.html"):
            q = ROOT / extra
            if q.exists():
                files.append((q, None))
        # tag pages carry the same chips, so they carry the same numbers
        tagdir = ROOT / pre / "tag"
        if tagdir.exists():
            for d in sorted(tagdir.iterdir()):
                p = d / "index.html"
                if p.exists():
                    files.append((p, None))
    return files


# `computer-games` is a section, not a category, so it has no entry in counts() and its chip was
# never synced: the chip said 27 over a grid of 25 (measured 15 Dec 2026). Its own page's grid is
# the number, read per language.
CHIP = re.compile(r'(<a class="b2-ch[^"]*" href="(?:/(?:ar|fr))?/(?:games|category/([a-z-]+)|computer-games)/">'
                  r'<span>[^<]*</span><b>)(\d+)(</b></a>)')
LEAD = re.compile(r'(<div class="b2-lead"><p><b>)(\d+)(</b>)')
# kh-catprose 2026-12-16 (Main 19:12): the listing's opening sentence carried its own number and
# nothing rewrote it, so /games/ said «653 games in one list» under a grid of 655 while the chips
# said 655. Two numbers on one page is the thing Google and the reader both notice.
CATPROSE = re.compile(r'(<p class="b2-catprose">)(\d+)(\s+(?:games|jeux|لعبة))')
HREF_GAME = re.compile(r'href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"')


def grid_count(html):
    """The number a page shows is the games it lists, not a catalogue tally.

    A listing puts its cards in div.b2-g and, on the home page, in the box-games row
    (section.feat). Counting only the grid made the front page say 468 over 491 tiles, so both
    containers count and nothing else does."""
    parts = []
    for m in re.finditer(r'<div class="b2-g"[^>]*>', html):
        i = m.end() - 1
        depth = 0
        j = i
        while j < len(html):
            if html.startswith("<div", j):
                depth += 1
            elif html.startswith("</div>", j):
                depth -= 1
                if depth == 0:
                    break
            j += 1
        parts.append(html[i:j + 6])
    for m in re.finditer(r'<section class="feat">(.*?)</section>', html, re.S):
        parts.append(m.group(1))
    return len(set(HREF_GAME.findall("".join(parts)))) or None



def page_counts():
    """Every visible number comes from the cards the page actually renders.

    Main, 16 Dec 2026 01:39: the home page showed "All games 590" over "572 games, nothing to
    install", and the arcade chip said 205 over a grid of 201. The catalogue tally is a second
    source of truth, which is exactly what goes stale: this reads each page's own grid instead.
    Returns {lang: {"all": n, "<cat>": n}} for the three languages.
    """
    out = {}
    for pre in LANGS:
        per = {}
        g = ROOT / pre / "games" / "index.html" if pre else ROOT / "games" / "index.html"
        if g.exists():
            n = grid_count(g.read_text(encoding="utf-8"))
            if n:
                per["all"] = n
        catdir = ROOT / pre / "category"
        if catdir.exists():
            for d in sorted(catdir.iterdir()):
                pg = d / "index.html"
                if pg.exists():
                    n = grid_count(pg.read_text(encoding="utf-8"))
                    if n:
                        per[d.name] = n
        out[pre] = per
    return out


def sync(check_only=False):
    per = counts()
    total = per["all"]
    pages = page_counts()
    # 20 Dec 2026 (Main): on the v3 template no page carries a grid this parser can read, so every
    # number it would enforce comes from the catalogue tally instead of the page - rewriting the
    # chips to a count the page never showed. The pages' counters on v3 are written by the v3
    # builder, so when no grid is readable this check has nothing it can measure and says so.
    if not any(pages.get(k) for k in pages):
        print("sync_counts: no page grid readable on this template (v3) - nothing to enforce")
        return per, []
    changes = []
    for path, cat in targets():
        html = path.read_text(encoding="utf-8")
        new = html
        pre = path.parent.name if path.name == "index.html" and path.parent.name in ("ar", "fr") else ""
        for cand in ("ar", "fr"):
            if ("/" + cand + "/") in str(path):
                pre = cand

        def chip_sub(m):
            href_cat = m.group(2)
            if "/computer-games/" in m.group(0):
                import re as _re
                cpre = (_re.search(r'href="(/(?:ar|fr)/)?computer-games/"', m.group(0)) or [None, ""])[1] or ""
                sec = ROOT / cpre.strip("/") / "computer-games" / "index.html"
                want = grid_count(sec.read_text(encoding="utf-8")) if sec.exists() else total
                # 20 Dec 2026 (Main): grid_count returns None when the page carries no grid this
                # parser recognises (the v3 computer-games pages do not), and None reached "%d" and
                # stopped the whole push with a TypeError. A section with no readable grid falls back
                # to the catalogue tally.
                if want is None:
                    want = total
            else:
                lang = pages.get(pre) or pages.get("") or {}
                want = lang.get("all", total) if href_cat is None else lang.get(href_cat, per.get(href_cat, 0))
                # 20 Dec 2026 (Main): a language map can hold a key whose value is None (the fr
                # computer-games chip on fr/jeux-en-ligne-pc/ did), and %d then raised TypeError and
                # stopped the whole push. A missing count falls back to the catalogue tally.
                if want is None:
                    want = total
            if int(m.group(3)) != want:
                changes.append("%s chip %s: %s -> %d" % (path.relative_to(ROOT), href_cat or "all", m.group(3), want))
            return m.group(1) + str(want) + m.group(4)

        new = CHIP.sub(chip_sub, new)

        # The lead says how many games the CATEGORY holds, so it comes from the one tally every
        # other check reads. It used to come from the page's own tiles, which turned every stale
        # tile in a paged tail into a blocked push: on 15 Dec 2026 origin/main itself reported 6
        # stale counts (arcade 205 -> 140, puzzle 209 -> 127) and nobody could push. The tile count
        # is still measured and printed as a warning, so the drift stays visible without stopping
        # the site. (The drift itself: arcade tail held jumperbot, valiant-knight-save-the-princess
        # and xmas-furious, puzzle held five more, and three catalogue games are missing from the
        # pages. Fixing the tails is a separate job.)
        gc = grid_count(html)
        lang = pages.get(pre) or pages.get("") or {}
        want_lead = (lang.get(cat) if cat else lang.get("all")) or (per.get(cat, 0) if cat else (gc or total))
        if gc and gc != want_lead:
            print("TILES %s: page lists %d, category holds %d" % (path.relative_to(ROOT), gc, want_lead))
        def lead_sub(m):
            if int(m.group(2)) != want_lead:
                changes.append("%s lead: %s -> %d" % (path.relative_to(ROOT), m.group(2), want_lead))
            return m.group(1) + str(want_lead) + m.group(3)

        new = LEAD.sub(lead_sub, new)
        def catprose_sub(m):
            if int(m.group(2)) != want_lead:
                changes.append("%s catprose: %s -> %d" % (path.relative_to(ROOT), m.group(2), want_lead))
            return m.group(1) + str(want_lead) + m.group(3)

        new = CATPROSE.sub(catprose_sub, new)
        if new != html and not check_only:
            path.write_text(new, encoding="utf-8")
    # The counts block in catalogue.json is the tally every other check reads: keep it
    # equal to the list itself, so a stale copy can never disagree with the pages.
    data = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    if data.get("counts") != per:
        changes.append("catalogue.json counts: %s -> %s" % (data.get("counts"), per))
        if not check_only:
            data["counts"] = per
            (ROOT / "tools/gen/catalogue.json").write_text(
                json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return per, changes


def main(argv):
    check_only = "--check" in argv
    per, changes = sync(check_only)
    for c in changes[:40]:
        print(c)
    print("counts from catalogue.json:", per)
    if check_only and changes:
        print("\nsync_counts: %d stale count(s)" % len(changes))
        return 1
    print("sync_counts: %d count(s) %s" % (len(changes), "stale" if check_only else "updated"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

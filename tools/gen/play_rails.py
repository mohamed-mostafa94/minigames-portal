#!/usr/bin/env python3
"""Put the player between two icon rails, with the same icons on a strip under it.

Mohamed's reference page (15 Dec 2026): the game sits big in the middle, other games
run down a rail on each side, and the same square icons continue on a strip under the
player. The rails are what keeps the frame large without pushing the other games into a
second grid below the fold. On a phone the two rails do not fit, so they are hidden by
CSS and the one strip carries the same icons.

This is a pass over pages that are already built, not a second generator: the pages come
from b2.py, build_gm.py and build_playgama.py, and all three already put the stage inside
<div class="b2-gcard"> with the related games in <div class="b2-nx">. The pass reads those
links for the pool, so the rails never invent a game the page did not already name.

  python3 tools/gen/play_rails.py --slug 2048        # one slug, three languages
  python3 tools/gen/play_rails.py --changed          # every page git reports as changed
  python3 tools/gen/play_rails.py --all              # every game page in the tree
  python3 tools/gen/play_rails.py --all --dry        # say what it would do, write nothing
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons" / "v2"
PAGE = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
LANG_PREFIX = {"en": "/", "ar": "/ar/", "fr": "/fr/"}
RAIL_LABEL = {"en": "More games", "ar": "\u0623\u0644\u0639\u0627\u0628 \u0623\u062e\u0631\u0649", "fr": "Plus de jeux"}
LEFT_N, RIGHT_N, STRIP_N = 9, 9, 12

# A slug that must not appear in a rail. Empty on purpose: Mohamed decided on 15 Dec 2026 that
# roll-rush-ice-cream-tycoon stays in the rails with its own art, and that no game is removed on
# the strength of a character in its art. The hook stays so the next hold has somewhere to go.
EXCLUDE = set()

# Slugs whose icon file was replaced on 15 Dec 2026. Only these three are switched to the
# versioned name: other -v2 files in the folder belong to an older icon generation and are
# not this pass's business.
ICON_V2 = {"curve-free-kick", "neo-traffic-rider-championship", "stronghold-saladin-online",
           "roll-rush-ice-cream-tycoon"}

CSS = (
    # 17 Dec 2026 (Main, from Mohamed): Playgama's shape - the game takes the whole left column and
    # there is one rail on the right, 320px, holding the ad under the cards and scrolling inside
    # itself. The left rail is no longer built, so there is no third column to reserve.
    ".b2-play{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:14px;"
    "align-items:start;max-width:1600px;margin:10px auto 0;padding:0 12px}"
    ".b2-play .b2-gcard{margin:0;width:100%}"
    ".b2-rail{display:flex;flex-direction:column;gap:8px;max-height:calc(100dvh - 150px);"
    "overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;-ms-overflow-style:none;padding:0}"
    ".b2-rail::-webkit-scrollbar{display:none}"
    ".b2-ic{display:block;width:80px;height:80px;flex:0 0 auto;border-radius:15px;overflow:hidden;"
    "background:var(--card);border:1px solid var(--line);box-shadow:0 2px 10px rgba(0,0,0,.18)}"
    ".b2-ic img{display:block;width:100%;height:100%;object-fit:cover;border:0}"
    # the strip is centred and carries the frame's own width; fit_strip.js pins it to the
    # frame in pixels, and until that runs it is a centred row of the same icons
    ".b2-strip{display:flex;gap:10px;justify-content:space-between;width:fit-content;max-width:100%;"
    "margin:12px auto 0;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;"
    "scrollbar-width:none;padding:0}"
    ".b2-strip::-webkit-scrollbar{display:none}"
    ".b2-strip .b2-ic{flex:0 0 auto;scroll-snap-align:start}"
    "@media (max-width:1099px){.b2-play{grid-template-columns:minmax(0,1fr);padding:0 10px}"
    ".b2-rail{display:none}.b2-play .b2-gcard{width:100%}"
    ".b2-play>.b2-rail-r{display:contents}.b2-play>.b2-rail-r .b2-ic{display:none}"
    ".b2-strip{gap:9px}.b2-strip .b2-ic{width:84px;height:84px}}"
)

# One job: give the strip the player's own width, in pixels, so it starts and ends with the
# frame instead of running the width of the page. Re-runs on resize; does nothing without a frame.
FIT_JS = ("<script>(function(){function fit(){var f=document.querySelector('.b2-play .stage-frame'),"
          "s=document.querySelector('.b2-strip');if(!f||!s)return;"
          "var w=Math.round(f.getBoundingClientRect().width),"
          "cap=document.documentElement.clientWidth-20;if(w<=0)return;if(w>cap)w=cap;"
          "var p=f.closest('.b2-play'),h=Math.round(f.getBoundingClientRect().height);"
"if(p&&h>0)p.style.setProperty('--stage-h',h+'px');"
"if(Math.abs(s.getBoundingClientRect().width-w)>1){s.style.width=w+'px';}}"
          "fit();window.addEventListener('resize',fit);window.addEventListener('load',fit);})();</script>")


# The block this pass wrote before 17 Dec 2026, recognisable by its three-column grid. A page that
# carries it would keep the old shape forever: the pass only injected CSS when the page had none.
STALE_CSS = re.compile(
    r'<style>(?:(?!</style>).)*?grid-template-columns:80px auto 80px(?:(?!</style>).)*?</style>',
    re.S)


def _cat():
    p = ROOT / "tools" / "gen" / "catalogue.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    return d.get("games", [])


def _end_of_div(s, start):
    """Index just past the </div> that closes the <div> opened at `start`."""
    i, depth = start, 0
    n = len(s)
    while i < n:
        j = s.find("<", i)
        if j < 0:
            break
        if s.startswith("<!--", j):
            k = s.find("-->", j)
            i = n if k < 0 else k + 3
            continue
        if s.startswith("<script", j) or s.startswith("<style", j):
            tag = "script" if s.startswith("<script", j) else "style"
            k = s.find("</%s>" % tag, j)
            i = n if k < 0 else k + len(tag) + 3
            continue
        if s.startswith("</div", j):
            depth -= 1
            k = s.find(">", j)
            i = n if k < 0 else k + 1
            if depth == 0:
                return i
            continue
        if s.startswith("<div", j):
            depth += 1
        k = s.find(">", j)
        i = n if k < 0 else k + 1
    return -1


def _related(s):
    """The slugs the page already links as related, in page order."""
    block = re.search(r'<div class="b2-nx">(.*?)</div>\s*(?:<div class="article"|<footer)', s, re.S)
    if not block:
        return []
    return re.findall(r'href="(?:/|/ar/|/fr/)?game/([a-z0-9-]+)/"', block.group(1))


def _pool(lang, slug, page_slugs, games):
    """Same shelf first, then the rest of the catalogue, then anything the page linked."""
    by_slug = {g["slug"]: g for g in games}
    mine = by_slug.get(slug)
    cat = mine.get("cat") if mine else None
    out, seen = [], {slug}

    def add(sl):
        if sl in EXCLUDE:
            return
        # Main, 16 Dec 2026: a game whose icon was regenerated carries a version in its name
        # (slug-120.v12.webp), so the plain-name test skipped every one of them. The rail then
        # filled with whatever else had an unversioned icon - puzzle games beside a shooting
        # game - instead of the game's own shelf.
        if sl in seen:
            return
        if not ((ICONS / ("%s-120.webp" % sl)).is_file()
                or (ICONS / ("%s-120.v2.webp" % sl)).is_file()
                or any(ICONS.glob("%s-120.v*.webp" % sl))):
            return
        seen.add(sl)
        out.append(sl)

    for g in games:
        if g.get("cat") == cat:
            add(g["slug"])
    for sl in page_slugs:
        add(sl)
    for g in games:
        add(g["slug"])
    return out


def _name(lang, slug, games):
    for g in games:
        if g["slug"] == slug:
            nm = (g.get("name") or {}).get(lang) or (g.get("name") or {}).get("en")
            if nm:
                return nm
    return slug.replace("-", " ").title()


def _icon_file(slug):
    """The icon URL to use. A file whose bytes changed needs a new name: the asset cache is
    immutable for a year, so the same path keeps serving the old picture to a returning
    visitor even after a deploy (measured 15 Dec 2026 on neo-traffic-rider-championship)."""
    if slug in ICON_V2 and (ICONS / ("%s-120.v2.webp" % slug)).is_file():
        return "/assets/icons/v2/%s-120.v2.webp" % slug
    return "/assets/icons/v2/%s-120.webp" % slug


def _icon(lang, slug, name, i, eager=True):
    # a rail icon that is still lazy when the page settles reads as a broken tile, so the
    # rails load eagerly; only the strip under the player, which starts below the fold, waits
    return ('<a class="b2-ic" href="%sgame/%s/" title="%s">'
            '<img src="%s" alt="%s" width="120" height="120" '
            'loading="%s" decoding="async"></a>'
            % (LANG_PREFIX[lang], slug, name, _icon_file(slug), name, "eager" if eager else "lazy"))


def wrap(s, lang, slug, games):
    if STALE_CSS.search(s):
        # the stale block goes and the current CSS takes its place in the same pass
        s = STALE_CSS.sub("", s, count=1)
        if "</head>" in s:
            s = s.replace("</head>", "<style>%s</style></head>" % CSS, 1)
    if 'class="b2-play"' in s:
        # Main, 16 Dec 2026: a page built on the shell already carries the donor's rails, so the
        # step reported "already" and the pool was never rebuilt - a shooting game showed puzzle
        # tiles on its left rail. Rebuild the three rails from this page's own pool instead.
        pool = _pool(lang, slug, _related(s), games)
        if len(pool) < LEFT_N + RIGHT_N + STRIP_N:
            return s, "pool %d too small" % len(pool)
        label = RAIL_LABEL[lang]
        right = "".join(_icon(lang, sl, _name(lang, sl, games), i)
                        for i, sl in enumerate(pool[:RIGHT_N]))
        strip = "".join(_icon(lang, sl, _name(lang, sl, games), i, eager=False)
                        for i, sl in enumerate(pool[RIGHT_N:RIGHT_N + STRIP_N]))
        # 17 Dec 2026 (Main, from Mohamed): the left rail is removed from the markup, not emptied - an
        # empty 320px column is a hole in the middle of the page. The ad column was a fourth grid
        # child; it moves to the bottom of the right rail, under the cards, so the rail is the ad
        # column and nothing sits between the game and the next game.
        s2 = re.sub(r'<aside class="b2-rail b2-rail-l"[^>]*>.*?</aside>', "", s, count=1, flags=re.S)
        adcol = ""
        m = re.search(r'<div class="pg-adcol"[^>]*>', s2)
        if m:
            e = _end_of_div(s2, m.start())
            if e > 0:
                adcol = s2[m.start():e]
                s2 = s2[:m.start()] + s2[e:]
        s2 = re.sub(r'(<aside class="b2-rail b2-rail-r"[^>]*>)(.*?)(</aside>)',
                    lambda m: m.group(1) + right + adcol + m.group(3), s2, count=1, flags=re.S)
        s2 = re.sub(r'(<div class="b2-strip"[^>]*>)(.*?)(</div>)',
                    lambda m: m.group(1) + strip + m.group(3), s2, count=1, flags=re.S)
        return s2, "rails rebuilt" if s2 != s else "already"
    m = re.search(r'<div class="b2-gcard', s)
    if not m:
        return s, "no gcard"
    start = m.start()
    end = _end_of_div(s, start)
    if end < 0:
        return s, "unclosed gcard"
    card = s[start:end]
    pool = _pool(lang, slug, _related(s), games)
    if len(pool) < LEFT_N + RIGHT_N + STRIP_N:
        return s, "pool %d too small" % len(pool)
    label = RAIL_LABEL[lang]
    right = "".join(_icon(lang, sl, _name(lang, sl, games), i)
                    for i, sl in enumerate(pool[:RIGHT_N]))
    strip = "".join(_icon(lang, sl, _name(lang, sl, games), i, eager=False)
                    for i, sl in enumerate(pool[RIGHT_N:RIGHT_N + STRIP_N]))
    # the ad column, when the page already carries one, ends up under the cards inside the rail
    adcol = ""
    m = re.search(r'<div class="pg-adcol"[^>]*>', card)
    if m:
        e = _end_of_div(card, m.start())
        if e > 0:
            adcol = card[m.start():e]
            card = card[:m.start()] + card[e:]
    play = ('<div class="b2-play">'
            '%s'
            '<aside class="b2-rail b2-rail-r" aria-label="%s">%s%s</aside>'
            '</div><div class="b2-strip" aria-label="%s">%s</div>'
            % (card, label, right, adcol, label, strip))
    out = s[:start] + play + s[end:]
    if "<style>" in out and "b2-play{" not in out:
        out = out.replace("</head>", "<style>%s</style></head>" % CSS, 1)
    if "fit_strip" not in out and "</body>" in out:
        out = out.replace("</body>", "<!--fit_strip-->" + FIT_JS + "\n</body>", 1)
    return out, "wrapped"


def _paths(what, slug=None):
    if slug:
        for lang in ("en", "ar", "fr"):
            yield lang, slug, ROOT / (PAGE[lang] % slug)
        return
    for lang, pre in (("en", "game"), ("ar", "ar/game"), ("fr", "fr/game")):
        for p in sorted((ROOT / pre).glob("*/index.html")):
            yield lang, p.parent.name, p


def main():
    argv = sys.argv[1:]
    dry = "--dry" in argv
    games = _cat()
    if "--slug" in argv:
        targets = list(_paths("slug", argv[argv.index("--slug") + 1]))
    elif "--all" in argv:
        targets = list(_paths("all"))
    elif "--changed" in argv:
        import subprocess
        r = subprocess.run(["git", "diff", "--name-only", "origin/main...HEAD"], cwd=ROOT,
                           capture_output=True, text=True)
        files = [f for f in r.stdout.split() if re.match(r'^(ar/|fr/)?game/[^/]+/index\.html$', f)]
        targets = []
        for f in files:
            lang = "en" if f.startswith("game/") else f.split("/")[0]
            targets.append((lang, f.split("/")[-2], ROOT / f))
    else:
        print(__doc__)
        return 1
    counts = {}
    for lang, slug, path in targets:
        if not path.is_file():
            continue
        s = path.read_text(encoding="utf-8")
        out, why = wrap(s, lang, slug, games)
        counts[why] = counts.get(why, 0) + 1
        # a page whose stale <style> was replaced is a change even when the rails were already right
        if (why in ("wrapped", "rails rebuilt") or out != s) and not dry:
            path.write_text(out, encoding="utf-8")
        if why not in ("wrapped", "already"):
            print("%s %s: %s" % (lang, slug, why))
    print("play_rails:", ", ".join("%s %d" % (k, v) for k, v in sorted(counts.items())), "(dry)" if dry else "")
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""RETIRED. Not run by anything. Kept for reference only.

This builder regenerated every page from a content commit named in SRC. That commit
(1d6ea839) was never pushed and exists in no repository, so the site could not be rebuilt
from the repository at all, and a rebuild replaced the tree with a four-day-old page shape.
The pipeline is tools/gen/rebuild.py, which reads the pages in the tree through
unify_all.py. Do not put this back in a build step.

Build the B2 template (home + game page) into the site, in three languages.

Source of truth for the pages being rewritten is the content commit named in SRC,
never the working tree, so a rerun produces the same output instead of stacking
a second transform on top of the first.

Every count on the page comes from tools/gen/catalogue.json, which is generated
from the pages themselves (see catalogue_build.py). Nothing is typed as a number.
"""
import json, os, re, subprocess, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

_ICONV = {}
def icon_ver(slug):
    """The newest tile version on disk for a slug, as 'v4'.

    The paged grid and the search cards build their icon URLs in the browser, so the version
    cannot be baked into a full path there. It has to be carried in the row data instead:
    fix_tile_versions rewrites complete references and cannot see a concatenated one.
    """
    if slug not in _ICONV:
        best = None
        for f in (ROOT / "assets" / "icons").glob("%s-240.v*.webp" % slug):
            m = re.search(r"\.v(\d+)\.webp$", f.name)
            if m and (best is None or int(m.group(1)) > best):
                best = int(m.group(1))
        _ICONV[slug] = "v%d" % best if best else "v2"
    return _ICONV[slug]
# The commit the template reads its old-shape pages from. It has to be a commit that exists
# in this repository. The value here was 1d6ea839, a hash that was written once and never
# pushed: nothing in the repository or on the remote has it, so every page lookup became a
# failed network fetch (measured 11 December 2026: b2 did not finish in 110 seconds, and the
# site could not be rebuilt from the repository at all).
#
# The default is the last content commit whose pages are still in the old shape, which this
# repository does hold. Override it with B2_SRC to build from a different content commit.
SRC = os.environ.get("B2_SRC") or "986afcf33859145b791b00187f2ed09deb346ec5"
CAT = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
_gp = ROOT / "tools" / "gen" / "game_patch.css"
GAME_PATCH = _gp.read_text(encoding="utf-8") if _gp.exists() else ""


def _kb_slugs():
    """Games the allowance file marks as computer-only, so a phone never leads with them."""
    f = ROOT / "tools" / "gen" / "control-allowance.tsv"
    out = set()
    for line in f.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("\t")
        if len(parts) > 2 and parts[2].strip() == "desktop":
            out.add(parts[0])
    return out


KB = _kb_slugs()

# The computer games section: keyboard and mouse games keep their own shelf, because a phone
# cannot drive them. It has its own page in three languages and a chip in the nav on every page.
PC_SLUG = "computer-games"
PC_LABEL = {"en": "Computer games", "ar": "ألعاب كمبيوتر", "fr": "Jeux sur ordinateur"}
# The PC list is a tag over the same catalogue, not a shelf of its own, so its chip says so
# and carries no number: a chip row of section counts must never read as an addition.
PC_TAG_LABEL = {"en": "Computer games", "ar": "\u0623\u0644\u0639\u0627\u0628 \u0643\u0645\u0628\u064a\u0648\u062a\u0631", "fr": "Jeux PC"}


def pc_href(lang):
    return "/%s%s/" % ("" if lang == "en" else lang + "/", PC_SLUG)


PC_GAMES = tuple(g["slug"] for g in CAT["games"]
                 if g["slug"] in KB and (ROOT / "game" / g["slug"] / "index.html").exists())
GAMES = CAT["games"]
# One game's own page filed itself under "Fun", a category page that was taken down by
# instruction. The owner's agent put it in Arcade on 7 Dec; the page's own claim is
# corrected with it, so the chip, the listing, the back link and the page agree.
CATEGORY_FIX = {"fruit-merge-reloaded": "arcade"}
for _g in GAMES:
    if _g["slug"] in CATEGORY_FIX:
        _g["cat"] = CATEGORY_FIX[_g["slug"]]
COUNTS = CAT["counts"]
BY = {g["slug"]: g for g in GAMES}
# two-player came back on 9 December 2026, when the eight supply-line games landed and the
# section cleared the owner's eight-game floor. Its shelf is built from the two-player flag
# (a game keeps its own category and still appears here when it genuinely plays two on one
# device), so both sources below count the same set.
CATS = ("action", "arcade", "puzzle", "sports", "racing", "shooting", "strategy", "two-player")
COUNTS = dict(COUNTS)
for _c in CATS:
    COUNTS[_c] = sum(1 for g in GAMES if g["cat"] == _c)
# A related-games row labels the game it shows, never the page it sits on.
CAT_OF = {g["slug"]: g["cat"] for g in GAMES}
# two-player is a section built from the flag, not a primary category: a game keeps
# its own category and still appears here when it genuinely plays two on one device.
COUNTS["two-player"] = sum(1 for g in GAMES if g.get("tp") or g["cat"] == "two-player")
# A section only reaches the nav and the home page once it holds eight games.
SHOWN = [c for c in CATS if COUNTS.get(c, 0) >= 8]
# "all" is the number of tiles the grid actually carries: derived, never read from the file,
# which drifted by one every time a game was appended by hand.
# A game only reaches a visitor through a shelf that is actually built. A game whose category is
# not published (two-player while the section is down) has a page but no way in, so it must not be
# counted: the number on the chip has to equal the games a visitor can reach.
COUNTS["all"] = sum(1 for g in GAMES if g["cat"] in CATS)

LABEL = {"puzzle": {"en": "Puzzle & brain", "ar": "ألغاز وذكاء", "fr": "Réflexion"},
         "arcade": {"en": "Arcade", "ar": "أركيد", "fr": "Arcade"},
         "action": {"en": "Action", "ar": "أكشن", "fr": "Action"},
         "sports": {"en": "Sports", "ar": "رياضة", "fr": "Sport"},
         "racing": {"en": "Racing", "ar": "سباقات", "fr": "Course"},
         "shooting": {"en": "Shooting", "ar": "تصويب", "fr": "Tir"},
         "strategy": {"en": "Strategy", "ar": "استراتيجية", "fr": "Stratégie"},
         "two-player": {"en": "Two player", "ar": "لاعبان", "fr": "Deux joueurs"},
         "fun": {"en": "Fun", "ar": "مرح", "fr": "Détente"}}

T = {
 "en": dict(brand="Box Games", all="All games", search="Search games", home="Home",
            install="nothing to install", games="games", sort="All games",
            next="Next up", moreof="More in", full="Fullscreen"),
 "ar": dict(brand="بوكس جيمز", all="كل الألعاب", search="ابحث عن لعبة", home="الرئيسية",
            install="بدون تثبيت", games="لعبة", sort="كل الألعاب",
            next="التالي", moreof="المزيد في", full="ملء الشاشة"),
 "fr": dict(brand="Box Games", all="Tous les jeux", search="Rechercher un jeu", home="Accueil",
            install="rien à installer", games="jeux", sort="Tous les jeux",
            next="À suivre", moreof="Plus de", full="Plein écran"),
}


# The front block of the home page: the games the owner picked, ranked by the source's
# own popularity signal (scoreRanking from api.gamepix.com), highest first. It leads the
# page; the rest of the catalogue follows in the category interleave below. A front-group
# game with no page yet is simply not in GAMES, so the block fills up as pages ship.
FRONT_DATA = json.loads((ROOT / "tools/gen/front-group.json").read_text(encoding="utf-8"))
FRONT = FRONT_DATA["games"]
# Games whose tile has no real art render at the end of the front block; the list
# says why, and it changes display position only, never the scoreRanking order.
DISPLAY_LAST = FRONT_DATA.get("displayLast", [])


def order():
    """Front group by scoreRanking, then categories interleaved so no genre blocks up."""
    front = [g for g in GAMES if g["slug"] in FRONT]
    front.sort(key=lambda g: (-(FRONT[g["slug"]] if FRONT[g["slug"]] is not None else -1.0),
                              g["slug"]))
    if DISPLAY_LAST:
        front = ([g for g in front if g["slug"] not in DISPLAY_LAST] +
                 [g for g in front if g["slug"] in DISPLAY_LAST])
    buckets = {}
    for g in GAMES:
        if g["slug"] in FRONT:
            continue
        buckets.setdefault(g["cat"], []).append(g)
    keys = list(CATS)
    out = []
    while any(buckets.get(k) for k in keys):
        for k in keys:
            if buckets.get(k):
                out.append(buckets[k].pop(0))
    return front + out


# The eight games the owner publishes himself, in the owner's order. They lead every list built
# from ORDER: the feed knows nothing about them and would file them wherever it likes, and the
# other lanes keep re-applying this by hand to the rendered pages after each build. Stated once
# here, a rebuild puts them back where they belong instead of undoing the last hand edit.
OWN_LEAD = ["2048", "snake", "alnaji", "arrowmiz", "block-puzzle-2026", "snake-2026",
            "box-games-sudoku", "box-games-jawahir"]
ORDER = order()
_lead = [g for _slug in OWN_LEAD for g in ORDER if g["slug"] == _slug]
ORDER = _lead + [g for g in ORDER if g["slug"] not in OWN_LEAD]

CSS = """
*{box-sizing:border-box}
/* Two themes, one set of names. Every colour on the site comes from these variables, so a
   theme is a second block of values and nothing else. Light is the base; dark follows the
   system unless the visitor has chosen, and the choice is an attribute on <html> written
   before the first paint, so there is no flash and no second stylesheet. */
:root{--bg1:#F4F5F7;--bg2:#FFFFFF;--bg:#F4F5F7;--card:#FFFFFF;--sf:#FFFFFF;--line:#DDE1E8;
 --txt:#15181D;--dim:#5A6270;--mut:#5A6270;--acc:#4C7A00;--onacc:#FFFFFF;--teal:#0F766E;
 --glass:rgba(17,24,39,.05);color-scheme:light}
@media (prefers-color-scheme:dark){
 :root:not([data-theme="light"]){--bg1:#0B1220;--bg2:#0E1730;--bg:#0B1220;--card:#141C31;--sf:#141C31;
  --line:#25304A;--txt:#E8ECF5;--dim:#93A0B8;--mut:#93A0B8;--acc:#C6F94D;--onacc:#0A0A0B;--teal:#2DD4BF;
 --glass:rgba(255,255,255,.06);color-scheme:dark}
}
:root[data-theme="dark"]{--bg1:#0B1220;--bg2:#0E1730;--bg:#0B1220;--card:#141C31;--sf:#141C31;
 --line:#25304A;--txt:#E8ECF5;--dim:#93A0B8;--mut:#93A0B8;--acc:#C6F94D;--onacc:#0A0A0B;--teal:#2DD4BF;
 --glass:rgba(255,255,255,.06);color-scheme:dark}
:root[data-theme="light"]{--bg1:#F4F5F7;--bg2:#FFFFFF;--bg:#F4F5F7;--card:#FFFFFF;--sf:#FFFFFF;
 --line:#DDE1E8;--txt:#15181D;--dim:#5A6270;--mut:#5A6270;--acc:#4C7A00;--onacc:#FFFFFF;--teal:#0F766E;color-scheme:light}
html,body{background:var(--bg)}
body{color:var(--txt);font-family:'Noto Sans','Noto Sans Arabic',system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.4}
[dir=rtl] body{font-family:'Noto Sans Arabic','Noto Sans',sans-serif;line-height:1.55}
a{color:inherit;text-decoration:none}
.theme-btn{background:var(--glass);border:1px solid var(--line);color:var(--txt);font:inherit;font-size:12.5px;padding:4px 10px;border-radius:999px;cursor:pointer}
.theme-btn:hover{border-color:var(--acc)}
.b2-gbar .theme-btn{margin-left:6px;font-size:11px;padding:3px 8px}
[dir=rtl] .b2-gbar .theme-btn{margin-left:0;margin-right:6px}
.b2-hd{height:50px;display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid var(--line);
 position:sticky;top:0;background:var(--bg);z-index:9}
.b2-bm{font-weight:800;font-size:14px;letter-spacing:.14em;text-transform:uppercase;flex:0 0 auto;white-space:nowrap}
@media (max-width:430px){.b2-bm{font-size:12px;letter-spacing:.06em}.b2-srch{min-width:0;flex:0 1 auto;overflow:hidden}}
[dir=rtl] .b2-bm{letter-spacing:0;text-transform:none;font-size:15px}
.b2-srch{flex:1;display:flex;align-items:center;gap:7px;height:32px;background:var(--sf);border:1px solid var(--line);border-radius:4px;padding:0 9px;color:var(--mut);font-size:12px;min-width:0}
.b2-srch input.b2-sq{flex:1;min-width:0;height:20px;line-height:20px;font-size:13px;background:none;border:0;outline:none;color:inherit;padding:0;appearance:none;-webkit-appearance:none}
.b2-srch input.b2-sq::placeholder{color:inherit;opacity:.7}
.b2-srch input.b2-sq::-webkit-search-cancel-button{display:none}
.b2-lgs{margin-inline-start:auto;display:flex;gap:4px}
.b2-lg{height:32px;min-width:32px;padding:0 7px;display:grid;place-items:center;border:1px solid var(--line);border-radius:4px;
 font-size:11px;font-weight:700;color:var(--mut);letter-spacing:.04em}
.b2-lg.on{color:var(--txt);border-color:#3a3d44}
.b2-ph1.b2-ph1v{position:static;width:auto;height:auto;margin:0;clip:auto;overflow:visible;padding:12px 12px 0;font-size:15px;font-weight:750;white-space:normal}
[dir=rtl] .b2-ph1.b2-ph1v{letter-spacing:0;font-size:16px}
.b2-ph1{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
[dir=rtl] .b2-ph1{letter-spacing:0;font-size:16px}
.b2-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:8px 12px;box-sizing:border-box;max-width:100%;
 border-bottom:1px solid var(--line);position:sticky;top:50px;background:var(--bg);z-index:8;
}
.b2-chipwrap{position:relative}
.b2-chipwrap::after{content:'';position:absolute;top:0;bottom:0;inset-inline-end:0;width:44px;pointer-events:none;opacity:0;z-index:9;transition:opacity .15s;background:linear-gradient(to right,rgba(26,16,58,0),rgba(26,16,58,.97))}
.b2-chipwrap[data-more="1"]::after{opacity:1}
[dir=rtl] .b2-chipwrap::after{background:linear-gradient(to left,rgba(26,16,58,0),rgba(26,16,58,.97))}
.b2-chips[data-more="1"]{}
[dir=rtl] .b2-chips[data-more="1"]{mask-image:linear-gradient(to left,#000 0,#000 calc(100% - 46px),rgba(0,0,0,0) 100%)}
.b2-chips::-webkit-scrollbar{display:none}
.b2-ch{flex:0 0 auto;height:28px;display:flex;align-items:center;gap:6px;padding:0 7px;border:1px solid var(--line);
 border-radius:4px;font-size:11.5px;font-weight:600;color:var(--mut);background:var(--sf);white-space:nowrap}
.b2-ch b{font-variant-numeric:tabular-nums;font-weight:700;color:inherit;opacity:.9}
.b2-ch.on{background:var(--acc);border-color:var(--acc);color:var(--bg)}
.b2-ch.on b{color:inherit}
.b2-lead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:11px 12px 7px}
.b2-lead p{font-size:12.5px;color:var(--mut)}
.b2-lead p b{color:var(--txt);font-variant-numeric:tabular-nums;font-weight:750}
.b2-lead a{font-size:11.5px;font-weight:700;color:var(--acc);white-space:nowrap}
.b2-sub{margin:0;padding:0 12px 10px;font-size:12.5px;line-height:1.5;color:var(--mut)}
.b2-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 12px 14px}
.b2-c{min-width:0;display:block;position:relative}
.b2-c .b2-art{position:relative;display:block;aspect-ratio:1;border-radius:12px;overflow:hidden;background:var(--card);
 background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'%3E%3Cg transform='translate(65 65) scale(4.5833)'%3E%3Cpath d='M12 1.5 22 6.8v10.4L12 22.5 2 17.2V6.8z' fill='%237A4FE0'/%3E%3Cpath d='M12 1.5 22 6.8 12 12.2 2 6.8z' fill='%231ED3C0'/%3E%3Cpath d='M12 12.2 22 6.8v10.4L12 22.5z' fill='%235B35B8'/%3E%3C/g%3E%3C/svg%3E");background-repeat:no-repeat;background-position:center;background-size:60% auto;
 /* one card frame, everywhere a game card appears: a 4px white mat with a 1px edge, and the
 art cropped inside it so a border a publisher painted into the artwork falls outside the box.
 The mat thickness is one number, so our full-bleed covers and a publisher's bordered art read
 the same width. */
 border:4px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.14)}
.b2-c .b2-art img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;color:transparent;transform:scale(1.06);transform-origin:center}
/* The name sits under the tile, never on it: the cover art carries the logo, and the
 label box was sitting on top of it. Two lines, muted, ellipsised when even two lines
 will not hold it: at 390 a quarter of the names were losing their ending on one line. */
.b2-c .b2-nm{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:normal;
 margin:6px 2px 0;padding:0;font-size:12px;font-weight:600;color:var(--mut);
 overflow-wrap:break-word;unicode-bidi:plaintext;text-align:start}
.b2-tab{position:sticky;bottom:0;height:48px;display:flex;border-top:1px solid var(--line);background:var(--bg);z-index:7}
.b2-tab a{flex:1;display:grid;place-items:center;font-size:10px;color:var(--mut);font-weight:600}
.b2-tab a.on{color:var(--acc)}
/* game page */
.b2-gbar{height:44px;display:flex;align-items:center;gap:9px;padding:0 12px;border-bottom:1px solid var(--line)}
.b2-gbar .b2-bk{width:28px;height:28px;display:grid;place-items:center;border:1px solid var(--line);border-radius:4px;
 color:var(--mut);font-size:15px;line-height:1}
.b2-gbar .b2-mk{font-weight:800;font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--txt)}
[dir=rtl] .b2-gbar .b2-mk{letter-spacing:0;text-transform:none;font-size:12.5px}
.b2-gbar .b2-r{margin-inline-start:auto;display:flex;gap:4px}
.b2-gcard{margin:12px 12px 0;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#0E1013}
.b2-gcard .stage{position:relative;top:auto;border:0;border-radius:0;box-shadow:none;background:#05060A;margin:0}
.b2-gcard .stage .up-cue,.b2-gcard .stage .turn-cue{white-space:normal;padding-inline:56px;text-align:center;line-height:1.35}
.b2-gcard .stage-bar{position:absolute;inset:0 0 auto 0;z-index:5;background:linear-gradient(180deg,rgba(4,5,7,.62),rgba(4,5,7,0));
 border:0;padding:calc(8px + env(safe-area-inset-top)) calc(9px + env(safe-area-inset-right)) 8px calc(9px + env(safe-area-inset-left));justify-content:flex-end;gap:7px}
.b2-gcard .stage-bar .chip,.b2-gcard .stage-bar .stage-title{display:none}
.b2-gcard .stage-bar .bar-btn[hidden]{display:none}
.b2-gcard .stage-bar .bar-btn{background:rgba(9,14,26,.55);border:1px solid rgba(255,255,255,.16);border-radius:12px;
 width:44px;height:44px;display:grid;place-items:center;color:#EAF0F7;backdrop-filter:blur(6px);font-size:12px;padding:0}
.b2-gcard .stage-bar .bar-btn .expand-label{display:none}
.b2-gcard .stage-bar #closeBtn{font-size:0;background:rgba(9,14,26,.88);border-color:rgba(255,255,255,.45);box-shadow:0 4px 16px rgba(0,0,0,.5)}
.b2-gcard .stage-bar #closeBtn::before{content:"\\2715";font-size:19px;line-height:1;font-weight:600}
.b2-gh{padding:12px 12px 0}
.b2-gh h1{font-size:17px;font-weight:800;letter-spacing:-.02em;line-height:1.15;color:var(--txt)}
[dir=rtl] .b2-gh h1{letter-spacing:0;font-size:18px}
.b2-gh .b2-k{font-size:11px;color:var(--mut);margin-top:4px}
.b2-glede{font-size:12.5px;color:var(--mut);padding:8px 12px 0;max-width:70ch}
.b2-fx{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;margin:11px 12px 0;
 border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--line)}
.b2-fx div{padding:9px 10px;min-width:0;background:var(--sf)}
.b2-fx .b2-fxpad{background:transparent}/* a filler cell must not read as an empty bordered box */
.b2-fx b{display:block;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);font-weight:700}
[dir=rtl] .b2-fx b{letter-spacing:0;font-size:10.5px;text-transform:none}
.b2-fx span{font-size:12px;font-weight:650;display:block;margin-top:2px}
.b2-ctl{margin:10px 12px 0;border:1px solid var(--line);border-radius:10px;background:var(--sf);padding:10px}
.b2-ctl h2{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);font-weight:700;margin-bottom:7px}
[dir=rtl] .b2-ctl h2{letter-spacing:0;font-size:11px;text-transform:none}
.b2-ctl .ctrl{display:flex;align-items:center;gap:9px;font-size:12px;color:var(--dim);padding:3px 0}
.b2-ctl kbd{background:var(--sf);border:1px solid var(--line);border-radius:4px;padding:1px 5px;font-size:11px;font-family:inherit;color:var(--txt)}
.b2-nxhead{display:flex;justify-content:space-between;align-items:baseline;padding:14px 12px 6px;font-size:11px;
 letter-spacing:.1em;text-transform:uppercase;color:var(--mut);font-weight:700}
[dir=rtl] .b2-nxhead{letter-spacing:0;text-transform:none;font-size:12px}
.b2-nxhead a{color:var(--acc);letter-spacing:0;text-transform:none;font-size:11.5px}
.b2-nx{display:grid;grid-template-columns:1fr;gap:1px;background:var(--line);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.b2-nx a{display:flex;align-items:center;gap:10px;background:var(--bg);padding:8px 12px}
.b2-nx img{width:38px;height:38px;border-radius:6px;flex:0 0 auto;display:block}
.b2-nx b{font-size:12.5px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b2-nx i{display:block;font-size:10.5px;color:var(--mut);font-style:normal}
.article{max-width:70ch;margin:18px auto 0;padding:0 12px;color:var(--txt)}
.article h2.sec{font-size:15px;color:var(--txt);margin:18px 0 6px;border:0;padding:0}
.article p{font-size:13px;line-height:1.65;margin:7px 0}
.article ul{margin:7px 0 7px 18px;font-size:13px;line-height:1.6}
.article strong{color:var(--txt)}
.article figure{margin:10px 0}
.article img{border-radius:8px}
.article figcaption{font-size:11px;color:var(--mut);margin-top:4px}
.article .shots-row{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.faq details{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:6px 0;background:var(--sf)}
.faq summary{font-size:12.5px;font-weight:650;cursor:pointer}
.faq p{font-size:12.5px;color:var(--dim)}
.foot{max-width:70ch;margin:26px auto 0;padding:18px 12px 76px;border-top:1px solid var(--line);color:var(--mut)}
.foot-cols{display:grid;grid-template-columns:1fr;gap:14px}
.foot-brand{font-weight:800;color:var(--txt)}
.foot-h{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);margin-bottom:5px}
.foot a{display:block;font-size:12px;padding:2px 0;color:var(--mut)}
.foot-note,.foot-legal{font-size:11px;color:var(--mut)}
.foot-legal{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.bnav{background:var(--bg);border-top:1px solid var(--line)}
.bnav a{font-size:10px;line-height:1.1;letter-spacing:.02em;color:var(--mut);padding:6px 0;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-decoration:none}
.bnav a svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transition:stroke-width .12s}
[dir=rtl] .bnav a{letter-spacing:0;font-size:11px}
.bnav a.on{color:var(--acc)}
.bnav a.on svg{stroke-width:2.5}
# A short landscape window used to swap the game for a compact cover that hid .stage-frame with
# display:none!important and offered nothing to press. That fired on every landscape phone and left
# no way to start the game, so the treatment is gone rather than scoped: the frame shrinks and the
# page scrolls. Measured 10 Dec 2026, /game/blocks/ at 844x390 with a coarse pointer: stage 169x0,
# frame 0x0, no play control in the accessibility tree.
@media(min-width:760px){
 .b2-hd{height:56px;padding:0 24px}.b2-bm{font-size:15px}
 .b2-chips{top:56px;padding:10px 24px}
 .b2-chips[data-more="1"]{mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 48px),rgba(0,0,0,0) 100%)}
 [dir=rtl] .b2-chips[data-more="1"]{mask-image:linear-gradient(to left,#000 0,#000 calc(100% - 48px),rgba(0,0,0,0) 100%)}
 .b2-g{grid-template-columns:repeat(10,minmax(0,1fr));gap:14px 12px;padding:0 24px 24px}
 .b2-c .b2-nm{font-size:12.5px;margin-top:7px}
 .b2-lead{padding:14px 24px 9px}
 .b2-lead p{font-size:13.5px}
 .b2-gcard{width:min(calc(100% - 48px), calc(72vh * var(--gcardr,1.4)));margin:16px auto 0}
 .b2-gcard.b2-gcard-narrow{width:fit-content;max-width:calc(100% - 48px);margin-inline:auto}
 .b2-gcard.b2-gcard-narrow .stage{width:100%}
 .b2-gcard.b2-gcard-narrow .stage-frame{max-width:none;margin-inline:auto}
 .b2-gcard.b2-gcard-narrow .stage{width:calc((100dvh - 150px) * var(--garp, var(--gcardr,1)) + 2px);max-width:calc(100vw - 48px);margin-inline:auto}
 body:has(>.homefoot){display:flex;flex-direction:column;min-height:100dvh}
 body:has(>.homefoot)>.homefoot{margin-top:auto}
 @media(min-width:760px) and (max-width:960px){.b2-g{grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}}
 .b2-gh{padding:14px 24px 0;max-width:70ch;margin:0 auto}
 .b2-glede{padding:8px 24px 0;margin:0 auto}
 .b2-fx{grid-template-columns:repeat(5,minmax(0,1fr));margin:12px auto 0;max-width:70ch}
 .b2-ctl{margin:10px auto 0;max-width:70ch}
 .b2-nxhead{padding:14px 24px 8px}
 .b2-nx{grid-template-columns:repeat(4,1fr)}
 .b2-tab{display:none}
 .foot-cols{grid-template-columns:1.4fr 1fr 1fr}
}
"""


GTAG_SRC = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-VQQ0YD6HRC"></script>'
GTAG_DEFERRED = ('<script>(function(){function l(){var s=document.createElement("script");s.async=true;'
                 's.src="https://www.googletagmanager.com/gtag/js?id=G-VQQ0YD6HRC";'
                 'document.head.appendChild(s);}'
                 'if(document.readyState==="complete"){setTimeout(l,0);}'
                 'else{window.addEventListener("load",l,{once:true});}})();</script>')
EXTRA_CSS = ("\n.b2-c{content-visibility:visible}\n"
             "\n/* 14 Dec 2026: the six cards inside .ends sat in a flex row and took half the width;\n   they are in a grid now, like every other card row, and .b2-c itself is untouched. */\n"
             ".ends>.b2-g{flex:1 1 100%}.ends .b2-c{max-width:none}\n"
             ".b2-intro{margin:0 12px 14px;max-width:76ch;color:#c3bee0;font-size:14.5px;line-height:1.6}\n"
             # the intro lives inside the tile grid so the first tiles are above the fold at 390
             ".b2-g>.b2-intro,.b2-g>.b2-sub{grid-column:1/-1;order:-3;margin:2px 0 8px;max-width:76ch;padding:0 2px}\n"
             "@media (min-width:760px){.b2-g>.b2-intro,.b2-g>.b2-sub{order:-1;margin:6px 0 10px;padding:0}}\n"
             # landscape with a game playing: the frame takes the screen and the page chrome steps out of the way
             "body.land-full .stage-bar{position:absolute;top:0;left:0;right:0;z-index:5;border-bottom:0;"
             "background:linear-gradient(180deg,rgba(10,10,11,.82),rgba(10,10,11,0));justify-content:flex-end;pointer-events:none;"
             "padding:max(6px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 6px max(10px,env(safe-area-inset-left))}\n"
             "body.land-full .stage-bar>*{pointer-events:auto}\n"
             "body.land-full .stage-bar .stage-title,body.land-full .stage-bar .chip{display:none}\n"
             "body.land-full .stage-frame{flex:0 0 auto;margin:0}\n"
             "body.land-full .stage-foot,body.land-full .turn-cue{display:none}\n"
             "body.land-full .hdr,body.land-full .foot,body.land-full .bnav,body.land-full .crumbs,"
             "body.land-full .igrid,body.land-full .more-link,body.land-full .side,body.land-full .article,"
             "body.land-full .faq,body.land-full .b2-intro{display:none!important}\n"
             # portrait, with a game that needs the phone sideways: no frame at all, the poster fills the
             # screen as a darkened backdrop and the turn notice sits in the middle of it
             "body.rot-full .stage-frame{display:none!important}\n"
             "body.rot-full .stage{background-color:#0d0b1e;background-repeat:no-repeat}\n"
             "body.rot-full .turn-cue{position:fixed;left:0;right:0;top:50%;transform:translateY(-50%);z-index:7;"
             "display:flex!important;justify-content:center;text-align:center;background:transparent;border:0;"
             "font-size:17px;padding:0 24px;line-height:1.45}\n"
             "body.rot-play .turn-cue{margin-top:0}\n"
             # phone: the approved intro stays whole, but it takes less room above the grid so a row of games survives the fold
             "@media (max-width:430px){.b2-intro{font-size:12.5px;line-height:1.4;margin:0 10px 6px;max-width:100%}"
             ".b2-lead{padding:6px 10px 4px}.b2-chips{padding:6px 10px}.b2-g{gap:8px;padding:0 10px 12px}}\n"
             # phone held sideways is 390 tall: the games come first, the intro goes under them
             "@media (max-height:520px) and (orientation:landscape){"
             ".b2-ph1.b2-ph1v{padding:6px 12px 0;font-size:14px}"
             ".b2-chips{padding:4px 12px}.b2-lead{padding:2px 12px 6px}.b2-lead p{font-size:12px}"
             ".b2-g>.b2-intro{order:5;margin:12px 0 4px;font-size:12.5px;line-height:1.45}}\n")


# Expanded play: the frame keeps the game's own shape and fits inside the window.
# It used to stretch to the full window, which cropped a portrait board on a phone
# and left a portrait game as a narrow strip inside a wide black box on a desktop.
EXTRA_CSS += ("body.playing .stage-frame{flex:0 0 auto;width:min(100vw,calc((100dvh - 56px) * var(--garr,0.75)));"
              "height:auto;max-height:calc(100dvh - 56px);aspect-ratio:var(--garp,3/4);margin:auto}"
              "body.playing .stage-frame iframe{width:100%;height:100%}")
# A shelf whose cards do not fill its last row used to leave an empty cell that read as a
# broken tile: a keyboard game is hidden on a phone, so a shelf of three showed two, and the
# next shelf's heading starts on a fresh row. On phones the grid becomes a wrapping flex row
# so every line fills: three cards stay three across, and a shorter line spreads its cards to
# fill the width. Capped at half width so a lone trailing card never becomes a banner.
EXTRA_CSS += ".b2-g .b2-br{display:none}"
EXTRA_CSS += ("@media (max-width:759px){.b2-g{display:flex;flex-wrap:wrap;gap:8px}"
              ".b2-g>.b2-br{display:block;flex:1 1 100%;height:0;margin:0;padding:0}"
              ".b2-g>.b2-c{flex:1 1 calc(33.333% - 6px);max-width:calc(50% - 4px);min-width:0}"
              ".b2-g>.b2-grph,.b2-g>.b2-intro,.b2-g>.b2-sub{flex:1 1 100%;max-width:none}}")
EXTRA_CSS += (".b2-g .b2-grph{grid-column:1/-1;margin:14px 0 0;font-size:15px;font-weight:700;letter-spacing:.01em;color:var(--txt)}.b2-g .b2-grph a{color:inherit;text-decoration:none}.b2-g .b2-catstart{grid-column-start:1}")
# The chip row scrolls sideways on a phone too, and without a fade the last chip just looks cut.
EXTRA_CSS += ("@media (max-width:759px){"
              ".b2-chips[data-more=\"1\"]{mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 34px),rgba(0,0,0,0) 100%)}"
              "[dir=rtl] .b2-chips[data-more=\"1\"]{mask-image:linear-gradient(to left,#000 0,#000 calc(100% - 34px),rgba(0,0,0,0) 100%)}}")
# The computer-only mark, one badge, same shape as the tile's. Arabic says كمبيوتر, the other
# two say PC. It sits in the corner of the artwork and never over the game's logo.
EXTRA_CSS += (".icard{position:relative}"
              ".icard.kb:before{content:'PC only';position:absolute;top:4px;left:4px;z-index:3;"
              "font:700 9px/1 system-ui,sans-serif;letter-spacing:.06em;color:var(--bg);background:#C6F94D;"
              "border-radius:3px;padding:3px 4px;pointer-events:none}"
              "html[lang='ar'] .icard.kb:before{content:'كمبيوتر فقط';letter-spacing:0;padding:3px 5px}"
              "html[lang='fr'] .icard.kb:before{content:'PC uniquement';white-space:nowrap;letter-spacing:0;padding:3px 5px}")
# How long the list is, under the tiles, updated by the loader as more arrive.
EXTRA_CSS += (".b2-shown{margin:16px 12px 0;font-size:12.5px;color:var(--mut);text-align:center}"
              ".b2-shown b{color:var(--txt);font-variant-numeric:tabular-nums;font-weight:750}")
EXTRA_CSS += (".b2-more{display:block;margin:20px auto 8px;padding:11px 20px;border-radius:10px;border:1px solid var(--line);background:var(--sf);color:var(--txt);font:inherit;font-weight:700;font-size:14px;cursor:pointer}.b2-more:hover{background:#1E1E24}.b2-nos ul{list-style:none;margin:0;padding:0 12px 12px;display:flex;flex-wrap:wrap;gap:6px 16px}.b2-nos li a{color:var(--txt);font-size:13.5px;text-decoration:none}")
EXTRA_CSS += ".b2-catprose{margin:0 12px 12px;font-size:13.5px;line-height:1.65;color:#C6CAD2;max-width:78ch}"
# A tile whose image is missing or fails shows the site mark on the palette, never a black
# box with a name in it. Boxing tiles carry their own mark until the owner's artwork lands.
# Backgrounds rotate: four washes in the site's own colours over the same near-black, one per
# page, picked from the path so a page keeps its colour instead of flickering on every load.
EXTRA_CSS += ("body.bg1{background:radial-gradient(130% 90% at 50% -12%,rgba(198,249,77,.09),rgba(10,10,11,0) 62%),var(--bg)}"
              "body.bg2{background:radial-gradient(130% 90% at 50% -12%,rgba(45,212,191,.10),rgba(10,10,11,0) 62%),var(--bg)}"
              "body.bg3{background:radial-gradient(130% 90% at 50% -12%,rgba(129,140,248,.11),rgba(10,10,11,0) 62%),var(--bg)}"
              "body.bg4{background:radial-gradient(130% 90% at 50% -12%,rgba(251,146,60,.09),rgba(10,10,11,0) 62%),var(--bg)}")
# A keyboard game is labelled as a computer game on its tile, and on a phone it never takes a
# top slot: touch games keep the order they had and the computer games follow them.
EXTRA_CSS += (".b2-c.kb .b2-art:before{content:'PC only';position:absolute;top:6px;left:6px;z-index:3;"
              "font:700 9.5px/1 system-ui,sans-serif;letter-spacing:.06em;color:var(--bg);background:#C6F94D;"
              "border-radius:3px;padding:3px 4px;pointer-events:none}"
              "html[lang='ar'] .b2-c.kb .b2-art:before{content:'كمبيوتر فقط';letter-spacing:0;padding:3px 5px}"
              "html[lang='fr'] .b2-c.kb .b2-art:before{content:'PC uniquement';white-space:nowrap;letter-spacing:0;padding:3px 5px}"
              "@media (max-width:820px){body:has(#rnd) .b2-g .b2-c.kb{display:none !important}}")
# On a phone a keyboard-only game does not appear on the home page at all; it lives in the
# computer games section, which is the only home for it there. Desktop is unchanged.
# The hide is scoped to the home page by #rnd, the home page's own Random game pill: every other
# page, /computer-games/ above all, shows these tiles on a phone with the PC marker.
EXTRA_CSS += ("@media (max-width:900px){.b2-chips{padding:8px 12px;gap:4px}"
              ".b2-chips>*{padding-left:10px;padding-right:10px}}")
EXTRA_CSS += (".b2-art{background:var(--bg) url(/assets/fallback-tile.svg) center/78% no-repeat}"
              ".b2-art.bx{background-image:url(/assets/fallback-tile-boxing.svg)}")
EXTRA_CSS += (".b2-tr{margin:0 0 18px}"
              ".b2-tr h2{margin:0 0 10px;padding:0 12px;font-size:1.05rem;line-height:1.3}"
              ".b2-tr h2 a{color:inherit;text-decoration:none;border-bottom:1px solid rgba(255,122,69,.55)}"
              ".b2-trg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 12px 14px}"
              "@media(min-width:760px){.b2-trg{grid-template-columns:repeat(6,minmax(0,1fr));gap:14px 12px;padding:0 24px 24px}}"
              ".b2-taglink{margin:10px 0 0;font-size:13.5px}"
              ".b2-taglink a{color:var(--acc);font-weight:600}")
# A 404 has to read as one and hand the reader the way out. The address that brought them
# here can be at any depth, so the form and both links are absolute.
EXTRA_CSS += (".b2-nf{display:flex;gap:8px;margin:14px 12px 0;max-width:520px}"
              ".b2-nf-q{flex:1;min-width:0;height:42px;padding:0 12px;border-radius:10px;border:1px solid var(--line);"
              "background:var(--sf);color:var(--txt);font-size:15px;font-family:inherit}"
              ".b2-nf-b{flex:0 0 auto;height:42px;padding:0 16px;border-radius:10px;border:1px solid var(--line);"
              "background:var(--acc);color:var(--bg);font-weight:700;font-size:14px;font-family:inherit;cursor:pointer}"
              ".b2-nf-links{margin:12px 12px 0;font-size:14px;color:var(--dim)}"
              ".b2-nf-links a{color:var(--acc);text-decoration:none}")
# The search results grid sat flush against the screen edges on a phone, so the first and last
# tile in a row were cut off. Every other block on that page carries a 12px side inset.
EXTRA_CSS += ".igrid{padding:0 12px}"
# Cards below the fold carry their image in data-src and are started by this observer
# with a 300px margin. The link, the alt text and the name stay in the document, so the
# crawl sees every game; only the image bytes wait.
# Two ways this used to leave a blank tile until a refresh: the loader only ran on
# DOMContentLoaded, so a page whose parse finished before the listener was attached never
# started anything, and an element the observer never saw stayed a transparent gif forever.
# It now runs at once when the document is already parsed. A blanket "load everything after
# 2.5 seconds" was tried and removed the same hour: on a page with a hundred tiles it pulled
# every image at once and cost seconds of cold-start time.
EXTRA_CSS += (".kbtoast{position:fixed;left:50%;bottom:76px;transform:translate(-50%,20px);z-index:99;"
              "max-width:min(92vw,460px);padding:11px 16px;border-radius:12px;background:#15171B;"
              "border:1px solid #C6F94D55;color:var(--txt);font:600 13.5px/1.45 system-ui,sans-serif;"
              "text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.55);opacity:0;pointer-events:none;"
              "transition:opacity .18s,transform .18s}"
              ".kbtoast.on{opacity:1;transform:translate(-50%,0)}")
EXTRA_JS = ("<script>(function(){function run(){"
            "var L=document.querySelectorAll('img[data-src]');if(!L.length)return;"
            "function set(i){var s=i.getAttribute('data-src'),ss=i.getAttribute('data-srcset');"
            "if(ss)i.setAttribute('srcset',ss);if(s)i.setAttribute('src',s);i.removeAttribute('data-src');}"
            "if(!('IntersectionObserver' in window)){Array.prototype.forEach.call(L,set);return;}"
            "var io=new IntersectionObserver(function(es){es.forEach(function(e){"
            "if(e.isIntersecting){set(e.target);io.unobserve(e.target);}});},{rootMargin:'300px 0px'});"
            "Array.prototype.forEach.call(L,function(i){io.observe(i);});}"
            "if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',run)}"
            "else{run()}})();"
            # A keyboard game on a touch screen says so instead of opening: the tile stays visible
            # and labelled, and the tap explains why the game will not run there.
            "(function(){var T={'en':'This game needs a keyboard. Open it on a computer.',"
            "'ar':'هذه اللعبة تحتاج لوحة مفاتيح. افتحها على الكمبيوتر.',"
            "'fr':'Ce jeu n\u00e9cessite un clavier. Ouvrez-le sur un ordinateur.'};"
            "function L(){var l=(document.documentElement.lang||'en').slice(0,2).toLowerCase();return T[l]?l:'en';}"
            "function say(m){var d=document.getElementById('kbtoast');"
            "if(!d){d=document.createElement('div');d.id='kbtoast';d.className='kbtoast';d.setAttribute('role','status');"
            "document.body.appendChild(d);}"
            "d.textContent=m;d.className='kbtoast on';clearTimeout(window.__kbt);"
            "window.__kbt=setTimeout(function(){d.className='kbtoast';},3600);}"
            "document.addEventListener('click',function(e){"
            "if(!window.matchMedia||!matchMedia('(pointer:coarse)').matches)return;"
            "var t=e.target&&e.target.closest?e.target.closest('a.kb'):null;if(!t)return;"
            "e.preventDefault();say(T[L()]);},true);})();</script>")


def defer_gtag(head):
    """Load gtag after the load event so it is off the critical path.

    The inline dataLayer + config stay inline, so the pageview is queued and sent
    the moment the library arrives; only the 180 KB download moves.
    """
    return head.replace(GTAG_SRC, GTAG_DEFERRED)


def esc(s):
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def _card_href(g, lang):
    """Where the card opens. Our own games live under /from-box-games/, so the catalogue can
    carry the path; everything else is the game page built from the slug."""
    path = g.get("href")
    return LANG_PREFIX[lang] + path if path else "%s/game/%s/" % (LANG_PREFIX[lang], g["slug"])


# A game that also has a /from-box-games/ page is one game with one image: the same file the
# featured row uses, so a grid tile, a rail tile and the featured card never disagree.
CARD_ART = {"arrowmiz": "arrowmiz-480.v3.webp", "alnaji": "alnaji-480.v3.webp"}


def _card_body(g, lang, eager=False):
    lng = " long" if len(g["name"][lang]) > 26 else ""
    art = "" if g["slug"] not in TAG_OF else " bx"
    if g["slug"] in CARD_ART:
        nm = esc(g["name"][lang])
        img = ('<img src="/assets/icons/%s" alt="%s" width="480" height="480" loading="%s" '
               'decoding="async">' % (CARD_ART[g["slug"]], nm, "eager" if eager else "lazy"))
        return ('<a class="b2-c" href="%s"><span class="b2-art%s">%s</span>'
                '<span class="b2-nm%s">%s</span></a>'
                % (_card_href(g, lang), art, img, lng, nm))
    if not ((ROOT / "assets" / "icons" / "v2" / ("%s-240.webp" % g["slug"])).exists()
            and (ROOT / "assets" / "icons" / "v2" / ("%s-120.webp" % g["slug"])).exists()):
        # no reviewed cover yet: a frame from inside the game stands in, which is the rule
        poster = "/assets/shots/%s-1-v1.webp" % g["slug"]
        return ('<a class="b2-c" href="%s"><span class="b2-art%s">'
                '<img src="%s" alt="%s" width="240" height="240" loading="%s" decoding="async">'
                '</span><span class="b2-nm%s">%s</span></a>'
                % (_card_href(g, lang), art, poster, esc(g["name"][lang]),
                   "eager" if eager else "lazy", lng, esc(g["name"][lang])))
    nm = esc(g["name"][lang])
    if eager:
        img = ('<img src="/assets/icons/v2/%s-240.webp" srcset="/assets/icons/v2/%s-120.webp 120w, '
               '/assets/icons/v2/%s-240.webp 240w" sizes="(min-width:760px) 9vw, 30vw" alt="%s" '
               'width="240" height="240" loading="eager" fetchpriority="high" decoding="async">'
               % (g["slug"], g["slug"], g["slug"], nm))
    else:
        img = ('<img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" '
               'data-src="/assets/icons/v2/%s-240.webp" data-srcset="/assets/icons/v2/%s-120.webp 120w, '
               '/assets/icons/v2/%s-240.webp 240w" sizes="(min-width:760px) 9vw, 30vw" alt="%s" '
               'width="240" height="240" fetchpriority="low" decoding="async">'
               % (g["slug"], g["slug"], g["slug"], nm))
    return ('<a class="b2-c" href="%s"><span class="b2-art%s">%s</span>'
            '<span class="b2-nm%s">%s</span></a>'
            % (_card_href(g, lang), art, img, lng, nm))


def card(g, lang, eager=False):
    """A computer-only game carries a marker on its tile, and the CSS moves it down the
    phone grid so touch games lead. Desktop order is untouched."""
    out = _card_body(g, lang, eager=eager)
    if g["slug"] in KB:
        out = out.replace('<a class="b2-c"', '<a class="b2-c kb"', 1)
    return out

def langpills(lang, kind, slug=None):
    """The language buttons point at this same page in the other language.

    A reader who switches language on a category page wants that category, not the
    home page in another language. Every kind the site builds has a path here.
    """
    out = []
    for code, txt in (("en", "EN"), ("ar", "ع"), ("fr", "FR")):
        pre = "" if code == "en" else code + "/"
        if kind == "game":
            href = "/%sgame/%s/" % (pre, slug)
        elif kind == "search":
            href = "/%ssearch/" % pre
        elif kind == "cat":
            href = "/%scategory/%s/" % (pre, slug)
        elif kind == "games":
            href = "/%sgames/" % pre
        elif kind == "tag":
            href = "/%stag/%s/" % (pre, slug)
        else:
            href = "/%s" % pre
        out.append('<a class="b2-lg%s" href="%s" hreflang="%s">%s</a>' % (" on" if code == lang else "", href, code, txt))
    return '<span class="b2-lgs">%s</span>' % "".join(out)


def head_common(lang, kind, slug=None):
    t = T[lang]
    brand = t["brand"]
    # the search box was an <a> dressed as a text field: it looked typeable and was not. It is a real
    # form now, and /search/ already reads ?q= and filters on it.
    # the language group sits between the wordmark and the search box, which is the header the
    # home page carried before the dc6d1179ae rebuild swapped the two: the owner noticed the change,
    # and the mark, the wordmark and the pills belong together at the start of the bar.
    return ('<header class="b2-hd"><a class="b2-bm" href="/%s">%s</a>%s'
            '<form class="b2-srch" role="search" action="/%ssearch/" method="get">'
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" '
            'stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>'
            '<input class="b2-sq" type="search" name="q" placeholder="%s" aria-label="%s" autocomplete="off">'
            '</form>%s</header>' % ("" if lang == "en" else lang + "/", brand,
                                  langpills(lang, kind, slug),
                                  "" if lang == "en" else lang + "/", t["search"], t["search"],
                                  # the section pages carry a drawer, so they need the button that
                                  # opens it: a menu nobody can reach shipped on all three
                                  ('<button class="mnu-btn" id="menuBtn" type="button" aria-label="%s" '
                                   'aria-expanded="false" aria-controls="navDrawer"><svg viewBox="0 0 24 24" '
                                   'aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>'
                                   % {"en": "Menu", "ar": "القائمة", "fr": "Menu"}[lang]) if kind == "pc" else ""))


def chips(lang, active):
    t = T[lang]
    # every chip in the row carries a number, so the first one does too: a chip with no number
    # beside chips that have one reads as a chip that failed to load
    order_ = [("all", t["all"], COUNTS["all"], "/games/" if lang == "en" else "/%s/games/" % lang)]
    for k in SHOWN:
        order_.append((k, LABEL[k][lang], COUNTS[k], "/category/%s/" % k if lang == "en" else "/%s/category/%s/" % (lang, k)))
    order_.append(("pc", PC_TAG_LABEL[lang], None, pc_href(lang)))
    return '<div class="b2-chipwrap"><div class="b2-chips">%s</div></div>' % "".join(
        '<a class="b2-ch%s" href="%s"><span>%s</span>%s</a>' % (" on" if k == active else "", h, nm,
                                                               "" if n is None else "<b>%d</b>" % n)
        for k, nm, n, h in order_)


# A tag is not a category: it cuts across the shelves (boxing games sit in Sports) and it
# gets its own page at /tag/<slug>/ in all three languages. The games listed here are the
# ones whose pages actually exist; a tag page never lists a game that has no page.
TAG_SLUG = "box-games"
TAG_GAMES = ("boxing-stars", "punch-boxing-for-dummy", "boxing-hero-punch-champions", "punch-master")
TAG_LABEL = {"en": "Box games", "ar": "\u0628\u0648\u0643\u0633 \u062c\u064a\u0645", "fr": "Jeux de boxe"}


# The front of the home grid: a game the owner asked for at tile one, then a boxing game so
# the tag is reachable from the first screen. Everything else keeps the catalogue order.
FRONT_FIRST = ("combat-landing", "punch-boxing-for-dummy")
TAG_OF = {s: TAG_SLUG for s in TAG_GAMES}


# The puzzle shelf is the only one long enough to need splitting. These three cut it by
# what the games actually are, and each one has its own page under /tag/. The shelf itself
# still lists every puzzle game: the row is a shortcut, not a replacement.
PUZZLE_TAGS = (("match-3", {"en": "Match 3", "ar": "مطابقة الثلاث", "fr": "Match 3"}),
               ("block-puzzles", {"en": "Block puzzles", "ar": "ألعاب المكعّبات", "fr": "Jeux de blocs"}),
               ("number-puzzles", {"en": "Number puzzles", "ar": "ألعاب الأرقام", "fr": "Jeux de chiffres"}))


def tag_href(lang, slug=None):
    return "/%stag/%s/" % ("" if lang == "en" else lang + "/", slug or TAG_SLUG)


def tag_row(lang, exclude=()):
    # A game appears once on the home page: whatever the front shelf already shows is
    # skipped here, so the same tile can never sit in two rows.
    gs = [BY[s] for s in TAG_GAMES if s in BY and s not in exclude]
    if not gs:
        return ""
    return ('<section class="b2-tr"><h2><a href="%s">%s</a></h2><div class="b2-trg">%s</div></section>'
            % (tag_href(lang), TAG_LABEL[lang], "".join(card(g, lang) for g in gs)))


OLD_SHAPE_MARK = '<p class="lede">'
# The reshape rewrites the page it reads, so a reshaped copy cannot be read again.
# Candidates are tried newest first, so a page fixed today wins over the copy that
# still sits in the old content commit; 986afcf is the last resort, where the
# pre-reshape pages live.
OLD_CONTENT = "986afcf33859145b791b00187f2ed09deb346ec5"

def _candidates():
    out = []
    for rev in ("HEAD", SRC, OLD_CONTENT):
        if rev not in out:
            out.append(rev)
    return out

def read_src(path):
    tried = []
    for rev in _candidates():
        r = subprocess.run(["git", "show", "%s:%s" % (rev, path)], cwd=str(ROOT),
                           capture_output=True, text=True)
        if r.returncode != 0:
            tried.append("%s: absent" % rev)
            continue
        if OLD_SHAPE_MARK in r.stdout:
            return r.stdout
        tried.append("%s: already reshaped" % rev)
    raise SystemExit("%s: no old-shape source (%s)" % (path, "; ".join(tried)))





# Sections added after the reshape have no page in the old content commit, so their
# old-shape source lives in tools/gen/cat-src/<lang>/index.html and the h1 is set here.
CAT_H1 = {
 "en": {"action": "Free action games to play in your browser",
        "sports": "Free sports games to play in your browser",
        "racing": "Free racing games to play in your browser",
        "shooting": "Free shooting games to play in your browser",
        "strategy": "Free strategy games to play in your browser",
        "two-player": "Free two player games to play in your browser"},
 "ar": {"action": "ألعاب أكشن مجانية تُلعب في متصفحك",
        "sports": "ألعاب رياضة مجانية تُلعب في متصفحك",
        "racing": "ألعاب سباقات مجانية تُلعب في متصفحك",
        "shooting": "ألعاب تصويب مجانية تُلعب في متصفحك",
        "strategy": "ألعاب استراتيجية مجانية تُلعب في متصفحك",
        "two-player": "ألعاب لشخصين مجانية تُلعب في متصفحك"},
 "fr": {"action": "Jeux d'action gratuits à jouer dans votre navigateur",
        "sports": "Jeux de sport gratuits à jouer dans votre navigateur",
        "racing": "Jeux de course gratuits à jouer dans votre navigateur",
        "shooting": "Jeux de tir gratuits à jouer dans votre navigateur",
        "strategy": "Jeux de stratégie gratuits à jouer dans votre navigateur",
        "two-player": "Jeux à deux gratuits à jouer dans votre navigateur"},
}

def read_cat_src(lang, cat):
    try:
        return read_src({"en": "category/%s/index.html", "ar": "ar/category/%s/index.html",
                         "fr": "fr/category/%s/index.html"}[lang] % cat)
    except SystemExit:
        tpl = (ROOT / "tools" / "gen" / "cat-src" / lang / "index.html").read_text(encoding="utf-8")
        return re.sub(r"<h1[^>]*>.*?</h1>", "<h1>%s</h1>" % CAT_H1[lang][cat], tpl, count=1, flags=re.S)

NOINDEX = os.environ.get("B2_NOINDEX") == "1"


CHIPS_JS = '<script>(function(){var r=document.querySelectorAll(".b2-chips");function f(){for(var i=0;i<r.length;i++){var e=r[i],m=e.scrollLeft<0?-e.scrollLeft:e.scrollLeft,more=e.scrollWidth-e.clientWidth-m>1;if(more!==(e.getAttribute("data-more")==="1"))e.setAttribute("data-more",more?"1":"0");var w=e.parentNode;if(w&&w.className==="b2-chipwrap")w.setAttribute("data-more",more?"1":"0")}}f();addEventListener("resize",f);addEventListener("load",f);for(var j=0;j<r.length;j++)r[j].addEventListener("scroll",f,{passive:true})})();(function(){var h=0,p=location.pathname;for(var i=0;i<p.length;i++)h=(h*31+p.charCodeAt(i))|0;document.body.className+=" bg"+(((h%4)+4)%4+1)})();addEventListener("error",function(e){var t=e.target;if(t&&t.tagName=="IMG")g(t)},true);function g(i){if(i.getAttribute("data-rt")){i.style.visibility="hidden";return}i.setAttribute("data-rt","1");setTimeout(function(){var s=i.getAttribute("src");if(!s||s.indexOf("data:")==0)return;i.removeAttribute("srcset");i.removeAttribute("sizes");i.removeAttribute("src");i.setAttribute("src",s+(s.indexOf("?")<0?"?r=1":"&r=1"))},900)}function h(){var a=document.querySelectorAll(".b2-art img");for(var k=0;k<a.length;k++){if(a[k].complete&&a[k].naturalWidth===0&&!a[k].getAttribute("data-rt"))g(a[k])}}addEventListener("load",h);setTimeout(h,2500);</script>'


TAB_ICONS = [('<span class="ic">🏠</span>', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.6 12 3.2l9 7.4"/><path d="M5.6 9.7v11h12.8v-11"/></svg>'),
             ('<span class="ic">🎮</span>', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="7.2" height="7.2" rx="1.6"/><rect x="13.6" y="3.2" width="7.2" height="7.2" rx="1.6"/><rect x="3.2" y="13.6" width="7.2" height="7.2" rx="1.6"/><rect x="13.6" y="13.6" width="7.2" height="7.2" rx="1.6"/></svg>'),
             ('<span class="ic">🔍</span>', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="M20 20l-4.4-4.4"/></svg>')]


def lede(s):
    """The approved intro paragraph, which the old template carried under the h1."""
    m = re.search(r'<p class="lede">.*?</p>', s, re.S)
    return m.group(0) if m else ""


# alt text that described the wrong picture: jewel-blocks counts 8 by 8 and underwater 7 by 7
# the game h1 named the game twice: "X online - play X free, no download". One mention plus
# the phrase is what the page should say, in each language, so the second mention is dropped and
# the verb takes the adverb instead.
NAME_FIXES = [
    (re.compile(r"([^<>]{2,120}) online – play \1 free, no download"),
     "\\1 online – play free, no download"),
    (re.compile(r"([^<>]{2,120}) en ligne – jouez à \1 gratuit, sans téléchargement"),
     "\\1 en ligne – jouez gratuitement, sans téléchargement"),
    (re.compile(r"([^<>]{2,120}) عبر الإنترنت – العب \1 مجاناً وبدون تحميل"),
     "\\1 عبر الإنترنت – العب مجاناً وبدون تحميل"),
]




TEXT_FIXES = [
    ("a dark stone grid seven squares wide", "a dark stone grid eight squares wide"),
    ("an eight-wide grid of green turtles", "a seven-wide grid of green turtles"),
    ("an eight-wide grid of turtles", "a seven-wide grid of turtles"),
    # underwater: the frame shows a seven by seven board and five kinds of tile, the red crab
    # appearing once, in the second row. The page said four kinds and eight by eight.
    ("Four kinds fill the grid: green turtles seen from above, purple octopuses, yellow starfish and red seahorses.",
     "Five kinds fill the grid: green turtles seen from above, purple octopuses, yellow starfish, "
     "red seahorses and red crabs, the crab appearing once, in the second row."),
    ("Four kinds: green turtles, purple octopuses, yellow starfish and red seahorses.",
     "Five kinds: green turtles, purple octopuses, yellow starfish, red seahorses and red crabs, "
     "the crab appearing once, in the second row."),
    ("eight wide and eight deep", "seven wide and seven deep"),
    ("Quatre sortes remplissent la grille : des tortues vertes vues de dessus, des pieuvres violettes, "
     "des étoiles de mer jaunes et des hippocampes rouges.",
     "Cinq sortes remplissent la grille : des tortues vertes vues de dessus, des pieuvres violettes, "
     "des étoiles de mer jaunes, des hippocampes rouges et des crabes rouges, le crabe "
     "n'apparaissant qu'une fois, au deuxième rang."),
    ("Quatre sortes : des tortues vertes, des pieuvres violettes, des étoiles de mer jaunes et des hippocampes rouges.",
     "Cinq sortes : des tortues vertes, des pieuvres violettes, des étoiles de mer jaunes, "
     "des hippocampes rouges et des crabes rouges, le crabe n'apparaissant qu'une fois, au deuxième rang."),
    ("huit cases de large et huit de haut", "sept cases de large et sept de haut"),
    ("large de huit avec des tortues", "large de sept avec des tortues"),
    ("أربعة أنواع تملأ الشبكة: سلاحف خضراء منظور إليها من أعلى، وأخطبوطات بنفسجية، "
     "ونجوم بحر صفراء، وأفراس بحر حمراء.",
     "خمسة أنواع تملأ الشبكة: سلاحف خضراء منظور إليها من أعلى، وأخطبوطات بنفسجية، "
     "ونجوم بحر صفراء، وأفراس بحر حمراء، وسرطانات حمراء، والسرطان يظهر مرة واحدة في الصف الثاني."),
    ("أربعة أنواع: سلاحف خضراء، وأخطبوطات بنفسجية، ونجوم بحر صفراء، وأفراس بحر حمراء.",
     "خمسة أنواع: سلاحف خضراء، وأخطبوطات بنفسجية، ونجوم بحر صفراء، وأفراس بحر حمراء، "
     "وسرطانات حمراء، والسرطان يظهر مرة واحدة في الصف الثاني."),
    ("ثمانية عرضًا وثمانية طولًا", "سبعة عرضًا وسبعة طولًا"),
    ("وشبكة بعرض ثمانية فيها سلاحف وأخطبوطات", "وشبكة بعرض سبعة فيها سلاحف وأخطبوطات"),
    ("وشبكة بعرض ثمانية فيها سلاحف خضراء", "وشبكة بعرض سبعة فيها سلاحف خضراء"),
    # jewel-blocks: the page leaned on what "the provider" says. The frame is the evidence;
    # the shape names and the endless-play line stay, the attribution goes.
    ("The provider calls them classic block shapes.", "Those are the classic block shapes."),
    ("The provider calls it a logical arcade challenge built on classic block shapes, with endless "
     "play and a high score to beat.",
     "It is a logical arcade challenge built on classic block shapes, with endless play and a high "
     "score to beat."),
    ("because they are the shapes the provider means by classic blocks",
     "because they are the shapes the tray deals"),
    ("and the provider describes the loop as playing endlessly to beat your high score and collect rewards",
     "and the loop is playing endlessly to beat your high score and collect rewards"),
    ("and the provider describes the aim as beating your high score",
     "and the aim is beating your high score"),
    ("The provider also mentions skins, which change how the game looks rather than how it plays.",
     "Skins change how the game looks rather than how it plays."),
    ("and the provider's line about playing endlessly is about starting another one rather than about "
     "a long session",
     "and endless play means starting another game rather than a long session"),
]


def fix_h1_name(s):
    """Drop the repeated game name from the page h1.

    Applied to the h1 text only: the pattern carries a backreference, and running it over a whole
    page costs more than the page is worth (a 90KB document took the build from seconds to minutes).
    """
    m = re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S)
    if not m:
        return s
    txt = m.group(1)
    for pat, rep in NAME_FIXES:
        fixed = pat.sub(rep, txt)
        if fixed != txt:
            return s[:m.start(1)] + fixed + s[m.end(1):]
    return s


def fix_random_pill(s, lang):
    """Make the home page's Random game pill actually random.

    It was a hard link to one game, so every load gave the same one. The published slugs are
    carried on the element and a few lines of script pick one per load and per click; unpublished
    pages are not in ORDER, so they can never be chosen.
    """
    if 'id="rnd"' not in s:
        return s
    base = "/" if lang == "" else "/%s/" % lang
    urls = [base + "game/%s/" % g["slug"] for g in ORDER]
    arr = '["' + '","'.join(urls) + '"]'
    m = re.search(r'<a class="pill" href="[^"]*" id="rnd"', s)
    if not m:
        return s
    tag = '<a class="pill" href="%s" id="rnd" data-rnd=\'%s\'' % (urls[0], arr)
    s = s[:m.start()] + tag + s[m.end():]
    script = (
        "<script>(function(){var a=document.getElementById('rnd');if(!a)return;"
        "var L=JSON.parse(a.getAttribute('data-rnd'));"
        "function pick(){return L[Math.floor(Math.random()*L.length)];}"
        "a.setAttribute('href',pick());"
        "a.addEventListener('click',function(e){e.preventDefault();window.location.assign(pick());});"
        "})();</script>"
    )
    i = s.rfind("</body>")
    if i > 0:
        s = s[:i] + script + s[i:]
    return s


def write_out(path, s):
    if NOINDEX and path.endswith(".html"):
        s = re.sub(r'<meta name="robots" content="[^"]*">',
                   '<meta name="robots" content="noindex,nofollow">', s, count=1)
    if path.endswith('.html'):
        for _old, _new in TAB_ICONS:
            s = s.replace(_old, _new)
        for _old, _new in TEXT_FIXES:
            s = s.replace(_old, _new)
        s = fix_h1_name(s)
    if path in ("index.html", "ar/index.html", "fr/index.html"):
        lang = "" if path == "index.html" else path.split("/")[0]
        s = fix_random_pill(s, lang)
    if path.endswith('.html') and CHIPS_JS not in s:
        s = s.replace('</body>', CHIPS_JS + chr(10) + '</body>', 1)
    p = ROOT / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(s, encoding="utf-8")


def grid_block(cards, intro_html=None, split_mobile=6, split_desk=20, grid_id=None):
    """The tile grid, with the page intro inside it instead of above it.

    At 390 the paragraph sat between the count line and the grid and pushed the first
    tile below the fold. It now comes after two rows of tiles on mobile (three columns,
    so six tiles) and after two rows of ten on desktop. The heading and the count line
    stay where they were and every word of the paragraph stays on the page; only its
    position changes. Negative order values sort the leading tiles ahead of the
    paragraph, so the markup stays a single grid with no second wrapper.
    """
    open_tag = '<div class="b2-g"%s>' % (' id="%s"' % grid_id if grid_id else "")
    if not intro_html:
        return open_tag + "%s</div>" % "".join(cards)
    parts = []
    for i, c in enumerate(cards):
        if i < split_desk:
            c = c.replace('<a class="b2-c"', '<a class="b2-c" style="order:%d"'
                          % (-4 if i < split_mobile else -2), 1)
        parts.append(c)
    parts.insert(split_mobile, intro_html)
    return open_tag + "%s</div>" % "".join(parts)



# The home intro is written here rather than inherited from the old page: it must not
# describe the site as small or new, and it must not mention a shelf that no longer exists.
HOME_INTRO = {
 "en": "Box Games is a free online games portal you play in the browser: nothing to download, no account, no payment. A game opens in the page you are already on, so it is one tap away on a phone, a tablet or a computer. The shelves cover action, arcade, puzzle, racing, shooting, strategy and sports, boxing included, in English, Arabic and French. Each game has its own page with the controls, how to play, a few tips and a screenshot from inside the game.\n\n What makes the catalogue usable is what each page says before you press play: the controls in one line, whether the game wants a mouse, a keyboard or a finger, and a PC only mark on the ones a phone cannot run. Every game here was opened and watched starting before it was published, so the shelf does not carry a game that never loads. When a game opens with an advertisement, it closes on its own, and the page says so wherever we tested it. Pick a shelf above, or open All games to read the whole set in one list.",
 "ar": "بوكس جيمز بوابة ألعاب أونلاين مجانية تلعبها في المتصفح: بدون تحميل، وبدون حساب، وبدون دفع. اللعبة تفتح في الصفحة التي أنت فيها، فتصل إلى اللعب بلمسة واحدة على الهاتف أو الجهاز اللوحي أو الكمبيوتر. الأقسام تغطي الأكشن والأركيد والألغاز والسباقات والتصويب والاستراتيجية والرياضة ومنها الملاكمة، بالعربية والإنجليزية والفرنسية. ولكل لعبة صفحتها الخاصة بالتحكم وطريقة اللعب وبعض النصائح وصورة من داخل اللعبة.\n\n والذي يجعل الكتالوج صالحًا للاستخدام هو ما تقوله كل صفحة قبل أن تضغط تشغيل: التحكم في سطر واحد، وهل تحتاج اللعبة فأرة أو لوحة مفاتيح أو إصبعًا، وعلامة «كمبيوتر فقط» على ما لا يعمل على الهاتف. وكل لعبة هنا فُتحت ورُئيت وهي تبدأ قبل نشرها، فلا يضم الرف لعبة لا تُحمّل. وإذا بدأت اللعبة بإعلان فإنه يُغلق وحده، والصفحة تقول ذلك حيث جرّبناه. اختر رفًا من الأعلى، أو افتح «كل الألعاب» لقراءة المجموعة كلها في قائمة واحدة.",
 "fr": "Box Games est un portail de jeux en ligne gratuits, jouables directement dans le navigateur : rien à télécharger, pas de compte, pas de paiement. Le jeu s'ouvre dans la page où vous êtes déjà, donc il est à un tap sur un téléphone, une tablette ou un ordinateur. Les rayons couvrent l'action, l'arcade, la réflexion, la course, le tir, la stratégie et le sport, boxe comprise, en français, en arabe et en anglais. Chaque jeu a sa page avec les commandes, les règles, quelques astuces et une capture prise dans le jeu.\n\n Ce qui rend le catalogue utilisable, c'est ce que chaque page annonce avant de lancer : les commandes en une ligne, si le jeu se joue à la souris, au clavier ou au doigt, et une marque « PC uniquement » sur ceux qu'un téléphone ne peut pas faire tourner. Chaque jeu a été ouvert et regardé démarrer avant publication, donc l'étagère ne porte pas de jeu qui ne charge jamais. Quand un jeu s'ouvre sur une publicité, elle se ferme seule, et la page le dit là où nous l'avons testé. Choisissez un rayon ci-dessus, ou ouvrez Tous les jeux pour lire l'ensemble en une seule liste."
}

def build_home(lang):
    path = {"en": "index.html", "ar": "ar/index.html", "fr": "fr/index.html"}[lang]
    s = read_src(path)
    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    # kept blocks from the original home
    h1 = re.search(r'<h1 class="pageh1">.*?</h1>', s, re.S).group(0)
    ends_at = s.index('<div class="ends">')
    foot_at = s.index('<footer class="foot">')
    kept_tail = s[ends_at:foot_at]
    bnav_at = re.search(r'<nav class="bnav"', s).start()
    footer = s[foot_at:bnav_at]
    tail = s[bnav_at:]
    t = T[lang]
    out = [defer_gtag(head).replace("</head>", "<style>%s%s</style>%s\n</head>" % (CSS, EXTRA_CSS, EXTRA_JS)), body_open]
    out.append(head_common(lang, "home"))
    out.append(h1.replace('class="pageh1"', 'class="b2-ph1 b2-ph1v"'))
    out.append(chips(lang, "all"))
    out.append('<div class="b2-lead"><p><b>%d</b> %s, %s</p><a href="%s">%s</a></div>'
               % (COUNTS["all"], t["games"], t["install"],
                  "/games/" if lang == "en" else "/%s/games/" % lang, t["sort"]))
    # The owner set the order himself: the box games row is the second row of the grid, not a
    # block under it, and the front shelf itself carries a boxing game so anyone landing finds
    # one without scrolling. Both are one grid with order values, so nothing is duplicated.
    front = [BY[x] for x in FRONT_FIRST if x in BY]
    # The box games row draws its own tiles, so its games must not come round again in the
    # grid below it. First occurrence wins: front shelf, then the row, then the rest.
    front_slugs = {g["slug"] for g in front}
    row = [BY[x] for x in TAG_GAMES if x in BY and x not in front_slugs]
    row_slugs = {g["slug"] for g in row}
    seen = front_slugs | row_slugs
    rest = [g for g in ORDER if g["slug"] not in seen]
    # One grid, one tile size, everywhere: the front three, then the box games heading and its
    # tiles, then everything else, in DOM order. No order values, no separate strip - the strip
    # left two tiles stranded at 65% of a tablet row and 272px of a 1280 one.
    # The front shelf fills the rest of its own line before the heading: a heading right after two
    # tiles is a full-width row break, and it left eight empty slots across the top of a desktop row.
    seq = [card(g, lang, eager=True) for g in front]
    if row:
        # The front shelf fills one row of ten on a desktop and three rows of three on a phone,
        # because a keyboard game is hidden there. Ten cards with one keyboard game gives nine on
        # a phone: three full rows. Ten with two gives eight, and the empty cell that left read as
        # a broken tile. So at most one keyboard game is allowed into the front row.
        want = max(0, 10 - len(front))
        lead, seen_kb = [], any(g["slug"] in KB for g in front)
        for g in rest:
            if len(lead) >= want:
                break
            if g["slug"] in KB:
                if seen_kb:
                    continue
                seen_kb = True
            lead.append(g)
        seq += [card(g, lang) for g in lead]
        seq.append('<h2 class="b2-grph"><a href="%s">%s</a></h2>' % (tag_href(lang), TAG_LABEL[lang]))
        seq += [card(g, lang) for g in row]
        # The shelf holds boxing games and nothing else, so the catalogue must not carry on along the
        # same line: the first tile after it starts a new row. A short shelf is honest, padding it is not.
        # The lead skips a second keyboard game, so it is NOT a prefix of rest: slicing rest by
        # len(lead) re-emitted the last tile of the lead at the top of the catalogue, which is how
        # war-the-knights and worms-zone each appeared twice on the home grid. Exclude by slug.
        lead_slugs = {g["slug"] for g in lead}
        rest_cards = [card(g, lang) for g in rest if g["slug"] not in lead_slugs]
        if rest_cards:
            rest_cards[0] = rest_cards[0].replace('class="b2-c', 'class="b2-c b2-catstart', 1)
            # On a phone the grid is a wrapping flex row, where grid-column-start does nothing,
            # so the catalogue would run on beside the boxing shelf. The marker breaks the line
            # there, and does nothing at all at desktop widths.
            seq.append('<i class="b2-br" aria-hidden="true"></i>')
        seq += rest_cards
    else:
        seq += [card(g, lang) for g in rest]
    # The intro lives inside the tile grid so a short viewport (phone in landscape) can push it
    # below the games with one order value. Outside the grid it sat between the strapline and the
    # first row, and at 844x390 that put the first tile at y=338 - nothing above the fold was a game.
    out.append('<div class="b2-g"><p class="b2-intro">%s</p>%s</div>' % (HOME_INTRO[lang], "".join(seq)))
    out.append('<div class="homefoot">%s%s%s</div>' % (kept_tail, footer, tail))
    write_out(path, "".join(out))


# What each shelf actually holds, written for the page rather than reused from the
# deleted intro that claimed every game page lists keyboard controls.
PROSE = {
    "puzzle": {
        "en": "This shelf is the puzzle side of the portal: number and block puzzles, physics puzzles, sort-and-pour boards, and a few board classics such as checkers and tic-tac-toe. They reward looking before tapping rather than a fast hand.",
        "ar": "هذا الرف هو الجانب الذهني من البوابة: ألغاز الأرقام والمكعبات، وألغاز فيزيائية، ولوحات فرز وسكب، وقليل من ألعاب اللوح الكلاسيكية مثل الداما وإكس أو. ويكافئ النظر قبل الضغط لا سرعة اليد.",
        "fr": "Cette étagère est le versant réflexion du portail : puzzles de chiffres et de blocs, casse-têtes physiques, plateaux à trier et à verser, et quelques classiques comme les dames et le morpion. Ils récompensent le fait de regarder avant de toucher, pas la vitesse de la main.",
    },
    "arcade": {
        "en": "The arcade shelf holds the fast ones: runners, racers, sports games, online arenas and shooters, and each game page says what a game needs before you press play.",
        "ar": "رف الأركيد يحمل السريع: ألعاب الجري والسباقات والرياضة وساحات الأونلاين وألعاب التصويب، وكل صفحة لعبة تقول ما تحتاجه اللعبة قبل الضغط على زر اللعب.",
        "fr": "L'étagère arcade tient les jeux rapides : courses, sports, arènes en ligne et jeux de tir, et chaque page de jeu indique ce qu'il faut avant de lancer la partie.",
    },
    "action": {
        "en": "The action shelf: parkour runs, jumpers, skaters and stickman fights. Short, physical games where the point is movement and timing.",
        "ar": "رف الأكشن: جري وقفز وتزلّج وقتال ستيكمان. ألعاب سريعة وحركية، جوهرها الحركة والتوقيت.",
        "fr": "L'étagère action : courses de parkour, sauts, glisse et combats de stickmen. Des jeux courts et physiques où tout est mouvement et timing.",
    },
    "sports": {
        "en": "Sport in the browser: football, basketball, golf, tennis, pool and boxing. Real sports rather than shooters with a ball in them.",
        "ar": "الرياضة في المتصفح: كرة القدم وكرة السلة والغولف والتنس والبلياردو والملاكمة. رياضة حقيقية لا ألعاب تصويب فيها كرة.",
        "fr": "Le sport dans le navigateur : football, basket, golf, tennis, billard et boxe. Du vrai sport, pas des jeux de tir avec un ballon.",
    },
    "racing": {
        "en": "Racing and driving: hill climbs, drag strips, motorbikes and parking challenges.",
        "ar": "السباقات والقيادة: صعود التلال، وسباقات الدراغ، والدراجات، وتحديات الركن.",
        "fr": "Course et conduite : montées de colline, dragsters, motos et défis de stationnement.",
    },
    "shooting": {
        "en": "Shooting games: war fronts, snipers and gunfight arenas.",
        "ar": "ألعاب التصويب: جبهات حرب وقنّاصة وساحات مواجهات.",
        "fr": "Jeux de tir : fronts de guerre, snipers et arènes de duels.",
    },
    "strategy": {
        "en": "Strategy: build, plan and out-think the board before you move.",
        "ar": "الاستراتيجية: ابنِ وخطّط واسبق الخصم في اللوح قبل أن تتحرك.",
        "fr": "Stratégie : construire, planifier et déjouer le plateau avant de jouer.",
    },
    "two-player": {
        "en": "Games built for two people on one device, taking turns or sharing the screen.",
        "ar": "ألعاب مصممة لشخصين على جهاز واحد، بالأدوار أو بتقاسم الشاشة.",
        "fr": "Des jeux conçus pour deux personnes sur un seul appareil, au tour par tour ou à écran partagé.",
    },
}

CAT_TITLE = {
 "en": {"action": "Free Action Games Online, No Download | Box Games",
        "arcade": "Free Arcade Games Online, No Download | Box Games",
        "puzzle": "Free Puzzle and Brain Games Online | Box Games",
        "sports": "Free Sports Games Online, No Download | Box Games",
        "racing": "Free Racing Games Online, No Download | Box Games",
        "shooting": "Free Shooting Games Online, No Download | Box Games",
        "strategy": "Free Strategy Games Online, No Download | Box Games",
        "two-player": "Free Two Player Games Online, No Download | Box Games"},
 "ar": {"action": "\u0623\u0644\u0639\u0627\u0628 \u0623\u0643\u0634\u0646 \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "arcade": "\u0623\u0644\u0639\u0627\u0628 \u0623\u0631\u0643\u064a\u062f \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "puzzle": "\u0623\u0644\u0639\u0627\u0628 \u0623\u0644\u063a\u0627\u0632 \u0648\u0630\u0643\u0627\u0621 \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "sports": "\u0623\u0644\u0639\u0627\u0628 \u0631\u064a\u0627\u0636\u0629 \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "racing": "\u0623\u0644\u0639\u0627\u0628 \u0633\u0628\u0627\u0642\u0627\u062a \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "shooting": "\u0623\u0644\u0639\u0627\u0628 \u062a\u0635\u0648\u064a\u0628 \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "strategy": "\u0623\u0644\u0639\u0627\u0628 \u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629 \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "two-player": "\u0623\u0644\u0639\u0627\u0628 \u0644\u0634\u062e\u0635\u064a\u0646 \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632"},
 "fr": {"action": "Jeux d'action gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games",
        "arcade": "Jeux d'arcade gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games",
        "puzzle": "Jeux de r\u00e9flexion gratuits en ligne | Box Games",
        "sports": "Jeux de sport gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games",
        "racing": "Jeux de course gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games",
        "shooting": "Jeux de tir gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games",
        "strategy": "Jeux de strat\u00e9gie gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games",
        "two-player": "Jeux \u00e0 deux gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games"},
}

CAT_DESC = {
 "en": {"action": "Parkour runs, jumpers, skaters and stickman fights: short action games built on movement and timing. No download, plays on a phone.",
        "arcade": "Fast, classic arcade games built on reflexes and focus: start a run in a second and try to beat your best score.",
        "puzzle": "Number and block puzzles, physics puzzles, sort-and-pour boards and board classics such as checkers and tic-tac-toe.",
        "sports": "Sports games in the browser: boxing, basketball, football, tennis, golf and pool. No download, works on a phone or a computer.",
        "racing": "Racing games you play in a browser tab: hill climbs, drag racing, motorbikes and parking challenges. No download, no account.",
        "shooting": "Shooting games in the browser: stickman fights, zombie waves and war fronts. Short rounds, quick to start, no download.",
        "strategy": "Strategy and tower defence games you play in the browser: place, plan, then hold the line. No download, no account.",
        "two-player": "Games built for two people on one device: take turns or share the screen. No download, works on a phone."},
 "ar": {"action": "\u062c\u0631\u064a \u0648\u0642\u0641\u0632 \u0648\u062a\u0632\u0644\u062c \u0648\u0642\u062a\u0627\u0644 \u0633\u062a\u064a\u0643\u0645\u0627\u0646: \u0623\u0644\u0639\u0627\u0628 \u0623\u0643\u0634\u0646 \u0642\u0635\u064a\u0631\u0629 \u062c\u0648\u0647\u0631\u0647\u0627 \u0627\u0644\u062d\u0631\u0643\u0629 \u0648\u0627\u0644\u062a\u0648\u0642\u064a\u062a\u060c \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 \u0648\u062a\u064f\u0644\u0639\u0628 \u0639\u0644\u0649 \u0627\u0644\u0647\u0627\u062a\u0641.",
        "arcade": "\u0623\u0644\u0639\u0627\u0628 \u0623\u0631\u0643\u064a\u062f \u0633\u0631\u064a\u0639\u0629 \u0645\u0628\u0646\u064a\u0629 \u0639\u0644\u0649 \u0631\u062f \u0627\u0644\u0641\u0639\u0644 \u0648\u0627\u0644\u062a\u0631\u0643\u064a\u0632: \u0627\u0628\u062f\u0623 \u0627\u0644\u062c\u0648\u0644\u0629 \u0641\u064a \u062b\u0627\u0646\u064a\u0629 \u0648\u062d\u0627\u0648\u0644 \u062a\u062d\u0637\u064a\u0645 \u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629 \u0644\u0643.",
        "puzzle": "\u0623\u0644\u063a\u0627\u0632 \u0623\u0631\u0642\u0627\u0645 \u0648\u0645\u0643\u0639\u0628\u0627\u062a\u060c \u0648\u0623\u0644\u063a\u0627\u0632 \u0641\u064a\u0632\u064a\u0627\u0626\u064a\u0629\u060c \u0648\u0644\u0648\u062d\u0627\u062a \u0641\u0631\u0632 \u0648\u0633\u0643\u0628\u060c \u0648\u0643\u0644\u0627\u0633\u064a\u0643\u064a\u0627\u062a \u0645\u062b\u0644 \u0627\u0644\u062f\u0627\u0645\u0627 \u0648\u0625\u0643\u0633 \u0623\u0648.",
        "sports": "\u0623\u0644\u0639\u0627\u0628 \u0631\u064a\u0627\u0636\u0629 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d: \u0645\u0644\u0627\u0643\u0645\u0629 \u0648\u0643\u0631\u0629 \u0633\u0644\u0629 \u0648\u0643\u0631\u0629 \u0642\u062f\u0645 \u0648\u062a\u0646\u0633 \u0648\u063a\u0648\u0644\u0641 \u0648\u0628\u064a\u0644\u064a\u0627\u0631\u062f\u0648\u060c \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644.",
        "racing": "\u0623\u0644\u0639\u0627\u0628 \u0633\u0628\u0627\u0642\u0627\u062a \u0641\u064a \u062a\u0628\u0648\u064a\u0628 \u0627\u0644\u0645\u062a\u0635\u0641\u062d: \u062a\u0633\u0644\u0642 \u062a\u0644\u0627\u0644 \u0648\u0633\u0628\u0627\u0642 \u0633\u0631\u064a\u0639 \u0648\u062f\u0631\u0627\u062c\u0627\u062a \u0648\u062a\u062d\u062f\u064a\u0627\u062a \u0631\u0643\u0646 \u0627\u0644\u0633\u064a\u0627\u0631\u0627\u062a\u060c \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644.",
        "shooting": "\u0623\u0644\u0639\u0627\u0628 \u062a\u0635\u0648\u064a\u0628 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d: \u0642\u062a\u0627\u0644 \u0633\u062a\u064a\u0643\u0645\u0627\u0646 \u0648\u0645\u0648\u062c\u0627\u062a \u0632\u0648\u0645\u0628\u064a \u0648\u062c\u0628\u0647\u0627\u062a \u062d\u0631\u0628\u064a\u0629\u060c \u062c\u0648\u0644\u0627\u062a \u0642\u0635\u064a\u0631\u0629 \u0648\u0628\u062f\u0627\u064a\u0629 \u0633\u0631\u064a\u0639\u0629.",
        "strategy": "\u0623\u0644\u0639\u0627\u0628 \u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629 \u0648\u062f\u0641\u0627\u0639 \u0639\u0646 \u0627\u0644\u0623\u0628\u0631\u0627\u062c \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d: \u0631\u062a\u0651\u0628 \u062b\u0645 \u062e\u0637\u0651\u0637 \u062b\u0645 \u0627\u062d\u0641\u0638 \u0627\u0644\u062e\u0637\u060c \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644.",
        "two-player": "\u0623\u0644\u0639\u0627\u0628 \u0645\u0635\u0645\u0645\u0629 \u0644\u0634\u062e\u0635\u064a\u0646 \u0639\u0644\u0649 \u062c\u0647\u0627\u0632 \u0648\u0627\u062d\u062f: \u0628\u0627\u0644\u0623\u062f\u0648\u0627\u0631 \u0623\u0648 \u0628\u062a\u0642\u0627\u0633\u0645 \u0627\u0644\u0634\u0627\u0634\u0629\u060c \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644."},
 "fr": {"action": "Courses de parkour, sauteurs, skateurs et combats de stickmen : des jeux d'action courts, faits de mouvement et de timing. Sans t\u00e9l\u00e9chargement.",
        "arcade": "Des jeux d'arcade rapides et classiques, fond\u00e9s sur les r\u00e9flexes : une partie d\u00e9marre en une seconde, \u00e0 vous de battre votre score.",
        "puzzle": "Puzzles de chiffres et de blocs, casse-t\u00eates physiques, plateaux \u00e0 trier et \u00e0 verser, et des classiques comme les dames et le morpion.",
        "sports": "Des jeux de sport dans le navigateur : boxe, basket, football, tennis, golf et billard. Sans t\u00e9l\u00e9chargement, sur t\u00e9l\u00e9phone ou ordinateur.",
        "racing": "Des jeux de course dans un onglet : mont\u00e9es en c\u00f4te, dragster, motos et d\u00e9fis de stationnement. Sans t\u00e9l\u00e9chargement.",
        "shooting": "Des jeux de tir dans le navigateur : combats de stickmen, vagues de zombies et fronts de guerre. Parties courtes, d\u00e9part imm\u00e9diat.",
        "strategy": "Des jeux de strat\u00e9gie et de tower defense dans le navigateur : placer, pr\u00e9voir, puis tenir la ligne. Sans t\u00e9l\u00e9chargement.",
        "two-player": "Des jeux pens\u00e9s pour deux personnes sur un seul appareil : au tour par tour ou \u00e0 \u00e9cran partag\u00e9. Sans t\u00e9l\u00e9chargement."},
}


def retarget_head(s, lang, path_for, title, desc):
    """Give a page its own title, description, canonical and language alternates.

    The shelf pages that were born from the saved source carried the Arcade page's
    title, description and canonical, so seven of the eight shelves told Google they
    were the Arcade page. Every field that names the page is rewritten here.
    """
    s = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % title, s, count=1, flags=re.S)
    for pat in (r'(<meta name="description" content=")[^"]*(")',
                r'(<meta property="og:description" content=")[^"]*(")',
                r'(<meta name="twitter:description" content=")[^"]*(")'):
        s = re.sub(pat, lambda m: m.group(1) + desc + m.group(2), s, count=1)
    for pat in (r'(<meta property="og:title" content=")[^"]*(")',
                r'(<meta name="twitter:title" content=")[^"]*(")'):
        s = re.sub(pat, lambda m: m.group(1) + title + m.group(2), s, count=1)
    s = re.sub(r'<link rel="canonical" href="[^"]+"',
               '<link rel="canonical" href="%s"' % path_for(lang), s, count=1)
    s = re.sub(r'(<link rel="alternate" hreflang=")(en|ar|fr|x-default)(" href=")[^"]+(")',
               lambda m: m.group(1) + m.group(2) + m.group(3)
               + path_for("en" if m.group(2) in ("en", "x-default") else m.group(2)) + m.group(4), s)
    s = re.sub(r'(<meta property="og:url" content=")[^"]+(")',
               lambda m: m.group(1) + path_for(lang) + m.group(2), s, count=1)
    return s


# A big list ships its first 60 tiles as markup and carries the rest as one compact
# inline list that the page turns into cards as the reader scrolls. The weight that goes
# away is the markup, not the links: every game past the first 60 also sits in a <noscript>
# list of plain links, so a crawler or a reader with scripting off still reaches all of them.
PAGE_SIZE = 60
MORE_LABEL = {"en": "Show more games", "ar": "اعرض المزيد من الألعاب", "fr": "Afficher plus de jeux"}
# A long list says how long it is. A phone visitor who scrolls 60 tiles otherwise has no way to
# know the shelf holds 212. The number in the first <b> is the one the loader updates.
LANG_PREFIX = {"en": "", "ar": "/ar", "fr": "/fr"}
SHOWN_LINE = {"en": 'Showing <b id="b2shn">%d</b> of <b>%d</b>',
         "ar": 'يظهر <b id="b2shn">%d</b> من <b>%d</b>',
         "fr": 'Affichage de <b id="b2shn">%d</b> sur <b>%d</b>'}

MORE_JS = ("<script>(function(){"
           "var host=document.getElementById('b2more'),data=document.getElementById('b2rest'),"
           "grid=document.getElementById('b2g');"
           "if(!host||!data||!grid)return;"
           "var items=null,at=0,busy=false;"
           "function mk(it){var a=document.createElement('a');"
           "a.className='b2-c'+(it[2]?' kb':'');a.href='__GP__'+it[0]+'/';"
           "var art=document.createElement('span');art.className='b2-art'+(it[3]?' bx':'');"
           "var im=document.createElement('img');"
           "var v=it[5]||'v2';"
           "im.src='/assets/icons/v2/'+it[0]+'-240.webp';"
           "im.srcset='/assets/icons/v2/'+it[0]+'-120.webp 120w, /assets/icons/v2/'+it[0]+'-240.webp 240w';"
           "im.sizes='(min-width:760px) 9vw, 30vw';im.alt=it[1];im.width=240;im.height=240;"
           "im.loading='lazy';im.decoding='async';art.appendChild(im);"
           "var nm=document.createElement('span');nm.className='b2-nm'+(it[4]?' long':'');"
           "nm.textContent=it[1];a.appendChild(art);a.appendChild(nm);return a;}"
           "function load(){if(busy||!items)return;busy=true;"
           "var f=document.createDocumentFragment(),end=Math.min(at+60,items.length);"
           "for(var i=at;i<end;i++)f.appendChild(mk(items[i]));at=end;grid.appendChild(f);"
           "var sn=document.getElementById('b2shn');if(sn)sn.textContent=__PS__+at;"
           "if(at>=items.length){host.parentNode.removeChild(host);return;}"
           "busy=false;setTimeout(tick,0);}"
           "function tick(){if(!items||!host.parentNode)return;"
           "var r=host.getBoundingClientRect();"
           "if(r.top<window.innerHeight+300)load();}"
           "function init(){try{items=JSON.parse(data.textContent)}catch(e){items=[]}"
           "if(!items||!items.length){host.parentNode.removeChild(host);return;}"
           "host.addEventListener('click',load);"
           "window.addEventListener('scroll',tick,{passive:true});"
           "window.addEventListener('resize',tick);"
           "setTimeout(tick,60);}"
           "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();"
           "})();</script>")


def paged_tail(games, lang):
    """The rest of a long list: compact data, a scroll trigger, and a no-JS link list."""
    rest = games[PAGE_SIZE:]
    if not rest:
        return ""
    items = [[g["slug"], g["name"][lang], 1 if g["slug"] in KB else 0,
              1 if g["slug"] in TAG_OF else 0, 1 if len(g["name"][lang]) > 26 else 0,
              icon_ver(g["slug"])] for g in rest]
    data = json.dumps(items, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    nos = "".join('<li><a href="%sgame/%s/">%s</a></li>' % (LANG_PREFIX[lang] + "/", g["slug"], esc(g["name"][lang])) for g in rest)
    shown = SHOWN_LINE[lang] % (PAGE_SIZE, len(games))
    js = MORE_JS.replace("__PS__", str(PAGE_SIZE)).replace("__GP__", LANG_PREFIX[lang] + "/game/")
    return ('<p class="b2-shown" id="b2shown">%s</p>'
            '<div id="b2more"><button type="button" class="b2-more">%s</button></div>'
            '<script type="application/json" id="b2rest">%s</script>'
            '<noscript><ul class="b2-nos">%s</ul></noscript>%s'
            % (shown, MORE_LABEL[lang], data, nos, js))


def build_cat(lang, cat):
    path = {"en": "category/%s/index.html", "ar": "ar/category/%s/index.html",
            "fr": "fr/category/%s/index.html"}[lang] % cat
    s = read_cat_src(lang, cat)
    s = retarget_head(s, lang,
                      lambda l: "https://boxgames.online/" + ("" if l == "en" else l + "/")
                      + "category/%s/" % cat,
                      CAT_TITLE[lang][cat], CAT_DESC[lang][cat])
    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    h1 = re.search(r"<h1[^>]*>.*?</h1>", s, re.S).group(0)
    foot_at = s.index('<footer class="foot">')
    bnav_at = re.search(r'<nav class="bnav"', s).start()
    footer = s[foot_at:bnav_at]
    tail = s[bnav_at:]
    t = T[lang]
    games = ([g for g in ORDER if g.get("tp") or g["cat"] == "two-player"] if cat == "two-player"
             else [g for g in ORDER if g["cat"] == cat])
    out = [defer_gtag(head).replace("</head>", "<style>%s%s</style>%s\n</head>" % (CSS, EXTRA_CSS, EXTRA_JS)), body_open]
    out.append(head_common(lang, "cat", cat))
    out.append(h1.replace("<h1", '<h1 class="b2-ph1 b2-ph1v"', 1) if "<h1 class=" not in h1
               else re.sub(r'class="[^"]*"', 'class="b2-ph1 b2-ph1v"', h1, count=1))
    out.append(chips(lang, cat))
    out.append('<div class="b2-lead"><p><b>%d</b> %s, %s</p><a href="%s">%s</a></div>'
               % (len(games), t["games"], t["install"],
                  "/games/" if lang == "en" else "/%s/games/" % lang, t["all"]))
    intro = lede(s)
    # no category shelf publishes an intro: the one that existed claimed every game page lists
    # keyboard controls, which 101 of the 144 English pages never do, and the owner chose to
    # delete the block everywhere rather than write new copy for the other shelves (7 Dec)
    del intro
    out.append('<p class="b2-catprose">%s</p>' % PROSE[cat][lang])
    if cat == "sports":
        out.append('<p class="b2-taglink"><a href="%s">%s</a></p>' % (tag_href(lang), TAG_LABEL[lang]))
    if cat == "puzzle":
        out.append('<p class="b2-taglink">%s</p>' % " · ".join(
            '<a href="%s">%s</a>' % (tag_href(lang, slug), label[lang]) for slug, label in PUZZLE_TAGS))
    cards = [card(g, lang, eager=(i < 6)) for i, g in enumerate(games)]
    out.append('<div class="b2-g" id="b2g">%s</div>' % "".join(cards[:PAGE_SIZE]))
    out.append(paged_tail(games, lang))
    out.append('<div class="homefoot">%s%s</div>' % (footer, tail))
    write_out(path, "".join(out))


def build_all(lang):
    path = {"en": "games/index.html", "ar": "ar/games/index.html", "fr": "fr/games/index.html"}[lang]
    s = read_src(path)
    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    h1 = re.search(r"<h1[^>]*>.*?</h1>", s, re.S).group(0)
    lede = re.search(r'<p class="lede">.*?</p>', s, re.S)
    lede = lede.group(0) if lede else ""
    foot_at = s.index('<footer class="foot">')
    bnav_at = re.search(r'<nav class="bnav"', s).start()
    footer = s[foot_at:bnav_at]
    tail = s[bnav_at:]
    t = T[lang]
    if "<h1 class=" in h1:
        h1 = re.sub(r'class="[^"]*"', 'class="b2-ph1 b2-ph1v"', h1, count=1)
    else:
        h1 = h1.replace("<h1", '<h1 class="b2-ph1 b2-ph1v"', 1)
    out = [defer_gtag(head).replace("</head>", "<style>%s%s</style>%s\n</head>" % (CSS, EXTRA_CSS, EXTRA_JS)), body_open]
    out.append(head_common(lang, "games"))
    out.append(h1)
    out.append(chips(lang, "all"))
    out.append('<div class="b2-lead"><p><b>%d</b> %s, %s</p></div>'
               % (COUNTS["all"], t["games"], t["install"]))
    # Every game in the catalogue is in the markup, not the first sixty with the rest behind a
    # scroll handler. This is the page whose whole job is to hold the set: a listing that only
    # grows when a script runs shows a fraction of the catalogue to anyone whose script does not
    # run, and the eight games the owner publishes were among the ones it never reached.
    cards = [card(g, lang, eager=(i < 6)) for i, g in enumerate(ORDER)]
    out.append(grid_block(cards,
                          lede.replace('class="lede"', 'class="b2-sub"') if lede else None,
                          grid_id="b2g"))
    out.append('<div class="homefoot">%s%s</div>' % (footer, tail))
    write_out(path, "".join(out))


# The "turn your phone upright" cue is a static line, and it is wrong on any game the GamePix feed
# marks orientation "all": those reflow and fill the frame in both orientations, so nothing needs
# turning. Checked against https://feeds.gamepix.com/v2/json?sid=99N79 (17,984 items, 7 Dec 2026):
# of the 73 cue-carrying pages that are GamePix games, these 10 are marked "all"; the other 63 are
# portrait (60) or landscape (3), where the pillar-boxing or letterboxing is real.
CUE_LIES = {
    "connect-3", "everything-forge", "gravity-merge", "laser-maze", "merge-dragons",
    "nut-sort-color-puzzle-game", "pour-coffee", "puzzle-drive", "vinyl-sort", "watermelon-merging",
}

# One page carries the mirror line instead of the upright one: my-parking-lot is marked orientation "all"
# by the feed but built with a portrait frame, so its only cue tells the reader to turn the phone
# sideways, in portrait and again in its notice card on a landscape screen. Same lie, other direction.
TURN_CUE_LIES = {"my-parking-lot"}


def attr(v):
    return esc(v).replace('"', "&quot;")


# /search/ was a standalone page the generator never touched: 144 tiles typed into the file, so it
# would have gone stale the moment the catalogue changed. It is a built page now, its tile set comes
# from the same ORDER the rest of the site is built from, and its own filter script is carried over
# unchanged so ?q= and the live filtering behave exactly as before.
def build_search(lang):
    path = {"en": "search/index.html", "ar": "ar/search/index.html", "fr": "fr/search/index.html"}[lang]
    s = read_src(path)
    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    h1 = re.search(r"<h1[^>]*>.*?</h1>", s, re.S).group(0)
    if "<h1 class=" in h1:
        h1 = re.sub(r'class="[^"]*"', 'class="b2-ph1 b2-ph1v"', h1, count=1)
    else:
        h1 = h1.replace("<h1", '<h1 class="b2-ph1 b2-ph1v"', 1)
    src_input = re.search(r"<input[^>]*id=\"q\"[^>]*>", s)
    src_html = src_input.group(0) if src_input else ""
    ph = re.search(r'placeholder="([^"]*)"', src_html)
    placeholder = ph.group(1) if ph else "Search"
    al = re.search(r'aria-label="([^"]*)"', src_html)
    aria = al.group(1) if al else placeholder
    none_el = re.search(r'<p id="none".*?</p>', s, re.S).group(0)
    scripts = [m.group(0) for m in re.finditer(r"<script>.*?</script>", s, re.S)]
    keep = [x for x in scripts if "bg_lang" in x or "bg_engine_ok" in x or "getElementById('q')" in x]
    foot_at = s.index('<footer class="foot">')
    bnav_at = re.search(r'<nav class="bnav"', s).start()
    footer = s[foot_at:bnav_at]
    tail = s[bnav_at:]
    # the source page's own filter script rides in the tail after the bottom nav and would
    # fight the new one, so it comes out here
    tail = re.sub(r"<script>.*?</script>",
                  lambda m: "" if "getElementById('q')" in m.group(0) else m.group(0),
                  tail, flags=re.S)
    # The page carries the first 60 tiles as markup so it paints with something in it, and
    # the whole catalogue as one JSON index it fetches the first time somebody types. A
    # <noscript> list keeps every game link crawlable and reachable without scripting.
    tiles = []
    for g in ORDER:
        nm = g["name"][lang]
        tiles.append('<a class="icard%s" data-name="%s" href="%sgame/%s/">'
                     '<img src="/assets/icons/v2/%s-120.webp" srcset="/assets/icons/v2/%s-120.webp 120w, '
                     '/assets/icons/v2/%s-240.webp 240w" sizes="(min-width:700px) 112px, 84px" alt="%s" '
                     'width="120" height="120" loading="lazy" decoding="async"><span class="nm">%s</span></a>'
                     % (" kb" if g["slug"] in KB else "", attr(nm.lower()), LANG_PREFIX[lang] + "/",
                        g["slug"], g["slug"], g["slug"], g["slug"], attr(nm), esc(nm)))
    index = [[g["slug"], g["name"][lang], 1 if g["slug"] in KB else 0, icon_ver(g["slug"])] for g in ORDER]
    idx_path = ROOT / "assets" / "data" / ("search-%s.json" % lang)
    idx_path.parent.mkdir(parents=True, exist_ok=True)
    idx_path.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    nos = "".join('<li><a href="%sgame/%s/">%s</a></li>' % (LANG_PREFIX[lang] + "/", g["slug"], esc(g["name"][lang])) for g in ORDER[PAGE_SIZE:])
    out = [defer_gtag(head).replace("</head>", "<style>%s%s</style>%s\n</head>" % (CSS, EXTRA_CSS, EXTRA_JS)), body_open]
    out.append(head_common(lang, "search"))
    out.append(h1)
    out.append('<form class="b2-sform" role="search" action="/%ssearch/" method="get">'
               '<input class="searchin" id="q" name="q" type="search" placeholder="%s" aria-label="%s" '
               'autocomplete="off"></form>' % ("" if lang == "en" else lang + "/", attr(placeholder), attr(aria)))
    out.append('<div class="igrid" id="res">%s</div>' % "".join(tiles[:PAGE_SIZE]))
    out.append(none_el)
    out.append('<noscript><ul class="b2-nos">%s</ul></noscript>' % nos)
    out.append("".join([x for x in keep if "getElementById('q')" not in x]))
    out.append(SEARCH_JS % {"idx": attr("/assets/data/search-%s.json" % lang), "n": len(index),
                       "gp": LANG_PREFIX[lang] + "/game/"})
    out.append('<div class="homefoot">%s%s</div>' % (footer, tail))
    # this page's own field sits directly under the header, so the header's box would be a second one
    out.append('<style>.b2-hd .b2-srch{display:none}</style>')
    write_out(path, "".join(out))


# /search/ filters one JSON index instead of a page full of tiles. The index is fetched the
# first time somebody types (and again never), so the page costs 60 tiles and one small file
# rather than 210 tiles of markup. ?q= still works, and an empty box shows the first 60.
SEARCH_JS = ("<script>(function(){"
             "var q=document.getElementById('q'),res=document.getElementById('res'),"
             "none=document.getElementById('none'),data=null,busy=false,"
             "idx='%(idx)s';"
             "function card(it){var a=document.createElement('a');a.className='icard'+(it[2]?' kb':'');"
             "a.setAttribute('data-name',it[1].toLowerCase());a.href='%(gp)s'+it[0]+'/';"
             "var im=document.createElement('img');"
             "var v=it[3]||'v2';"
             "im.src='/assets/icons/v2/'+it[0]+'-120.webp';"
             "im.srcset='/assets/icons/v2/'+it[0]+'-120.webp 120w, /assets/icons/v2/'+it[0]+'-240.webp 240w';"
             "im.sizes='(min-width:700px) 112px, 84px';im.alt=it[1];im.width=120;im.height=120;"
             "im.loading='lazy';im.decoding='async';"
             "var nm=document.createElement('span');nm.className='nm';nm.textContent=it[1];"
             "a.appendChild(im);a.appendChild(nm);return a;}"
             "function draw(){"
             "var v=q.value.trim().toLowerCase(),shown=0,f=document.createDocumentFragment();"
             "if(!v){res.innerHTML='';return;}"
             "for(var i=0;i<data.length;i++){"
             "if(data[i][1].toLowerCase().indexOf(v)>-1){f.appendChild(card(data[i]));shown++;"
             "if(shown>=120)break;}}"
             "res.innerHTML='';res.appendChild(f);none.hidden=shown>0;}"
             "function run(){if(data){draw();return;}"
             "if(busy)return;busy=true;"
             "fetch(idx).then(function(r){return r.json()}).then(function(j){data=j;busy=false;draw();})"
             ".catch(function(){busy=false;});}"
             "var initial=new URLSearchParams(location.search).get('q')||'';"
             "if(initial)q.value=initial;"
             "q.addEventListener('input',run);"
             "if(initial)run();"
             "})();</script>")

SEARCH_BTN = {"en": "Search", "ar": "ابحث", "fr": "Chercher"}

# The site is case-sensitive and /search/<anything> is not a page. When the 404 lands on an
# address that only differs by case, or that put a term after /search/, send it where it was
# going instead of showing a dead end. One hop only: the lowercased path never differs again.
RESCUE_JS = ("<script>(function(){try{"
             "var p=location.pathname,lang='',rest=p,m=p.match(/^\\/(ar|fr)(\\/.*)$/);"
             "if(m){lang='/'+m[1];rest=m[2];}"
             "var parts=rest.split('/').filter(Boolean);"
             "if(parts.length&&parts[0].toLowerCase()==='search'){"
             "var term=parts.slice(1).join(' ').trim();"
             "location.replace(lang+'/search/'+(term?'?q='+encodeURIComponent(term):''));return;}"
             "var low=p.toLowerCase();if(low!==p){location.replace(low+location.search);}"
             "}catch(e){}})();</script>")


def build_404(lang):
    path = {"en": "404.html", "ar": "ar/404.html", "fr": "fr/404.html"}[lang]
    s = read_src(path)
    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    h1 = re.search(r"<h1[^>]*>.*?</h1>", s, re.S).group(0)
    if "<h1 class=" in h1:
        h1 = re.sub(r'class="[^"]*"', 'class="b2-ph1 b2-ph1v"', h1, count=1)
    else:
        h1 = h1.replace("<h1", '<h1 class="b2-ph1 b2-ph1v"', 1)
    # the head carries two robots metas that contradict each other; a page that says index and
    # noindex at once is worse than either alone, so the 404 keeps only noindex,nofollow
    head = re.sub(r'\n?<meta name="robots" content="index,follow[^"]*">', '', head, count=1)
    head = re.sub(r'<meta name="robots" content="noindex[^"]*">',
                  '<meta name="robots" content="noindex,follow">', head, count=1)
    lede = re.search(r'<p class="lede">.*?</p>', s, re.S)
    cross = re.search(r'<p class="crosslinks">.*?</p>', s, re.S)
    bnav = re.search(r'<nav class="bnav".*?</nav>', s, re.S)
    home = "/" if lang == "en" else "/%s/" % lang
    games = "/games/" if lang == "en" else "/%s/games/" % lang
    search = "/search/" if lang == "en" else "/%s/search/" % lang
    # every link on the source page was relative ("" and games/ and search/), which resolves against
    # whatever broken address brought the reader here. The page is served at any depth, so its links
    # have to be absolute.
    def fix(block):
        block = block.replace('href="../assets/', 'href="/assets/')
        block = block.replace('src="../assets/', 'src="/assets/')
        for a, b in (('href=""', home), ('href="../"', home), ('href="games/"', games),
                     ('href="../games/"', games), ('href="search/"', search), ('href="../search/"', search)):
            block = block.replace(a, 'href="%s"' % b)
        return block
    out = [fix(defer_gtag(head).replace("</head>", "<style>%s%s</style>%s\n</head>" % (CSS, EXTRA_CSS, EXTRA_JS))), body_open]
    out.append(head_common(lang, "home"))
    out.append(h1)
    if lede:
        out.append(lede.group(0).replace('class="lede"', 'class="b2-intro"'))
    out.append('<form class="b2-nf" role="search" action="%s" method="get">'
               '<input class="b2-nf-q" type="search" name="q" placeholder="%s" aria-label="%s" autocomplete="off">'
               '<button class="b2-nf-b" type="submit">%s</button></form>'
               % (search, attr(T[lang]["search"]), attr(T[lang]["search"]), SEARCH_BTN[lang]))
    out.append('<p class="b2-nf-links"><a href="%s">%s</a> <span aria-hidden="true">·</span> '
               '<a href="%s">%s</a></p>' % (home, T[lang]["home"], games, T[lang]["all"]))
    out.append(chips(lang, "all"))
    if cross:
        out.append(fix(cross.group(0)))
    if bnav:
        out.append(fix(bnav.group(0)))
    out.append(RESCUE_JS)
    # the page carries its own search box, so the header's box would be a second one, and on this
    # page it inherits none of the search styling and paints as a bare white field
    out.append('<style>.b2-hd .b2-srch{display:none}</style>')
    out.append("</body></html>\n")
    # the 404 is served as 404.html, not as a /404 route, so its canonical, its hreflang set and
    # the language switch in its header pointed at three URLs that do not exist. A visitor could
    # click the language link and land on another 404.
    page = "".join(out)
    # /404.html itself answers 308 on the edge (Pages rewrites .html to the pretty route), so the
    # only URL that is a real destination here is the home page of the same language: a visitor who
    # switches language on a 404 wants the site, not another 404. The page is noindex,nofollow, so
    # the canonical and the alternates cost nothing by pointing there too.
    for pre in ("/fr", "/ar", ""):
        page = page.replace("boxgames.online%s/404\"" % pre, "boxgames.online%s/\"" % pre)
    write_out(path, page)


def page_article(s):
    """The per-game article the old page carried under its info card. It is a
    <div class="article"> on the pages that have one; on the rest it is the run of
    <h2 class="sec"> sections after the "More games you will like" rail. It stops at
    the faq, the footer or the bottom nav, so a page tail never rides along."""
    m = re.search(r'<div class="article">', s)
    if m:
        start = m.start()
    else:
        first = None
        for mm in re.finditer(r'<h2 class="sec">(.*?)</h2>', s, re.S):
            if 'More games you will like' in mm.group(1):
                continue
            first = mm.start()
            break
        if first is None:
            return ""
        start = first
        for mm in re.finditer(r'<p[\s>]', s[:first]):
            start = mm.start()
    end = len(s)
    for stop in ('<div class="faq"', '<footer', '<nav class="bnav"', '</main>', '<h2>More games'):
        t = s.find(stop, start + 1)
        if t > 0:
            end = min(end, t)
    return s[start:end].strip()


GLOBE_SVG = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" '
             'stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/>'
             '<path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>')


def lang_menu(hdr):
    """The language pills took 92px of a 390 bar and pushed the wordmark into the menu
    button, so the bar read "BOX GAM". They are a globe button with a menu behind it
    now: same three destinations, one control, and the wordmark keeps its width."""
    m = re.search(r'<span class="b2-lgs">(.*?)</span>', hdr, re.S)
    if not m:
        return hdr
    links = m.group(1).replace('>\u0639<', '>\u0639\u0631\u0628\u064a<')
    btn = ('<details class="b2-lang"><summary class="b2-lgb" aria-label="Language">%s</summary>'
           % GLOBE_SVG)
    menu = '<div class="b2-lmenu">%s</div></details>' % links
    return hdr[:m.start()] + btn + menu + hdr[m.end():]


def build_game(lang, g):
    path = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}[lang] % g["slug"]
    s = read_src(path)
    body_at = s.index("<body")
    head = s[:body_at]
    if g["slug"] in CATEGORY_FIX:
        head = head.replace('"genre": "Fun"', '"genre": "Arcade"')
        head = re.sub(r'(/category/)fun/', r'\\1arcade/', head)
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    h1 = re.search(r"<h1>.*?</h1>", s, re.S).group(0)
    lede = re.search(r'<p class="lede">.*?</p>', s, re.S)
    lede = lede.group(0) if lede else ""
    stage_at = s.index('<div class="stage')
    _sig_at = s.find('<div class="b2-sig')
    sig = s[_sig_at:stage_at] if 0 <= _sig_at < stage_at else ''
    aside_at = s.index('<aside class="side">')
    stage = s[stage_at:aside_at]
    if g["slug"] in CUE_LIES:
        stage = re.sub(r'\s*<p class="up-cue"[^>]*>.*?</p>', '', stage, count=1, flags=re.S)
    if g["slug"] in TURN_CUE_LIES:
        stage = re.sub(r'\s*<p class="turn-cue"[^>]*>.*?</p>', '', stage, count=1, flags=re.S)
    aside = s[aside_at:s.index("</aside>") + len("</aside>")]
    article_at = s.index('<div class="article">')
    foot_at = s.index('<footer class="foot">')
    article = s[article_at:foot_at]
    bnav_at = re.search(r'<nav class="bnav"', s).start()
    footer = s[foot_at:bnav_at]
    tail = s[bnav_at:]
    # facts from the page's own info rows, nothing added and nothing dropped
    rows = re.findall(r'<div class="info-row"><b>(.*?)</b><span>(.*?)</span></div>', aside, re.S)
    # a row whose value is the publisher's "not listed" is an empty field with an excuse in it:
    # the row goes, and the pad below keeps the strip's shape
    rows = [(a, b) for a, b in rows if b.strip() not in
            ("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur")]
    if g["slug"] in CATEGORY_FIX:
        rows = [(a, (LABEL[g["cat"]][lang] if a.strip() in ("Category", "Catégorie", "الفئة") else b)) for a, b in rows]
    if not any(a.strip().lower() == 'publisher' for a, _ in rows):
        _pub = PUBLISHERS.get(g['slug'])
        if _pub:
            rows = rows + [('Publisher', _pub)]
    facts = "".join('<div><b>%s</b><span>%s</span></div>' % (a, b) for a, b in rows)
    facts += '<div class="b2-fxpad" aria-hidden="true"></div>' * (-len(rows) % 3)
    cards = aside.split('<div class="info-card">')
    ctl_html = ""
    if len(cards) >= 3:                      # the last card is the controls card
        seg = cards[-1]
        seg = seg[:seg.rindex('</div>')]     # drop that card's own closing tag
        h2 = re.search(r'<h2>(.*?)</h2>', seg, re.S).group(1)
        seg = re.sub(r'^\s*<h2>.*?</h2>', '', seg, flags=re.S)
        ctl_html = '<div class="b2-ctl"><h2>%s</h2>%s</div>' % (h2, seg.rstrip())
    cat = g["cat"]
    same = [x for x in ORDER if x["cat"] == cat and x["slug"] != g["slug"]]
    if len(same) < 12:
        seen = {g["slug"]} | {x["slug"] for x in same}
        same += [x for x in ORDER if x["slug"] not in seen][:12 - len(same)]
    t = T[lang]
    head = re.sub(r"<style[^>]*>.*?</style>", "", head, flags=re.S)
    out = [defer_gtag(head).replace("</head>", "<style>%s%s%s</style>%s\n</head>" % (CSS, EXTRA_CSS, GAME_PATCH, EXTRA_JS)), body_open]
    cat_href = ("/category/%s/" % cat if lang == "en" else "/%s/category/%s/" % (lang, cat)) \
        if cat in CATS else ("/games/" if lang == "en" else "/%s/games/" % lang)
    _hdr = head_common(lang, "game", g["slug"])
    # the bar reads left to right as: menu, wordmark, language pills, search, theme. The menu button
    # used to sit after the search box, and the pills were pushed to the far edge by an auto margin
    # meant for a bar with no menu in front of them, which is why the pills vanished at 390.
    _hdr = _hdr.replace('<header class="b2-hd">', '<header class="b2-hd">' + MNUBTN, 1)
    _hdr = lang_menu(_hdr)
    if THM_HTML:
        _hdr = _hdr.replace("</header>", THM_HTML.replace('data-l="en"', 'data-l="%s"' % lang) + "</header>", 1)
    out.append(_hdr)
    out.append('<style>.b2-art{max-width:760px;margin:16px auto 0;padding:0 12px;font-size:13.5px;'
               'line-height:1.55;color:var(--mut)}'
               '.b2-art h2{font-size:15px;line-height:1.3;margin:18px 0 6px;color:var(--txt)}'
               '.b2-art p{margin:0 0 10px}.b2-art ul,.b2-art ol{margin:0 0 10px;padding-inline-start:20px}'
               '@media(min-width:760px){.b2-art{padding:0 24px}}</style>')
    out.append('<style>.b2-hd{gap:8px}'
               '.b2-hd .mnu-btn{flex:0 0 auto;width:30px;min-width:30px;padding:0}'
               '.b2-hd .b2-bm{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}'
               '.b2-lang{position:relative;flex:0 0 auto}'
               '.b2-lang>summary{list-style:none;width:30px;height:30px;display:grid;place-items:center;'
               'border:1px solid var(--line);border-radius:4px;color:var(--mut);cursor:pointer}'
               '.b2-lang>summary::-webkit-details-marker{display:none}'
               '.b2-lang[open]>summary{color:var(--txt);border-color:var(--acc)}'
               '.b2-lmenu{position:absolute;top:38px;inset-inline-start:0;z-index:40;min-width:132px;'
               'background:var(--card);border:1px solid var(--line);border-radius:10px;padding:5px;'
               'display:flex;flex-direction:column;gap:2px;box-shadow:0 10px 26px rgba(0,0,0,.22)}'
               '.b2-lmenu a{padding:7px 12px;border-radius:7px;font-size:13px;color:var(--txt);text-decoration:none}'
               '.b2-lmenu a:hover{background:var(--sf)}.b2-lmenu a.on{background:var(--sf);font-weight:700}'
               '@media (max-width:430px){.b2-hd{gap:6px;padding:0 8px}'
               '.b2-hd .b2-bm{font-size:12px;letter-spacing:.04em}}</style>')
    # the card is sized from the shape the frame actually paints, which is the embed's ratio
    # --garp (width/height). It was --gposr, the poster's ratio, so on a page whose poster was
    # captured in another shape the card held the frame to that shape and the aspect-ratio rule
    # had nothing to say: with both width and height constrained, the box followed the card.
    gm = re.search(r"--garp:([0-9.]+)", stage) or re.search(r"--gposr:([0-9.]+)", stage) or re.search(r"--garr:([0-9.]+)", stage)
    style = ' style="--gcardr:%s"' % gm.group(1) if gm else ""
    # The notice card is a branch of the page, not a piece of copy: it hides the frame and shows the
    # turn cue in its place. So the card is only allowed where a cue line exists to fill it. Without
    # this guard, any page that loses its cue silently becomes a card carrying the game name and no
    # way to start the game (7 Dec, the ten "all" games). A page with no cue line keeps its frame.
    has_cue_line = 'class="up-cue"' in stage or 'class="turn-cue"' in stage
    cls = "b2-gcard b2-gcard-narrow" if (gm and float(gm.group(1)) < 1) else "b2-gcard"
    if gm and float(gm.group(1)) < 0.889 and not has_cue_line:
        # a portrait frame with no notice to show: give it the screen height instead of a 169px strip
        cls += " b2-all"
    # a capped frame under 200px wide is not a playable size on a landscape screen: show the cover instead
    if gm and float(gm.group(1)) < 0.889 and has_cue_line:
        name = re.search(r'class="poster" id="poster" aria-label="([^"]+)"', stage)
        if name:
            cls += " b2-gcard-cover"
            if style:
                style = style.replace(' style="', ' data-name="%s" style="' % name.group(1), 1)
            else:
                style = ' data-name="%s"' % name.group(1)
    out.append('<div class="%s"%s>%s</div>' % (cls, style, stage))
    _art = page_article(s)
    _info = GAME_INFO.get(g["slug"])
    # rows are per language: an English label sitting inside /ar/ or /fr/ is a defect, not a table
    if isinstance(_info, dict):
        _info = _info.get(lang) or _info.get("en")
    if _info:
        _td = 'padding:8px 12px;text-align:start;vertical-align:top;border-top:1px solid var(--line);color:var(--txt)'
        _th = 'padding:8px 12px;text-align:start;vertical-align:top;border-top:1px solid var(--line);font-weight:600;color:var(--dim);white-space:nowrap;width:38%'
        _rows = ''.join('<tr><th scope="row" style="%s">%s</th><td style="%s">%s</td></tr>' % (_th, a, _td, b) for a, b in _info)
        _tbl = '<table class="b2-info" style="width:min(calc(100% - 24px),760px);margin:10px auto 0;'
        _tbl += 'border-collapse:collapse;background:var(--card);border:1px solid var(--line);'
        _tbl += 'border-radius:12px;overflow:hidden;font-size:14px"><tbody>' + _rows + '</tbody></table>'
        out.append(_tbl)
    out.append('<div class="b2-gh">%s<div class="b2-k">%s</div></div>' % (h1, LABEL[cat][lang]))
    if lede:
        out.append(lede.replace('class="lede"', 'class="b2-glede"'))
    if sig:
        out.append(sig)
    if g["slug"] in TAG_OF:
        out.append('<p class="b2-taglink"><a href="%s">%s</a></p>' % (tag_href(lang), TAG_LABEL[lang]))
    out.append('<div class="b2-fx">%s</div>' % facts)
    out.append(ctl_html)
    # the article sits under everything the page says about the game, so the title and
    # the facts read first and the long copy follows them
    if _art:
        out.append('<section class="b2-art">%s</section>' % _art)
    # a section that is not published (fewer than eight games) must not be linked as if it
    # were: the row points at the games list and says so
    if cat in CATS:
        row_href, row_label = cat_href, LABEL[cat][lang]
    else:
        row_href = LANG_PREFIX[lang] + "/games/"
        row_label = {"en": "All games", "ar": "\u0643\u0644 \u0627\u0644\u0623\u0644\u0639\u0627\u0628",
                     "fr": "Tous les jeux"}[lang]
    out.append('<div class="b2-nxhead"><span>%s</span><a href="%s">%s %s</a></div>'
               % (t["next"], row_href, t["moreof"], row_label))
    out.append('<div class="b2-nx">%s</div>' % "".join(
        '<a href="%sgame/%s/"><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-src="/assets/icons/v2/%s-120.webp" alt="" width="38" height="38" fetchpriority="low" decoding="async">'
        '<span><b>%s</b>%s</span></a>'
        % (LANG_PREFIX[lang] + "/", x["slug"], x["slug"], esc(x["name"][lang]),
           ('<i>%s</i>' % LABEL[CAT_OF[x["slug"]]][lang]) if CAT_OF.get(x["slug"]) in LABEL else "")
        for x in same))
    out.append(article)
    out.append(footer)
    out.append(tail)
    write_out(path, "".join(out))


_gi = ROOT / "tools" / "gen" / "game_info.json"
GAME_INFO = json.loads(_gi.read_text(encoding="utf-8")) if _gi.exists() else {}
_pb = ROOT / "tools" / "gen" / "publishers.json"
PUBLISHERS = json.loads(_pb.read_text(encoding="utf-8")) if _pb.exists() else {}
_tp = ROOT / "tools" / "gen" / "thm_toggle.html"
THM_HTML = _tp.read_text(encoding="utf-8").strip() if _tp.exists() else ""
MNUBTN = ('<button class="mnu-btn" id="menuBtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="navDrawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>')
_pc = ROOT / "tools" / "gen" / "poster_css.css"
if _pc.exists():
    EXTRA_CSS = EXTRA_CSS + _pc.read_text(encoding="utf-8")


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("all", "home"):
        for lang in ("en", "ar", "fr"):
            build_home(lang)
            print("home", lang)
        for lang in ("en", "ar", "fr"):
            build_all(lang)
        print("all games pages 3")
    if what in ("all", "cat"):
        # every shelf that has a page is rebuilt, not only the ones the nav shows: a shelf
        # under the eight-game gate keeps its page (game pages and the sitemap point at it)
        # and must still carry its own title and canonical rather than the Arcade page's
        for lang in ("en", "ar", "fr"):
            for cat in CATS:
                build_cat(lang, cat)
        print("category pages", 3 * len(CATS))
    if what in ("all", "404"):
        for lang in ("en", "ar", "fr"):
            build_404(lang)
        print("404 pages 3")
    if what in ("all", "search"):
        for lang in ("en", "ar", "fr"):
            build_search(lang)
        print("search pages 3")
    if what in ("all", "game"):
        n = 0
        skipped = []
        for lang in ("en", "ar", "fr"):
            for g in GAMES:
                # A page that was born from the template has no old-shape source to
                # reshape. build_gm.py owns those pages, so b2 skips them by name
                # instead of aborting the whole run at the first one.
                try:
                    build_game(lang, g)
                except SystemExit:
                    skipped.append(g["slug"])
                    continue
                n += 1
        print("game pages", n)
        if skipped:
            print("skipped %d games with no old-shape source: %s"
                  % (len(set(skipped)), ", ".join(sorted(set(skipped)))))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""A review page that shows how many of the site's games have a house icon of our own.

The rows are the site itself: every game that exists as game/<slug>/index.html. The desk's manifest
(house-icons/manifest.txt, tab separated: slug, 240, 120, 43-240, 43-120, correlation|unmeasured)
decides one thing only - does this slug have a house icon, and at which path. Every image comes from
that path exactly as written: no slug guessing, no name matching, no fallback.

  * a game with no manifest line keeps an empty slot, so the page always shows the real proportion
  * a manifest line for a slug that is not on the site is a defect: listed separately, never rendered

    python3 tools/gen/build_icons_review.py
"""
import html
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
TITLES = {
    "en": ("House-style icons", "games on the site", "with a house icon", "still waiting",
           "manifest lines for games that are not on the site", "no house icon yet"),
    "ar": ("أيقونات البيت", "لعبة على الموقع", "بأيقونة البيت", "لسه مستنية",
           "سطور في المانيفست لألعاب مش موجودة على الموقع", "مفيش أيقونة لسه"),
    "fr": ("Icônes maison", "jeux sur le site", "avec l'icône maison", "en attente",
           "lignes du manifeste pour des jeux absents du site", "pas encore d'icône"),
}


def shipped():
    """Paths that exist in the tree. The manifest names them; a name is not enough on its own, the
    file has to be there - and the tree is what Cloudflare serves."""
    out = subprocess.run(["git", "ls-files"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    tracked = {"/" + p for p in out.split()}
    for p in ROOT.glob("house-icons/*"):
        tracked.add("/" + str(p.relative_to(ROOT)))
    return tracked


_VER = {}
def ver(path):
    """Immutable assets are cached for a year by URL, so the URL has to carry the content.
    Returns ?v=<8 hex of the file's md5>; the card image changes whenever the file changes."""
    if path not in _VER:
        import hashlib
        f = ROOT / path.lstrip("/")
        _VER[path] = "?v=" + hashlib.md5(f.read_bytes()).hexdigest()[:8] if f.exists() else ""
    return _VER[path]

def read_manifest():
    p = ROOT / "house-icons" / "manifest.txt"
    out = {}
    if not p.exists():
        return out
    for line in p.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        f = [c.strip() for c in line.split("\t")]
        if len(f) < 3 or not f[0]:
            continue
        f += [""] * (6 - len(f))
        paths = ["/" + x.lstrip("/") if x and not x.startswith("/") else x for x in f[1:5]]
        out[f[0]] = {"240": paths[0], "120": paths[1], "43-240": paths[2],
                     "43-120": paths[3], "corr": f[5]}
    return out


def site_games():
    """Every game that exists on the site: a directory under game/ with an index.html."""
    return sorted(p.parent.name for p in (ROOT / "game").glob("*/index.html"))


def main():
    man = read_manifest()
    if not man:
        print("house-icons/manifest.txt absent: nothing can be rendered yet", file=sys.stderr)
    games = site_games()
    have = shipped()
    try:
        cat = {g["slug"]: g for g in json.loads(
            (GEN / "catalogue.json").read_text(encoding="utf-8"))["games"]}
    except (OSError, ValueError):
        cat = {}

    rows, unmatched, broken = [], [], []
    for slug in games:
        m = man.get(slug)
        if not m:
            unmatched.append(slug)
            continue
        if not m["240"] or m["240"] not in have:
            broken.append(slug)  # the manifest names a file the tree does not have
            unmatched.append(slug)
            continue
        # Main, 19 Dec 2026: only a file under /house-icons/ is an icon we made. A manifest row that
        # points at /assets/icons/ is the publisher's art, and it must never appear on this page -
        # that slug gets an empty slot like every other game still waiting.
        if not m["240"].startswith("/house-icons/"):
            unmatched.append(slug)
            continue
        # Main, 19 Dec 2026, Mohamed's words: "سيب الأيقونة مربعة تاني ما تغيرهاش" - the card is
        # the square icon itself. The 4:3 files stay in the tree unused until he asks for them.
        card = m["240"]
        small = m["120"] or m["240"]
        rows.append((slug, cat.get(slug, {}), card, small))
    orphans = sorted(s for s in man if s not in set(games))

    tpl = (GEN / "templates" / "game-v3.html").read_text(encoding="utf-8")
    css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", tpl, re.S))
    out_dir = ROOT / "preview" / "icons"

    for lang, sub in (("en", ""), ("ar", "ar/"), ("fr", "fr/")):
        title, g_lbl, h_lbl, w_lbl, o_lbl, wait = TITLES[lang]
        cards = []
        for slug, g, path, small in rows:
            nm = (g.get("name") or {}).get(lang) or (g.get("title") or {}).get(lang) or slug
            cards.append('<a class="ic" href="/game/%s/" title="%s"><img src="%s" alt="%s" '
                         'width="240" height="240" loading="lazy"><span>%s</span></a>'
                         % (slug, html.escape(nm), path + ver(path), html.escape(nm), html.escape(nm)))
        for slug in unmatched:
            nm = ((cat.get(slug, {}).get("name") or {}).get(lang)) or slug
            cards.append('<span class="ic empty"><b>%s</b><i>%s</i></span>'
                         % (html.escape(nm), html.escape(wait)))

        sizes_html = ""
        if rows:
            demo = rows[0]
            nm0 = (demo[1].get("name") or {}).get(lang) or demo[0]
            sizes_html = (
                '<div class="sizes"><figure><img src="%s" width="240" height="240" alt="">'
                '<figcaption>240</figcaption></figure>'
                '<figure><img src="%s" width="120" height="120" alt="">'
                '<figcaption>120</figcaption></figure>'
                '<figcaption style="font-size:12px;color:#9AA6B8">%s</figcaption></div>'
                % (demo[2] + ver(demo[2]), demo[3] + ver(demo[3]), html.escape(nm0)))

        orphans_html = ""
        if orphans:
            orphans_html = ('<p class="orph"><b>%s (%d):</b> %s</p>'
                            % (html.escape(o_lbl), len(orphans),
                               html.escape(", ".join(orphans[:40]))))

        page = """<!doctype html><html lang="%s" dir="%s"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>%s</title><style>%s
.ic{display:block;text-decoration:none;color:inherit}
.ic img{width:100%%;height:auto;aspect-ratio:1/1;object-fit:cover;border-radius:16px;background:#12161C}
.ic span{display:block;font-size:12px;margin-top:6px;line-height:1.3}
.ic.empty{border:1px dashed #C9CFD8;border-radius:16px;min-height:120px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:8px;text-align:center}
.ic.empty b{font-size:11px;font-weight:600;color:#5A6473;line-height:1.25}
.ic.empty i{font-size:10px;font-style:normal;color:#9AA6B8}
.icg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;padding:16px 0}
.sizes{display:flex;align-items:flex-end;gap:24px;padding:18px 0;border-bottom:1px solid #2a3038;margin-bottom:8px}
.sizes figure{margin:0;text-align:center;font-size:12px}
.sizes img{display:block;border-radius:12px;background:#12161C}
.orph{margin:18px 0 0;font-size:12px;color:#B4232A}
</style></head><body>
<header class="top"><div class="wrap row"><a class="brand" href="/">BOX GAMES</a>
<div class="langswitch"><a href="/preview/icons/"%s>EN</a><a href="/preview/icons/ar/"%s>ع</a><a href="/preview/icons/fr/"%s>FR</a></div></div></header>
<div class="wrap"><h1 style="font-size:22px;margin:18px 0 4px">%s</h1>
<p style="margin:0;color:#9AA6B8">%d %s · <b>%d</b> %s · %d %s</p>
%s
<div class="icg">%s</div>%s</div></body></html>""" % (
            lang, "rtl" if lang == "ar" else "ltr", html.escape(title), css,
            ' class="on"' if lang == "en" else "", ' class="on"' if lang == "ar" else "",
            ' class="on"' if lang == "fr" else "",
            html.escape(title), len(games), g_lbl, len(rows), h_lbl, len(unmatched), w_lbl,
            sizes_html, "".join(cards), orphans_html)
        p = out_dir / sub / "index.html"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(page, encoding="utf-8")
        print("wrote %s (%d bytes) | games %d | rendered %d | waiting %d | orphans %d%s"
              % (p, len(page), len(games), len(rows), len(unmatched), len(orphans),
                 (" | manifest-file-missing %d" % len(broken)) if broken else ""))


if __name__ == "__main__":
    main()

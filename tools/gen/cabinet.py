#!/usr/bin/env python3
"""Cabinet wall: the template layer, applied in the change list's build order.

Writes assets/cabinet.css from the tokens file and injects one link to it into every
page, then turns every game page's stage into a full-width band at short landscape
viewports and shrinks the portrait theatre to the frame plus its cue bar.

Nothing here changes a URL, a page title, an h1 word, article prose or the sitemap.

Usage:
  python3 tools/gen/cabinet.py            # write assets/cabinet.css and apply
  python3 tools/gen/cabinet.py --dry      # count what would change, write nothing
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
CSS_PATH = ROOT / "assets" / "cabinet.css"
LINK = '<link rel="stylesheet" href="/assets/cabinet.css">'

TOKENS = """:root{
  --bg:#0d0724; --surface:#1b1440; --raised:#241a52; --line:#241a52; --line-strong:#3a2a6b;
  --accent:#ff7a45; --accent-ink:#2a0f00; --text:#f2efff; --muted:#b9aee8;
  --teal:#2dd4bf; --teal-bg:#123f3a; --warn:#ffd9a0; --backdrop:#0a0519;
  --r-art:16px; --r-panel:16px; --r-pill:999px;
  --fs-label:12px; --fs-body:15px; --fs-sub:17px; --fs-section:22px; --fs-title:26px; --fs-card:13px;
  --fw-body:400; --fw-card:500; --fw-ui:600; --fw-heading:700; --fw-title:800;
  --s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px;
  --pad-page:18px; --gap-grid-row:14px; --gap-grid-col:12px; --gap-chip:8px;
  --shelf-head-top:18px; --shelf-head-bottom:10px; --card-label-gap:7px;
  --header-h:63px; --header-h-desktop:63px; --touch:44px;
  --band-h:calc(100svh - var(--header-h)); --band-h-min:240px;
  --band-backdrop-blur:26px; --band-backdrop-dim:0.34; --band-backdrop-bleed:40px;
  --stage-cap:217px; --poster-h:100%;
  --play-circle:34px; --play-circle-portrait:76px;
}
"""

CARD = """
/* 1. card: one art radius, one label size and weight, a real focus ring */
.icard img{border-radius:var(--r-art)}
.icard .nm{font-size:var(--fs-card);font-weight:var(--fw-card);line-height:1.25;margin-top:var(--card-label-gap);
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.icard:focus-visible img{outline:2px solid var(--line-strong);outline-offset:2px}
.gcard img,.tile img{border-radius:var(--r-art)}
.stage .bar-pill{display:flex;align-items:center;gap:10px;min-width:0;flex:1 1 auto}
/* the size badge measured nothing: 388K of shared engine on the three cards that had it.
   Killed at the component level so no page, present or future, can bring it back. */
.sz{display:none !important}
"""

BAND = """
/* 3. stage band: short landscape viewports (844x390 and anything under 700px tall).
   The band is full width and 100svh minus the header tall; the poster fills its
   height and the width follows the poster's own aspect, so the 217px cap sizes the
   band instead of shrinking the frame, and the column of dead width is gone. */
@media (max-height:700px){
  body:has(.layout) .wrap{display:flex;flex-direction:column;padding-top:0;gap:0;row-gap:0}
  body:has(.layout) .layout{display:contents}
  body:has(.layout) .hdr{order:0;margin-bottom:0}
  body:has(.layout) .stage.band{order:1;position:relative;top:0;width:100%;max-width:none;
    height:var(--band-h);min-height:var(--band-h-min);
    border:0;border-radius:0;box-shadow:none;background:var(--backdrop);overflow:hidden}
  .stage.band .band-bd{position:absolute;inset:calc(-1 * var(--band-backdrop-bleed));z-index:1;
    background-size:cover;background-position:center;background-repeat:no-repeat;
    filter:blur(var(--band-backdrop-blur)) brightness(var(--band-backdrop-dim)) saturate(1.1)}
  body:has(.layout) .stage.band .stage-frame{position:relative;z-index:2;height:100% !important;width:auto;
    aspect-ratio:var(--gpos);margin:0 auto;max-width:100%;background:transparent;flex:0 0 auto}
  .stage.band .stage-frame iframe{position:absolute;inset:0;width:100%;height:100%}
  .stage.band .poster{position:absolute;inset:0}
  .stage.band .stage-bar{position:static;display:contents}
  .stage.band .bar-pill{position:absolute;left:16px;top:10px;z-index:4;display:flex;align-items:center;gap:8px;
    background:rgb(27 20 64 / .86);border-radius:var(--r-pill);padding:8px 12px;max-width:calc(100% - 170px);
    min-width:0}
  .stage.band .bar-pill .stage-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .stage.band .stage-bar .stage-title{font-size:var(--fs-sub);font-weight:var(--fw-heading)}
  .stage.band .expand-btn{position:absolute;right:16px;top:10px;z-index:4;display:inline-flex;align-items:center;
    border:0;background:rgb(27 20 64 / .86);border-radius:var(--r-pill);padding:8px 14px;
    font-size:var(--fs-label);font-weight:var(--fw-ui)}
  .stage.band .turn-cue{position:absolute;left:0;right:0;bottom:0;z-index:4;margin:0}
  body:has(.layout) h1{order:2;margin:12px var(--pad-page) 0;font-size:18px;line-height:1.25}
  body:has(.layout) .lede{order:3;margin:4px var(--pad-page) 0;font-size:13.5px}
  body:has(.layout) .side{order:4;display:grid;grid-template-columns:1fr 1fr;gap:var(--s4);
    padding:var(--s4) var(--pad-page) 0}
  body:has(.layout) .crumbs,body:has(.layout) h2.sec,body:has(.layout) .article,
  body:has(.layout) .faq,body:has(.layout) .igrid,body:has(.layout) .more-link,
  body:has(.layout) .crosslinks,body:has(.layout) .foot,body:has(.layout) .bnav{order:5}
  /* self-hosted pages put their how-to-play headings straight in .wrap; keep them below the band */
  body:has(.layout) .wrap > h3,body:has(.layout) .wrap > ul{order:5}
  /* playing stays a full-screen stage at this size, as today */
  body.playing .stage.band{position:fixed;inset:0;width:100% !important;height:auto;max-width:none !important;
    grid-column:auto;grid-row:auto;justify-self:stretch}
  body.playing .stage.band .stage-frame{height:100vh;width:auto;aspect-ratio:var(--gar);margin:auto;max-width:100%}
}
/* 4. portrait theatre: the stage takes the frame plus its bar, and the page below it
   stays reachable instead of the frame floating in 571px of nothing */
@media (max-width:820px){
  body.playing .stage.band{position:relative;inset:auto;height:auto;width:100vw !important;max-width:100vw !important;
    margin-inline:calc(50% - 50vw);border:0;border-radius:0;z-index:auto;box-shadow:none}
  body.playing h1{display:none}
  body.playing .stage-frame{flex:0 0 auto;height:auto;width:100%;aspect-ratio:var(--gpos);margin:0}
  body.playing .stage-frame iframe{position:absolute;inset:0;width:100%;height:100%}
  body.playing .poster .play-circle{width:var(--play-circle-portrait);height:var(--play-circle-portrait)}
}
"""

PARTS = (("tokens", TOKENS), ("card", CARD), ("band", BAND))


def write_css(dry=False):
    body = ["/* Cabinet wall. Generated by tools/gen/cabinet.py - edit the tokens there, not here. */"]
    body += [part for _, part in PARTS]
    css = "\n".join(body).strip() + "\n"
    if not dry:
        CSS_PATH.write_text(css, encoding="utf-8")
    return len(css)


def add_link(html):
    if "cabinet.css" in html:
        return html
    return html.replace("</head>", LINK + "\n</head>", 1)


def band_markup(html):
    """Add the band class and the blurred backdrop the band shows behind the poster."""
    if 'class="band-bd"' in html:
        return html
    m = re.search(r'<div class="stage ((?:stage-[a-z]+ ?)+)" id="stage"', html)
    if not m:
        return html
    html = html[:m.start()] + '<div class="stage %s band" id="stage"' % m.group(1).strip() + html[m.end():]
    pm = re.search(r'<img class="poster-bg" src="([^"]+)"', html)
    if not pm:
        return html
    opener = re.search(r'(<div class="stage (?:stage-[a-z]+ )+band" id="stage"[^>]*>\n)', html)
    if not opener:
        return html
    bd = '    <div class="band-bd" aria-hidden="true" style="background-image:url(\'%s\')"></div>\n' % pm.group(1)
    return html[:opener.end()] + bd + html[opener.end():]


SZ = re.compile(r'<span class="sz"[^>]*>.*?</span>\n?', re.S)


PILL = re.compile(r'(<span class="chip">[^<]*</span>\s*<h2 class="stage-title">[^<]*</h2>)')


def wrap_pill(html):
    if 'class="bar-pill"' in html:
        return html
    return PILL.sub(lambda m: '<span class="bar-pill">' + m.group(1) + "</span>", html, count=1)


def strip_sz(html):
    return SZ.sub("", html)


def pages():
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts[0] in {"tools", "tmpcopy", "node_modules"}:
            continue
        if rel.name not in {"index.html", "404.html"}:
            continue
        yield p, rel


def main():
    dry = "--dry" in sys.argv
    n = write_css(dry)
    link = band = total = 0
    for p, rel in pages():
        total += 1
        html = p.read_text(encoding="utf-8")
        new = strip_sz(add_link(html))
        if new != html:
            link += 1
        if "game" in rel.parts:
            newer = wrap_pill(band_markup(new))
            if newer != new:
                band += 1
            new = newer
        if new != html and not dry:
            p.write_text(new, encoding="utf-8")
    print("cabinet.css %d bytes" % n)
    print("pages %d, link %d, band %d" % (total, link, band))


if __name__ == "__main__":
    main()

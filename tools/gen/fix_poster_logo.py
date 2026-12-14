#!/usr/bin/env python3
"""The pre-play poster is the game's own artwork, edge to edge.

The poster block used to show the game's 240px icon centred on a dark plate: a small
picture inside a large black area, with the instruction line the stage bar carries
("Tap OK, PLAY NOW in the game") landing on top of the description line under the play
button. Three rules replace that, on every game page in en, ar and fr:

  * The background is the game's own poster from assets/posters/ — the portrait cut on a
    portrait stage, the landscape cut on a landscape stage — filling the frame at 130%
    so the artwork bleeds past every edge instead of sitting in the middle of it.
  * The veil over it is the light one; the play circle, label and description carry their
    own shadows, so the text stays legible without a heavy scrim.
  * The instruction line moves out of the stage bar and into the poster's own stack, as
    a reserved row under the description. Nothing is positioned over anything else, and
    the description and the instruction each wrap with text-wrap:pretty, so no language
    leaves a single word alone on a line.

A game with no poster file keeps its icon, on the same full-bleed rule: a small picture
in the middle of the frame is the defect, whatever the picture is.

Idempotent: running it twice leaves the tree unchanged.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")
POSTERS = ROOT / "assets" / "posters"
MARK = '<style data-fx="posterlogo">'
IMG = re.compile(r'<img class="poster-bg"[^>]*>')
HINT_BLOCK = re.compile(r'<style data-fx="playhint">.*?</style>\s*<script data-fx="playhint">.*?</script>',
                        re.S)
HINT_TEXT = re.compile(r'el\.textContent="([^"]*)"')

CSS = (MARK +
       '.poster-bg{position:absolute;inset:auto;top:-15%;left:-15%;width:130%;height:130%;'
       'max-width:none;max-height:none;object-fit:cover!important;object-position:50% 50%!important;'
       'padding:0!important;box-sizing:border-box;display:block}'
       # 55% pulled the image up and cut the game's own HUD row off the top of a portrait
       # poster (snake-2026, 14 Dec). The poster is 130% of the box, so anchoring the image
       # to the top of that box keeps the HUD and the title whole; the bleed below is hidden.
       '.stage-port .poster-bg{object-position:50% 0!important}'
       '.poster-veil{position:absolute;inset:0;background:'
       'radial-gradient(62% 58% at 50% 50%,rgba(11,6,30,.60) 0%,rgba(11,6,30,.34) 52%,rgba(11,6,30,.06) 78%),'
       'linear-gradient(rgba(13,7,36,.10),rgba(13,7,36,.55))!important}'
       '.poster{gap:10px;padding:16px 12px;justify-content:center}'
       '.poster .play-circle{flex:0 0 auto}'
       '.poster .play-label{line-height:1.3;text-wrap:balance}'
       '.poster .play-sub{line-height:1.45;max-width:min(92%,46ch);text-wrap:pretty}'
       '.poster .play-hint{position:relative;z-index:2;margin:0;padding:0 14px;font-size:12px;'
       'line-height:1.4;color:#fff;opacity:.92;text-align:center;max-width:min(92%,44ch);'
       'text-wrap:pretty}'
       '@container (max-width:420px){.poster{gap:6px;padding:10px 8px}'
       '.poster .play-circle{width:clamp(30px,16%,52px)}'
       '.poster .play-label{font-size:14px}'
       '.poster .play-sub{font-size:11px;line-height:1.35}'
       '.poster .play-hint{font-size:10.5px;line-height:1.3;padding:0 8px}}'
       '</style>')

HINT_CSS = ('<style data-fx="playhint">.poster .play-hint{position:relative;z-index:2;margin:0;'
            'padding:0 14px;font-size:12px;line-height:1.4;color:#fff;opacity:.92;text-align:center;'
            'max-width:min(92%,44ch);text-wrap:pretty}'
            'body.playing .poster .play-hint{display:none}</style>')

HINT_JS = ('<script data-fx="playhint">(function(){var b=document.querySelector(".poster");'
           'var f=document.getElementById("gameFrame");if(!b||!f)return;'
           'var s=f.getAttribute("data-src")||"";if(s.indexOf("/play-ext/")<0)return;'
           'if(b.querySelector(".play-hint"))return;var el=document.createElement("span");'
           'el.className="play-hint";el.setAttribute("role","note");'
           'el.textContent="%s";b.appendChild(el);})();</script>')


def portrait(s, slug):
    """A portrait stage takes the portrait cut. The stage says which one it is."""
    m = re.search(r'class="stage stage-(port|land)', s)
    if m:
        return m.group(1) == "port"
    m = re.search(r"--gar:(\d+(?:\.\d+)?)/(\d+(?:\.\d+)?)", s)
    if m:
        return float(m.group(2)) > float(m.group(1))
    return False


def poster_for(slug, port):
    order = ("%s-p.webp", "%s-l.webp") if port else ("%s-l.webp", "%s-p.webp")
    for pat in order:
        name = pat % slug
        if (POSTERS / name).exists() and (POSTERS / name).stat().st_size > 0:
            return name
    return None


def hint_block(text):
    """The instruction line, same words, moved into the poster's own stack."""
    m = HINT_TEXT.search(text)
    words = m.group(1) if m else ""
    return HINT_CSS + (HINT_JS % words)


def main():
    own = fallback = 0
    for lang in LANGS:
        for p in sorted((ROOT / lang / "game").glob("*/index.html")):
            slug = p.parent.name
            s = p.read_text(encoding="utf-8")
            if 'class="poster-bg"' not in s:
                continue
            port = portrait(s, slug)
            name = poster_for(slug, port)
            new = s
            if name:
                w, h = (1200, 1600) if name.endswith("-p.webp") else (1600, 1200)
                new = IMG.sub('<img class="poster-bg" src="/assets/posters/%s" width="%d" height="%d" '
                              'alt="" fetchpriority="high" decoding="async">' % (name, w, h), new, count=1)
                own += 1
            else:
                fallback += 1
            new = HINT_BLOCK.sub(lambda _m: hint_block(s), new, count=1)
            i = new.find(MARK)
            if i >= 0:
                j = new.find("</style>", i) + len("</style>")
                new = new[:i] + CSS + new[j:]
            else:
                new = new.replace("</body>", CSS + "</body>", 1)
            if new != s:
                p.write_text(new, encoding="utf-8")
    print("poster: %d pages show the game's own poster, %d keep the icon (no poster file)"
          % (own, fallback))


if __name__ == "__main__":
    main()

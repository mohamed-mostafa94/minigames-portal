"""The player controls on a game page: inside the frame, wired, and a desktop stage.

Three things, all on the game pages, all idempotent:

  1. The stage bar stays in the flow above the frame. site.css floats its buttons
     with position:fixed against the viewport (inset-inline-end), which in Arabic
     lands them top-LEFT, outside the frame and over the game. The override below
     is the same one the player shell already carries.

  2. The mute button does something. It postMessages the player shell, which owns
     the audio (Howler and any media element), and mirrors its own state. Before
     this it had no listener anywhere on the site, so it was a dead control.

  3. A desktop stage: on a wide screen the game and the page's facts sit in two
     columns instead of one phone-width column in the middle of a black field,
     and the poster art is shown whole instead of cropped.

A phone is not touched: every desktop rule is inside min-width:1024px.
"""
import glob
import os
import re

ROOT = "/downloads/mp"

STYLE_CTL = (
    '<style data-fx="playerctl2">'
    '.stage-bar{position:relative!important;inset:auto!important;top:auto!important;'
    'right:auto!important;bottom:auto!important;left:auto!important;z-index:auto!important;'
    'display:flex!important;align-items:center;height:auto!important;min-height:0!important;'
    'max-height:none!important;overflow:visible!important;flex:0 0 auto!important;'
    'padding:8px 10px!important;gap:7px;background:rgba(13,7,36,.97)!important;'
    'border-bottom:1px solid var(--line)!important}'
    '.stage-bar .bar-btn,.stage-bar .mute-btn,.stage-bar .expand-btn{position:static!important;'
    'inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;'
    'left:auto!important;z-index:auto!important;width:auto!important;height:auto!important;'
    'min-width:44px;min-height:44px}'
    # a button the page hid stays hidden: the display rule below would otherwise show it
    '.stage-bar .bar-btn[hidden],.stage-bar .expand-btn[hidden],.stage-bar .mute-btn[hidden]{display:none!important}'
    '.stage-bar #closeBtn{order:-1;margin-inline-start:0!important;margin-inline-end:auto!important}'
    '.stage-bar .mute-btn{margin-inline-start:auto!important;margin-inline-end:0!important}'
    # the glyph sits in the middle of its button, not a few pixels low
    '.stage-bar .bar-btn,.stage-bar .expand-btn,.stage-bar .mute-btn{display:inline-flex!important;'
    'align-items:center!important;justify-content:center!important;line-height:1!important;'
    'padding:0 10px!important}'
    '.stage-bar .bar-btn svg,.stage-bar .mute-btn span{display:block!important;margin:auto!important}'
    '</style>'
)

SCRIPT_MUTE = (
    '<script data-fx="mute">'
    '(function(){var b=document.getElementById("muteBtn"),f=document.getElementById("gameFrame");'
    'if(!b||!f)return;var on=true;'
    'function paint(){b.setAttribute("aria-pressed",on?"false":"true");'
    'b.setAttribute("aria-label",on?"Sound":"Muted");b.setAttribute("title",on?"Sound":"Muted");'
    'var s=b.querySelector("span");if(s)s.textContent=on?"\\uD83D\\uDD0A":"\\uD83D\\uDD07";}'
    'b.addEventListener("click",function(){on=!on;paint();'
    'try{f.contentWindow.postMessage({bg:"mute",on:on},"*");}catch(e){}});'
    'paint();})();'
    '</script>'
)

STYLE_DESK = (
    '<style data-fx="dstage">'
    '@media (min-width:1024px){'
    # One centred column. The game is first and as large as the screen height allows;
    # every other block sits underneath it, never beside it. Floating the card and
    # flowing the rest around it pushed the whole page to one edge and left the other
    # half empty, and its flow-root overrides broke the related-games grid.
    # 17 Dec 2026 (Main): fit-content collapsed the card to 127px on 390 once the frame inside had
    # no inline width - the card sized itself to the frame, the frame to the card. The card is the
    # column now, and the frame fills it.
    'body:has(.b2-gcard) .b2-gcard.b2-gcard-narrow{float:none!important;'
    'width:100%!important;max-width:100%!important;margin:0!important}'
    # --gar is declared on the stage itself, so the width is worked out there and the card
    # simply wraps it: the frame matches the game, with no letterbox to fill in
    # the frame takes the shape of what is in it: the poster before play, the game while
    # playing. A fixed game ratio letterboxed the 4:3 poster art into a portrait frame.
    # 17 Dec 2026 (Main): the stage fills its column now. A fixed width here
    # (min(80vh,880px) * --gar) is what kept the frame 318px wide inside a 900px column,
    # and body:has() carries one element of specificity, so overrides.css could not beat it.
    'body:has(.b2-gcard) .b2-gcard.b2-gcard-narrow .stage{'
    'width:100%!important;max-width:100%!important;margin-inline:auto!important}'
    '.poster-bg:not(.poster-bg-blur){object-fit:cover!important;object-position:center!important;'
    'filter:none!important;-webkit-filter:none!important;transform:none!important}'
    '.poster-bg-blur{object-fit:cover!important;'
    'filter:blur(24px) saturate(1.15) brightness(.55)!important;'
    'transform:scale(1.2)!important;pointer-events:none}'
    '.poster-veil{background:linear-gradient(rgba(13,7,36,.18),rgba(13,7,36,.42))!important}'
    # the page reads as one centred column of the same width
    'body:has(.b2-gcard) .crumbs,body:has(.b2-gcard) .shr,body:has(.b2-gcard) .rt-sig,'
    'body:has(.b2-gcard) .b2-glede,body:has(.b2-gcard) .b2-fx,body:has(.b2-gcard) .b2-ctl,'
    'body:has(.b2-gcard) .b2-gh{width:min(calc(100% - 48px),760px)!important;'
    'max-width:760px!important;margin-inline:auto!important}'
    'body:has(.b2-gcard) .b2-nxhead,body:has(.b2-gcard) .b2-nx{'
    'width:min(calc(100% - 48px),1100px)!important;max-width:1100px!important;'
    'margin-inline:auto!important}'
    # related games: a grid of rows, not one long stack
    'body:has(.b2-gcard) .b2-nx{display:grid!important;'
    'grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:1px!important}'
    'body:has(.b2-gcard) .b2-nx > a:nth-child(n+13){display:none!important}'
    '}'
    '</style>'
)


STYLE_POSTER = (
    '<style data-fx="poster2">'
    # The poster art is sharp, and it fills its frame: no blur, and no black bands from
    # letterboxing. The frame is a little narrower than the 3:4 art, so cover trims a
    # sliver off the sides instead of banding the top and bottom.
    '.poster-bg:not(.poster-bg-blur){object-fit:cover!important;object-position:center!important;'
    'filter:none!important;-webkit-filter:none!important;transform:none!important}'
    # the band behind the poster is the same art, enlarged and blurred, so the frame is never black
    # the band behind the poster is the same art enlarged and blurred, so the frame is never
    # black: this needs both classes to outrank the contain rule that matches every .poster-bg
    '.poster-bg.poster-bg-blur{object-fit:cover!important;object-position:50% 50%!important;'
    'filter:blur(24px) saturate(1.15) brightness(.62)!important;'
    'transform:scale(1.15)!important;pointer-events:none}'
    # the two related rows are two rows, not one line on top of itself
    '.b2-nxhead{display:flex!important;flex-wrap:wrap!important;gap:6px 10px!important;'
    'align-items:baseline!important;justify-content:space-between!important}'
    '.poster-veil{background:linear-gradient(rgba(13,7,36,.22),rgba(13,7,36,.52))!important}'
    # The turn-your-phone cue is a row above the frame, never a strip laid over it.
    '.up-cue{position:relative!important;z-index:3!important;flex:0 0 auto!important;'
    'inset:auto!important}'
    '.stage-frame{margin-top:0!important}'
    '.turn-cue{position:relative!important;inset:auto!important;flex:0 0 auto!important}'
    # A portrait game never asks the player to turn the phone sideways.
    '.stage-port .turn-cue{display:none!important}'
    '.stage-land .up-cue{display:none!important}'
    '</style>'
)


POSTER_BG = re.compile(r'<img class="poster-bg"([^>]*)>')

def game_pages():
    out = []
    for p in glob.glob(os.path.join(ROOT, "**", "index.html"), recursive=True):
        parts = os.path.relpath(p, ROOT).split(os.sep)
        if parts[0] == "dist" or "game" not in parts[:-1]:
            continue
        out.append(p)
    return sorted(out)


def main():
    added = {"ctl": 0, "mute": 0, "desk": 0, "poster": 0, "blur": 0}
    for f in game_pages():
        s = old = open(f, encoding="utf-8", errors="replace").read()
        if 'data-fx="playerctl2"' in s:
            s = re.sub(r'<style data-fx="playerctl2">.*?</style>', STYLE_CTL, s, count=1, flags=re.S)
        elif "</head>" in s:
            s = s.replace("</head>", STYLE_CTL + "</head>", 1)
            added["ctl"] += 1
        if 'data-fx="dstage"' in s:
            s = re.sub(r'<style data-fx="dstage">.*?</style>', STYLE_DESK, s, count=1, flags=re.S)
        elif "</head>" in s:
            s = s.replace("</head>", STYLE_DESK + "</head>", 1)
            added["desk"] += 1
        if 'data-fx="poster2"' in s:
            s = re.sub(r'<style data-fx="poster2">.*?</style>', STYLE_POSTER, s, count=1, flags=re.S)
        elif "</head>" in s:
            s = s.replace("</head>", STYLE_POSTER + "</head>", 1)
            added["poster"] += 1
        if 'class="poster-bg poster-bg-blur"' not in s:
            def _dup(m):
                attrs = m.group(1).replace('fetchpriority="high"', 'aria-hidden="true"')
                return ('<img class="poster-bg poster-bg-blur"' + attrs + '>'
                        '<img class="poster-bg"' + m.group(1) + '>')
            s, n = POSTER_BG.subn(_dup, s, count=1)
            added["blur"] += n
        if 'data-fx="mute"' not in s and 'id="muteBtn"' in s and "</body>" in s:
            s = s.replace("</body>", SCRIPT_MUTE + "</body>", 1)
            added["mute"] += 1
        if s != old:
            open(f, "w", encoding="utf-8").write(s)
    print("player ux: %d control, %d desktop, %d poster, %d blur backdrop, %d mute wired"
          % (added["ctl"], added["desk"], added["poster"], added["blur"], added["mute"]))


if __name__ == "__main__":
    main()

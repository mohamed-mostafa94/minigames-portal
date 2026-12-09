"""One control layout for the player, and the game is never covered.

Reviewer on da0c286, three defects:
1. At desktop width the Sound / Expand / Close pill sits inside the game box and covers the game's own
   BEST and SCORE badges (measured at 1280x1400 and 1280x800, playing state).
2. The same player has two control layouts: expanded puts Close at the top left, the phone playing
   state gives a single right-aligned pill with no left-hand Close.
3. On a phone, tapping Play jumps the page into a fixed full-height stage: game box 0,142,390x561 in a
   390x844 viewport, so 142px of black above it and 142px below.

This step gives the player one layout in every state: the bar sits in the flow above the frame and
never on top of it, Close leads the bar at the inline start (so it mirrors in Arabic), Sound and
Expand sit at the inline end, and no control is positioned over the game. On a portrait phone the
stage no longer takes the viewport, so the game plays in the page at its own aspect ratio and there
is nothing to letterbox.

Idempotent: it replaces its own style block.
"""
import pathlib
import re
import subprocess

MARK = 'data-fx="playerctl"'

CSS = (
    '<style data-fx="playerctl">'
    '/* one control layout in every state: the bar is in the flow above the frame, never on the game */'
    '.stage-bar{position:relative!important;inset:auto!important;top:auto!important;right:auto!important;'
    'bottom:auto!important;left:auto!important;z-index:auto!important;display:flex!important;'
    'align-items:center;height:auto!important;min-height:0!important;max-height:none!important;'
    'overflow:visible!important;flex:0 0 auto!important;padding:8px 10px!important;gap:7px;'
    'background:rgba(13,7,36,.97)!important;border-bottom:1px solid var(--line)!important}'
    '/* Close leads the bar, at the inline start so it is left in English and French and right in Arabic */'
    '.stage-bar #closeBtn{order:-1;margin-inline-start:0!important;margin-inline-end:auto!important}'
    '.stage-bar .bar-btn,.stage-bar .mute-btn,.stage-bar .expand-btn{position:static!important;'
    'inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;'
    'z-index:auto!important;width:auto!important;height:auto!important;min-width:44px;min-height:44px}'
    '.stage-bar .mute-btn{margin-inline-start:auto!important;margin-inline-end:0!important}'
    'body.expanded:not(.playing) #closeBtn{position:static!important;left:auto!important;right:auto!important;'
    'top:auto!important;bottom:auto!important;z-index:auto!important;display:grid!important}'
    '/* in the expanded stage the exit control reads as a back arrow: the X and the arrow do the same job */'
    '.expand-btn .ic-back{display:none}'
    '.expand-btn[aria-pressed="true"] .ic-collapse{display:none}'
    '.expand-btn[aria-pressed="true"] .ic-back{display:block}'
    '/* the frame always starts below the bar, and only a stage that is not expanded is laid out in the page */'
    'body.expanded .stage-frame{top:61px!important}'
    'body.playing.expanded .stage-frame{top:61px!important}'
    'body.playing:not(.expanded) .stage-frame{position:relative!important;top:auto!important;'
    'right:auto!important;bottom:auto!important;left:auto!important}'
    '/* a phone plays in the page: no full-height takeover, so no black bands above and below */'
    '@media (max-width:820px) and (orientation:portrait){'
    'body.playing{overflow:auto}'
    'body.playing .stage{position:relative!important;inset:auto!important;width:auto!important;'
    'max-width:none!important;height:auto!important;padding:0!important;background:none!important}'
    'body.playing .stage-frame{flex:0 0 auto!important;width:100%!important;height:auto!important;'
    'max-height:none!important;margin:0!important;aspect-ratio:var(--garp,var(--gar,4/3))!important}'
    'body.playing .stage-frame iframe{position:relative!important;width:100%!important;height:100%!important}'
    'body.playing .crumbs,body.playing .lede,body.playing .altnames{display:block!important}'
    'body.playing h1{font-size:24px!important;line-height:1.5!important;margin:6px 0 2px!important}'
    '}'
    '/* sideways phone: the bar takes its row out of the frame height instead of floating over the game */'
    '@media (orientation:landscape) and (max-height:520px){'
    '.stage-bar{padding:4px 8px!important}'
    'body.playing .stage-frame,body:has(.layout).playing .stage-frame{'
    'height:calc(100dvh - 52px)!important;max-height:calc(100dvh - 52px)!important}'
    '}'
    '</style>'
)

BLOCK = re.compile(r'<style data-fx="playerctl">.*?</style>', re.S)


def html_files():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    return [f for f in out.split() if not f.startswith(("tools/", "tmpcopy/", "node_modules/", "proto/"))]


def patch(path):
    p = pathlib.Path(path)
    if not p.exists():
        # git still lists a page that was removed in the working tree (an unpublished section,
        # for one), and a rebuild must not die on it
        return "gone"
    s = p.read_text(encoding="utf-8")
    if "</head>" not in s:
        return "no head"
    if BLOCK.search(s):
        new = BLOCK.sub(CSS, s, count=1)
        if new == s:
            return "already"
    else:
        new = s.replace("</head>", CSS + "\n</head>", 1)
    p.write_text(new, encoding="utf-8")
    return "changed"


def main():
    counts = {}
    for f in html_files():
        state = patch(f)
        counts[state] = counts.get(state, 0) + 1
    print("player controls: " + " ".join("%s=%d" % (k, v) for k, v in sorted(counts.items())))


if __name__ == "__main__":
    main()

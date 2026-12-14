#!/usr/bin/env python3
"""Frame fixes for named game pages: ratio-driven stage width, height cap, readable ad caption.

Main, 14 Dec 2026:
- the page CSS carries `.stage{width:min(100%,calc(min(84vh,1000px) * 1.50000))}` - a ratio frozen at
  the 480x320 era. The stage must take the game's own ratio instead.
- the ad disclosure sat inside the poster, over the game's own artwork; it becomes a caption under the
  player.
- the poster veil is darkened so the game's built-in text no longer collides with our labels.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")

CAP = (
    '<style data-fx="playerfit-cap">\n'
    "/* Main, 14 Dec 2026: the frame follows the game's ratio, never a fixed pixel width */\n"
    ".stage{width:min(100%,calc(min(84vh,1000px) * var(--garr,1.3333)))!important;justify-self:center!important}\n"
    ".stage-frame{width:100%!important;height:auto!important;aspect-ratio:var(--gar,16/9)!important;max-height:84dvh!important}\n"
    ".poster-veil{background:linear-gradient(rgba(13,7,36,.42),rgba(13,7,36,.68))!important}\n"
    "/* lift our label block clear of the game's own built-in text (TAP TO PLAY) */\n"
    ".poster .play-circle{margin-top:-46px!important}\n"
    "</style>\n"
)

AD = (
    '<style data-fx="adnote">\n'
    "/* Main, 14 Dec 2026: the ad disclosure is a caption under the player, never text over the artwork */\n"
    ".ad-note{display:block!important;position:static!important;inset:auto!important;margin:8px auto 0!important;"
    "font:500 13px/1.45 system-ui,-apple-system,Segoe UI,sans-serif!important;color:#6b7280!important;"
    "text-align:center!important;max-width:560px!important;padding:0 12px!important}\n"
    "</style>\n"
    '<script data-fx="adnote">(function(){var p=document.getElementById("poster");if(!p)return;'
    'var n=p.querySelector(".play-ad");if(!n)return;n.className="ad-note";var f=p.parentNode;'
    "f.parentNode.insertBefore(n,f.nextSibling);})();</script>\n"
)


def main(argv):
    n = 0
    for slug in argv:
        for lang in LANGS:
            p = ROOT / f"{lang}game/{slug}/index.html"
            if not p.exists():
                print("missing", p)
                continue
            s = p.read_text(encoding="utf-8")
            if 'data-fx="playerfit-cap"' in s:
                s = re.sub(r'<style data-fx="playerfit-cap">[\s\S]*?</style>\n', CAP, s, count=1)
            else:
                s = s.replace("</body>", CAP + "</body>", 1)
            if 'data-fx="adnote"' in s:
                s = re.sub(r'<style data-fx="adnote">[\s\S]*?</script>\n', AD, s, count=1)
            else:
                s = s.replace("</body>", AD + "</body>", 1)
            p.write_text(s, encoding="utf-8")
            n += 1
    print("fixed %d file(s)" % n)


if __name__ == "__main__":
    main(sys.argv[1:])

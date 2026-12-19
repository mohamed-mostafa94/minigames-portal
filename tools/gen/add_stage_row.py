#!/usr/bin/env python3
"""Add the row under the stage: the game's name and save / share / fullscreen / rate.

Mohamed, 19 Dec 2026: this is what makes the page read as a game you are about to watch rather
than one big picture. The behaviour lives in assets/site.js; this writes the markup only.

Idempotent: a card that already has .stage-row is left alone.
"""
import pathlib, re, sys, html as htmllib

ROOT = pathlib.Path(__file__).resolve().parents[2]

ROW = ('<div class="stage-row"><span class="stage-row-name">%s</span>'
       '<span class="stage-row-acts">'
       '<button class="srow-btn" type="button" data-act="save" aria-pressed="false">'
       '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>'
       '<span class="srow-label">Save</span></button>'
       '<button class="srow-btn" type="button" data-act="share">'
       '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.7l6.8-4M8.6 13.3l6.8 4"/></svg>'
       '<span class="srow-label">Share</span></button>'
       '<button class="srow-btn" type="button" data-act="fullscreen">'
       '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 4H4v5"/><path d="M15 4h5v5"/><path d="M9 20H4v-5"/><path d="M15 20h5v-5"/></svg>'
       '<span class="srow-label">Fullscreen</span></button>'
       '<span class="srow-rate" role="group" aria-label="Rate this game">'
       '<button class="srow-star" type="button" data-rate="1" aria-label="1 star">&#9733;</button>'
       '<button class="srow-star" type="button" data-rate="2" aria-label="2 stars">&#9733;</button>'
       '<button class="srow-star" type="button" data-rate="3" aria-label="3 stars">&#9733;</button>'
       '<button class="srow-star" type="button" data-rate="4" aria-label="4 stars">&#9733;</button>'
       '<button class="srow-star" type="button" data-rate="5" aria-label="5 stars">&#9733;</button>'
       '</span></span></div>')

def card_end(html, start):
    """Index of the </div> that closes the div opened at `start`."""
    depth = 0
    j = start
    rx = re.compile(r'<div\b|</div>')
    while True:
        m = rx.search(html, j)
        if not m:
            return None
        if m.group(0) == '<div':
            depth += 1
        else:
            depth -= 1
            if depth == 0:
                return m.start()
        j = m.end()

def name_of(html):
    m = re.search(r'<h1[^>]*>(.*?)</h1>', html, re.S) or re.search(r'<h2 class="stage-title"[^>]*>(.*?)</h2>', html, re.S)
    if not m:
        return None
    t = re.sub(r'<[^>]+>', '', m.group(1))
    return re.sub(r'\s+', ' ', t).strip() or None

def main():
    changed = 0
    # 19 Dec 2026: French was missing from this loop, so 689 fr pages shipped without the row
    # under the stage - the only language without Save / Share / Fullscreen / rating.
    for p in (sorted(ROOT.glob("game/*/index.html")) + sorted(ROOT.glob("ar/game/*/index.html"))
              + sorted(ROOT.glob("fr/game/*/index.html"))):
        html = p.read_text(encoding="utf-8")
        if 'class="stage-row"' in html or 'class="b2-gcard' not in html:
            continue
        name = name_of(html)
        if not name:
            continue
        row = ROW % htmllib.escape(name, quote=False)
        # the row belongs at the END of the card, not inside the first child that closes:
        # a non-greedy match put it inside the stage's own controls, where it measured 0x0.
        m = re.search(r'<div class="b2-gcard[^"]*"', html)
        if not m:
            continue
        end = card_end(html, m.start())
        if end is None:
            continue
        new = html[:end] + row + html[end:]
        if new == html:
            continue
        p.write_text(new, encoding="utf-8")
        changed += 1
    print("stage row: %d pages" % changed)

if __name__ == "__main__":
    sys.exit(main())

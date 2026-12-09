#!/usr/bin/env python3
"""The control badge, on every game page, from the allowance file.

The poster is where a visitor decides, so the badge goes there: a game a phone
can play says so before the tap, and a keyboard game says what it needs without
standing in the way. Three states, decided in one place (build_gm.control_state,
which reads tools/gen/control-allowance.tsv):

  blocked  desktop only, no touch path. No badge; this step removes any, and it
           makes sure the requirement line and the phone gate are both there. The
           lean builder writes the gate and never wrote the requirement line, so
           the line is added here for every blocked page whatever built it.
  touch    touch solo, keyboard optional: "Plays on touch - the keyboard is optional".
  keys     keyboard only but the publisher still lists a phone: "Needs a keyboard
           - best on a computer", and the game still starts.
  none     no badge.

Why a step and not a line in build_gm: build_gm writes the 111 pages that carry a
SPECS entry, and 115 more game pages come from the lean builder, so a badge added
inside build_gm would cover half the catalogue. This runs over every game page in
all three languages, after the steps that rebuild the poster.

Idempotent: it strips its own markup and re-adds what the allowance earns, so a
game whose state changes loses the badge it had.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_gm import (control_state, state_note, needs_text, INFO_CSS, PLAYREQ_CSS,  # noqa: E402
                      GATE_CSS, GATE_JS, OPEN)

LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
NOTE_RE = re.compile(r'\s*<span class="ctl-note[^"]*">[^<]*</span>')
# The desktop requirement line. build_gm writes it on the pages it generates; the lean
# builder never did, so on those pages a blocked game showed the phone gate and nothing
# above the Play circle. Same treatment as the badge: strip ours, then write what the
# allowance earns.
REQ_RE = re.compile(r'\s*<span class="play-req">[^<]*</span>')
# The phone gate: a span with the requirement inside it, a stylesheet rule that hides the
# poster's play circle and turns the poster itself inert below 820px, and a script that sets
# aria-disabled on it. All three belong to a blocked game and to nothing else. When a game's
# state changes they have to come off together, or a phone keeps an unpressable poster and a
# message about a keyboard it does not need.
GATE_RE = re.compile(r'\s*<span class="gate">[\s\S]{0,600}?</span></span>')
# The badge's own style block, marked the way every other page fixer marks its own, so a
# changed rule replaces the old one instead of stacking beside it.
MARK = 'data-fx="badges"'
STYLE_RE = re.compile(r'<style data-fx="badges">.*?</style>', re.S)
STYLE = '<style %s>%s</style>' % (MARK, INFO_CSS)
STYLE_REQ = '<style %s>%s</style>' % (MARK, INFO_CSS + PLAYREQ_CSS)


def main():
    changed = 0
    counts = {}
    for lang, base in LANGS.items():
        d = ROOT / base
        if not d.is_dir():
            continue
        for p in sorted(d.glob("*/index.html")):
            slug = p.parent.name
            before = p.read_text(encoding="utf-8")
            s = NOTE_RE.sub("", STYLE_RE.sub("", REQ_RE.sub("", before)))
            st = control_state(slug)
            if st != "blocked":
                s = GATE_RE.sub("", s).replace(GATE_CSS, "").replace(GATE_JS, "").replace(PLAYREQ_CSS, "")
            note = state_note(slug, lang)
            if st == "blocked":
                if '<span class="play-circle">' not in s:
                    print("  %s: blocked with no play circle, skipped" % p.relative_to(ROOT))
                    continue
                s = s.replace('<span class="play-circle">',
                              '<span class="play-req">%s</span>\n        <span class="play-circle">'
                              % needs_text(slug)[lang], 1)
                s = s.replace('</style>', STYLE_REQ + '</style>', 1)
                # A game that was touch and is now blocked has no gate, because a touch page
                # never carried one and the strip above only removes ours. A blocked game with
                # no gate opens on a phone and cannot be played, which is the state this step
                # exists to prevent.
                if '<span class="gate">' not in s and '</button>' in s:
                    gate = ('\n        <span class="gate"><b>%s</b><span>%s</span></span>'
                            % (needs_text(slug)[lang], OPEN[lang]))
                    i = s.rfind('</button>')
                    s = s[:i] + gate + s[i:]
                    if GATE_CSS not in s:
                        s = s.replace('</style>', GATE_CSS + '</style>', 1)
                    if GATE_JS not in s:
                        s = s.replace('</body>', GATE_JS + '</body>', 1)
            elif note:
                if '<span class="play-circle">' not in s:
                    print("  %s: no play circle to put the badge beside, skipped" % p.relative_to(ROOT))
                    continue
                s = s.replace('<span class="play-circle">', note + '\n        <span class="play-circle">', 1)
                s = s.replace('</style>', STYLE + '</style>', 1)
            if s != before:
                p.write_text(s, encoding="utf-8")
                changed += 1
            counts[st] = counts.get(st, 0) + 1
    print("fix_badges: %d pages rewritten, %s"
          % (changed, ", ".join("%s %d" % (k, v) for k, v in sorted(counts.items()))))


if __name__ == "__main__":
    main()

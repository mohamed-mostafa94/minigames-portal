#!/usr/bin/env python3
"""Every game page carries the badge its control scheme earns, and nothing more.

The state comes from build_gm.control_state(), which reads
control-allowance.tsv, so the decision is made in one place and this step only
checks that the pages agree with it:

  blocked  desktop only, no touch path: the phone gate and the requirement line,
           and no informational badge.
  touch    touch solo, keyboard optional: the touch badge, no gate, no requirement.
  keys     keyboard only but the publisher still lists a phone: the warning badge,
           no gate, no requirement.
  none     no badge, no gate, no requirement.

It fails the build when a page disagrees, when a badge is worded in another
language, or when a badge is added to a page whose game did not earn it. That
last one is the case that matters: the badge is a claim about input, and a wrong
one either scares a phone off a game it can play or promises touch on a game
that has none.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_gm import control_state, INFO_TOUCH, INFO_KEYS  # noqa: E402

LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}


def main():
    bad = []
    n = 0
    seen = {}
    for lang, base in LANGS.items():
        d = ROOT / base
        if not d.is_dir():
            continue
        for p in sorted(d.glob("*/index.html")):
            n += 1
            slug = p.parent.name
            s = p.read_text(encoding="utf-8")
            st = control_state(slug)
            seen[st] = seen.get(st, 0) + 1
            rel = p.relative_to(ROOT)
            has_gate = 'class="gate"' in s
            has_req = 'class="play-req"' in s
            note_touch = 'class="ctl-note">%s</span>' % INFO_TOUCH[lang] in s
            note_keys = 'class="ctl-note warn">%s</span>' % INFO_KEYS[lang] in s
            any_note = 'class="ctl-note' in s
            has_style = 'data-fx="badges"' in s
            if st == "blocked":
                if not has_gate:
                    bad.append("%s: blocked game with no phone gate" % rel)
                if not has_req:
                    bad.append("%s: blocked game with no requirement line" % rel)
                if any_note:
                    bad.append("%s: blocked game also carries an informational badge" % rel)
            elif st == "touch":
                if not has_style:
                    bad.append("%s: badge with no badge style block" % rel)
                if not note_touch:
                    bad.append("%s: touch game without its touch badge in %s" % (rel, lang))
                if has_gate or has_req:
                    bad.append("%s: touch game is gated or asks for a keyboard" % rel)
            elif st == "keys":
                if not has_style:
                    bad.append("%s: badge with no badge style block" % rel)
                if not note_keys:
                    bad.append("%s: keyboard game without its warning badge in %s" % (rel, lang))
                if has_gate or has_req:
                    bad.append("%s: keyboard game is gated or asks for a keyboard" % rel)
            else:
                if any_note or has_gate or has_req:
                    bad.append("%s: no badge earned, but the page carries one" % rel)
    print("check_badges: %d pages, %s" % (n, ", ".join("%s %d" % (k, v) for k, v in sorted(seen.items()))))
    for b in bad:
        print(" ", b)
    if bad:
        print("check_badges: %d game pages carry the wrong badge" % len(bad))
        sys.exit(1)


if __name__ == "__main__":
    main()

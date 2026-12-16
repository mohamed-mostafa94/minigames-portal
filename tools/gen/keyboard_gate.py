#!/usr/bin/env python3
"""One keyboard gate for every page that needs one, instead of a copy per page.

A game that only answers a keyboard is unplayable on a phone, so its page says so and the
poster refuses to start it there. The first such page (escapethepolice, 16 Dec 2026) carried
the script and the CSS inline, which means every keyboard game after it would need the same
lines added by hand.

So the gate lives here once and is injected:

    python3 tools/gen/keyboard_gate.py escapethepolice
    python3 tools/gen/keyboard_gate.py --all        # every page that has a gate or play-req
    python3 tools/gen/keyboard_gate.py --check      # exit 1 when a page that needs it lacks it

A page is "keyboard only" when its markup carries the gate label the build writes for a
desktop-only game: <span class="gate"> in the poster or <span class="play-req"> under it.
Pages without either are left byte-for-byte alone.

Idempotent: the block carries data-fx="keygate", an existing one is replaced in place, and the
older hand-written copy (the same script with no marker) is removed when it is found.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")
MARK = 'data-fx="keygate"'

CSS = '''<style data-fx="keygate">
/* the poster carries the notice for a screen reader and the stage caption shows it; the poster
   itself is a picture of the game, so the label does not sit on top of it */
.poster .gate{display:none}
.poster .play-req{position:relative;z-index:1;display:block;margin-top:8px;font-size:12.5px;line-height:1.35;color:#ffd9a8;max-width:34ch}
</style>'''

SCRIPT = '''<script data-fx="keygate">
(function(){
var mq=window.matchMedia("(max-width:820px)");
function apply(){var b=document.getElementById("poster");if(!b)return;
 if(mq.matches){b.setAttribute("aria-disabled","true");}else{b.removeAttribute("aria-disabled");}}
function boot(){apply();if(mq.addEventListener){mq.addEventListener("change",apply);}else if(mq.addListener){mq.addListener(apply);}
document.addEventListener("click",function(e){var t=e.target;
 while(t&&t!==document.body){if(t.id==="poster"){if(t.getAttribute("aria-disabled")==="true"){
 e.preventDefault();e.stopPropagation();}return;}t=t.parentNode;}},true);}
if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",boot);}else{boot();}
})();
</script>'''

BLOCK = CSS + "\n" + SCRIPT

OLD_SCRIPT = re.compile(
    r'<script>\s*\(function\(\)\{var mq=window\.matchMedia\("\(max-width:820px\)"\).*?</script>', re.S)
HAVE = re.compile(r'data-fx="keygate"')
BLOCK_RE = re.compile(r'<style data-fx="keygate">.*?</style>\s*<script data-fx="keygate">.*?</script>', re.S)
NEEDS = re.compile(r'class="(?:gate|play-req)"')


def page_paths(slugs):
    for lang in LANGS:
        base = ROOT / lang
        if not base.is_dir():
            continue
        if slugs:
            for s in slugs:
                p = base / s / "index.html"
                if p.exists():
                    yield p
        else:
            for p in sorted(base.glob("*/index.html")):
                yield p


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    all_pages = "--all" in sys.argv
    check = "--check" in sys.argv
    if not args and not all_pages:
        print("keyboard_gate: give slugs or --all")
        return 2

    wrote = already = skipped = 0
    problems = []
    for p in page_paths(args if not all_pages else None):
        s = p.read_text(encoding="utf-8")
        if not NEEDS.search(s):
            skipped += 1
            continue
        if HAVE.search(s):
            if BLOCK_RE.search(s) and BLOCK_RE.search(s).group(0) == BLOCK:
                already += 1
                continue
            if check:
                problems.append(str(p.relative_to(ROOT)) + " (stale gate block)")
                continue
            p.write_text(BLOCK_RE.sub(BLOCK, s, count=1), encoding="utf-8")
            wrote += 1
            continue
        if check:
            problems.append(str(p.relative_to(ROOT)))
            continue
        s2 = OLD_SCRIPT.sub("", s)
        if "</body>" in s2:
            s2 = s2.replace("</body>", BLOCK + "\n</body>", 1)
        else:
            s2 = s2.replace("</head>", BLOCK + "\n</head>", 1)
        p.write_text(s2, encoding="utf-8")
        wrote += 1

    print("keyboard_gate: %d page(s) written, %d already had it, %d not keyboard-only"
          % (wrote, already, skipped))
    for x in problems[:20]:
        print("  no gate: " + x)
    if check and problems:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

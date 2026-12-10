#!/usr/bin/env python3
"""Ten games in three languages carry a fixed full-page violet veil behind the content,
which tints the whole page purple against the rest of the site. The veil is ours and
adds nothing, so it comes out."""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
TAG = re.compile(r'<div class="b2-pageveil"[^>]*>\s*</div>\s*')
RULE = re.compile(r'\.b2-pageveil\{[^}]*\}\s*')
# the veil also sits in a paired rule, "body.playing .b2-pagebg,body.playing .b2-pageveil{display:none}".
# Removing only the second half of that selector left "body.playing .b2-pagebg," dangling, and the next
# rule in the sheet glued onto it. That is how the rating block (a lone dash and two vote buttons) ended
# up rendering above the game frame with its [hidden] attribute ignored.
PAIR = re.compile(r'[^{}]*\.b2-pageveil\{[^}]*\}')


def main() -> int:
    pages = removed = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "tmpcopy"}:
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if "b2-pageveil" not in t:
            continue
        pages += 1
        new = RULE.sub("", PAIR.sub("", TAG.sub("", t)))
        if new != t:
            p.write_text(new, encoding="utf-8")
            removed += 1
    print("fix_pageveil: %d pages carried the violet wash, %d cleaned" % (pages, removed))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

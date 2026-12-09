#!/usr/bin/env python3
"""Violet was never a brand colour: --acc2 was #8b5cf6 and it drove every focus ring and
outline on the site. It becomes the lime accent, which is #C6F94D on dark and #4C7A00 on
light, so the ring keeps its contrast in both themes without a new colour being invented."""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SUBS = (("--acc2:#8b5cf6", "--acc2:var(--acc)"), ("#8b5cf6", "var(--acc)"))


def main() -> int:
    pages = hits = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "tmpcopy"}:
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if "#8b5cf6" not in t:
            continue
        pages += 1
        new = t
        for a, b in SUBS:
            new = new.replace(a, b)
        if new != t:
            p.write_text(new, encoding="utf-8")
            hits += 1
    print("fix_acc2: %d of %d pages carried the violet, %d now use the lime accent" % (hits, pages, hits))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

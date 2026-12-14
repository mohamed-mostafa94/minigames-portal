#!/usr/bin/env python3
"""The frame ratio on a game page must be the game's own ratio.

14 Dec 2026: 11 of 1509 game pages carried a --gar that did not match the w/h on their own
gameFrame embed, so the player box had the wrong shape before the script ran and stayed wrong
if it never did. The ratio is already written server-side from player_size; these 11 came from
a stale size. The mobile poster override (--gar:4/5 inside the postermobile style block) is not
touched: it is a deliberate 4:5 for the poster on a phone.

Idempotent: a page whose --gar already matches its embed is left alone.
"""
import pathlib, re, sys
from urllib.parse import urlsplit, parse_qs

ROOT = pathlib.Path(__file__).resolve().parents[2]


def main():
    check = "--check" in sys.argv
    fixed = []
    for p in sorted(set(ROOT.glob("**/game/*/index.html"))):
        s = p.read_text(encoding="utf-8", errors="ignore")
        m = re.search(r'<iframe id="gameFrame" data-src="([^"]*)"', s)
        if not m:
            continue
        q = parse_qs(urlsplit(m.group(1).replace("&amp;", "&")).query)
        try:
            w, h = int(q["w"][0]), int(q["h"][0])
        except Exception:
            continue
        g = [x for x in re.findall(r"--gar:(\d+)/(\d+)", s) if x != ("4", "5")]
        if not g:
            continue
        gw, gh = int(g[0][0]), int(g[0][1])
        if abs(gw / gh - w / h) <= 0.01:
            continue
        r = w / h
        out = s.replace("--gar:%d/%d" % (gw, gh), "--gar:%d/%d" % (w, h), 1)
        out = re.sub(r"--garr:[\d.]+", "--garr:%.5f" % r, out, count=1)
        out = re.sub(r"--garp:[\d.]+", "--garp:%.5f" % r, out, count=1)
        fixed.append((str(p.relative_to(ROOT)), "%d/%d" % (gw, gh), "%d/%d" % (w, h)))
        if not check:
            p.write_text(out, encoding="utf-8")
    print("fix_gar: %d page(s) %s" % (len(fixed), "would change" if check else "changed"))
    for f in fixed:
        print("   %-56s %s -> %s" % (f[0][:56], f[1], f[2]))
    return 0


if __name__ == "__main__":
    sys.exit(main())

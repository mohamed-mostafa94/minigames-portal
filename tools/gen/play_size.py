#!/usr/bin/env python3
"""Put the measured download size on the play button of the three self-hosted games.

Measured in Chrome's network log with the cache cleared: cold load of the game
page, click Play, sum of encoded bytes until the game canvas runs gives 10.57 MB
for blocks, 10.57 MB for snake, 10.58 MB for 2048, so 10.6 MB for a first play.
The engine and the game pack inside that are 10.08 + 0.19 = 10.3 MB, which is
what the in-play progress counter counts.

The caption says 10.6 (the whole first load), the counter says 10.3 (what it
counts); the poster hides when the game starts, so they never show together.
Idempotent; --check verifies without writing.
"""
import sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLUGS = ("blocks", "snake", "2048")
LABEL = {
    "": ("Play - 10.6 MB first time", "Play - 10.6 MB downloading", "Play - saved"),
    "ar/": ("العب - 10.6 ميجابايت أول مرة", "العب - 10.6 ميجابايت قيد التنزيل", "العب - محفوظة"),
    "fr/": ("Jouer - 10,6 Mo la première fois", "Jouer - 10,6 Mo en téléchargement", "Jouer - en cache"),
}
OLD = {
    "": ("Play - 10 MB first time", "Play - 10 MB downloading", "Play - 10 MB saved"),
    "ar/": ("العب - 10 ميجابايت أول مرة", "العب - 10 ميجابايت قيد التنزيل", "العب - 10 ميجابايت محفوظة"),
    "fr/": ("Jouer - 10 Mo la première fois", "Jouer - 10 Mo en téléchargement", "Jouer - 10 Mo en cache"),
}
OLD_COMMENT = ('// index.wasm.gz (9.6 MB) plus index.pck.gz (0.2 MB), so the counter shows that number\n'
               '\t// and the play button\'s "10 MB" pill agrees with it.')
NEW_COMMENT = ('// index.wasm.gz (10.08 MB) plus index.pck.gz (0.19 MB) measured in the browser\'s\n'
               '\t// network log, so the counter shows the bytes that actually cross the wire.')


def main():
    check = "--check" in sys.argv
    changed = 0
    for prefix, new in LABEL.items():
        old = OLD[prefix]
        for slug in SLUGS:
            path = ROOT / ("%sgame/%s/index.html" % (prefix, slug))
            src = path.read_text(encoding="utf-8")
            out = src
            for a, b in zip(old, new):
                out = out.replace(a, b)
            if out != src:
                changed += 1
                if not check:
                    path.write_text(out, encoding="utf-8")
    for name in ("play/index.html", "arena/index.html"):
        path = ROOT / name
        src = path.read_text(encoding="utf-8")
        out = src.replace("const WIRE_MB = 9.8;", "const WIRE_MB = 10.3;").replace(OLD_COMMENT, NEW_COMMENT)
        if out != src:
            changed += 1
            if not check:
                path.write_text(out, encoding="utf-8")
    print("%s: files=%d" % ("would change" if check else "ok", changed))


if __name__ == "__main__":
    main()

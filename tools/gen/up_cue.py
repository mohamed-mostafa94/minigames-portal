#!/usr/bin/env python3
"""Soften the landscape rotation note on the three games whose behaviour we measured.

The note said "Turn your phone upright to play this one", which reads as a rule.
It is not one: with the phone in landscape at 844x390 the play circle starts the
game, the board renders at 271px wide, and in portrait it gets 390px - so the
sentence is an invitation, not a condition.

Scoped to blocks, snake and 2048 only, in the three languages. The other 74
portrait-flagged games keep the hard sentence until each is played and measured.

Idempotent; --check verifies without writing.
"""
import sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLUGS = ("blocks", "snake", "2048")
TEXT = {
    "": ("Turn your phone upright to play this one",
         "Turn your phone upright for a bigger board"),
    "ar/": ("أدر هاتفك إلى الوضع الرأسي لتلعب هذه اللعبة",
            "أدر هاتفك إلى الوضع الرأسي لتلعب على شبكة أكبر"),
    "fr/": ("Tournez votre téléphone à la verticale pour jouer à ce jeu",
            "Tournez votre téléphone à la verticale pour une grille plus grande"),
}


def main():
    check = "--check" in sys.argv
    changed = 0
    for prefix, (old, new) in TEXT.items():
        for slug in SLUGS:
            path = ROOT / ("%sgame/%s/index.html" % (prefix, slug))
            src = path.read_text(encoding="utf-8")
            out = src.replace(old, new)
            if out != src:
                changed += 1
                if not check:
                    path.write_text(out, encoding="utf-8")
    print("%s: files=%d" % ("would change" if check else "ok", changed))


if __name__ == "__main__":
    main()

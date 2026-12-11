"""Drop the "phone version on Google Play" claim from pages that cannot back it up.

Every page carrying it was checked for a real play.google.com link. None of the game
pages has one, and the catalogue has no Play field at all, so the sentence was an
unverified claim repeated on 16 games in three languages.

A page that does carry a real play.google.com link keeps its wording. A page that does
not loses the claim, and the sentence it sat in is closed cleanly instead of being left
with a dangling comma or a stray separator.

Idempotent: the strings are simply not there on a second run.
"""
import glob
import os
import re

ROOT = "/downloads/mp"

PAIRS = [
    # the poster line: a separator and a claim
    (" \u2022 Phone version on Google Play", ""),
    (" \u2022 Version t\u00e9l\u00e9phone sur Google Play", ""),
    (" \u2022 \u0646\u0633\u062e\u0629 \u0627\u0644\u0647\u0627\u062a\u0641 \u0639\u0644\u0649 Google Play", ""),
    # the lede / FAQ sentence, closed instead of left dangling
    ("\u060c \u0648\u0646\u0633\u062e\u062a\u0647\u0627 \u0644\u0644\u0647\u0627\u062a\u0641 \u0639\u0644\u0649 Google Play.", "."),
    (" There is also an Android build of the game on Google Play.", ""),
    (" If you want the phone app, it is on Google Play.", ""),
    (" Le jeu existe aussi en version Android sur Google Play.", ""),
    (" ; la version t\u00e9l\u00e9phone est sur Google Play.", "."),
    (" \u0648\u0644\u0644\u0639\u0628\u0629 \u0625\u0635\u062f\u0627\u0631 \u0623\u0646\u062f\u0631\u0648\u064a\u062f \u0639\u0644\u0649 Google Play.", ""),
    (" \u0625\u0646 \u0623\u0631\u062f\u062a \u0646\u0633\u062e\u0629 \u0627\u0644\u0647\u0627\u062a\u0641 \u0641\u0647\u064a \u0639\u0644\u0649 Google Play.", ""),
]


TAG = re.compile(r"<[^>]*>")
SENT = re.compile(r"[^.?!<>]*Google Play[^.?!<>]*[.?!]")


def strip_sentences(html):
    """Remove a whole sentence that claims a Play build, in text only, never in a tag."""
    out = []
    last = 0
    changed = 0
    for m in TAG.finditer(html):
        chunk = html[last:m.start()]
        if "Google Play" in chunk and "play.google.com" not in chunk:
            new = SENT.sub("", chunk)
            if new != chunk:
                changed += chunk.count("Google Play") - new.count("Google Play")
                chunk = re.sub(r"  +", " ", new)
        out.append(chunk)
        out.append(m.group(0))
        last = m.end()
    out.append(html[last:])
    return "".join(out), changed


def main():
    pages = 0
    hits = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "**", "index.html"), recursive=True)):
        rel = os.path.relpath(f, ROOT).split(os.sep)
        if rel[0] == "dist":
            continue
        s = old = open(f, encoding="utf-8", errors="replace").read()
        if "Google Play" not in s or "play.google.com" in s:
            continue
        for a, b in PAIRS:
            if a in s:
                hits += s.count(a)
                s = s.replace(a, b)
        s, n = strip_sentences(s)
        hits += n
        if s != old:
            open(f, "w", encoding="utf-8").write(s)
            pages += 1
    print("play claim: %d claims removed from %d pages" % (hits, pages))


if __name__ == "__main__":
    main()

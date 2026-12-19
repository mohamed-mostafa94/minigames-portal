#!/usr/bin/env python3
"""compose_intro.py - build a page's opening line out of the page's own sentences.

Main, 19 Dec: 640 pages have no intro (229 en, 205 ar, 206 fr). Writing 640 new paragraphs from
scratch is not acceptable - the rule is that the text reads as if a person wrote it, and the pages
already carry our own prose. So the intro is an editorial move on text that is already there: take the
first paragraph that names the game and describes what it is, keep its first one or two sentences,
and stop on a sentence boundary.

Nothing is invented. If the page has no paragraph that can carry an intro, the page goes on a
"needs writing" list instead of getting a made-up line.

  python3 tools/gen/compose_intro.py --lang en --limit 20 --out /tmp/intro-sample.json
  python3 tools/gen/compose_intro.py --lang en --all --out /tmp/intro-en.json
"""
import argparse
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import extract_page_data as E  # noqa: E402

MAXLEN = 260
MINLEN = 90
# A paragraph about the artwork or about what the page has not done yet is not an introduction.
NOT_INTRO = ("the key art", "the picture", "this page has not played", "the screenshot",
             "nothing here is a review", "we have not played", "our check", "pre-roll",
             "studio splash")
# Words that appear in half the titles on the site. A paragraph that shares only one of these with the
# title is not naming the game - that is how "The room is the puzzle" became an introduction to a
# game called 100 Doors Escape Puzzle.
GENERIC = {"game", "games", "player", "players", "puzzle", "online", "free", "play", "classic",
           "block", "blocks", "ball", "balls", "escape", "run", "world", "3d", "2026", "2025",
           "adventure", "arcade", "battle", "space", "super", "mega", "ultimate", "simulator"}
ARTIFACT = re.compile(r"\+esc\(|\$\{|undefined|\bnull\b")


def sentences(t):
    return re.split(r"(?<=[.!?])\s+", t.strip())


def compose(title, sections):
    """Return (intro, source_paragraph, reason) - reason is '' when the intro was composed."""
    paras = [p for s in sections for p in s["paragraphs"]]
    if not paras:
        return "", "", "no paragraph on the page"
    words = [w.lower() for w in re.findall(r"[A-Za-z0-9']+", title)
             if len(w) > 3 and w.lower() not in GENERIC]
    # Main 19/12: an intro has to say what the game is. A paragraph that never names the game reads
    # as a fragment ("None of it is labelled. The room is the puzzle...") - that page goes on the
    # needs-writing list instead of shipping a sentence that starts mid-thought.
    def names_game(p):
        low = p.lower()
        if title.lower() in low:
            return True
        # word boundaries, not substrings: "breaks" was matching the title word "break"
        hits = [w for w in words if re.search(r"\b%s\b" % re.escape(w), low)]
        # One distinctive word is not enough: "bubbles" in a paragraph does not name a game called
        # Bubble Runner, and single hits let fragments through twice in review.
        return len(hits) >= 2

    named = [p for p in paras if names_game(p)] if words else []
    # A paragraph that OPENS with the game's name is the one written to introduce it ("Bubble Runner
    # is a 3D runner about..."). Prefer those over a later paragraph that happens to name the game.
    head = title.lower()[:18].strip()
    opening = [p for p in named if p.lower().startswith(head)]
    # among those, the sentence that says what the game IS ("X is a 3D runner about...") beats the one
    # that says who it suits ("X suits a player who wants...").
    defines = [p for p in opening if re.match(r".{0,40}?\bis\s+(a|an|the)\b", p.lower())]
    if defines:
        named = defines
    elif opening:
        named = opening
    if not named:
        return "", "", "no paragraph names the game"
    for pool, why in ((named, ""),):
        for p in pool:
            low = p.lower()
            if ARTIFACT.search(p):
                continue
            if any(x in low for x in NOT_INTRO):
                continue
            out = ""
            for s in sentences(p):
                if not out:
                    out = s
                elif len(out) + 1 + len(s) <= MAXLEN:
                    out = out + " " + s
                else:
                    break
                if len(out) >= MINLEN:
                    break
            if len(out) >= MINLEN:
                return out, p, why
    return "", "", "no paragraph long enough to introduce the game"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", default="en")
    ap.add_argument("--limit", type=int, default=20)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--out", default="/tmp/intro.json")
    a = ap.parse_args()
    d = pathlib.Path("game") if a.lang == "en" else pathlib.Path(a.lang) / "game"
    reg = E.load_registry()
    done, need = [], []
    for p in sorted(d.iterdir()):
        f = p / "index.html"
        if not f.is_file():
            continue
        r = E.page_record(f, a.lang, reg)
        if r["intro"]:
            continue
        intro, src, why = compose(r["h1"] or r["title"], r["sections"])
        row = {"slug": r["slug"], "lang": a.lang, "h1": r["h1"], "category": r["category_slug"],
               "source": src, "intro": intro, "why": why}
        (done if intro else need).append(row)
        if not a.all and len(done) >= a.limit:
            break
    pathlib.Path(a.out).write_text(json.dumps({"composed": done, "needs_writing": need},
                                              ensure_ascii=False, indent=1), encoding="utf-8")
    print("composed %d | needs writing %d | written %s" % (len(done), len(need), a.out))
    for r in done[:3]:
        print("  %s -> %s" % (r["slug"], r["intro"][:100]))
    for r in need[:5]:
        print("  NEEDS %s (%s)" % (r["slug"], r["why"]))


if __name__ == "__main__":
    main()

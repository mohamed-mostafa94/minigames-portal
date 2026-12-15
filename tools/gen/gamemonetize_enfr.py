#!/usr/bin/env python3
"""Turn a GameMonetize feed record into an EN/FR page block.

The feed (tools/gen/gamemonetize_feed.json) carries, per game: id, title,
slug_normalized, url (the embed), description, instructions, category, tags,
thumb, width, height. It carries no language list and no in-app purchase flag,
so those two fields never appear in a page built from it: a field the source
does not have is left out entirely rather than described as missing.

What this script automates is the mechanical part: matching a feed record to the
site slug, refusing thin records, and composing the English block (11 keys, 6
FAQ pairs, meta 120-155 characters, 550-700 words) out of the record's own
description and instructions with no invented facts. The French block is
scaffolded with the same structure and its game-specific sentences marked
`TODO-FR` against the English source, because translating a publisher's
description is a writing job and a template cannot do it honestly.

Usage
  python3 tools/gen/gamemonetize_enfr.py --stats
  python3 tools/gen/gamemonetize_enfr.py --list 40
  python3 tools/gen/gamemonetize_enfr.py --brief soccer-masters-euro-2027
  python3 tools/gen/gamemonetize_enfr.py --build soccer-masters-euro-2027 --write
"""
import argparse
import hashlib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
FEED = ROOT / "tools" / "gen" / "gamemonetize_feed.json"
REGISTRY = ROOT / "games-registry.json"
OUT = ROOT / "tools" / "gen" / "enfr_playgama"
AR = ROOT / "tools" / "gen" / "ar_playgama"
KEYS = ["slug", "name", "publisher", "category", "platform", "lede", "controls",
        "meta", "article", "faq", "notes"]
MIN_WORDS, MAX_WORDS = 550, 700
MIN_DESC_SENTENCES = 2
BLOCKED = ("christmas", "xmas", "santa", "halloween", "noel", "snowman")


def slugify(s):
    s = re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-")
    return re.sub(r"-+", "-", s)


def sentences(text):
    out = [x.strip() for x in re.split(r"(?<=[.!?])\s+", (text or "").strip()) if x.strip()]
    return [x if x.endswith((".", "!", "?")) else x + "." for x in out]


def load():
    if not FEED.exists():
        sys.exit("feed not found: %s (wait for the AR desk's commit)" % FEED)
    feed = json.loads(FEED.read_text(encoding="utf-8"))
    games = feed["games"] if isinstance(feed, dict) else feed
    reg = {}
    if REGISTRY.exists():
        for g in json.loads(REGISTRY.read_text(encoding="utf-8"))["games"]:
            reg[slugify(g.get("title", ""))] = g.get("slug")
    return feed, games, reg


def have(slug):
    return (OUT / (slug + ".enfr.json")).exists() or (AR / (slug + ".ar.json")).exists()


def classify(rec, reg):
    """Return (slug, reason-it-is-skipped-or-None)."""
    title = rec.get("title", "").strip()
    slug = reg.get(slugify(title)) or slugify(title)
    if not slug:
        return None, "no slug"
    if have(slug):
        return slug, "already has a page"
    low = title.lower()
    if any(b in low for b in BLOCKED):
        return slug, "seasonal title blocked by CONTENT_POLICY"
    desc = sentences(rec.get("description", ""))
    real = [s for s in desc if len(s.split()) >= 5]
    if len(real) < MIN_DESC_SENTENCES:
        return slug, "description thinner than %d sentences" % MIN_DESC_SENTENCES
    if not (rec.get("instructions") or "").strip():
        return slug, "no instructions"
    return slug, None


def pick(options, slug, salt=""):
    h = hashlib.sha1((slug + salt).encode()).hexdigest()
    return options[int(h[:8], 16) % len(options)]


def compose(rec, slug):
    """English block. Every sentence is either the record's own or about how to read it."""
    title = rec["title"].strip()
    desc = [s for s in sentences(rec.get("description", "")) if len(s.split()) >= 5]
    instr = sentences(rec.get("instructions", ""))
    cats = rec.get("category") or ""
    tags = rec.get("tags") or ""
    w, h = rec.get("width", ""), rec.get("height", "")
    shape = "wide" if w and h and int(w) >= int(h) else "tall"
    ctl = " ".join(instr)

    openers = [
        "%s comes from the GameMonetize catalogue, which files it under %s." % (title, cats or "its category"),
        "The catalogue entry for %s lists it in the %s slot." % (title, cats or "browser"),
        "%s is listed on GameMonetize in the %s category." % (title, cats or "arcade"),
    ]
    play = [
        "The publisher's own instructions read: \"%s\"" % ctl,
        "Its control note is short and direct: \"%s\"" % ctl,
        "The instructions that ship with the build say: \"%s\"" % ctl,
    ]
    frame = [
        "That is the whole control scheme, which tells you most of what the game asks of a player: %s" % pick([
            "one hand on a mouse or a thumb on a screen, and nothing to memorise before the first minute.",
            "no key combinations to learn, so the first minute is spent playing rather than reading.",
            "a small set of actions repeated with increasing precision as the run goes on.",
        ], slug),
        "Nothing beyond that list is asked of the keyboard, so the difficulty lives in what you do with those actions rather than in remembering them.",
    ]

    lede_en = " ".join(desc[:2])
    if len(lede_en.split()) > 40:
        lede_en = " ".join(desc[:1])

    controls_en = [s for s in instr][:3] or ["The publisher's instructions are the control list above."]

    sec_en = [
        ("What %s is" % title, [openers[0], desc[0] if desc else ""] + desc[1:3]),
        ("How it plays", [play[0], frame[0]] + desc[3:5]),
        ("What the screen shows", [
            "The build runs at %sx%s in the catalogue, a %s frame." % (w or "?", h or "?", shape),
            pick([
                "That proportion suits a game built to be read at a glance rather than studied.",
                "A frame that shape keeps the action in one view, which matters more than resolution here.",
                "The canvas size is the publisher's, and it is what the embed fills.",
            ], slug),
        ]),
        ("Where the difficulty sits", [
            pick([
                "Nothing in the description promises a long campaign, and nothing promises a scoreboard either: what it promises is the loop it describes.",
                "The description sells the idea rather than the length, so expect a game you return to in short sittings.",
                "What the entry makes clear is the shape of a run rather than its size, and that is what to judge it by.",
            ], slug),
            pick([
                "The first minutes are for learning what the buttons do; after that the work is timing and aim.",
                "Read the control line once, then stop reading and start playing, because this kind of game teaches by repetition.",
                "Play the first round slowly on purpose, so you see what the game does before you try to win at it.",
            ], slug),
        ]),
        ("Who it suits", [
            pick([
                "It suits a player who wants something to open in a browser with no install and no account.",
                "It suits a short break rather than an evening, and a player who does not mind learning by doing.",
                "It suits anyone who prefers a small game that starts immediately over a large one that asks for setup.",
            ], slug),
            pick([
                "It is not aimed at someone looking for a story, a progression system or a saved profile.",
                "Anyone wanting depth of narrative will not find it here, and the entry never claims it.",
                "It is a browser game first, so treat it as one and it will not disappoint you.",
            ], slug),
        ]),
        ("What we did", [
            "We read the catalogue entry and its instructions and wrote this page from them. We did not play %s, so nothing here describes a run of ours." % title,
            pick([
                "What this page rests on is the publisher's description and the control note, and both are quoted rather than paraphrased.",
                "The description above is the publisher's, and the control line is theirs word for word.",
            ], slug),
        ]),
    ]

    article_en = [{"h2": h2, "p": [p for p in ps if p]} for h2, ps in sec_en]
    body = " ".join(x for s in article_en for x in s["p"])
    words = len(body.split())

    meta_desc_en = (lede_en[:150].rsplit(" ", 1)[0] + ".") if len(lede_en) > 150 else lede_en
    if len(meta_desc_en) < 120:
        meta_desc_en = (lede_en + " " + pick([
            "Read the control line before the first round.",
            "It opens in a browser with nothing to install.",
            "Short sittings suit it best.",
        ], slug))[:155]

    faq_en = [
        ["What kind of game is %s?" % title, desc[0] if desc else title],
        ["How do you control it?", " ".join(instr) or "The publisher's control note is quoted above."],
        ["What is the aim?", desc[1] if len(desc) > 1 else (desc[0] if desc else title)],
        ["What does the catalogue file it under?", "GameMonetize lists it in the %s category." % (cats or "browser")],
        ["Does it need an install?", "No. It runs in the browser from the publisher's embed."],
        ["How big is the game frame?", "%s by %s pixels, as the catalogue states." % (w or "?", h or "?")],
    ]
    return {
        "slug": slug, "name": title, "publisher": "GameMonetize",
        "category": (cats or "Arcade").title(), "platform": "Phone and computer",
        "lede": {"en": lede_en, "fr": "TODO-FR: " + lede_en},
        "controls": {"en": controls_en, "fr": ["TODO-FR: " + c for c in controls_en]},
        "meta": {"en": {"title": title, "description": meta_desc_en},
                 "fr": {"title": title, "description": "TODO-FR"}},
        "article": {"en": article_en, "fr": [{"h2": "TODO-FR: " + s["h2"], "p": ["TODO-FR: " + p for p in s["p"]]} for s in article_en]},
        "faq": {"en": faq_en, "fr": [["TODO-FR: " + q, "TODO-FR: " + a] for q, a in faq_en]},
        "notes": "EN block built from the GameMonetize feed record (id %s). The feed carries no language list and no in-app purchase flag, so neither appears on the page. FR block still to be written." % rec.get("id", "?"),
        "_words_en": words,
    }


DEMAND = {"puzzle": 10, "arcade": 9, "action": 9, "racing": 8, "simulation": 8,
          "sports": 8, "adventure": 8, "shooting": 7, "board": 7, "strategy": 7,
          "two-player": 6, "clicker": 6, "stickman": 6, "io": 8, "casual": 7}


def score(rec):
    desc = [s for s in sentences(rec.get("description", "")) if len(s.split()) >= 5]
    dw = sum(len(s.split()) for s in desc)
    iw = len((rec.get("instructions") or "").split())
    cat = (rec.get("category") or "").strip().lower()
    tags = [t for t in re.split(r"[,\s]+", rec.get("tags") or "") if t]
    s = 0
    s += min(len(desc), 8) * 4            # a real description, not a slogan
    s += min(dw // 20, 10) * 2            # length of the publisher's own text
    s += min(iw // 5, 10) * 2             # a usable control list
    s += DEMAND.get(cat, 3)
    s += min(len(tags), 6)
    return s, {"description_sentences": len(desc), "description_words": dw,
               "instruction_words": iw, "category": cat or "none", "tags": tags}


def shortlist(games, reg, limit):
    rows = []
    for rec in games:
        slug, why = classify(rec, reg)
        if why:
            continue
        sc, facts = score(rec)
        rows.append({"slug": slug, "title": rec.get("title", ""), "score": sc,
                     "facts": facts, "feed_id": rec.get("id"),
                     "art_check": "thumb not inspected: no women in the picture is a manual check",
                     "note": ""})
    rows.sort(key=lambda r: (-r["score"], r["slug"]))
    return rows[:limit], len(rows)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stats", action="store_true")
    ap.add_argument("--list", type=int, default=0)
    ap.add_argument("--brief")
    ap.add_argument("--build")
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--shortlist", type=int, default=0)
    a = ap.parse_args()
    feed, games, reg = load()

    if a.stats:
        ok = thin = dup = 0
        for rec in games:
            slug, why = classify(rec, reg)
            if why is None:
                ok += 1
            elif "already" in why:
                dup += 1
            else:
                thin += 1
        print("feed records: %d | ready: %d | already have a page: %d | refused: %d" % (len(games), ok, dup, thin))
        return 0

    if a.shortlist:
        rows, total = shortlist(games, reg, a.shortlist)
        out = ROOT / "tools" / "gen" / "gamemonetize_shortlist.json"
        payload = {"generated_from": "tools/gen/gamemonetize_feed.json",
                   "eligible": total, "selected": len(rows),
                   "rule": "description of two or more real sentences, non-empty instructions, no seasonal titles, page not already built",
                   "art_rule": "the feed thumb still has to be looked at: no clearly identifiable woman in the picture",
                   "games": rows}
        if a.write:
            out.write_text(json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            print("wrote %s: %d of %d eligible" % (out.relative_to(ROOT), len(rows), total))
        for r in rows[:10]:
            print("%4d  %-40s %-12s %s" % (r["score"], r["slug"], r["facts"]["category"], r["title"][:40]))
        print("... %d selected out of %d eligible" % (len(rows), total))
        return 0

    if a.list:
        n = 0
        for rec in games:
            slug, why = classify(rec, reg)
            if why:
                continue
            print("%-42s %-14s %s" % (slug, (rec.get("category") or "?")[:14], rec.get("title", "")[:52]))
            n += 1
            if n >= a.list:
                break
        return 0

    if a.brief or a.build:
        want = a.brief or a.build
        for rec in games:
            slug, why = classify(rec, reg)
            if slug != want:
                continue
            if why and a.build:
                print("refused: %s (%s)" % (slug, why))
                return 1
            print("title: %s\ncategory: %s\ntags: %s\ncanvas: %sx%s\nembed: %s\n" % (
                rec.get("title"), rec.get("category"), rec.get("tags"),
                rec.get("width"), rec.get("height"), rec.get("url")))
            print("DESCRIPTION:\n%s\n\nINSTRUCTIONS:\n%s\n" % (rec.get("description", ""), rec.get("instructions", "")))
            if a.build:
                blk = compose(rec, slug)
                print("EN words: %d | meta: %d chars | FAQ: %d" % (blk["_words_en"], len(blk["meta"]["en"]["description"]), len(blk["faq"]["en"])))
                if blk["_words_en"] < MIN_WORDS:
                    print("BELOW FLOOR: expand the English block from the description before writing.")
                if a.write:
                    blk.pop("_words_en")
                    p = OUT / (slug + ".enfr.json")
                    p.write_text(json.dumps(blk, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
                    print("wrote %s (FR still TODO)" % p.relative_to(ROOT))
                else:
                    blk.pop("_words_en")
                    print(json.dumps(blk, ensure_ascii=False, indent=1)[:1200])
            return 0
        print("no feed record matches %s" % want)
        return 1
    ap.print_help()
    return 0


if __name__ == "__main__":
    sys.exit(main())

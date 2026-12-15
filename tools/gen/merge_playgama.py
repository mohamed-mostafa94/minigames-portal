#!/usr/bin/env python3
"""Put the three desks' copy together into one block, and keep the catalogue's own facts.

Each desk writes its own file and nobody writes another desk's language:

  tools/gen/ar_playgama/<slug>.ar.json          the Arabic desk
  tools/gen/enfr_playgama/<slug>.en.json        the EN/FR desk
  tools/gen/enfr_playgama/<slug>.fr.json        the EN/FR desk

This merges whatever is there into tools/gen/games/_partial/<slug>.json, taking the facts that
belong to the publisher from tools/gen/playgama_catalogue.json - embed (with our clid), category,
screen orientation and the image paths - and the copy from the desks, untouched. It writes no
copy of its own: a language that has not arrived is simply absent, and the block says so.

  python3 tools/gen/merge_playgama.py crown-guard
  python3 tools/gen/merge_playgama.py --all
  python3 tools/gen/merge_playgama.py --status
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from embed_url import playgama  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
AR = GEN / "ar_playgama"
ENFR = GEN / "enfr_playgama"
PARTIAL = GEN / "games" / "_partial"
CATALOGUE = GEN / "playgama_catalogue.json"
LANGS = ("en", "ar", "fr")
SITE_CATS = ("puzzle", "arcade", "action", "sports", "shooting", "racing", "strategy", "two-player")
COPY_FIELDS = ("lede", "controls", "meta", "article", "faq")


def catalogue():
    return {g["slug"]: g for g in json.loads(CATALOGUE.read_text(encoding="utf-8"))}


def desk_files(slug):
    """Whatever the desks have written so far, per language."""
    out = {}
    p = AR / ("%s.ar.json" % slug)
    if p.exists():
        out["ar"] = json.loads(p.read_text(encoding="utf-8"))
    per_lang_found = False
    for lang in ("en", "fr"):
        p = ENFR / ("%s.%s.json" % (slug, lang))
        if p.exists():
            out[lang] = json.loads(p.read_text(encoding="utf-8"))
            per_lang_found = True
    if not per_lang_found:
        # The EN/FR desk ships one file per game with every field as {en, fr}; the same dict
        # serves both languages because build_block picks its own language out of each field.
        p = ENFR / ("%s.enfr.json" % slug)
        if p.exists():
            d = json.loads(p.read_text(encoding="utf-8"))
            out["en"] = d
            out["fr"] = d
    return out


def site_category(record, fallback=None):
    for g in record.get("genres") or []:
        if g.lower() in SITE_CATS:
            return g.lower()
    return (fallback or "").lower() or None


def player_size(record):
    # A record may state the size Playgama's own export page serves when that is not what its
    # orientation alone would say (the two FPS games are landscape at 800x450, not 960x540).
    if record.get("playerSize"):
        return list(record["playerSize"])
    o = record.get("screenOrientation") or {}
    if o.get("horizontal") and not o.get("vertical"):
        return [960, 540]
    if o.get("vertical") and not o.get("horizontal"):
        return [540, 960]
    return [960, 540]


def build_block(slug, record, files):
    block = {
        "slug": slug,
        "name": record.get("title") or slug,
        "publisher": "Playgama",
        "source": "playgama",
        "category": None,
        "platform": "Phone and computer",
        "player_size": player_size(record),
        "embed": playgama(record.get("gameURL") or "https://playgama.com/export/game/%s" % slug),
        "og_image": "https://boxgames.online/assets/shots/%s-1-v1.webp" % slug,
        "icon": {"240": "/assets/icons/v2/%s-240.webp" % slug,
                 "120": "/assets/icons/v2/%s-120.webp" % slug},
    }
    present = []
    for lang, d in files.items():
        for f in COPY_FIELDS:
            # A desk file carries every field as {lang: value}; the block wants that value, not
            # the wrapper. Wrapping it again is what produced {"lede": {"ar": {"ar": "..."}}}.
            per_lang = d.get(f)
            if not isinstance(per_lang, dict):
                continue
            value = per_lang.get(lang)
            if value in (None, "", [], {}):
                continue
            block.setdefault(f, {})[lang] = value
        present.append(lang)
        if d.get("category") and not block["category"]:
            # A desk writes the publisher's genre name ("Adventure", "Survival"); the site only has
            # its own eight categories, and a genre it does not have has no listing page to live in.
            desk_cat = str(d["category"]).strip().lower()
            block["category"] = desk_cat if desk_cat in SITE_CATS else None
    block["category"] = block["category"] or site_category(record, "action")
    block["languages"] = sorted(present, key=LANGS.index)
    missing = [l for l in LANGS if l not in present]
    if missing:
        block["pending_languages"] = missing
    return block



SHAPES = {"lede": str, "controls": list, "meta": dict, "article": list, "faq": list}


def check_shape(block):
    """The block's shape is the one the builder reads; a wrapped value builds an empty page."""
    problems = []
    for field, kind in SHAPES.items():
        for lang, value in (block.get(field) or {}).items():
            if not isinstance(value, kind):
                problems.append("%s.%s is %s, expected %s" % (field, lang, type(value).__name__, kind.__name__))
            elif field == "meta" and not {"title", "description"} <= set(value):
                problems.append("meta.%s lacks title/description" % lang)
    return problems


def merge(slug, record, write=True):
    files = desk_files(slug)
    if not files:
        return None, ["no desk file for %s yet" % slug]
    block = build_block(slug, record, files)
    shape = check_shape(block)
    if shape:
        return block, shape
    if write:
        PARTIAL.mkdir(parents=True, exist_ok=True)
        (PARTIAL / ("%s.json" % slug)).write_text(json.dumps(block, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return block, block.get("pending_languages", [])


def main():
    cat = catalogue()
    if "--status" in sys.argv:
        for slug in cat:
            files = desk_files(slug)
            print("%-34s %s" % (slug, " ".join(sorted(files)) or "-"))
        return 0
    slugs = list(cat) if "--all" in sys.argv else [a for a in sys.argv[1:] if not a.startswith("-")]
    if not slugs:
        print(__doc__)
        return 2
    for slug in slugs:
        if slug not in cat:
            print("%s: not in the Playgama catalogue" % slug)
            continue
        block, pending = merge(slug, cat[slug])
        if block is None:
            print("%s: nothing to merge" % slug)
            continue
        print("%s: merged %s%s" % (slug, "+".join(block["languages"]),
                                   (", waiting on " + "+".join(pending)) if pending else " - complete"))
    return 0


if __name__ == "__main__":
    sys.exit(main())

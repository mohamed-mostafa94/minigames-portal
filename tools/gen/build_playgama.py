#!/usr/bin/env python3
"""Build a Playgama game's three pages from the block the content desks write.

Playgama games take the same path as GameMonetize: a block in
tools/gen/games/_partial/<slug>.json carries the copy, this writes the block into
tools/gen/games/<slug>.json with the partner clid on its embed, then builds
/game/<slug>/, /ar/game/<slug>/ and /fr/game/<slug>/ from it.

The clid is not optional. Without it the export still runs, but Playgama credits the play to
nobody - the same failure the GameMonetize pages had before gamedomain was added.

  python3 tools/gen/build_playgama.py crown-guard            # block -> pages
  python3 tools/gen/build_playgama.py crown-guard --check    # say what is missing, write nothing
  python3 tools/gen/build_playgama.py --list                 # which Playgama blocks are ready

A block that is not there, or that is missing an asset the page needs, is reported and nothing is
written: this script never invents copy.
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from embed_url import playgama  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
PARTIAL = GEN / "games" / "_partial"
BLOCKS = GEN / "games"
LANGS = ("en", "ar", "fr")
FIELDS = ("lede", "controls", "meta", "article", "faq")


def assets_missing(slug):
    """Files the page build refuses to run without."""
    need = [ROOT / "assets" / "shots" / ("%s-1-v1.webp" % slug),
            ROOT / "assets" / "icons" / "v2" / ("%s-240.webp" % slug),
            ROOT / "assets" / "icons" / "v2" / ("%s-120.webp" % slug)]
    return [str(p.relative_to(ROOT)) for p in need if not p.exists()]


def copy_missing(block):
    out = []
    for lang in LANGS:
        for f in FIELDS:
            v = (block.get(f) or {}).get(lang) if isinstance(block.get(f), dict) else block.get(f)
            if not v:
                out.append("%s.%s" % (f, lang))
    return out


def prepare(slug):
    """Read the partial block, put the clid on its embed, and say what is still missing."""
    p = PARTIAL / ("%s.json" % slug)
    if not p.exists():
        return None, ["no block at %s" % p.relative_to(ROOT)] + assets_missing(slug)
    block = json.loads(p.read_text(encoding="utf-8"))
    embed = block.get("embed") or ""
    if "playgama.com" not in embed:
        return None, ["block's embed is not a Playgama export: %r" % embed]
    problems = copy_missing(block) + assets_missing(slug)
    block["embed"] = playgama(embed)
    block["publisher"] = "Playgama"
    block["source"] = "playgama"
    return block, problems


def main():
    if "--list" in sys.argv:
        for p in sorted(PARTIAL.glob("*.json")):
            b = json.loads(p.read_text(encoding="utf-8"))
            if "playgama.com" in (b.get("embed") or ""):
                print(p.stem, "|", b.get("name") or "", "|", "ready" if not (copy_missing(b) + assets_missing(p.stem)) else "incomplete")
        return 0
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    slug = sys.argv[1]
    check_only = "--check" in sys.argv
    block, problems = prepare(slug)
    if not problems:
        import arabic_msa_gate
        bad = arabic_msa_gate.block_problems(block)
        if bad:
            print("%s: REFUSED - Egyptian colloquial Arabic in the ar title/description: %s" % (slug, ", ".join(bad)))
            print("  Rewrite the Arabic in Modern Standard Arabic; the list is in tools/gen/arabic_msa_gate.py.")
            return 1
    if problems:
        print("%s: not buildable yet" % slug)
        for x in problems:
            print("  -", x)
        return 1
    if check_only:
        print("%s: block complete, embed -> %s" % (slug, block["embed"]))
        return 0
    (BLOCKS / ("%s.json" % slug)).write_text(json.dumps(block, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    import build_from_block
    import player_fit
    for lang in LANGS:
        print("built", build_from_block.build(slug, lang, str(ROOT)))
    player_fit.apply([slug])
    print("%s: three pages built from the block, embed carries the clid" % slug)
    return 0


if __name__ == "__main__":
    sys.exit(main())

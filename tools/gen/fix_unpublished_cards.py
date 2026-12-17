#!/usr/bin/env python3
"""Remove listing cards for games the registry does not call published.

A card is a claim that a game is live. add_listing_cards.py now refuses to add one for a
row that is rejected, removed or held, but a card added before that filter existed stays on
the page until something takes it off. This does that, on every grid the generator writes,
idempotently.

    python3 tools/gen/fix_unpublished_cards.py [--check]
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")

def published():
    reg = json.loads((ROOT / "registry.json").read_text(encoding="utf-8"))
    rows = reg.get("games", reg) if isinstance(reg, dict) else reg
    if isinstance(rows, dict):
        rows = list(rows.values())
    return {r["slug"] for r in rows if isinstance(r, dict) and r.get("status") == "published"}

def main() -> int:
    check = "--check" in sys.argv
    live = published()
    cat = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    games = cat if isinstance(cat, list) else cat["games"]
    cats = sorted({c for g in games for c in (g.get("listed_in") or [])})
    pages = []
    for pre in LANGS:
        pages.append(ROOT / pre / "index.html")
        pages.append(ROOT / pre / "games" / "index.html")
        pages += [ROOT / pre / "category" / c / "index.html" for c in cats]
    removed = 0
    for p in pages:
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        orig = s
        for slug in re.findall(r'href="[^"]*?game/([a-z0-9-]+)/"', s):
            if slug in live:
                continue
            pat = re.compile(r'<a class="b2-c" href="[^"]*?game/%s/">.*?</a>' % re.escape(slug), re.S)
            s2 = pat.sub("", s)
            if s2 != s:
                removed += len(pat.findall(s)) - len(pat.findall(s2))
                s = s2
        if s != orig and not check:
            p.write_text(s, encoding="utf-8")
    print("cards removed: %d%s" % (removed, " (--check, nothing written)" if check else ""))
    return 1 if (check and removed) else 0

if __name__ == "__main__":
    raise SystemExit(main())

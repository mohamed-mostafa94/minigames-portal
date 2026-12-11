"""A card shows the game's icon, never a screenshot.

Eleven games have no -120.v2.webp, so their cards fell back to the first
screenshot. A screenshot in a 120px card reads as a blurry tile, and on a
listing it looks like a different product.

Each of the eleven has an icon, just under another version, so the card takes the
newest one that exists. No card keeps a shot: if a game had no icon at all it
would get no image rather than a screenshot, and the step would name it.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
A = re.compile(r'<a [^>]*href="([^"]*game/[^"]+)"[^>]*>(.{0,400}?)</a>', re.S)
SHOT_IMG = re.compile(r'(<img[^>]*src=")/assets/shots/[^"]*(")')
PAGES = ["games/index.html", "ar/games/index.html", "fr/games/index.html"]


def newest_icon(slug):
    d = ROOT / "assets/icons"
    names = sorted((p.name for p in d.glob("%s-120.*" % slug)), reverse=True)
    return names[0] if names else None


def main():
    fixed = 0
    missing = []
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = old = p.read_text(encoding="utf-8")
        prefix = "../../" if rel.count("/") else "../"
        for href, body in A.findall(s):
            if "/assets/shots/" not in body:
                continue
            slug = href.rstrip("/").split("/")[-1]
            icon = newest_icon(slug)
            if not icon:
                missing.append(slug)
                continue
            body_new = SHOT_IMG.sub(lambda m: m.group(1) + "/assets/icons/" + icon + m.group(2), body, count=1)
            s = s.replace(body, body_new, 1)
            fixed += 1
        if s != old:
            p.write_text(s, encoding="utf-8")
    print("card icons: %d cards moved from a shot to an icon, %d games have no icon at all" % (fixed, len(set(missing))))
    if missing:
        print("  no icon:", sorted(set(missing)))


if __name__ == "__main__":
    main()

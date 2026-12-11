#!/usr/bin/env python3
"""A card shows the icon the listing shows.

Icons are versioned, and the version in /games/ is the one the site treats as current. A
page that kept an older name shows an older picture: the ParkourCraft card on
/ar/computer-games/ pointed at parkourcraft-240.v2.webp, which is a screenshot of the
game's title screen, while /games/ shows v11, the drawn icon. Next to Golf Orbit it read
as a cropped, wrong image.

The reference map comes from games/index.html. Pages are given on the command line so the
blast radius is explicit:

    python3 tools/gen/fix_icon_version_match.py            # computer-games, 3 languages
    python3 tools/gen/fix_icon_version_match.py --all      # every page
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAT = re.compile(r'/assets/icons/([a-z0-9._-]+?)-(\d{3})\.v(\d+)\.(webp|png)')
DEFAULT = ["computer-games/index.html", "ar/computer-games/index.html", "fr/computer-games/index.html"]

# The newest version on disk wins: a new number is a redrawn tile, and the old number is
# the older picture. /games/ is not the reference - it can itself be behind (it still
# carries parkourcraft v2 and flip-trickster v11).
# A failed download saved its error placeholder under a fresh version number, and the
# newest-wins rule then promoted it: five games (box-games-jawahir, box-games-sudoku,
# curve-free-kick, neo-traffic-rider-championship, roll-rush-ice-cream-tycoon) went live
# on a broken-image tile. A file whose md5 is listed here, or that Pillow cannot decode,
# is never chosen.
import hashlib
BROKEN = set()
_bp = ROOT / "tools" / "gen" / "icon-broken.txt"
if _bp.exists():
    for line in _bp.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            BROKEN.add(line)


def is_art(path):
    if hashlib.md5(path.read_bytes()).hexdigest() in BROKEN:
        return False
    try:
        from PIL import Image
        with Image.open(path) as im:
            im.verify()
        return True
    except Exception:
        return False


want = {}
for f in (ROOT / "assets" / "icons").iterdir():
    m = re.match(r'(.+?)-(\d{3})\.v(\d+)\.(webp|png)$', f.name)
    if not m:
        continue
    key, v = (m.group(1), m.group(2)), int(m.group(3))
    if key not in want or v > int(want[key][0]):
        if is_art(f):
            want[key] = (str(v), m.group(4))

pages = [p.relative_to(ROOT).as_posix() for p in ROOT.rglob("index.html")
         if not any(x in p.parts for x in (".git", "tmpcopy", "node_modules", "dist", "tools"))] \
    if "--all" in sys.argv else DEFAULT

changed = refs = 0
for rel in pages:
    p = ROOT / rel
    if not p.exists():
        continue
    s = p.read_text(encoding="utf-8", errors="ignore")

    def sub(m):
        global refs
        key = (m.group(1), m.group(2))
        if key not in want:
            return m.group(0)
        v, ext = want[key]
        if v == m.group(3) and ext == m.group(4):
            return m.group(0)
        refs += 1
        return "/assets/icons/%s-%s.v%s.%s" % (m.group(1), m.group(2), v, ext)

    out = PAT.sub(sub, s)
    if out != s:
        p.write_text(out, encoding="utf-8")
        changed += 1
print("icon version match: %d refs, %d pages" % (refs, changed))

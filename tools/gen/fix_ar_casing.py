"""Publisher casing on two Arabic pages (parent-granted exact strings, 9 Dec).
The Arabic title kept the spaced English name from an earlier pass. Only these two slugs, only these two strings."""
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
FIX = {"parkourcraft": ("Parkour Craft", "ParkourCraft"),
       "world-of-wartanks": ("World of War Tanks", "World of WarTanks")}
n = 0
for slug, (a, b) in FIX.items():
    p = ROOT / "ar" / "game" / slug / "index.html"
    s = p.read_text(encoding="utf-8")
    if a in s:
        p.write_text(s.replace(a, b), encoding="utf-8"); n += 1
print("fix_ar_casing: %d pages changed" % n)

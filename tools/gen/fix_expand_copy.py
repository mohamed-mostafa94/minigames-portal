#!/usr/bin/env python3
"""Replace the untrue 'open it in its own window from the button at the top of the page'
sentence with copy that describes the Expand control as it actually works.

The stage bar has Expand/Collapse only; Expand makes the stage fill the browser
viewport in place (body.expanded .stage{position:fixed;inset:0}). No new window
exists anywhere on the site. So the sentence must say what the button does.

Refuses: any file where the old string is not present exactly once, any file
where the new string already appears, a file count other than 13, and any old
string left anywhere in the tree afterwards.
"""
import sys, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]

PAIRS = {
    "en": (
        "<p>Play it here in the window above, or open it in its own window from the button at the top of the page.</p>",
        "<p>Play it here in the window above, or press Expand on the bar above the game to fill the window with it; press Collapse to go back.</p>",
    ),
    "ar": (
        "<p>العبها هنا في النافذة أعلاه، أو افتحها في نافذة خاصة من الزرّ في أعلى الصفحة.</p>",
        "<p>العبها هنا في النافذة أعلاه، أو اضغط «تكبير» في الشريط فوق اللعبة لتملأ النافذة بها، واضغط «تصغير» للعودة.</p>",
    ),
    "fr": (
        "<p>Jouez-y ici dans la fenêtre ci-dessus, ou ouvrez-le dans sa propre fenêtre depuis le bouton en haut de la page.</p>",
        "<p>Jouez-y ici dans la fenêtre ci-dessus, ou appuyez sur Agrandir dans la barre au-dessus du jeu pour lui donner toute la fenêtre ; Réduire vous ramène à la page.</p>",
    ),
}

FILES = {
    "en": ["slope-racing-3d", "draw-save-puzzle", "monster-go", "rope-bowing-puzzle", "rotative-pipes-puzzle"],
    "ar": ["monster-go", "rope-bowing-puzzle", "rotative-pipes-puzzle"],
    "fr": ["slope-racing-3d", "draw-save-puzzle", "monster-go", "rope-bowing-puzzle", "rotative-pipes-puzzle"],
}

def path_for(lang, slug):
    return ROOT / (lang if lang != "en" else "") / "game" / slug / "index.html"

changed = []
errors = []
for lang, slugs in FILES.items():
    old, new = PAIRS[lang]
    for slug in slugs:
        p = path_for(lang, slug)
        if not p.exists():
            errors.append(f"missing file {p}")
            continue
        s = p.read_text(encoding="utf-8")
        n_old = s.count(old)
        if n_old != 1:
            errors.append(f"{p}: old string appears {n_old} times, need exactly 1")
            continue
        if s.count(new):
            errors.append(f"{p}: new string already present")
            continue
        p.write_text(s.replace(old, new), encoding="utf-8")
        changed.append(f"{lang}:{slug}")

if len(changed) != 13:
    errors.append(f"changed {len(changed)} files, need 13: {changed}")

# no old string may survive anywhere
leftovers = []
for p in ROOT.rglob("*.html"):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8", errors="ignore")
    for lang, (old, _) in PAIRS.items():
        if old in s:
            leftovers.append(f"{lang} old string still in {p}")
if leftovers:
    errors.extend(leftovers)

if errors:
    print("REFUSED")
    for e in errors:
        print("  -", e)
    sys.exit(1)

print(f"changed {len(changed)} page-languages")
for c in changed:
    print("  ", c)

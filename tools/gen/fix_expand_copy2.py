#!/usr/bin/env python3
"""Second pass: the same untrue 'open it in its own window from the button at the top
of the page' claim, in the ten page-languages whose sentence was worded differently.

Replacement keeps each writer's sentence shape and says what the Expand control does:
the stage fills the browser viewport in place (body.expanded .stage{position:fixed;inset:0}).
"""
import sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]

PAIRS = [
    ("game/slope-racing-3d/index.html",
     "<p>Play it here in the browser, or open it in its own window from the button at the top of the page. Nothing to install, and no account to make.</p>",
     "<p>Play it here in the browser, or press Expand on the bar above the game to fill the window with it. Nothing to install, and no account to make.</p>"),
    ("game/draw-save-puzzle/index.html",
     "<p>Play it here in the browser, or open it in its own window from the button at the top of the page. Nothing to install, no account needed.</p>",
     "<p>Play it here in the browser, or press Expand on the bar above the game to fill the window with it. Nothing to install, no account needed.</p>"),
    ("game/rope-bowing-puzzle/index.html",
     "<p>If the play area feels cramped in an embedded window, open the game in its own window from the button at the top of this page. The game scales with the window it is given, so a full browser tab gives you the largest rope.</p>",
     "<p>If the play area feels cramped in an embedded window, press Expand on the bar above the game to fill the browser window with it. The game scales with the window it is given, so the expanded view gives you the largest rope.</p>"),
    ("game/rotative-pipes-puzzle/index.html",
     "<p>Either way the game scales with the frame it is given, so if the board feels cramped in the embedded window, open the game in its own window from the button at the top of this page and give it more room.</p>",
     "<p>Either way the game scales with the frame it is given, so if the board feels cramped in the embedded window, press Expand on the bar above the game and give it more room.</p>"),
    ("ar/game/rope-bowing-puzzle/index.html",
     "<p>وإن ضاقت منطقة اللعب داخل نافذة مدمجة، فافتح اللعبة في نافذة خاصة. اللعبة تتقاسّم مع النافذة المعطاة لها، فتبويب متصفّح كامل يعطيك أطول حبل.</p>",
     "<p>وإن ضاقت منطقة اللعب داخل نافذة مدمجة، فاضغط «تكبير» في الشريط فوق اللعبة لتملأ نافذة المتصفّح بها. اللعبة تتقاسّم مع النافذة المعطاة لها، فالعرض المكبّر يعطيك أطول حبل.</p>"),
    ("ar/game/rotative-pipes-puzzle/index.html",
     "<p>وفي الحالين تتقاس اللعبة مع الإطار المعطى لها، فإن ضاق اللوح في النافذة المضمّنة فافتح اللعبة في نافذة خاصة من الزرّ أعلى الشاشة وأعطها مساحة أكبر.</p>",
     "<p>وفي الحالين تتقاس اللعبة مع الإطار المعطى لها، فإن ضاق اللوح في النافذة المضمّنة فاضغط «تكبير» في الشريط فوق اللعبة وأعطها مساحة أكبر.</p>"),
    ("fr/game/slope-racing-3d/index.html",
     "<p>Jouez-y ici dans le navigateur, ou ouvrez-le dans sa propre fenêtre depuis le bouton en haut de la page. Rien à installer, aucun compte à créer.</p>",
     "<p>Jouez-y ici dans le navigateur, ou appuyez sur Agrandir dans la barre au-dessus du jeu pour lui donner toute la fenêtre. Rien à installer, aucun compte à créer.</p>"),
    ("fr/game/draw-save-puzzle/index.html",
     "<p>Jouez-y ici dans le navigateur, ou ouvrez-le dans sa propre fenêtre depuis le bouton en haut de la page. Rien à installer, aucun compte.</p>",
     "<p>Jouez-y ici dans le navigateur, ou appuyez sur Agrandir dans la barre au-dessus du jeu pour lui donner toute la fenêtre. Rien à installer, aucun compte.</p>"),
    ("fr/game/rope-bowing-puzzle/index.html",
     "<p>Si la zone de jeu paraît à l'étroit dans une fenêtre intégrée, ouvrez le jeu dans sa propre fenêtre avec le bouton en haut de l'écran. Le jeu s'adapte à la fenêtre qu'on lui donne : un onglet de navigateur plein écran offre la plus grande corde.</p>",
     "<p>Si la zone de jeu paraît à l'étroit dans une fenêtre intégrée, appuyez sur Agrandir dans la barre au-dessus du jeu pour lui donner toute la fenêtre. Le jeu s'adapte à la fenêtre qu'on lui donne : la vue agrandie offre la plus grande corde.</p>"),
    ("fr/game/rotative-pipes-puzzle/index.html",
     "<p>Dans les deux cas, le jeu s'adapte au cadre qu'on lui donne : si le plateau vous paraît à l'étroit dans la fenêtre intégrée, ouvrez le jeu dans sa propre fenêtre depuis le bouton en haut de l'écran et donnez-lui plus de place.</p>",
     "<p>Dans les deux cas, le jeu s'adapte au cadre qu'on lui donne : si le plateau vous paraît à l'étroit dans la fenêtre intégrée, appuyez sur Agrandir dans la barre au-dessus du jeu et donnez-lui plus de place.</p>"),
]

errors, changed = [], []
for rel, old, new in PAIRS:
    p = ROOT / rel
    if not p.exists():
        errors.append(f"missing {rel}")
        continue
    s = p.read_text(encoding="utf-8")
    if s.count(old) != 1:
        errors.append(f"{rel}: old appears {s.count(old)} times")
        continue
    if s.count(new):
        errors.append(f"{rel}: new already present")
        continue
    p.write_text(s.replace(old, new), encoding="utf-8")
    changed.append(rel)

if len(changed) != 10:
    errors.append(f"changed {len(changed)}, need 10")

if errors:
    print("REFUSED")
    for e in errors:
        print("  -", e)
    sys.exit(1)
print(f"changed {len(changed)}")
for c in changed:
    print("  ", c)

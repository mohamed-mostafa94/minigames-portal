#!/usr/bin/env python3
"""Third pass on the same claim: rope-bowing-puzzle and rotative-pipes-puzzle carry a
second, shorter 'open it in its own window from the button at the top of the page'
sentence further down the body. rotative also says 'the evidence' / 'la preuve' /
'الدليل' in the reviewer's voice, which the body may not do.

Whole-paragraph replacements so the reviewer-voice word and the untrue sentence go
together. Refuses on a count other than one per file.
"""
import sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]

PAIRS = [
    ("game/rope-bowing-puzzle/index.html",
     "<p>Play it in the window above, or open it in its own window from the button at the top of the page.</p>",
     "<p>Play it in the window above, or press Expand on the bar above the game to fill the window with it.</p>"),

    ("game/rotative-pipes-puzzle/index.html",
     "<p>It is not a game for someone who wants speed, story or a score to beat. One level in, the evidence is a clean little machine: yellow pipes on a dark board, one tap to a turn, and a sentence underneath telling you exactly what finished looks like. Play it in the window above, or open it in its own window from the button at the top of the page.</p>",
     "<p>It is not a game for someone who wants speed, story or a score to beat. One level in, what you see is a clean little machine: yellow pipes on a dark board, one tap to a turn, and a sentence underneath telling you exactly what finished looks like. Play it in the window above, or press Expand on the bar above the game to fill the window with it.</p>"),

    ("ar/game/rope-bowing-puzzle/index.html",
     "<p>العبها في النافذة أعلاه، أو افتحها في نافذة خاصة من الزرّ في أعلى الصفحة.</p>",
     "<p>العبها في النافذة أعلاه، أو اضغط «تكبير» في الشريط فوق اللعبة لتملأ النافذة بها.</p>"),

    ("ar/game/rotative-pipes-puzzle/index.html",
     "<p>وليست لعبة لمن يريد سرعة أو حكاية أو نتيجة يُغلبها. بعد مرحلة واحدة، الدليل آلة صغيرة نظيفة: أنابيب صفراء على لوح داكن، ولمسة واحدة لكل دورة، وجملة تحته تخبرك بالضبط كيف يبدو الانتهاء. العبها في النافذة أعلى الصفحة، أو افتحها في نافذة خاصة من الزرّ أعلى الصفحة.</p>",
     "<p>وليست لعبة لمن يريد سرعة أو حكاية أو نتيجة يُغلبها. بعد مرحلة واحدة، ما تراه آلة صغيرة نظيفة: أنابيب صفراء على لوح داكن، ولمسة واحدة لكل دورة، وجملة تحته تخبرك بالضبط كيف يبدو الانتهاء. العبها في النافذة أعلاه، أو اضغط «تكبير» في الشريط فوق اللعبة لتملأ النافذة بها.</p>"),

    ("fr/game/rope-bowing-puzzle/index.html",
     "<p>Jouez-y dans la fenêtre ci-dessus, ou ouvrez-le dans sa propre fenêtre avec le bouton en haut de la page.</p>",
     "<p>Jouez-y dans la fenêtre ci-dessus, ou appuyez sur Agrandir dans la barre au-dessus du jeu pour lui donner toute la fenêtre.</p>"),

    ("fr/game/rotative-pipes-puzzle/index.html",
     "<p>Ce n'est pas un jeu pour qui cherche de la vitesse, une histoire ou un score à battre. Après un niveau, la preuve est une petite machine propre : des tuyaux jaunes sur un plateau sombre, un toucher pour un quart de tour, et une phrase en dessous qui dit exactement à quoi ressemble la fin. Jouez-y dans la fenêtre ci-dessus, ou ouvrez-le dans sa propre fenêtre depuis le bouton en haut de la page.</p>",
     "<p>Ce n'est pas un jeu pour qui cherche de la vitesse, une histoire ou un score à battre. Après un niveau, ce qu'on voit est une petite machine propre : des tuyaux jaunes sur un plateau sombre, un toucher pour un quart de tour, et une phrase en dessous qui dit exactement à quoi ressemble la fin. Jouez-y dans la fenêtre ci-dessus, ou appuyez sur Agrandir dans la barre au-dessus du jeu pour lui donner toute la fenêtre.</p>"),
]

errors, changed = [], []
for rel, old, new in PAIRS:
    p = ROOT / rel
    if not p.exists():
        errors.append(f"missing {rel}"); continue
    s = p.read_text(encoding="utf-8")
    if s.count(old) != 1:
        errors.append(f"{rel}: old appears {s.count(old)} times"); continue
    if s.count(new):
        errors.append(f"{rel}: new already present"); continue
    p.write_text(s.replace(old, new), encoding="utf-8")
    changed.append(rel)

if len(changed) != 6:
    errors.append(f"changed {len(changed)}, need 6")
if errors:
    print("REFUSED"); [print("  -", e) for e in errors]; sys.exit(1)
print(f"changed {len(changed)}"); [print("  ", c) for c in changed]

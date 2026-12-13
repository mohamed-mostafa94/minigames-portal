#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build /fr/jeux-en-ligne-pc/ — the French page for "jeux en ligne pc".

The shell is /fr/games/ (header, chips, footer, the lazy-icon script); the title, description,
h1, intro, the prose sections and the 10-game grid are this page's own. The games are the ones
the site files as needing a keyboard or a mouse, which is what "jeux en ligne PC" means here.
Single language: no hreflang alternates.

    python3 tools/gen/build_pc_fr.py
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import b2

SLUG = "jeux-en-ligne-pc"
URL = "https://boxgames.online/fr/%s/" % SLUG
TITLE = "Jeux en ligne PC : jouer dans le navigateur, sans installer"
DESC = ("Des jeux en ligne pour PC qui se lancent dans le navigateur : puzzles, réflexion, "
        "adresse et jeux à deux. Aucun téléchargement, aucun compte.")
H1 = "Jeux en ligne PC — jouer directement dans le navigateur"
SUB = ("Cette page rassemble des jeux qui se lancent dans le navigateur d'un PC, sans rien "
       "installer. Dix jeux choisis sur le site, tous gratuits et sans compte.")

GAMES = ["8bit-classic-pingpong", "battle-shot-elite", "punch-master", "fps-sniper-shooting",
         "strike-galaxy-attack", "strykon", "commando-force-2", "pong-with-powers",
         "sudoku", "number-sum"]

PROSE = """
<h2 class="sec">Pourquoi jouer dans le navigateur plutôt qu'installer un jeu</h2>
<p class="b2-catprose">Un jeu installé prend de la place, demande des mises à jour, réclame des autorisations et reste souvent lié à une machine. Un jeu qui tourne dans le navigateur n'a aucun de ces coûts : les fichiers restent sur le serveur, le navigateur ne charge que ce dont il a besoin, et fermer l'onglet suffit à tout arrêter. Rien ne reste sur le disque.</p>

<h2 class="sec">Quels jeux en ligne fonctionnent sur un PC</h2>
<p class="b2-catprose">Sur un ordinateur, la souris et le clavier changent tout : viser, glisser une pièce, tenir une touche pour accélérer. Les jeux de cette page sont ceux qui demandent justement une souris ou un clavier plutôt qu'un écran tactile — du tir, du casse-brique, du puzzle de chiffres et du duel à deux. Chacun s'ouvre en grand dans la page où vous êtes.</p>

<h2 class="sec">Jeux à deux sur le même PC</h2>
<p class="b2-catprose">Un clavier suffit pour jouer à deux sur la même machine : un joueur d'un côté du clavier, l'autre de l'autre. C'est le cas de plusieurs jeux de cette sélection, dont le duel de raquettes. Personne n'a besoin de créer un compte ni d'envoyer une invitation : les deux joueurs sont devant le même écran.</p>

<h2 class="sec">Configuration minimale</h2>
<p class="b2-catprose">Un navigateur récent, et c'est tout. Aucun plugin, aucune extension, aucun pilote à installer. Une connexion internet est nécessaire puisque le jeu se charge depuis le site. Sur une machine ancienne, c'est le navigateur qui fait le travail, pas la carte graphique.</p>

<h2 class="sec">Questions fréquentes</h2>
<div class="faq"><details><summary>Faut-il installer quelque chose ?</summary><p>Non. Les jeux s'ouvrent dans l'onglet du navigateur, sans téléchargement ni installation.</p></details>
<details><summary>Les jeux sont-ils gratuits ?</summary><p>Oui, tous, et sans compte. Aucun paiement n'est demandé pour jouer.</p></details>
<details><summary>Faut-il une connexion internet ?</summary><p>Oui, le jeu se charge depuis le site à chaque ouverture de la page.</p></details>
<details><summary>Peut-on jouer sur un ordinateur portable ancien ?</summary><p>Oui, tant que le navigateur est à jour. Le jeu ne demande ni carte graphique dédiée ni pilote.</p></details>
</div>
"""


def main():
    src = (b2.ROOT / "fr/games/index.html").read_text(encoding="utf-8")
    s = src

    s = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % TITLE, s, count=1, flags=re.S)
    for pat, val in ((r'(<meta name="description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:description" content=")[^"]*(")', DESC),
                     (r'(<meta name="twitter:description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:title" content=")[^"]*(")', TITLE),
                     (r'(<meta name="twitter:title" content=")[^"]*(")', TITLE),
                     (r'(<meta property="og:url" content=")[^"]*(")', URL),
                     (r'(<link rel="canonical" href=")[^"]*(")', URL)):
        s, n = re.subn(pat, lambda m, v=val: m.group(1) + v + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit("slot %s matched %d" % (pat, n))

    s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*', "", s)

    s, n = re.subn(r'(<h1 class="b2-ph1 b2-ph1v">)[^<]*(</h1>)', lambda m: m.group(1) + H1 + m.group(2), s, count=1)
    if n != 1:
        raise SystemExit("h1 slot")
    s = s.replace('<a class="b2-ch on" href="/fr/games/">', '<a class="b2-ch" href="/fr/games/">', 1)

    missing = [x for x in GAMES if not (b2.ROOT / "fr/game" / x / "index.html").exists()]
    if missing:
        raise SystemExit("no french page for: %s" % missing)
    games = [b2.BY[x] for x in GAMES]
    cards = "".join(b2.card(g, "fr", eager=(i < 6)) for i, g in enumerate(games))

    body = ('<div class="b2-lead"><p><b>%d</b> jeux choisis, rien à installer</p>'
            '<a href="/fr/games/">Tous les jeux</a></div>'
            '<p class="b2-sub">%s</p>' % (len(games), SUB))
    body += '<h2 class="sec">Jeux en ligne PC — commencez par un</h2>'
    body += '<div class="b2-g" id="b2g">%s</div>' % cards
    # two lines above the grid, the reading copy under the games (owner's rule, 14 Dec)
    body += '<section class="b2-art"><div class="article">%s</div></section>' % PROSE

    start = s.index('<div class="b2-lead">')
    end = s.index('<div class="homefoot">')
    s = s[:start] + body + s[end:]

    out = b2.ROOT / "fr" / SLUG / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")
    words = len(re.sub(r"<[^>]+>", " ", re.sub(r"<figcaption>.*?</figcaption>", "", body, flags=re.S)).split())
    print("wrote %s (%d words, %d cards)" % (out.relative_to(b2.ROOT), words, len(games)))


if __name__ == "__main__":
    main()

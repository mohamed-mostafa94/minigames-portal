#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build /fr/games-without-download/ — the French page for the site's biggest search term.

French copy supplied by the production desk (20 Dec 2026). The page is built the way the other two
languages are built on this branch: a source page under data/v3/legacy/fr/, which generator/v3 turns
into the real page with the site's own header, footer and language switch.

The source is the English source page with its words replaced, so the twelve cards, the grid markup and
the lazy-icon script stay exactly as they are; only the language, the head slots, the h1, the standfirst
and the article are French. Links are pointed at /fr/.

    python3 tools/gen/build_nodl_fr.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
EN = ROOT / 'data/v3/legacy/games-without-download/index.html'
OUT = ROOT / 'data/v3/legacy/fr/games-without-download/index.html'

TITLE = "Jeux sans téléchargement — jouez directement dans votre navigateur"
DESC = ("Jeux sans téléchargement : douze jeux choisis qui se lancent dans le navigateur, "
        "sans rien installer et sans compte.")
URL = "https://boxgames.online/fr/games-without-download/"
H1 = "Jeux sans téléchargement — jouez directement dans votre navigateur"
LEAD = "12 jeux choisis, rien à installer"
SUB = ("« Sans téléchargement » n'est pas un slogan, c'est une description technique. Les fichiers du jeu "
       "restent sur le serveur, et le navigateur ne prend que ce dont il a besoin pendant la partie. "
       "Aucun fichier n'arrive sur votre appareil, il n'y a rien à installer.")

ARTICLE = """<h2 class="sec">Ce que « sans téléchargement » veut dire</h2>
<p class="b2-catprose">« Sans téléchargement » n'est pas un slogan, c'est une description technique. Les fichiers du jeu restent sur le serveur, et le navigateur ne prend que ce dont il a besoin pendant la partie. Aucun fichier n'arrive sur votre appareil, il n'y a rien à installer, et aucune permission n'est demandée pour lire vos photos ou vos fichiers. Vous fermez la page, le jeu se ferme avec elle.</p>
<h2 class="sec">Comment jouer sans rien télécharger</h2>
<p class="b2-catprose">Trois étapes, aucune attente : ouvrez la page, choisissez un jeu dans la liste, touchez-le. Le jeu s'ouvre dans la même page, en pleine taille. Pas d'écran de chargement interminable, pas de bouton d'installation, pas de compte à créer. Les mêmes étapes, mot pour mot, sur un ordinateur portable et sur un téléphone.</p>
<h2 class="sec">Les jeux sans téléchargement sur mobile</h2>
<p class="b2-catprose">Sur un téléphone, le jeu s'ouvre dans un onglet du navigateur et place les commandes sur des boutons à l'écran ou sur le glissement du doigt. Les jeux de cette liste s'apprennent tout seuls au premier tour, et les tours sont assez courts pour un petit écran et pour les quelques minutes entre deux choses à faire. Sur un téléphone plus ancien, c'est le navigateur qui travaille, pas l'appareil.</p>
<h2 class="sec">Les jeux sans téléchargement sur ordinateur</h2>
<p class="b2-catprose">Sur un ordinateur, vous jouez à la souris ou au clavier, et la différence se sent dans les jeux qui demandent de la précision : viser, trier, et les casse-têtes qui reposent sur le glisser-déposer. La liste contient aussi un jeu à deux sur un seul appareil, pour deux personnes sur le même portable, sans compte et sans invitation à envoyer.</p>
<h2 class="sec">Un jeu sans téléchargement contre un jeu à installer</h2>
<p class="b2-catprose">Un jeu installé prend de la place, attend des mises à jour, demande des permissions, et parfois ne tourne pas sur un autre appareil parce que votre compte est lié à une machine ou à un système. Un jeu dans le navigateur n'a rien de tout cela : pas de place prise, pas de mise à jour à lancer soi-même, et il tourne sur n'importe quel appareil avec un navigateur à jour — un portable de travail, un téléphone emprunté, une machine dans une salle partagée.</p>
<h2 class="sec">Les douze jeux de cette page</h2>
<p class="b2-catprose">Douze jeux, tous sans téléchargement. Cinq sont des casse-têtes tranquilles : Sudoku (remplir chaque ligne, chaque colonne et chaque carré avec les chiffres de 1 à 9, sans répétition), Water Sort Puzzle (des tubes d'eau colorée à trier jusqu'à ce que chacun ne porte qu'une seule couleur), Good Flower Master (trois pots et des fleurs à déplacer jusqu'à ranger l'étagère), Nest Quest (un oiseau qui a perdu son nid, à ramener en poussant des blocs) et Screw Puzzle Master (une structure tenue par des boulons et des vis, à démonter une par une).</p>
<p class="b2-catprose">Deux sont des nombres et des fusions : Number Sums (des lignes et des colonnes qui doivent atteindre leur somme en même temps) et Drop The Number (une colonne étroite où tombent des cubes numérotés qui fusionnent). Trois sont du mouvement : Monster Go (réunir les créatures de même couleur sur une grille), Pudding Monsters (des blocs de pudding qui glissent et fusionnent) et Rolling Donut (un beignet bondissant qui franchit des obstacles en forme de dents).</p>
<p class="b2-catprose">Deux sont du tir et du combat : Punch Master! (un combat à la première personne, où l'on choisit un pays et entre dans une arène de rue) et 8Bit Classic PingPong (la raquette d'autrefois en 8 bits, à deux sur la même machine). La liste contient donc au moins deux jeux qui se jouent à deux devant le même ordinateur.</p>
<p class="b2-catprose">Les douze viennent de GamePix, gratuits et sans compte, et la plupart sont en portrait, ce qui va à un téléphone tenu d'une main. Pour commencer, prenez 8Bit Classic PingPong : sa règle est connue avant même d'ouvrir le jeu.</p>
<h2 class="sec">Questions fréquentes</h2>
<div class="faq"><details><summary>Faut-il internet pour jouer ?</summary><p>Oui. Le jeu s'ouvre depuis le site, il faut donc une connexion pendant la partie.</p></details>
<details><summary>Le jeu prend-il de la place sur mon appareil ?</summary><p>Non. Aucun fichier n'est téléchargé, il n'y a rien à installer, et rien ne reste après la fermeture de la page.</p></details>
<details><summary>Est-ce que ça marche sur un iPhone ?</summary><p>Oui, dans le navigateur de l'iPhone comme sur Android. Il n'y a pas d'application à prendre sur un store.</p></details>
<details><summary>Y a-t-il un compte ou un paiement ?</summary><p>Non. Il n'y a ni inscription ni paiement dans aucun jeu du site.</p></details>
</div>"""

CHIPS = {'Tous les jeux': 'Tous les jeux', 'Jeux de société': 'Jeux de société'}


def main():
    s = EN.read_text(encoding='utf-8')

    s = s.replace('<html lang="en" dir="ltr">', '<html lang="fr" dir="ltr">', 1)

    s = re.sub(r'<title>.*?</title>', lambda m: '<title>%s</title>' % TITLE, s, count=1, flags=re.S)
    for pat, val in ((r'(<meta name="description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:description" content=")[^"]*(")', DESC),
                     (r'(<meta name="twitter:description" content=")[^"]*(")', DESC),
                     (r'(<meta property="og:title" content=")[^"]*(")', TITLE),
                     (r'(<meta name="twitter:title" content=")[^"]*(")', TITLE),
                     (r'(<meta property="og:url" content=")[^"]*(")', URL),
                     (r'(<link rel="canonical" href=")[^"]*(")', URL)):
        s, n = re.subn(pat, lambda m, v=val: m.group(1) + v + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit('slot %s matched %d' % (pat, n))

    alts = ('<link rel="alternate" hreflang="en" href="https://boxgames.online/games-without-download/">'
            '<link rel="alternate" hreflang="ar" href="https://boxgames.online/ar/games-without-download/">'
            '<link rel="alternate" hreflang="fr" href="%s">'
            '<link rel="alternate" hreflang="x-default" href="https://boxgames.online/games-without-download/">' % URL)
    s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*', '', s)
    s = s.replace('</head>', alts + '</head>', 1)

    s, n = re.subn(r'(<h1[^>]*>).*?(</h1>)', lambda m: m.group(1) + H1 + m.group(2), s, count=1, flags=re.S)
    if n != 1:
        raise SystemExit('h1 slot')

    s, n = re.subn(r'(<div class="b2-lead"><p>).*?(</p>)', lambda m: m.group(1) + '<b>12</b> ' + LEAD.split(' ', 1)[1] + m.group(2), s, count=1, flags=re.S)
    if n != 1:
        raise SystemExit('lead slot')
    s, n = re.subn(r'(<p class="b2-sub">).*?(</p>)', lambda m: m.group(1) + SUB + m.group(2), s, count=1, flags=re.S)
    if n != 1:
        raise SystemExit('sub slot')

    # the article: keep the wrapper, replace the words
    i = s.index('<section class="b2-body"><div class="article">')
    j = s.index('</div></section>', i)
    s = s[:i] + '<section class="b2-body"><div class="article">' + ARTICLE + s[j:]

    # the cards and every other link inside this page point at the French tree
    s = re.sub(r'href="/(game|games|category|computer-games|games-like|tag|from-box-games)/', r'href="/fr/\1/', s)
    s = s.replace('href="/"', 'href="/fr/"')

    out = OUT
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding='utf-8')
    words = len(re.sub(r'<[^>]+>', ' ', ARTICLE).split())
    print('wrote %s (%d words of French copy, %d cards)' % (out.relative_to(ROOT), words, s.count('class="b2-c"')))


if __name__ == '__main__':
    main()

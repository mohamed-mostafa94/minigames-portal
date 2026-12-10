"""The re-rendered covers, at the names the cards actually read.

The artist ships 480 square art; the cards read <slug>-240.vN.webp and <slug>-120.vN.webp, and
the version suffix has drifted per slug (v3 to v7 on the same site). So this renders both sizes
from assets/covers/<slug>-480.webp and bumps every reference to a fresh version, which is also
what keeps a browser from painting the old framed art out of its cache.

Idempotent: the source art is in the repo, and the version below only moves forward.
"""
import pathlib
import re
from PIL import Image

VER = "v8"
SRC = pathlib.Path("assets/covers")
ICONS = pathlib.Path("assets/icons")
SLUGS = ['10x10-block-puzzle-classic', '1941-frozen-front', '2-player-red-blue-pirates', '2048', '2048-x2-merge-blocks', '8bit-classic-pingpong', 'archer-2023', 'arrow-escape-maze-puzzle', 'ball-sort-puzzle-game', 'basket-champs', 'basketball-stars', 'battle-shot-elite', 'beach-bowling-3d', 'big-donuts-mania', 'blocks', 'bomber-friends', 'boost-balloon', 'bouncing-egg', 'bouncy-dunk', 'boxing-hero-punch-champions', 'boxing-stars', 'break-ice', 'breakit', 'bricks-breaker-deluxe', 'brutal-zombies', 'buba-jumpe', 'bubble-shooter-pop', 'bus-parking-out', 'castel-war-3d', 'cat-clicker', 'cerkio', 'chasinghunters', 'checkers-legend', 'colony-flow', 'color-blast', 'color-blocks', 'colored-water-and-pin', 'combat-landing', 'commando-force-2', 'connect-3', 'counter-stickman', 'cubica', 'cut-the-rope', 'cut-the-rope-experiments', 'cut-the-rope-magic', 'daruma-matching', 'dd-blocky', 'defend-the-castle', 'dispatch-panic', 'dodge-the-bull', 'dots-and-boxes-deluxe', 'drag-racing-club', 'draw-save-puzzle', 'draw-the-path-puzzle', 'drop-planets', 'drop-the-number-merge-game', 'drunken-duel', 'duckling-rush-io', 'epic-duck', 'erase-the-extra-part', 'everything-forge', 'evil-invader', 'explainable-minesweeper', 'faily-skater', 'falling-fruits', 'fidget-spinner-mania', 'fire-and-water-stickman', 'fit-cats', 'flip-match', 'flip-trickster-parkour-simulator', 'foot-chinko', 'football-heads', 'football-masters', 'football-panda', 'fps-sniper-shooting', 'fractal-combat-x', 'frontline-assault', 'fruit-merge-reloaded', 'fruitmaster', 'galactic-pixel-storm', 'gelatino', 'gemcrafter', 'geom-etrys', 'get-10', 'go-chicken-go', 'gold-miner', 'golf-orbit', 'good-flower-master', 'gravity-merge', 'green-slaughter', 'guilty-sniper', 'happy-color-sort-puzzle', 'helix-blitz', 'house-design-match-3', 'hungry-sheep', 'ice-ball-run', 'icy-purple-head', 'idle-gold-miner', 'in-space', 'injection-invasion', 'jelly-mash', 'jelly-mix-up', 'jewel-aquarium', 'jewel-blocks', 'jewel-legend', 'just-bubbles', 'just-golf', 'kaiten-sushi', 'knockback-knights', 'kobadoo-flags', 'kobadoo-shapes', 'laser-maze', 'lipuzz-water-sort-puzzle', 'mad-racing-hill-climb', 'mahjong-master-2', 'match-4', 'merge-3d-match-3-balloons', 'merge-dragons', 'merge-for-renovation', 'microplastics-feeding', 'minesweeper', 'mini-springs', 'monster-go', 'morphit', 'moto-maniac-2', 'moto-x3m-spooky-land', 'my-parking-lot', 'nest-quest', 'number-sum', 'nut-sort-color-puzzle-game', 'nuts-bolts-wood-screw-puzzle', 'ocean-crash', 'othello-reversi', 'pack-the-van', 'paco-paco', 'parkourcraft', 'parmesan-partisan', 'penalty-shooters', 'penguin-splash', 'petdoku', 'planet-escape', 'poly-art', 'pong-with-powers', 'portal', 'pour-coffee', 'princess-rescue-fruit-connect', 'prism-match-3d', 'protect-my-dog', 'pudding-monsters', 'pull-the-thread-puzzle', 'punch-boxing-for-dummy', 'punch-master', 'puzzle-drive', 'puzzlebot', 'ran-and-jump-jambo-runner', 'roll-this-ball', 'rolling-donut', 'rope-bowing-puzzle', 'rotative-pipes-puzzle', 'run-gun-robots', 'saguaro', 'sand-truck', 'sands-of-anubis', 'save-the-planet', 'scampurr', 'screw-drop-match', 'seat-the-guests', 'size-up', 'slope-racing-3d', 'snake', 'snow-mo-cannon-shooting-game', 'solitaire-master', 'space-tower-defense', 'speed-pool-king', 'spin-unlock', 'spooky-merge', 'squad-tower', 'stickman-archero-fight', 'stickman-assault-prison-strike', 'stickman-simulator-final-battle', 'stickman-street-fighting', 'street-ball-jam', 'strike-galaxy-attack', 'strykon', 'subway-sprint-3d', 'sudoku', 'super-candy-jewels', 'super-chains', 'super-watermelon', 'supercars-zombie-driving', 'sweet-candy-mania', 'swipy-basketball', 'tank-duel', 'tennis-1vs1', 'tennis-open-2020', 'tentrix', 'the-lost-city-puzzle-match-3', 'thief-puzzle', 'tic-tac-toe-mania', 'tiny-boxes', 'tiny-tomb', 'toss-ammo', 'tower-crush', 'triangle-way', 'turbo-dismounting', 'underwater', 'vegan-quest', 'vinyl-sort', 'war-of-tanks-3d', 'war-the-knights', 'water-sort-puzzle', 'watermelon-merging', 'wild-west-gun-game', 'world-cup-flag-match', 'world-of-wartanks', 'worms-zone', 'ww1-battle-simulator', 'ww2-call-of-sniper', 'yarn-untangled', 'yenemy-io', 'zombie-fortress-defense-empire']

PAT = re.compile(r'(assets/icons/([a-z0-9-]+?)-(?:240|120))\.v\d+\.webp')


def render():
    made = 0
    for slug in SLUGS:
        src = SRC / ("%s.webp" % slug)
        if not src.exists():
            continue
        im = Image.open(src).convert("RGB")
        for size in (240, 120):
            out = ICONS / ("%s-%d.%s.webp" % (slug, size, VER))
            if not out.exists():
                im.resize((size, size), Image.LANCZOS).save(out, "WEBP", quality=84, method=6)
                made += 1
    return made


def main():
    made = render()
    touched = 0
    for p in sorted(pathlib.Path(".").rglob("index.html")):
        if p.parts[0] in ("dist", "proto", "play-ext"):
            continue
        s = p.read_text(encoding="utf-8")
        if "assets/icons/" not in s:
            continue
        new = PAT.sub(lambda m: "%s.%s.webp" % (m.group(1), VER) if m.group(2) in SLUGS else m.group(0), s)
        if new != s:
            p.write_text(new, encoding="utf-8")
            touched += 1
    print("covers rendered:", made, "pages repointed:", touched)


if __name__ == "__main__":
    main()

import pathlib

ROOT = pathlib.Path.home() / 'mp'
cands = ['house-design-match-3', 'arrow-escape-maze-puzzle', 'merge-3d-match-3-balloons',
         'basket-champs', 'gemcrafter', 'screw-drop-match', 'cubica', 'spooky-merge',
         'jewel-aquarium', 'sweet-candy-mania']
for c in cands:
    top = list((ROOT / 'assets').glob('card-%s*.webp' % c))
    c4 = list((ROOT / 'assets/cards').glob('%s-*.webp' % c))
    print(c, '| top:', [p.name for p in top], '| cards:', [p.name for p in c4])

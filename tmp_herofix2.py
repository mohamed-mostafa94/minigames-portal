import pathlib

ROOT = pathlib.Path.home() / 'mp'
for rel in ['index.html', 'fr/index.html', 'ar/index.html']:
    p = ROOT / rel
    s = p.read_text(encoding='utf-8')
    n0 = s
    s = s.replace('assets/shots/hero-slope.webp', 'assets/card-basket-champs-v1.webp')
    s = s.replace('assets/card-slope.webp', 'assets/card-basket-champs-v1.webp')
    s = s.replace('assets/cards/slope-400.webp', 'assets/cards/basket-champs-400.webp')
    s = s.replace('<a class="pill" href="game/slope/" id="rnd">', '<a class="pill" href="game/basket-champs/" id="rnd">')
    p.write_text(s, encoding='utf-8')
    bad = [x for x in ['card-slope', 'cards/slope-400', 'hero-slope', 'game/slope/"'] if x in s]
    print(rel, 'stale refs left:', bad)

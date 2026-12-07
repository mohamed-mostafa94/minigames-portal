import pathlib, re

ROOT = pathlib.Path.home() / 'mp'
Y8 = ['box-tower', 'connect-4', 'four-colors', 'master-chess',
      'mini-golf', 'moto-x3m', 'slope', 'spider-solitaire']

TEXT = {
    'index.html': ('Basket Champs',
                   'Pick a basketball team and take it into a World Championship: a landscape arcade court that runs straight in the browser.'),
    'fr/index.html': ('Basket Champs',
                      "Choisissez votre équipe de basket et emmenez-la en Championnat du monde : un terrain d'arcade horizontal, directement dans le navigateur."),
    'ar/index.html': ('Basket Champs',
                      'اختر فريقك في كرة السلة وخذْه إلى بطولة العالم: ملعب أركيد أفقي يعمل مباشرة في المتصفّح.'),
}

for rel, (name, blurb) in TEXT.items():
    p = ROOT / rel
    s = p.read_text(encoding='utf-8')
    # hero block
    i = s.find('<a class="hero"')
    j = s.find('</a>', i) + 4
    block = s[i:j]
    if 'game/slope/' not in block:
        raise SystemExit('hero not slope in ' + rel)
    new = block
    new = new.replace('href="game/slope/"', 'href="game/basket-champs/"')
    new = new.replace('assets/card-slope.webp', 'assets/card-basket-champs-v1.webp')
    new = new.replace('assets/cards/slope-400.webp', 'assets/cards/basket-champs-400.webp')
    new = new.replace('alt="Slope"', 'alt="%s"' % name)
    # h2 + paragraph
    new = re.sub(r'<h2>[^<]*</h2>', '<h2>%s</h2>' % name, new, count=1)
    new = re.sub(r'<p>[^<]*</p>', '<p>%s</p>' % blurb, new, count=1)
    s = s[:i] + new + s[j:]
    # random array
    m = re.search(r'var games = \[([^\]]*)\];', s)
    if m:
        items = re.findall(r'"([^"]+)"', m.group(1))
        kept = [x for x in items if not any(x == 'game/%s/' % y for y in Y8)]
        s = s[:m.start()] + 'var games = [' + ', '.join('"%s"' % k for k in kept) + '];' + s[m.end():]
        print(rel, 'rnd array', len(items), '->', len(kept))
    p.write_text(s, encoding='utf-8')
    print(rel, 'hero ->', name, '| slope refs left:', s.count('slope'))

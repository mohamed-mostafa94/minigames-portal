import pathlib, re

ROOT = pathlib.Path.home() / 'mp'
SLUGS = ['box-tower', 'connect-4', 'four-colors', 'master-chess',
         'mini-golf', 'moto-x3m', 'slope', 'spider-solitaire']
LISTS = ['index.html', 'games/index.html', 'ar/index.html', 'fr/index.html', 'search/index.html']

total_cards = 0
for rel in LISTS:
    p = ROOT / rel
    s = p.read_text(encoding='utf-8')
    for slug in SLUGS:
        # card block: <a class="icard" ...href="...<slug>/"...>...</a>
        pat = re.compile(r'<a class="icard" [^>]*href="[^"]*/' + re.escape(slug) + r'/"[\s\S]*?</a>\n?')
        s2, n = pat.subn('', s)
        if n != 1:
            raise SystemExit('card %s in %s matched %d' % (slug, rel, n))
        s = s2
    p.write_text(s, encoding='utf-8')
    c = s.count('class="icard"')
    total_cards = c
    print(rel, 'cards now', c)

sp = ROOT / 'sitemap.xml'
xml = sp.read_text(encoding='utf-8')
removed = 0
for slug in SLUGS:
    for pre in ('', 'ar/', 'fr/'):
        loc = 'https://boxgames.online/%sgame/%s/' % (pre, slug)
        pat = re.compile(r'<url><loc>' + re.escape(loc) + r'</loc>[\s\S]*?</url>\n?')
        xml, n = pat.subn('', xml)
        if n != 1:
            raise SystemExit('sitemap %s matched %d' % (loc, n))
        removed += n
sp.write_text(xml, encoding='utf-8')
print('sitemap urls removed', removed, 'locs now', xml.count('<loc>'))

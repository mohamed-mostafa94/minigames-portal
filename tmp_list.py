import pathlib

SLUGS = ['box-tower', 'connect-4', 'four-colors', 'master-chess',
         'mini-golf', 'moto-x3m', 'slope', 'spider-solitaire']
drop = set()
for s in SLUGS:
    drop.update({'game/%s/index.html' % s, 'ar/game/%s/index.html' % s, 'fr/game/%s/index.html' % s})

lines = [l.strip() for l in open('/tmp/newlist4.txt') if l.strip()]
keep = [l for l in lines if l not in drop]
missing = drop - set(lines)
print('list in', len(lines), 'out', len(keep), 'dropped', len(lines) - len(keep), 'not-in-list', sorted(missing))
pathlib.Path('/tmp/newlist5.txt').write_text('\n'.join(keep) + '\n')

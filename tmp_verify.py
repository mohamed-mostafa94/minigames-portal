import subprocess, re

B = 'https://boxgames-f0s.pages.dev'
SLUGS = ['box-tower', 'connect-4', 'four-colors', 'master-chess',
         'mini-golf', 'moto-x3m', 'slope', 'spider-solitaire']
codes = []
for s in SLUGS:
    for pre in ('', 'ar/', 'fr/'):
        u = '%s/%sgame/%s/' % (B, pre, s)
        c = subprocess.run(['curl', '-s', '-o', '/dev/null', '-w', '%{http_code}', u],
                           capture_output=True, text=True).stdout
        codes.append(c)
print('y8 url codes:', sorted(set(codes)), 'count', len(codes))

home = subprocess.run(['curl', '-s', B + '/'], capture_output=True, text=True).stdout
print('home cards', home.count('class="icard"'), '| any y8 slug on home:',
      [s for s in SLUGS if '/%s/' % s in home])
sm = subprocess.run(['curl', '-s', B + '/sitemap.xml'], capture_output=True, text=True).stdout
print('sitemap locs', sm.count('<loc>'), '| y8 locs:', [s for s in SLUGS if '/game/%s/' % s in sm])
page = subprocess.run(['curl', '-s', B + '/game/draw-the-path-puzzle/'], capture_output=True, text=True).stdout
m = re.search(r'name="build" content="([0-9a-f]+)"', page)
print('build tag', m.group(1) if m else 'NONE')
print('clamp on live page:', 'clamp(34px,22%,76px)' in page, '| container:', 'container-type:inline-size' in page,
      '| 58px gone:', 'width:58px' not in page)

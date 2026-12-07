import urllib.parse, urllib.request, re, collections
from concurrent.futures import ThreadPoolExecutor

sm = urllib.request.urlopen('https://boxgames-f0s.pages.dev/sitemap.xml', timeout=20).read().decode()
urls = [u for u in re.findall(r'<loc>([^<]+)</loc>', sm) if '/game/' in u]
print('game urls', len(urls))


def get(u):
    try:
        html = urllib.request.urlopen(u, timeout=20).read().decode('utf-8', 'ignore')
    except Exception:
        return (u, '', '')
    m = re.search(r'data-src="[^"]*?u=([^&"]+)', html)
    emb = urllib.parse.unquote(m.group(1)) if m else ''
    t = re.search(r'<title>([^<]*)</title>', html)
    return (u, emb, t.group(1) if t else '')


with ThreadPoolExecutor(20) as ex:
    rows = list(ex.map(get, urls))

by = collections.defaultdict(list)
for u, emb, t in rows:
    by[emb].append(u.rstrip('/').split('/')[-1])
print('pages', len(rows), 'distinct embeds', len(by), 'no embed', sum(1 for r in rows if not r[1]))
for emb, slugs in by.items():
    if len(slugs) > 1:
        print('DUP', emb, slugs)

gp = [r for r in rows if 'gamepix.com' in r[1]]
print('gamepix live pages', len(gp))
for u, emb, t in gp:
    print(u.rstrip('/').split('/')[-1], '|', t, '|', emb)
with open('/tmp/gp_list.txt', 'w') as f:
    f.write('\n'.join(u.rstrip('/').split('/')[-1] + '\t' + e for u, e, t in gp))
print('gamemonetize', sum(1 for r in rows if 'gamemonetize' in r[1]))
others = [(r[0].rstrip('/').split('/')[-1], r[1][:80]) for r in rows if r[1] and 'gamepix' not in r[1] and 'gamemonetize' not in r[1]]
print('other hosts', len(others))
for o in others[:10]:
    print('OTHER', o)

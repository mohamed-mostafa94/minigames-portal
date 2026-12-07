import os, re, urllib.parse, collections

rows = []
for fn in sorted(os.listdir('/tmp/pages')):
    slug = fn[:-5]
    html = open('/tmp/pages/' + fn, encoding='utf-8', errors='ignore').read()
    m = re.search(r'data-src="[^"]*?u=([^&"]+)', html)
    emb = urllib.parse.unquote(m.group(1)) if m else ''
    t = re.search(r'<title>([^<]*)</title>', html)
    rows.append((slug, emb, t.group(1) if t else ''))

by = collections.defaultdict(list)
for slug, emb, t in rows:
    by[emb].append(slug)
print('pages', len(rows), 'distinct embeds', len(by), 'no embed', sum(1 for r in rows if not r[1]))
for emb, slugs in by.items():
    if len(slugs) > 1:
        print('DUP', emb, slugs)

gp = [r for r in rows if 'gamepix.com' in r[1]]
print('gamepix live pages', len(gp))
for slug, emb, t in gp:
    print('GP', slug, '|', t, '|', emb)
with open('/tmp/gp_list.txt', 'w') as f:
    f.write('\n'.join(s + '\t' + e for s, e, t in gp))
print('gamemonetize', sum(1 for r in rows if 'gamemonetize' in r[1]))
others = [(s, e[:90]) for s, e, t in rows if e and 'gamepix' not in e and 'gamemonetize' not in e]
print('other hosts', len(others))
for o in others:
    print('OTHER', o)

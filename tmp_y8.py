import os, re, urllib.parse, subprocess

rows = []
for fn in sorted(os.listdir('/tmp/pages')):
    slug = fn[:-5]
    html = open('/tmp/pages/' + fn, encoding='utf-8', errors='ignore').read()
    m = re.search(r'data-src="[^"]*?u=([^&"]+)', html)
    emb = urllib.parse.unquote(m.group(1)) if m else ''
    if 'y8.com' in emb:
        t = re.search(r'<title>([^<]*)</title>', html)
        rows.append((slug, emb, t.group(1) if t else ''))
print('y8 pages', len(rows))
for slug, emb, t in rows:
    out = subprocess.run(['curl', '-s', '-A', 'Mozilla/5.0', emb], capture_output=True, text=True).stdout
    ti = re.search(r'<title>([^<]*)</title>', out, re.I)
    print(slug, '|', t[:50], '|', emb, '| embed title:', (ti.group(1).strip()[:50] if ti else 'none'), '| bytes', len(out))

import re, pathlib

ROOT = pathlib.Path.home() / 'mp'
s = (ROOT / 'index.html').read_text(encoding='utf-8')
i = s.find('<a class="hero"')
print(s[i:i + 900])
print('=== assets for slope / candidates')
for f in sorted((ROOT / 'assets').glob('card-*.webp')):
    print(f.name)
print('=== cards dir sample')
print([p.name for p in sorted((ROOT / 'assets/cards').glob('*-400.webp'))][:12])

import pathlib

ROOT = pathlib.Path.home() / 'mp'
A = '@container (max-width:200px){.poster .play-label{display:none}}'
B = '@container (max-width:200px){.poster .play-label{display:none !important}}'
C = '@container (max-width:200px) { .poster .play-label { display:none; } }'
D = '@container (max-width:200px) { .poster .play-label { display:none !important; } }'

n = 0
for p in sorted(ROOT.glob('**/index.html')):
    s = p.read_text(encoding='utf-8')
    if A in s:
        p.write_text(s.replace(A, B), encoding='utf-8')
        n += 1
print('pages patched', n)

css = ROOT / 'assets/site.css'
s = css.read_text(encoding='utf-8')
if C in s:
    s = s.replace(C, D)
elif B not in s:
    s = s.rstrip('\n') + '\n' + D + '\n'
css.write_text(s, encoding='utf-8')
print('site.css important:', 'display:none !important' in s)

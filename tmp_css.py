import pathlib, sys

ROOT = pathlib.Path.home() / 'mp'
apply = '--apply' in sys.argv

OLD1 = '.poster .play-circle{width:76px;height:76px;border-radius:50%;'
NEW1 = '.poster .play-circle{width:clamp(34px,22%,76px);height:auto;aspect-ratio:1/1;border-radius:50%;'
OLD2 = '.poster .play-circle svg{width:30px;height:30px;fill:#fff;margin-right:-4px}'
NEW2 = '.poster .play-circle svg{width:40%;height:auto;aspect-ratio:1/1;fill:#fff;margin-right:-4px}'
OLD3 = 'body:has(.layout) .poster .play-circle{width:58px;height:58px}body:has(.layout) .poster .play-circle svg{width:24px;height:24px}'
NEW3 = ''
OLD4 = '.stage-frame{aspect-ratio:var(--gpos,4/3)}'
NEW4 = ('.stage-frame{aspect-ratio:var(--gpos,4/3)}.stage-frame{container-type:inline-size}'
        '@container (max-width:200px){.poster .play-label{display:none}}')
EXTRA = '.stage-frame{container-type:inline-size}@container (max-width:200px){.poster .play-label{display:none}}'

cand = ok_a = ok_b = 0
problems = []
for p in sorted(ROOT.glob('**/index.html')):
    s = p.read_text(encoding='utf-8')
    if OLD1 not in s:
        continue
    cand += 1
    if [s.count(OLD1), s.count(OLD2), s.count(OLD3)] != [1, 1, 1]:
        problems.append((str(p.relative_to(ROOT)), 'core', [s.count(OLD1), s.count(OLD2), s.count(OLD3)]))
        continue
    s = s.replace(OLD1, NEW1).replace(OLD2, NEW2).replace(OLD3, NEW3)
    if s.count(OLD4) == 1:
        s = s.replace(OLD4, NEW4)
        ok_a += 1
    elif s.count(OLD4) == 0:
        i = s.rfind('</style>')
        if i < 0:
            problems.append((str(p.relative_to(ROOT)), 'no style close', 0))
            continue
        s = s[:i] + EXTRA + s[i:]
        ok_b += 1
    else:
        problems.append((str(p.relative_to(ROOT)), 'gpos dup', s.count(OLD4)))
        continue
    if apply:
        p.write_text(s, encoding='utf-8')

print('candidates', cand, 'with gpos rule', ok_a, 'extra-css only', ok_b, 'problems', len(problems))
for pr in problems[:10]:
    print('PROBLEM', pr)
print('mode', 'APPLIED' if apply else 'dry')

import pathlib

p = pathlib.Path.home() / 'mp/tools/gen/build_gm.py'
s = p.read_text(encoding='utf-8')

OLD1 = '.poster .play-circle{width:76px;height:76px;border-radius:50%;'
NEW1 = '.poster .play-circle{width:clamp(34px,22%,76px);height:auto;aspect-ratio:1/1;border-radius:50%;'
OLD2 = '.poster .play-circle svg{width:30px;height:30px;fill:#fff;margin-right:-4px}'
NEW2 = '.poster .play-circle svg{width:40%;height:auto;aspect-ratio:1/1;fill:#fff;margin-right:-4px}'
OLD3 = 'body:has(.layout) .poster .play-circle{width:58px;height:58px}body:has(.layout) .poster .play-circle svg{width:24px;height:24px}'
OLD4 = '.stage-frame{aspect-ratio:var(--gpos,4/3)}'
NEW4 = ('.stage-frame{aspect-ratio:var(--gpos,4/3)}.stage-frame{container-type:inline-size}'
        '@container (max-width:200px){.poster .play-label{display:none}}')

for old in (OLD1, OLD2, OLD3, OLD4):
    print(repr(old[:40]), 'count', s.count(old))
s = s.replace(OLD1, NEW1).replace(OLD2, NEW2).replace(OLD3, '').replace(OLD4, NEW4)
p.write_text(s, encoding='utf-8')
print('template patched')

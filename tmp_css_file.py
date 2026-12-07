import pathlib

p = pathlib.Path.home() / 'mp/assets/site.css'
s = p.read_text(encoding='utf-8')

pairs = [
    ('.poster .play-circle { width:76px; height:76px; border-radius:50%;',
     '.poster .play-circle { width:clamp(34px,22%,76px); height:auto; aspect-ratio:1/1; border-radius:50%;'),
    ('.poster .play-circle svg { width:30px; height:30px; fill:#fff; margin-right:-4px; }',
     '.poster .play-circle svg { width:40%; height:auto; aspect-ratio:1/1; fill:#fff; margin-right:-4px; }'),
    ('  body:has(.layout) .poster .play-circle { width:58px; height:58px; }\n'
     '  body:has(.layout) .poster .play-circle svg { width:24px; height:24px; }\n', ''),
]
for old, new in pairs:
    print(s.count(old), repr(old[:50]))
    s = s.replace(old, new)

anchor = '.stage-frame { aspect-ratio:var(--gpos,4/3); }'
print('gpos anchor', s.count(anchor))
add = ('.stage-frame { aspect-ratio:var(--gpos,4/3); }\n'
       '.stage-frame { container-type:inline-size; }\n'
       '@container (max-width:200px) { .poster .play-label { display:none; } }')
s = s.replace(anchor, add)
p.write_text(s, encoding='utf-8')
print('patched; clamp present:', 'clamp(34px,22%,76px)' in s, '| 58px gone:', 'width:58px' not in s,
      '| container:', 'container-type:inline-size' in s)

import pathlib

p = pathlib.Path.home() / 'mp/assets/site.css'
s = p.read_text(encoding='utf-8')
extra = ('.stage-frame { container-type:inline-size; }\n'
         '@container (max-width:200px) { .poster .play-label { display:none; } }\n')
if 'container-type:inline-size' not in s:
    s = s.rstrip('\n') + '\n' + extra
    p.write_text(s, encoding='utf-8')
print('container present:', 'container-type:inline-size' in s)
print('clamp:', 'clamp(34px,22%,76px)' in s, '| 58px:', 'width:58px' in s)

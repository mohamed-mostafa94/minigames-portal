import re, pathlib
s = pathlib.Path.home().joinpath('mp/assets/site.css').read_text()
for m in re.finditer('play-circle', s):
    print(repr(s[max(0, m.start() - 60):m.start() + 170]))
    print('---')
print('len', len(s))
print('has 76px?', '76px' in s, '| has clamp?', 'clamp(34px' in s)

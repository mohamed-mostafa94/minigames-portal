import re, pathlib
s = pathlib.Path.home().joinpath('mp/index.html').read_text(encoding='utf-8')
for m in re.finditer('slope', s, re.I):
    print(repr(s[max(0, m.start() - 90):m.start() + 60]))
    print('---')

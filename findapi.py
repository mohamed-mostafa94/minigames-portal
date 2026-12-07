import re
s = open('/tmp/app.js', encoding='utf-8', errors='ignore').read()
for pat in ['/v3/game/property/', '/v3/games/ns']:
    print('=====', pat)
    for m in re.finditer(re.escape(pat), s):
        print(repr(s[max(0, m.start() - 200):m.start() + 200]))
        print('---')

import json, os, re, subprocess

def api(slug):
    out = subprocess.run(['curl', '-s', '-A', 'Mozilla/5.0',
                          '-H', 'Origin: https://play.gamepix.com',
                          '-H', 'Referer: https://play.gamepix.com/',
                          'https://api.gamepix.com/v3/games/ns/%s/player' % slug],
                         capture_output=True, text=True).stdout
    return out

for slug in ['merge-worlds', 'merge-fantasy', 'merge-3d-match-3-balloons', 'spooky-merge',
             'fruit-merge-reloaded', 'drop-the-number-merge-game', '2048-x2-merge-blocks',
             'merge-block-puzzle', 'merge-puzzle', 'merge-planes']:
    raw = api(slug).strip()
    try:
        d = json.loads(raw)
        print(slug, '| ns=', d.get('gameNamespace'), '| status=', d.get('status'), '| title=', d.get('title'), '| id=', d.get('gameId'))
    except Exception:
        print(slug, '| RAW:', raw[:100])

print('== no-embed pages')
for slug in ['2048', 'blocks', 'snake']:
    html = open('/tmp/pages/%s.html' % slug, encoding='utf-8', errors='ignore').read()
    m = re.search(r'<iframe[^>]*>', html)
    print(slug, '|', (m.group(0)[:220] if m else 'no iframe'))

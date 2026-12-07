import json, subprocess

def api(slug):
    return subprocess.run(['curl', '-s', '-A', 'Mozilla/5.0',
                           '-H', 'Origin: https://play.gamepix.com',
                           '-H', 'Referer: https://play.gamepix.com/',
                           'https://api.gamepix.com/v3/games/ns/%s/player' % slug],
                          capture_output=True, text=True).stdout

for s in ['screw-sort-3d-screw-puzzle', 'merge-for-renovation']:
    raw = api(s).strip()
    print('==', s)
    try:
        d = json.loads(raw)
    except Exception:
        print('RAW:', raw[:200])
        continue
    for k in ['gameId', 'gameNamespace', 'status', 'title', 'orientation', 'version',
              'desktopFriendly', 'mobileFriendly', 'allowDistribution']:
        print(' ', k, '=', d.get(k))
    print('  DESC:', (d.get('description') or '')[:500])
    for k in d.keys():
        if 'instruct' in k.lower() or 'how' in k.lower():
            print('  ', k, '=', str(d.get(k))[:400])
    print('  KEYS:', sorted(d.keys()))

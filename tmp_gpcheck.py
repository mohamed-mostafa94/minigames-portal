import os, json, re

bad = []
ok = 0
for fn in sorted(os.listdir('/tmp/gpapi')):
    slug = fn[:-5]
    raw = open('/tmp/gpapi/' + fn, encoding='utf-8', errors='ignore').read().strip()
    try:
        d = json.loads(raw)
    except Exception:
        bad.append((slug, 'NON-JSON', raw[:80]))
        continue
    title = d.get('title', '')
    ns = d.get('gameNamespace', '')
    status = d.get('status', '')
    gid = d.get('gameId', '')
    if ns != slug or status != 'live':
        bad.append((slug, 'ns=' + str(ns), 'status=' + str(status), 'gameId=' + str(gid), 'title=' + str(title)))
    else:
        ok += 1
print('checked', ok + len(bad), 'clean', ok, 'flagged', len(bad))
for b in bad:
    print('FLAG', b)

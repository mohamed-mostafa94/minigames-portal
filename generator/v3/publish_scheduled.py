"""Games saved from the admin page with a publish time wait in data/v3/scheduled/<slug>.json.
Run by .github/workflows/auto-publish.yml every time it starts (about every half hour): every game whose time
has come is moved to data/v3/games/, where the site build picks it up. Prints how many were published."""
import datetime, json, pathlib

REPO = pathlib.Path(__file__).resolve().parents[2]
D = REPO / 'data/v3/scheduled'
now = datetime.datetime.now(datetime.timezone.utc)
n = 0
for f in sorted(D.glob('*.json')) if D.is_dir() else []:
    g = json.load(open(f, encoding='utf-8'))
    try:
        when = datetime.datetime.fromisoformat(str(g.get('publish_at')).replace('Z', '+00:00'))
    except ValueError:
        continue
    if when > now:
        continue
    g.pop('publish_at', None)
    g['at'] = now.isoformat()
    (REPO / 'data/v3/games').mkdir(parents=True, exist_ok=True)
    json.dump(g, open(REPO / f'data/v3/games/{g["slug"]}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    f.unlink()
    n += 1
    print('published', g['slug'])
print(n)

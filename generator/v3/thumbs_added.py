"""Card pictures for games added from the admin page that do not have them yet (run by the repo's build before build.py).
   python3 generator/v3/thumbs_added.py"""
import json, pathlib, subprocess, sys, tempfile
HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
todo = []
for f in sorted((REPO / 'data/v3/games').glob('*.json')):
    g = json.load(open(f, encoding='utf-8'))
    if g.get('added') and g.get('icon') and not (REPO / f'assets/thumbs/v3/{g["slug"]}.webp').exists():
        todo.append([g['slug'], g['name'].get('en', g['slug']), g['icon'], g.get('cat', 'arcade')])
print('new card pictures:', len(todo))
if todo:
    t = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(todo, t); t.close()
    subprocess.run([sys.executable, str(HERE / 'make_thumbs.py'), str(REPO), t.name], check=True)

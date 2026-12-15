"""Keep retired games out of public artefacts, with redirects in a separate source."""
from pathlib import Path
import json,re,sys,subprocess

ROOT=Path(__file__).resolve().parents[2]
GEN=ROOT/'tools/gen'
REDIRECTS=GEN/'retired_redirects.txt'
BEGIN='# BEGIN GENERATED RETIRED GAME REDIRECTS'
END='# END GENERATED RETIRED GAME REDIRECTS'


def records():
    data=json.loads((GEN/'retired_games.json').read_text())
    for k,v in data.items():
        if not re.fullmatch('[a-z0-9-]+',k) or not v.get('reason') or not(v.get('date') or v.get('recorded')):
            raise ValueError(f'invalid retirement record {k}')
    return data


def unlink_game(s,slug):
    url=rf'(?:https://boxgames\.online)?/(?:ar/|fr/)?game/{re.escape(slug)}/'
    s=re.sub(rf'<li><a\b[^>]*href="{url}"[^>]*>[^<]*</a></li>','',s)
    s=re.sub(rf'<a\b[^>]*href="{url}"[^>]*>.*?</a>','',s,flags=re.S)
    s=re.sub(rf'"{url}",','',s)
    return re.sub(rf',"{url}"','',s)


def outputs(data):
    redirects=[]
    for slug,entry in sorted(data.items()):
        dest=entry.get('redirect')
        if dest:
            if not re.fullmatch(r'/(?:category/[a-z0-9-]+|games)/',dest):raise ValueError(f'invalid retirement redirect {slug}')
            redirects += [f'{p}/game/{slug}* {p}{dest} 301' for p in ('','/ar','/fr')]
    saved=REDIRECTS.read_text().splitlines()
    if saved!=redirects:raise ValueError('independent retired_redirects.txt differs from retirement records')
    f=ROOT/'_redirects'; old=f.read_text(); stripped=re.sub(re.escape(BEGIN)+r'.*?'+re.escape(END)+r'\n?','',old,flags=re.S)
    return {f: stripped.rstrip()+'\n\n'+BEGIN+'\n'+'\n'.join(saved)+'\n'+END+'\n',
            GEN/'removed_slugs.json':json.dumps(sorted(k for k,v in data.items() if not v.get('redirect')),indent=1)+'\n'}


def check():
    data=records(); errors=[]
    for p,want in outputs(data).items():
        if p.read_text()!=want: errors.append(f'{p.relative_to(ROOT)} retirement projection is stale')
    catalogue=json.loads((GEN/'catalogue.json').read_text())
    for row in catalogue['games']:
        if row['slug'] in data:errors.append(f"retired slug in catalogue: {row['slug']}")
    sitemap=(ROOT/'sitemap-games.xml').read_text()
    # The 410 list used to live in functions/_middleware.js. The middleware is gone (15 Dec 2026:
    # it ran on every request and every page view cost one Workers request against the daily cap),
    # so the record that matters is the source list itself.
    removed=(GEN/'removed_slugs.json')
    if removed.exists() and sorted(json.loads(removed.read_text()))!=sorted(k for k,v in data.items() if not v.get('redirect')):
        errors.append('removed_slugs.json out of sync')
    pack=json.loads((GEN/'pack_rows.json').read_text())
    public_sources=[ROOT/'assets/data/live-slugs.txt'] + list((ROOT/'assets/data').glob('search-*.json'))
    for p in public_sources:
        text=p.read_text(); matches=[slug for slug in data if re.search(r'(?<![a-z0-9-])'+re.escape(slug)+r'(?![a-z0-9-])',text)]
        if matches: errors.append(f'retired slug in {p.relative_to(ROOT)}: {", ".join(matches)}')
    link_pattern=re.compile(r'(?<![a-z0-9-])/game/('+'|'.join(map(re.escape,data))+r')/|/(?:ar|fr)/game/('+'|'.join(map(re.escape,data))+r')/')
    for scope in ('','ar','fr'):
        root=ROOT/scope
        for group in ('game','category','games','computer-games','search','tag'):
            for p in (root/group).rglob('index.html'):
                m=link_pattern.search(p.read_text(encoding='utf-8'))
                if m: errors.append(f'retired game link in {p.relative_to(ROOT)}: {m[1] or m[2]}')
        p=root/'index.html'
        if p.exists() and link_pattern.search(p.read_text()): errors.append(f'retired game link in {p.relative_to(ROOT)}')
    for slug in data:
        if slug in pack: errors.append(f'retired slug in pack rows: {slug}')
        for pref in ('','ar/','fr/'):
            if (ROOT/f'{pref}game/{slug}/index.html').exists():errors.append(f'retired page exists: {pref}game/{slug}/')
        if f'/game/{slug}/' in sitemap:errors.append(f'retired slug in games sitemap: {slug}')
    return errors


if __name__=='__main__':
    if '--sync' in sys.argv:
        for f,text in outputs(records()).items():f.write_text(text)
        subprocess.run([sys.executable,str(GEN/'gen_gone.py')],check=True)
    errors=check()
    print('\n'.join(errors) if errors else 'Retired games gate: OK')
    raise SystemExit(bool(errors))

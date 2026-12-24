"""Which of our games are the most popular on the platform they come from (Playgama, GameMonetize, GamePix).

Run weekly by .github/workflows/popularity.yml. Writes data/v3/popularity.json:
    {"updated": ..., "platforms": {"playgama": {"metric": ..., "ranked": [our slugs, best first]}, ...}}
The build (build.py) shows our own games first, then the best 100 of Playgama, then GameMonetize, then GamePix.

Sources (each platform's own public data):
  GamePix      feeds.gamepix.com v2 feed: every game's quality_score (0..1)
  GameMonetize rss.gamemonetize.com feed ordered by «most played»: its position in that list
  Playgama     export-list API: a popularity / rating / plays field if the API gives one, else no ranking
"""
import json, pathlib, re, sys, time, urllib.parse, urllib.request
from datetime import datetime, timezone

REPO = pathlib.Path(__file__).resolve().parent.parent.parent
OUT = REPO / 'data/v3/popularity.json'
UA = {'User-Agent': 'Mozilla/5.0 (boxgames.online popularity)', 'Accept': 'application/json,*/*'}
GP_SID = '99N79'
PG_CLID = 'p_0c7475ba-8686-4b0c-b124-759cb9eedd57'


def get(url, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read().decode('utf-8', 'replace')
        except Exception as e:
            print('  fetch failed', url[:120], e)
            time.sleep(3 * (i + 1))
    return None


def ours():
    """our games by platform: {'gamepix': {platform id: slug}, ...}"""
    out = {'gamepix': {}, 'gamemonetize': {}, 'playgama': {}}
    for f in (REPO / 'data/v3/games').glob('*.json'):
        t = urllib.parse.unquote(f.read_text(encoding='utf-8'))
        slug = json.loads(f.read_text(encoding='utf-8')).get('slug') or f.stem
        m = re.search(r'play\.gamepix\.com/([a-z0-9-]+)/', t)
        if m:
            out['gamepix'].setdefault(m.group(1), slug); continue
        m = re.search(r'html5\.gamemonetize\.(?:co|games)/([a-z0-9]+)/', t)
        if m:
            out['gamemonetize'].setdefault(m.group(1), slug); continue
        m = re.search(r'playgama\.com/(?:[a-z]{2}/)?(?:export/)?game/([a-z0-9-]+)', t)
        if m:
            out['playgama'].setdefault(m.group(1), slug)
    return out


def gamepix(mine):
    scores, page = {}, 1
    while page <= 80:
        t = get(f'https://feeds.gamepix.com/v2/json?sid={GP_SID}&pagination=96&page={page}')
        if not t:
            break
        try:
            d = json.loads(t)
        except Exception:
            print('  gamepix: not json:', t[:300]); break
        items = d.get('items') or d.get('games') or []
        if page == 1:
            print('  gamepix fields:', sorted(items[0].keys()) if items else d.keys())
        if not items:
            break
        for it in items:
            m = re.search(r'gamepix\.com/([a-z0-9-]+)/', it.get('url') or '') or re.match(r'([a-z0-9-]+)$', str(it.get('namespace') or ''))
            q = it.get('quality_score')
            if m and m.group(1) in mine and q is not None:
                scores[mine[m.group(1)]] = float(q)
        if not d.get('next_url') and len(items) < 96:
            break
        page += 1
    print(f'  gamepix: {len(scores)} of our {len(mine)} games have a quality score')
    return {'metric': 'GamePix quality_score', 'scores': scores,
            'ranked': sorted(scores, key=lambda s: -scores[s])}


def gamemonetize(mine):
    t = get('https://rss.gamemonetize.com/rssfeed.php?format=json&category=All&type=html5&popularity=mostplayed&company=All&amount=All')
    if not t:
        return None
    try:
        items = json.loads(t)
    except Exception:
        print('  gamemonetize: not json:', t[:300]); return None
    if isinstance(items, dict):
        items = items.get('items') or items.get('games') or list(items.values())
    print('  gamemonetize: feed has', len(items), 'games; fields:', sorted(items[0].keys()) if items else '-')
    ranked = []
    for i, it in enumerate(items):
        m = re.search(r'gamemonetize\.(?:co|games)/([a-z0-9]+)/', it.get('url') or '')
        if m and m.group(1) in mine and mine[m.group(1)] not in ranked:
            ranked.append(mine[m.group(1)])
    print(f'  gamemonetize: {len(ranked)} of our {len(mine)} games found in «most played»')
    return {'metric': 'GameMonetize most played (position)', 'ranked': ranked}


PG_FIELDS = ('popularity', 'plays', 'playsCount', 'plays_count', 'rating', 'score', 'likes', 'votes', 'gamesPlayed', 'sessions')


def playgama_pages(mine):
    """the game's own Playgama page: its rating (aggregateRating in the page data) and number of votes / plays"""
    scores, shown = {}, 0
    for pg_slug, slug in sorted(mine.items()):
        t = get(f'https://playgama.com/game/{pg_slug}', tries=2)
        if not t:
            continue
        if shown < 2:   # what the page carries, once, in the log
            shown += 1
            for k in ('aggregateRating', 'ratingValue', 'ratingCount', 'rating', 'plays', 'votes', 'likes', 'popularity'):
                for m in list(re.finditer(k, t))[:2]:
                    print('   ', k, '::', t[max(0, m.start() - 80):m.end() + 120].replace('\n', ' '))
        rv = re.search(r'"ratingValue"\s*:\s*"?([0-9.]+)', t)
        rc = re.search(r'"(?:ratingCount|reviewCount)"\s*:\s*"?([0-9]+)', t)
        pl = re.search(r'counters:\{gameplays:([0-9]+)', t) or re.search(r'"?gameplays"?\s*:\s*"?([0-9]+)', t)   # Playgama's own play count
        if pl:
            scores[slug] = float(pl.group(1))
        elif rv:
            # a rating with many votes beats the same rating with few
            scores[slug] = float(rv.group(1)) * (1 - 1 / (2 + int(rc.group(1)) if rc else 2) ** .5)
        time.sleep(.4)
    print(f'  playgama pages: {len(scores)} of our {len(mine)} games have a rating or plays')
    return scores


def playgama(mine):
    rows, page = [], 1
    while page <= 100:
        t = get(f'https://playgama.com/api/v1/games/export-list?page={page}&pageSize=100&clid={PG_CLID}')
        if not t:
            break
        try:
            d = json.loads(t)
        except Exception:
            print('  playgama: not json:', t[:300]); break
        hits = d.get('hits') or d.get('games') or d.get('items') or []
        if page == 1:
            print('  playgama: total', d.get('total_count') or d.get('total'), '; fields:', sorted(hits[0].keys()) if hits else list(d.keys()))
            if hits:
                print('  playgama sample:', json.dumps({k: v for k, v in hits[0].items() if k not in ('description', 'howToPlayText')}, ensure_ascii=False)[:900])
        if not hits:
            break
        rows += hits
        if len(hits) < 100:
            break
        page += 1
    if not rows:
        scores = playgama_pages(mine)
        return {'metric': 'Playgama gameplays (else rating)', 'scores': scores, 'ranked': sorted(scores, key=lambda s: -scores[s])}
    field = next((f for f in PG_FIELDS if rows and any(isinstance(r.get(f), (int, float)) for r in rows)), None)
    scores = {}
    for i, r in enumerate(rows):
        m = re.search(r'game/([a-z0-9-]+)', r.get('gameURL') or r.get('url') or '') or re.match(r'([a-z0-9-]+)$', str(r.get('slug') or ''))
        if m and m.group(1) in mine:
            scores[mine[m.group(1)]] = float(r.get(field) or 0) if field else -i
    print(f'  playgama: {len(rows)} games read, {len(scores)} of our {len(mine)} found; popularity field: {field or "none"}')
    if not field:
        return {'metric': 'none: the export list gives no popularity number', 'ranked': [], 'catalogue_order': sorted(scores, key=lambda s: -scores[s])}
    return {'metric': f'Playgama export-list {field}', 'scores': scores, 'ranked': sorted(scores, key=lambda s: -scores[s])}


def main():
    mine = ours()
    print('our games by platform:', {k: len(v) for k, v in mine.items()})
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {'platforms': {}}
    plats = {}
    for name, fn in (('playgama', playgama), ('gamemonetize', gamemonetize), ('gamepix', gamepix)):
        print('==', name)
        try:
            r = fn(mine[name])
        except Exception as e:
            print('  failed:', e); r = None
        if r is None or (not r.get('ranked') and old['platforms'].get(name, {}).get('ranked')):
            r = old['platforms'].get(name) or r   # a platform that can't be read this week keeps last week's list
        if r:
            plats[name] = r
    data = {'updated': datetime.now(timezone.utc).strftime('%Y-%m-%d'), 'platforms': plats}
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('written', OUT, {k: len(v.get('ranked') or []) for k, v in plats.items()})


if __name__ == '__main__':
    main()

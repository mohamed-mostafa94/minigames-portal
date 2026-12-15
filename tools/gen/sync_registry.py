#!/usr/bin/env python3
"""Keep registry.json honest against the pages that actually exist.

Root cause this guards: pages were built and deployed without a registry row, so
the published count on the site stopped moving while the site itself kept growing.

Usage (from the repo root):
  python3 tools/gen/sync_registry.py --check          # exit 1 if a page has no row
  python3 tools/gen/sync_registry.py --add-missing    # add a row (status=available)
  python3 tools/gen/sync_registry.py --publish SLUG   # only with a real plays record
Counts are always recomputed from the rows before the file is written.
"""
import argparse, json, os, sys, datetime, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
REG = os.path.join(ROOT, 'registry.json')
TESTS = os.path.join(ROOT, 'tools', 'gen', 'play_tests.json')
GAMES = os.path.join(ROOT, 'game')
CATMAP = {'Action': 'action', 'Puzzle & brain': 'puzzle', 'Arcade': 'arcade',
          'Shooting': 'shooting', 'Strategy': 'strategy', 'Racing': 'racing', 'Sports': 'sports'}


def load():
    with open(REG, encoding='utf-8') as f:
        return json.load(f)


def save(reg):
    for k in ('published', 'available', 'rejected', 'removed', 'controls-unverified-by-tooling'):
        reg['counts'][k] = sum(1 for g in reg['games'] if g.get('status') == k)
    with open(REG, 'w', encoding='utf-8') as f:
        json.dump(reg, f, ensure_ascii=False, indent=1)


def page_slugs():
    return sorted(d for d in os.listdir(GAMES)
                  if os.path.isfile(os.path.join(GAMES, d, 'index.html')))


def page_meta(slug):
    """Read title / embed / category from the page itself. The page is the truth."""
    with open(os.path.join(GAMES, slug, 'index.html'), encoding='utf-8', errors='ignore') as f:
        h = f.read()
    t = re.search(r'<title>([^<]*)</title>', h)
    e = re.search(r'data-src="[^"]*?u=([^&"]+)', h)
    c = re.search(r'<span class="chip">([^<]+)</span>', h)
    from urllib.parse import unquote
    embed = unquote(e.group(1)) if e else ''
    src = 'playgama' if 'playgama' in embed else 'gamemonetize' if 'gamemonetize' in embed else 'unknown'
    return {'title': (t.group(1) if t else slug).split(':')[0].strip(),
            'embed': embed, 'source': src,
            'category': CATMAP.get(c.group(1), 'arcade') if c else 'arcade'}


def sitemap_urls():
    import xml.etree.ElementTree as ET
    path = os.path.join(ROOT, 'sitemap-games.xml')
    ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
    return {e.text.strip() for e in ET.parse(path).getroot().findall('.//s:loc', ns)}


def page_robots(slug):
    with open(os.path.join(GAMES, slug, 'index.html'), encoding='utf-8', errors='ignore') as f:
        h = f.read()
    m = re.search(r'name="robots" content="([^"]*)"', h)
    return m.group(1) if m else ''


def check_sitemap():
    """A live indexable game page must be in sitemap-games.xml, and a noindex page must not be.

    Root cause this guards: pages shipped while the sitemap and the registry were
    both left behind, so the site looked frozen from the outside.
    """
    have = sitemap_urls()
    bad = []
    for slug in page_slugs():
        rob = page_robots(slug)
        indexable = rob.startswith('index')
        for prefix, lang in (('', 'en'), ('ar/', 'ar'), ('fr/', 'fr')):
            url = 'https://boxgames.online/%sgame/%s/' % (prefix, slug)
            if indexable and url not in have:
                bad.append(('missing from sitemap', slug, lang))
            if (not indexable) and url in have:
                bad.append(('noindex page in sitemap', slug, lang))
    if bad:
        print('sitemap/robots mismatches: %d' % len(bad))
        for kind, slug, lang in bad[:40]:
            print('  %s: %s [%s]' % (kind, slug, lang))
        return 1
    print('sitemap matches robots on every game page')
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--add-missing', action='store_true')
    ap.add_argument('--publish', nargs='*', default=[])
    ap.add_argument('--check-sitemap', action='store_true')
    a = ap.parse_args()
    reg = load()
    rows = {g['slug']: g for g in reg['games']}
    missing = [s for s in page_slugs() if s not in rows]
    rc = 0
    if missing:
        print('pages with no registry row: %d' % len(missing))
        for s in missing[:20]:
            print('  ' + s)
        if a.add_missing:
            for s in missing:
                m = page_meta(s)
                m.update({'slug': s, 'status': 'available', 'assigned_to': None, 'assigned_at': None,
                          'tested_at': None, 'tested_by': None, 'input': None, 'published_at': None,
                          'reason': 'page exists with no registry row (added by sync_registry)',
                          'note': None, 'provider_id': None})
                reg['games'].append(m)
            print('added %d rows as available' % len(missing))
        else:
            rc = 1
    if a.publish:
        tests = json.load(open(TESTS, encoding='utf-8'))['tests']
        now = datetime.datetime.now().astimezone().replace(microsecond=0).isoformat()
        for s in a.publish:
            t = tests.get(s)
            if not t or t.get('result') != 'plays':
                print('refused %s: no play record with result=plays (registry rule: a tester played it)' % s)
                rc = 1
                continue
            g = rows.get(s)
            if not g:
                print('refused %s: no registry row' % s)
                rc = 1
                continue
            g['status'] = 'published'
            g['tested_at'] = now
            g['tested_by'] = 'boxgames games desk'
            g['published_at'] = now
            g['reason'] = None
            g['note'] = 'play record %s: %s' % (t.get('date'), (t.get('where') or '')[:120])
            print('published %s' % s)
    save(reg)
    if a.check_sitemap:
        rc = max(rc, check_sitemap())
    print('counts: published=%d available=%d' % (reg['counts']['published'], reg['counts']['available']))
    return rc


if __name__ == '__main__':
    sys.exit(main())

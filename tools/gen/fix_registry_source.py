#!/usr/bin/env python3
"""Set registry.json's `source` from the embed URL the page actually loads.

The provider a game belongs to is a fact about the page, not about how the row was
created: 410 rows carried `gamemonetize` while the iframe on the page loaded
playgama.com or gamepix.com. This reads every game page, takes the real embed URL
out of `data-src`, and writes the host's provider into the row, keeping the old
value in `source_evidence` so the change can be audited.

    python3 tools/gen/fix_registry_source.py [--check]

--check changes nothing and exits non-zero when any row disagrees, which is what
the build gate runs.
"""
import json, os, re, sys, urllib.parse, collections, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REG = os.path.join(ROOT, 'registry.json')

def provider_of(embed):
    """Provider from the embed URL the page loads. A relative URL is our own game."""
    if not embed:
        return None
    if embed.startswith('/') or embed.startswith('../../') or embed.startswith('../'):
        return 'self'
    host = urllib.parse.urlparse(embed).netloc.lower()
    if not host:
        return None
    if 'playgama' in host:
        return 'playgama'
    if 'gamemonetize' in host:
        return 'gamemonetize'
    if 'gamepix' in host:
        return 'gamepix'
    if 'boxgames.online' in host:
        return 'self'
    return 'other:' + host

def embed_of(slug):
    """The real embed URL: data-src, with the `u=` wrapper unwrapped when present."""
    p = os.path.join(ROOT, 'game', slug, 'index.html')
    try:
        html = open(p, encoding='utf-8', errors='ignore').read()
    except OSError:
        return None
    m = re.search(r'<iframe[^>]*\bid="gameFrame"[^>]*\bdata-src="([^"]+)"', html) or \
        re.search(r'\bdata-src="([^"]+)"', html)
    if not m:
        return None
    raw = m.group(1).replace('&amp;', '&')
    mm = re.search(r'[?&]u=([^&]+)', raw)
    return urllib.parse.unquote(mm.group(1)) if mm else raw

def main():
    check = '--check' in sys.argv
    reg = json.load(open(REG, encoding='utf-8'))
    rows = reg['games']
    by = {r['slug']: r for r in rows}
    slugs = sorted(d for d in os.listdir(os.path.join(ROOT, 'game'))
                   if os.path.isdir(os.path.join(ROOT, 'game', d)))
    bad, changed, noframe, norow = [], [], [], []
    before = collections.Counter()
    for s in slugs:
        row = by.get(s)
        if row is None:
            norow.append(s); continue
        before[row.get('source')] += 1
        prov = provider_of(embed_of(s))
        if prov is None:
            noframe.append(s); continue
        if row.get('source') != prov:
            bad.append((s, row.get('source'), prov))
            if not check:
                row['source_evidence'] = {
                    'from': 'embed URL on the game page',
                    'embed': embed_of(s),
                    'previous_source': row.get('source'),
                    'checked_at': datetime.date.today().isoformat(),
                }
                row['source'] = prov
                changed.append(s)
    after = collections.Counter(r.get('source') for r in rows)
    if not check:
        with open(REG, 'w', encoding='utf-8') as f:
            json.dump(reg, f, ensure_ascii=False, indent=2)
            f.write('\n')
    print('game pages: %d   registry rows: %d' % (len(slugs), len(rows)))
    print('rows whose source disagrees with the page embed: %d' % len(bad))
    for k, v in collections.Counter((b[1], b[2]) for b in bad).most_common():
        print('   %-24s -> %-14s %d' % (k[0], k[1], v))
    print('rows with no readable embed on the page: %d %s' % (len(noframe), noframe))
    print('pages with no registry row: %d %s' % (len(norow), norow))
    print('source before: %s' % dict(before))
    print('source after : %s' % dict(after))
    if check and bad:
        print('FAIL: registry.source must equal the embed host provider on every game page')
        return 1
    if not check:
        print('rewritten: %d rows' % len(changed))
    return 0

if __name__ == '__main__':
    sys.exit(main())

#!/usr/bin/env python3
"""Apply play/access rules to home, All Games and category cards, independent of robots."""
from functools import lru_cache
import json
from pathlib import Path
import re
import sys
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = 'https://boxgames.online'
LANGS = ('', 'ar/', 'fr/')
GAME = re.compile(r'/(?:(ar|fr)/)?game/([a-z0-9-]+)/?')
CARD = re.compile(r'<a\b(?=[^>]*\bclass\s*=\s*["\'][^"\']*\bb2-c\b)[^>]*>.*?</a\s*>', re.I | re.S)
LIST_LINK = re.compile(r'<li\b[^>]*>\s*<a\b[^>]*>[^<]*</a\s*>\s*</li\s*>', re.I | re.S)
HREF = re.compile(r'\bhref\s*=\s*(["\'])(.*?)\1', re.I | re.S)
ROBOTS = re.compile(r'<meta\b(?=[^>]*\bname\s*=\s*["\']robots["\'])(?=[^>]*\bcontent\s*=\s*["\'][^"\']*\bnoindex\b)[^>]*>', re.I)


@lru_cache(maxsize=1)
def published_slugs():
    reg = json.loads((ROOT / 'registry.json').read_text(encoding='utf-8'))
    rows = reg.get('games', reg) if isinstance(reg, dict) else reg
    if isinstance(rows, dict):
        rows = rows.values()
    return {r['slug'] for r in rows if isinstance(r, dict) and r.get('status') == 'published'}


@lru_cache(maxsize=1)
def policy():
    return json.loads((ROOT / 'tools/gen/listing_policy.json').read_text(encoding='utf-8'))


@lru_cache(maxsize=None)
def eligible(slug, lang=''):
    """A game can be listed while it is held out of search indexing."""
    p = policy()
    if slug in p['blocked']:
        return False
    if slug not in p['released_pending_play'] and slug not in published_slugs():
        return False
    return (ROOT / lang / 'game' / slug / 'index.html').is_file()


@lru_cache(maxsize=None)
def indexable(slug, lang=''):
    page = ROOT / lang / 'game' / slug / 'index.html'
    return eligible(slug, lang) and not ROBOTS.search(page.read_text(encoding='utf-8').split('</head>', 1)[0])


def target(url, page_url):
    u = urlsplit(urljoin(page_url, url))
    if u.hostname != 'boxgames.online':
        return None
    m = GAME.fullmatch(u.path)
    return (m[2], m[1] or '') if m else None


def listing_paths():
    for lang in LANGS:
        yield ROOT / lang / 'index.html'
        yield ROOT / lang / 'games/index.html'
        yield from sorted((ROOT / lang / 'category').glob('*/index.html'))


def clean_listings(write=True):
    removed = set()
    cards = text_links = 0
    for path in listing_paths():
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT).as_posix().removesuffix('index.html')
        page_url = f'{ORIGIN}/{rel}'
        old = path.read_text(encoding='utf-8')

        def filter_link(match, text=False):
            nonlocal cards, text_links
            href = HREF.search(match[0])
            game = target(href[2], page_url) if href else None
            if game and not eligible(*game):
                removed.add(game[0])
                if text:
                    text_links += 1
                else:
                    cards += 1
                return ''
            return match[0]

        new = CARD.sub(filter_link, old)
        # Category pages also carry a plain discoverability list outside their grid.
        if '/category/' in page_url:
            new = LIST_LINK.sub(lambda m: filter_link(m, text=True), new)
        if write and new != old:
            path.write_text(new, encoding='utf-8')
    return cards, text_links, sorted(removed)


def main():
    check = '--check' in sys.argv
    cards, links, slugs = clean_listings(write=not check)
    print(f'Listing visibility: {cards} cards, {links} category text links, {len(slugs)} slugs' + (' (--check)' if check else ' removed'))
    if slugs:
        print(' '.join(slugs))
    return int(check and bool(cards or links))


if __name__ == '__main__':
    sys.exit(main())

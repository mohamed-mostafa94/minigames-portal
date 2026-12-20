"""Get the full localized game category name from its own category index."""
from functools import lru_cache
from html import unescape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]


@lru_cache(maxsize=None)
def category_label(lang, slug):
    if not re.fullmatch(r'[a-z0-9-]+', slug) or lang not in ('en','ar','fr'):
        raise ValueError('invalid category or language')
    prefix = '' if lang == 'en' else f'/{lang}'
    href = f'{prefix}/category/{slug}/'
    src = (ROOT / href.strip('/') / 'index.html').read_text(encoding='utf-8')
    chip = re.search(r'<a class="b2-ch\s+on" href="' + re.escape(href) + r'"><span>([^<>]+)</span>', src)
    if chip:
        return unescape(chip[1]).strip()
    # 20 Dec 2026 (Main): the v3 category page carries no b2-ch chip, so every metadata check that
    # needed a category label raised ValueError and stopped preflight. The page's own <h1> is the
    # category's full name on v3, and an anchor marked current for the same href is the next best.
    for pat in (r'<a[^>]+aria-current="[^"]*"[^>]+href="' + re.escape(href) + r'"[^>]*>([^<>]+)<',
                r'<a[^>]+href="' + re.escape(href) + r'"[^>]+aria-current="[^"]*"[^>]*>([^<>]+)<',
                r'<h1[^>]*>([^<>]+)</h1>'):
        m = re.search(pat, src)
        if m:
            label = unescape(m[1]).strip()
            if label:
                return label
    raise ValueError(f'missing active category label: {href}')


def catalogue_categories(root=ROOT):
    """Map existing page slugs, including canonical destinations of catalogue redirects."""
    import json
    catalogue = json.loads((root / 'tools/gen/catalogue.json').read_text(encoding='utf-8'))
    cats = {g['slug']:g['cat'] for g in catalogue['games']}
    for line in (root / '_redirects').read_text().splitlines():
        m = re.fullmatch(r'/game/([a-z0-9-]+)\* /game/([a-z0-9-]+)/ 301',line)
        if m and m[1] in cats:
            cats.setdefault(m[2],cats[m[1]])
    return cats

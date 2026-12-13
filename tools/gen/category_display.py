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
    if not chip:
        raise ValueError(f'missing active category label: {href}')
    return unescape(chip[1]).strip()

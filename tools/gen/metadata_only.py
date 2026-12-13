"""Prove existing game page changes are limited to specific presentation metadata."""
import hashlib
import json
import re
from html import unescape
from urllib.parse import urlsplit

LD = re.compile(r'(<script\b[^>]*\btype="application/ld\+json"[^>]*>)(.*?)(</script>)', re.S)
NAV = re.compile(r'(<nav\b[^>]*\bclass="crumbs"[^>]*>)(.*?)(</nav>)', re.S)
ANCHOR = re.compile(r'(<a href="([^"]+)">)([^<>]*)(</a>)')
ARTICLE = re.compile(r'<div class="article">.*?(?=<div class="faq">)', re.S)
SHARE_META = re.compile(r'^<meta (?:property="og:(?:url|title|image(?::(?:width|height|alt))?|description)"|name="(?:twitter:title|twitter:description|twitter:image(?::alt)?|description)") content="[^"<>]*">\n?', re.M)
TITLE = re.compile(r'<title>.*?</title>', re.S)


def nodes(data):
    return data if isinstance(data, list) else data.get('@graph', [data])


ARROW_CHIP = re.compile(r'(<span class="chip">|<div class="b2-k">)([^<>]+)(</(?:span|div)>)')
CATEGORY_FACT = re.compile(r'(<th scope="row"[^>]*>(?:Category|Genre|Catégorie|الفئة|التصنيف)</th><td[^>]*>)([^<>]+)(</td>)')


ARROW_FACT = CATEGORY_FACT


def proof(old, new, slug=None, category=None):
    """Return (field count, article hash), or None to require normal preflight."""
    a, b = ARTICLE.search(old), ARTICLE.search(new)
    if bool(a) != bool(b) or (a and a[0] != b[0]):
        return None
    fields = set()

    def mask(page, side):
        def add(key, value):
            side[key] = value
            fields.add(key)

        def meta(m):
            key, value = m[0].strip().split(' content=', 1)
            if key in side:
                raise ValueError('duplicate metadata')
            add(key, value)
            return ''

        def nav(m):
            i = 0
            def label(a):
                nonlocal i
                i += 1
                if i > 2:
                    return a[0]
                add(('breadcrumb-label', i), a[3])
                return a[1] + a[4]
            val = ANCHOR.sub(label, m[2]); arrows = ''.join(c for c in val if c in '‹›')
            add('breadcrumb-separators', arrows)
            return m[1] + re.sub(r'(?<=>) [‹›] (?=<)', ' | ', val) + m[3]

        ld_index = 0
        def ld(m):
            nonlocal ld_index
            ld_index += 1
            data = json.loads(m[2]); graph = nodes(data)
            for j, item in enumerate(graph):
                if item.get('@type') == 'VideoGame':
                    for k in ('genre', 'description'):
                        if k in item: add((ld_index,j,k),item.pop(k))
                elif item.get('@type') == 'BreadcrumbList':
                    for i, crumb in enumerate(item.get('itemListElement', [])):
                        if crumb.get('position') in (1,2) and 'name' in crumb:
                            add((ld_index,j,'crumb',i),crumb.pop('name'))
            return m[1] + json.dumps(data, sort_keys=True, ensure_ascii=False) + m[3]

        if category:
            for pat in ((ARROW_CHIP, CATEGORY_FACT) if slug == 'arrowmiz' else (CATEGORY_FACT,)):
                index = 0
                def category_field(m):
                    nonlocal index
                    index += 1
                    add(('visible-category-label', pat.pattern, index), unescape(m[2]))
                    return m[1]+m[3]
                page = pat.sub(category_field, page)
        def title(m):
            add('page-title', m[0])
            return ''
        return LD.sub(ld, NAV.sub(nav, SHARE_META.sub(meta, TITLE.sub(title, page))))

    previous, current = {}, {}
    try:
        if mask(old, previous) != mask(new, current):
            return None
    except (ValueError, TypeError, AttributeError):
        return None
    if any(isinstance(k,tuple) and k[0] == 'visible-category-label'
           and previous.get(k) != current.get(k) and current.get(k) != category for k in fields):
        return None
    count = sum(previous.get(k) != current.get(k) for k in fields)
    return count, hashlib.sha256((a[0] if a else "").encode()).hexdigest()

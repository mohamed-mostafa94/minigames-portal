#!/usr/bin/env python3
"""Point every game page's breadcrumb at the category the catalogue lists it in,
in the page's own language, with the category's own name as the label.

Three faults on disk, all in the same two links:

  * the crumb label said one thing and the link went somewhere else
    ("Puzzle" pointing at /category/puzzle/ was harmless; "Fun" pointing at
    /games/ was not, and 10 games had the crumb naming a different category
    from the "More in" block);
  * on Arabic and French pages the crumb link left the language and went to the
    English category (9 games x 2 languages);
  * labels were the short form ("Puzzle", "ألغاز", "سباق") where the category
    page calls itself "Puzzle & brain", "ألغاز وذكاء", "سباقات".

The category pages are the catalogue. This rewrites the crumb's category link
and its label from them, and keeps the JSON-LD BreadcrumbList in step.

    python3 tools/gen/fix_crumbs.py            # report
    python3 tools/gen/fix_crumbs.py --write    # apply
"""
import argparse
import json
import pathlib
import re
import sys
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {'en': ('game', ''), 'ar': ('ar/game', 'ar'), 'fr': ('fr/game', 'fr')}


def catalogue():
    listing = {'en': defaultdict(set), 'ar': defaultdict(set), 'fr': defaultdict(set)}
    names = {'en': {}, 'ar': {}, 'fr': {}}
    for lang, (tree, pfx) in LANGS.items():
        for p in (ROOT / pfx / 'category').glob('*/index.html'):
            h = p.read_text(encoding='utf-8')
            slug = '/category/%s/' % p.parent.name
            for m in re.finditer(r'href="[^"]*?/game/([^/"]+)/"', h):
                listing[lang][m.group(1)].add(slug)
            for m in re.finditer(r'<a class="b2-ch[^"]*" href="([^"]+)"><span>(.*?)</span><b>', h):
                s = re.sub(r'^/(ar|fr)/', '/', m.group(1))
                if s.startswith('/category/'):
                    names[lang][s] = re.sub(r'<[^>]+>', '', m.group(2)).strip()
    return listing, names


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--only', default='')
    args = ap.parse_args()
    only = {s.strip() for s in args.only.split(',') if s.strip()}

    listing, names = catalogue()
    changed = skipped = 0
    for lang, (tree, pfx) in LANGS.items():
        for p in sorted((ROOT / tree).glob('*/index.html')):
            slug = p.parent.name
            if only and slug not in only:
                continue
            cats = listing[lang].get(slug) or set()
            if len(cats) != 1:
                if cats:
                    skipped += 1
                continue
            target = next(iter(cats))
            name = names[lang].get(target)
            if not name:
                skipped += 1
                continue
            html = p.read_text(encoding='utf-8')
            m = re.search(r'(<nav class="crumbs"[^>]*>)(.*?)(</nav>)', html, re.S)
            if not m:
                continue
            inner = m.group(2)
            links = list(re.finditer(r'<a href="([^"]+)">(.*?)</a>', inner, re.S))
            if len(links) < 2:
                continue
            a = links[1]
            href, label = a.group(1), re.sub(r'<[^>]+>', '', a.group(2)).strip()
            cur = re.sub(r'^/(ar|fr)/', '/', re.sub(r'^https?://[^/]+', '', href))
            ld_name = None
            for lm in re.finditer(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', html, re.S):
                try:
                    ld = json.loads(lm.group(1))
                except Exception:
                    continue
                for node in ld.get('@graph', [ld]):
                    if node.get('@type') == 'BreadcrumbList':
                        for it in node.get('itemListElement', []):
                            if it.get('position') == 2:
                                ld_name = it.get('name')
            if cur == target and label == name and (ld_name is None or ld_name == name):
                continue
            path = (('/' + pfx) if pfx else '') + target
            new_href = ('https://boxgames.online' + path) if href.startswith('http') else path
            new_a = '<a href="%s">%s</a>' % (new_href, name)
            new_inner = inner.replace(a.group(0), new_a, 1)
            new_html = html.replace(inner, new_inner, 1)
            # keep the JSON-LD BreadcrumbList in step: position 2 is the category
            def fix_ld(mm):
                try:
                    data = json.loads(mm.group(1))
                except Exception:
                    return mm.group(0)
                for node in data.get('@graph', [data]):
                    if node.get('@type') == 'BreadcrumbList':
                        for it in node.get('itemListElement', []):
                            if it.get('position') == 2:
                                it['name'] = name
                                if it.get('item'):
                                    it['item'] = new_href if new_href.startswith('http') else 'https://boxgames.online' + new_href
                return '<script type="application/ld+json">%s</script>' % json.dumps(data, ensure_ascii=False)
            new_html = re.sub(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', fix_ld, new_html, flags=re.S)
            print('  %-3s %-30s "%s" %s -> "%s" %s' % (lang, slug, label, href, name, new_href))
            if args.write:
                p.write_text(new_html, encoding='utf-8')
            changed += 1
    print('\n%d page(s) %s; %d skipped (multi-category or no name)' % (changed, 'changed' if args.write else 'would change', skipped))
    return 0 if (args.write or not changed) else 1


if __name__ == '__main__':
    sys.exit(main())

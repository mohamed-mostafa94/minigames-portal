#!/usr/bin/env python3
"""Repair game category metadata from the same catalogue and label as listings."""
import argparse
import csv
import json
import re
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
from category_display import ROOT, category_label
from metadata_only import ANCHOR, LD, NAV, ARROW_CHIP, ARROW_FACT, nodes, proof
from og_cards import fix as share_tags, audit as audit_share

KINDS = ('jsonld_genre_vs_catalog','crumb_jsonld_label','crumb_label_short_form','og_image_wrong_size')
GAME = re.compile(r'/(?:(ar|fr)/)?game/([a-z0-9-]+)/')


def repair_genre(page, label):
    def edit(m):
        data = json.loads(m[2]); changed = False
        for node in nodes(data):
            if node.get('@type') == 'VideoGame' and node.get('genre') != label:
                node['genre'] = label
                changed = True
        return m[1] + json.dumps(data, ensure_ascii=False) + m[3] if changed else m[0]
    return LD.sub(edit, page)


def repair_crumb(page, lang, category=None):
    brand = 'بوكس جيمز' if lang == 'ar' else 'Box Games'
    def edit_nav(m):
        i = 0
        def edit_link(a):
            nonlocal i
            i += 1
            label = brand if i == 1 else category if i == 2 else None
            return a[1] + escape(label) + a[4] if label else a[0]
        sep = ' ‹ ' if lang == 'ar' else ' › '
        return m[1] + re.sub(r'(?<=>) [‹›] (?=<)', sep, ANCHOR.sub(edit_link,m[2])) + m[3]
    def edit_ld(m):
        data = json.loads(m[2]); changed = False
        for item in nodes(data):
            if item.get('@type') != 'BreadcrumbList':
                continue
            for c in item.get('itemListElement', []):
                label = brand if c.get('position') == 1 else category if c.get('position') == 2 else None
                if label and c.get('name') != label:
                    c['name'] = label
                    changed = True
        return m[1] + json.dumps(data, ensure_ascii=False) + m[3] if changed else m[0]
    return LD.sub(edit_ld, NAV.sub(edit_nav,page))


def main():
    parser = argparse.ArgumentParser(); parser.add_argument('audit_csv', type=Path)
    parser.add_argument('--write',action='store_true'); args=parser.parse_args()
    cat = {r['slug']:r['cat'] for r in json.loads((ROOT/'tools/gen/catalogue.json').read_text())['games']}
    targets = {}
    with args.audit_csv.open() as f:
        for r in csv.DictReader(f):
            if r['type'] not in KINDS: continue
            url=urlsplit(r['url']); match=GAME.fullmatch(url.path)
            if url.netloc != 'boxgames.online' or not match: raise ValueError('invalid audit URL')
            lang,slug = match.groups(); targets.setdefault((lang or 'en',slug),set()).add(r['type'])
    # Include any newer Arabic breadcrumbs built while the audit was running.
    for p in (ROOT/'ar/game').glob('*/index.html'):
        nav=NAV.search(p.read_text());
        if p.parent.name in cat and nav and ('>Box Games<' in nav[0] or ' › ' in nav[0]):
            targets.setdefault(('ar',p.parent.name),set()).add('crumb_jsonld_label')
    for lang in ('en','ar','fr'):
        targets.setdefault((lang,'arrowmiz'),set()).add('arrowmiz-category')
    for (lang,slug),kinds in sorted(targets.items()):
        rel=f'{"" if lang=="en" else lang+"/"}game/{slug}/index.html'; p=ROOT/rel; old=p.read_text(); new=old
        label = category_label(lang,cat[slug]) if kinds & {'jsonld_genre_vs_catalog','crumb_label_short_form'} else None
        if 'arrowmiz-category' in kinds:
            label = category_label(lang,cat[slug])
            for pat in (ARROW_CHIP, ARROW_FACT):
                new,n = pat.subn(lambda m: m[1]+escape(label)+m[3],new)
                if n != (2 if pat is ARROW_CHIP else 1): raise ValueError(f'missing Arrowmiz category fields: {rel}')
        if kinds & {'jsonld_genre_vs_catalog','arrowmiz-category'}: new=repair_genre(new,label)
        if kinds & {'crumb_jsonld_label','crumb_label_short_form'}:
            new=repair_crumb(new,lang,label if 'crumb_label_short_form' in kinds else None)
        if 'og_image_wrong_size' in kinds: new=share_tags(new,rel)
        if new != old:
            if proof(old,new,slug=slug) is None: raise ValueError(f'non-metadata change: {rel}')
            if args.write: p.write_text(new)
            print(rel, ','.join(sorted(kinds)))
        if args.write and 'og_image_wrong_size' in kinds and audit_share([rel]):
            raise ValueError(f'invalid share card: {rel}')

if __name__ == '__main__': main()

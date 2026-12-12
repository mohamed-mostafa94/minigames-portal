#!/usr/bin/env python3
"""Make the "More in X" header and the rail under it name the same category,
and make that category the one the site's own catalogue lists the game in.

Two shapes were on disk:

  * 99 pages whose header named one category while the rail listed another.
    The rail was right (it matched the category page), so only the header moves.
  * 24 pages where header and rail agreed with each other but not with the
    catalogue - a Shooting rail on a Strategy page. There the rail is rebuilt
    from a page that already carries the correct category's rail, minus the
    game whose page this is, and the header follows it.

The category pages are the catalogue: a game is in the category whose page links
it. The info strip's Category row is corrected at the same time so the table
cannot contradict the header again.

    python3 tools/gen/fix_more_in_head.py            # report
    python3 tools/gen/fix_more_in_head.py --write    # apply
"""
import argparse
import pathlib
import re
import sys
from collections import Counter, defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {'en': ('game', ''), 'ar': ('ar/game', 'ar'), 'fr': ('fr/game', 'fr')}
MORE = {'en': 'More in', 'ar': 'المزيد في', 'fr': 'Plus de'}
CATLABEL = {'en': 'Category', 'ar': 'التصنيف', 'fr': 'Catégorie'}
NEXT = {'en': 'Next up', 'ar': 'التالي', 'fr': 'À suivre'}


def scan():
    listing = {'en': defaultdict(set), 'ar': defaultdict(set), 'fr': defaultdict(set)}
    names = {'en': {}, 'ar': {}, 'fr': {}}
    pages = {}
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
        for p in sorted((ROOT / tree).glob('*/index.html')):
            h = p.read_text(encoding='utf-8')
            m = re.search(r'<div class="b2-nxhead">(.*?)</div>', h, re.S)
            head = None
            if m:
                a = re.search(r'href="([^"]+)"', m.group(1))
                head = re.sub(r'^/(ar|fr)/', '/', a.group(1)) if a else None
            m2 = re.search(r'<div class="b2-nx">(.*?)</div>', h, re.S)
            rail = m2.group(0) if m2 else None
            labs = Counter(re.findall(r'<i>(.*?)</i>', rail)) if rail else Counter()
            pages[(lang, p.parent.name)] = {'path': p, 'html': h, 'head': head, 'rail': rail,
                                            'labs': labs, 'dir': tree}
    return listing, names, pages


def rail_slug(lang, labs, name2slug):
    if not labs:
        return None
    return name2slug[lang].get(labs.most_common(1)[0][0].strip().lower())


def tiles_of(rail):
    """slug -> the <a> block for that tile"""
    out = {}
    for m in re.finditer(r'<a href="([^"]*?/game/([^/"]+)/)">.*?</a>', rail or '', re.S):
        out.setdefault(m.group(2), m.group(0))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--only', default='')
    args = ap.parse_args()
    only = {s.strip() for s in args.only.split(',') if s.strip()}

    listing, names, pages = scan()
    name2slug = {l: {v.strip().lower(): k for k, v in names[l].items()} for l in names}

    # donor rails: the longest correct rail per (lang, category)
    donors = {}
    for (lang, slug), d in pages.items():
        rs = rail_slug(lang, d['labs'], name2slug)
        if rs and rs in (listing[lang].get(slug) or set()) and d['rail']:
            n = d['labs'].total()
            if (lang, rs) not in donors or n > donors[(lang, rs)][0]:
                donors[(lang, rs)] = (n, d['rail'])

    plan = []
    for (lang, slug), d in sorted(pages.items()):
        cats = listing[lang].get(slug) or set()
        if not cats or len(cats) > 1:
            continue
        target = next(iter(cats))
        rs = rail_slug(lang, d['labs'], name2slug)
        short = d['labs'].total() < 0.5 * len(listing[lang][slug] and [g for g in listing[lang] if target in listing[lang][g]])
        if d['head'] == target and rs == target and not short:
            continue
        plan.append((lang, slug, d['head'], rs, target))

    changed = 0
    for lang, slug, head, rs, target in plan:
        if only and slug not in only:
            continue
        d = pages[(lang, slug)]
        html = d['html']
        name = names[lang].get(target)
        if not name:
            print('  SKIP %-3s %-30s no name for %s' % (lang, slug, target))
            continue
        note = []
        # 1. rebuild the rail when it lists another category
        if rs != target or d['labs'].total() < 0.5 * len([g for g in listing[lang] if target in listing[lang][g]]):
            donor = donors.get((lang, target))
            if not donor:
                print('  SKIP %-3s %-30s no donor rail for %s' % (lang, slug, target))
                continue
            frag = tiles_of(donor[1])
            order = [m.group(2) for m in re.finditer(r'<a href="([^"]*?/game/([^/"]+)/)">', donor[1], re.S)]
            keep = [s for s in dict.fromkeys(order) if s != slug]
            new_rail = '<div class="b2-nx">' + ''.join(frag[s] for s in keep) + '</div>'
            html = html.replace(d['rail'], new_rail, 1)
            note.append('rail rebuilt from %s (%d tiles)' % (target, len(keep)))
        # 2. the header
        m = re.search(r'<div class="b2-nxhead">(.*?)</div>', html, re.S)
        inner = m.group(1)
        a = re.search(r'<a href="([^"]+)">(.*?)</a>', inner, re.S)
        new_href = (('/' + LANGS[lang][1]) if LANGS[lang][1] else '') + target
        new_a = '<a href="%s">%s %s</a>' % (new_href, MORE[lang], name)
        if a:
            html = html.replace(a.group(0), new_a, 1)
        else:
            # the header shipped with no link at all (mudslide-mayhem): build it
            html = html.replace(m.group(0), '<div class="b2-nxhead"><span>%s</span>%s</div>'
                                % (NEXT[lang], new_a), 1)
            note.append('header had no link')
        # 3. the info strip's Category row
        html = re.sub(r'(<b>[^<]*(?:%s)[^<]*</b><span>)(.*?)(</span>)' % CATLABEL[lang],
                      lambda mm: mm.group(1) + name + mm.group(3), html, count=1)
        print('  %-3s %-30s head %s -> %s%s' % (lang, slug, head, target,
                                                 ('; ' + '; '.join(note)) if note else ''))
        if args.write:
            d['path'].write_text(html, encoding='utf-8')
        changed += 1

    print('\n%d page(s) %s of %d in the plan' % (changed, 'changed' if args.write else 'would change', len(plan)))
    return 0 if (args.write or not plan) else 1


if __name__ == '__main__':
    sys.exit(main())

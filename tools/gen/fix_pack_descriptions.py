#!/usr/bin/env python3
"""A pack page must describe its own game, not the page it was built from.

Every pack page inherited the donor's meta description, so 155 games told readers and
every share preview that they were a World War 2 strategy game, in all three languages.
Nothing here is invented: the game's own title, its own category from the catalogue, and
the platform it really runs on. The writer's copy replaces this when it lands.
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
CAT_EN = {'arcade': 'arcade', 'puzzle': 'puzzle', 'action': 'action', 'sports': 'sports',
          'racing': 'racing', 'shooting': 'shooting', 'strategy': 'strategy',
          'two-player': 'two-player'}
CAT_AR = {'arcade': 'أركيد', 'puzzle': 'ألغاز', 'action': 'أكشن', 'sports': 'رياضة',
          'racing': 'سباقات', 'shooting': 'رماية', 'strategy': 'استراتيجية',
          'two-player': 'لاعبين'}
CAT_FR = {'arcade': 'arcade', 'puzzle': 'réflexion', 'action': 'action', 'sports': 'sport',
          'racing': 'course', 'shooting': 'tir', 'strategy': 'stratégie',
          'two-player': 'deux joueurs'}
DONOR = [re.compile(r'A World War 2 strategy game: lead the German push east or defend the Soviet side\.'),
         re.compile(r'لعبة استراتيجية من الحرب العالمية الثانية[^"<]*'),
         re.compile(r'Stratégie de la Seconde Guerre mondiale[^"<]*')]


def title_of(g, lang):
    t = g.get('title')
    return (t.get(lang) if isinstance(t, dict) else t) or g['slug'].replace('-', ' ').title()


def texts(g):
    c = g.get('cat') or 'arcade'
    return {
        'en': "%s is a free %s game that runs in your browser on phone and desktop. "
              "No download and no install." % (title_of(g, 'en'), CAT_EN.get(c, c)),
        'ar': "%s لعبة %s مجانية تعمل في المتصفح على الهاتف والحاسوب، بدون تحميل وبدون تثبيت."
              % (title_of(g, 'ar'), CAT_AR.get(c, 'أركيد')),
        'fr': "%s est un jeu %s gratuit qui se joue dans le navigateur, sur téléphone et sur "
              "ordinateur, sans téléchargement ni installation." % (title_of(g, 'fr'), CAT_FR.get(c, 'arcade')),
    }


def main():
    games = {g['slug']: g for g in json.loads((ROOT / 'tools/gen/catalogue.json').read_text(encoding='utf-8'))['games']}
    gone = set(json.loads((ROOT / 'tools/gen/removed_slugs.json').read_text(encoding='utf-8')))
    packs = set(json.loads((ROOT / 'tools/gen/pack_rows.json').read_text(encoding='utf-8'))) - gone
    changed = 0
    for slug in sorted(packs):
        g = games.get(slug)
        if not g:
            continue
        T = texts(g)
        for base, lang in (('game', 'en'), ('ar/game', 'ar'), ('fr/game', 'fr')):
            p = ROOT / base / slug / 'index.html'
            if not p.exists():
                continue
            s = p.read_text(encoding='utf-8', errors='ignore')
            o = s
            s = re.sub(r'(<meta property="og:description" content=")[^"]*(")',
                       lambda m: m.group(1) + T[lang] + m.group(2), s)
            s = re.sub(r'(<meta name="description" content=")[^"]*(")',
                       lambda m: m.group(1) + T[lang] + m.group(2), s)
            for rx in DONOR:
                s = rx.sub(T[lang], s)
            if s != o:
                p.write_text(s, encoding='utf-8')
                changed += 1
    print('fix_pack_descriptions: %d pack pages rewritten across %d games' % (changed, len(packs)))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())

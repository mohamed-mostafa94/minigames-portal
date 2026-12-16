"""The four games a phone visitor gets offered when the page they landed on needs a keyboard.

Main, 16 Dec 2026: on a keyboard-only page a phone gets a false promise (turn the phone sideways)
and nothing to do. This writes assets/mobile-picks.json: for each category, the first four games
whose card is not marked PC-only, with the title the listing already carries.
"""
import json, os, re, glob, html

OUT = 'assets/mobile-picks.json'
picks = {}
for p in sorted(glob.glob('category/*/index.html')):
    cat = os.path.basename(os.path.dirname(p))
    s = open(p, encoding='utf-8').read()
    got = []
    for m in re.finditer(r'<a[^>]*class="([^"]*)"[^>]*href="/game/([^/"]+)/"[^>]*>(.*?)</a>', s, re.S):
        cls, slug, inner = m.group(1), m.group(2), m.group(3)
        if 'kb' in cls.split():
            continue
        if any(g['slug'] == slug for g in got):
            continue
        t = re.search(r'title="([^"]+)"', m.group(0)) or re.search(r'alt="([^"]+)"', inner)
        got.append({'slug': slug, 'title': html.unescape(t.group(1)) if t else slug.replace('-', ' ').title()})
        if len(got) == 4:
            break
    picks[cat] = got
json.dump(picks, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('build_mobile_picks: %d categories, %d games' % (len(picks), sum(len(v) for v in picks.values())))
for k, v in picks.items():
    print('  ', k, [g['slug'] for g in v])

#!/usr/bin/env python3
"""Render one standalone game page (single HTML file, AR+EN toggle) from its record."""
import json, os, sys, html
HERE = os.path.dirname(__file__)
DATA = os.path.join(HERE, '..', '..', 'data', 'games')
TPL = os.path.join(HERE, 'templates', 'standalone.html')

def build(rec):
    data = {}
    for lang in ('en', 'ar'):
        data[lang] = {
            'title': rec['title'][lang], 'h1': rec['h1'][lang], 'desc': rec['description'][lang],
            'name': rec['name'][lang], 'sections': rec['sections'][lang],
        }
    return {
        '{{DATA_JSON}}': json.dumps(data, ensure_ascii=False),
        '{{COVER}}': rec['cover']['src'],
        '{{EMBED}}': rec['embed'].get('standalone_embed') or (
            '/play-ext/?u=%s&t=%s&w=960&h=540&nr=1' % (rec['embed']['game_url'].replace('&', '%26').replace('?', '%3F').replace(':', '%3A').replace('/', '%2F'), rec['name']['en'].replace(' ', '+'))),
        '{{SLUG}}': rec['slug'],
    }

def main():
    slug = sys.argv[1]
    out = sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == '--out' else 'standalone/%s.html' % slug
    rec = json.load(open(os.path.join(DATA, slug + '.json'), encoding='utf-8'))
    page = open(TPL, encoding='utf-8').read()
    for k, v in build(rec).items():
        page = page.replace(k, v)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(page)
    print('wrote %s (%d bytes)' % (out, len(page)))

if __name__ == '__main__':
    main()

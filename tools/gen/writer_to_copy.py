#!/usr/bin/env python3
"""Turn a writer's markdown file into the tmpcopy/<slug>/{en,ar,fr}.txt copy files.

    python3 tools/gen/writer_to_copy.py /downloads/74-head-ball-....md <slug>

The writer file carries three language blocks, each with a meta title, a meta description, an
h1, h2 sections and an FAQ whose questions are h3s. This copies those words into the page's own
shape: h2 -> <h2 class="sec">, the h1 becomes the page h1, the FAQ questions become <details>.
Nothing is rewritten.
"""
import pathlib
import re
import sys

HEADS = {'English': 'en', 'العربية': 'ar', 'Français': 'fr'}


def split_langs(text):
    out, cur = {}, None
    for line in text.splitlines():
        m = re.match(r'^## (English|العربية|Français)\s*$', line)
        if m:
            cur = HEADS[m.group(1)]
            out[cur] = []
            continue
        if cur is not None:
            out[cur].append(line)
    return {k: '\n'.join(v) for k, v in out.items()}


def convert(body):
    mt = re.search(r'<strong>Meta title:</strong>\s*(.*?)</p>', body, re.S)
    md = re.search(r'<strong>Meta description:</strong>\s*(.*?)</p>', body, re.S)
    if not (mt and md):
        raise SystemExit('no meta title or description')
    title = re.sub(r'<[^>]+>', '', mt.group(1)).strip()
    desc = re.sub(r'<[^>]+>', '', md.group(1)).strip()
    hm = re.search(r'<h1>(.*?)</h1>', body, re.S)
    h1 = re.sub(r'<[^>]+>', '', hm.group(1)).strip() if hm else title
    rest = body[hm.end():] if hm else body
    # the FAQ is the section that holds h3 questions: find the nearest h2 before the first h3
    first_h3 = rest.find('<h3>')
    art, faq = rest, ''
    if first_h3 >= 0:
        heads = [m for m in re.finditer(r'<h2>.*?</h2>', rest, re.S) if m.end() <= first_h3]
        if heads:
            h = heads[-1]
            art, faq = rest[:h.start()], rest[h.end():]
    art = art.replace('<h2>', '<h2 class="sec">')
    items = re.findall(r'<h3>(.*?)</h3>\s*(<p>.*?</p>)', faq, re.S)
    det = '\n'.join('<details><summary>%s</summary>%s</details>' % (q.strip(), a.strip()) for q, a in items)
    return title, desc, h1, art.strip(), det.strip(), len(items)


def main(src, slug):
    text = pathlib.Path(src).read_text(encoding='utf-8')
    out = pathlib.Path('tmpcopy') / slug
    out.mkdir(parents=True, exist_ok=True)
    for lang, body in split_langs(text).items():
        title, desc, h1, art, det, n = convert(body)
        (out / (lang + '.txt')).write_text(
            '==TITLE\n%s\n==DESC\n%s\n==LEDE\n%s\n==ALT\n%s\n==ARTICLE\n%s\n==FAQ\n%s\n'
            % (title, desc, desc, slug.replace('-', ' '), art, det), encoding='utf-8')
        print('%s: faq %d, article %d chars, h1 %s' % (lang, n, len(art), h1[:50]))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])

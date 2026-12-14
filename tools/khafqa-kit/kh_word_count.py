#!/usr/bin/env python3
"""kh_word_count.py — عدّاد كلمات المتن بتعريف الوثيقة (§0.7 / §0.13، 8 ديسمبر 2026).

المتن = كل النص المنشور ما عدا:
  - بلوك الأرقام (.kh-summary)
  - بلوك المحرر: .kh-added (المعتمد) · .kh-add · .kh-editor · .kh-editor-note ·
    .kh-editor-block · .kh-added-t  (الأسماء الفعلية على الموقع — جرد 8 ديسمبر)
  - الجداول (table)
  - بلوك المصادر: عنوان «المصادر» والليستة اللي بعده بس (v2، 9 ديسمبر 2026 —
    سطور مراجع مش نثر). سطر الكريدت والمراجعة وأي فقرة نثر بعد العنوان بتفضل
    محسوبة زي الأول، عشان حد الكلمات ما يتغيرش على البوستات الجديدة.
الليد وعناوين h2 والفقرات والليستات وسطر الكريدت وسطر Related داخلة في العد.

الرقم المعتمد هو body. **الأداة دي بتعدّ بس ومش بتفرض حد: مفيش رفض ومفيش exit غير 0
(إلا محتوى فاضي = 2).** القاعدة اللي بتتطبق فعلاً على خفقة: **900–1500 كلمة على body**
(Main، 14 ديسمبر 2026). الـ550–750 اللي كان مكتوب هنا قبل كده غلط: ده رقم أداة قديمة
مش قاعدة الموقع، ولو حد قراه كحد أقصى كان هيمنع مقالات صح. البوابة اللي بتفرض حد هي
`rest_publish.py`، مش الأداة دي.

Usage:
  python3 kh_word_count.py --post 2835
  python3 kh_word_count.py --html-file page.html
  python3 kh_word_count.py --post 2835 --no-bs4     # force the stdlib counter

مقال مجدول (future/draft) مش بيتقرا بـ--post: الـREST العام بيرجع 401. خد
الـcontent.raw واحفظه HTML واقيس بـ--html-file.
Exit: 0 ok, 2 bad input.
"""
import argparse
import json
import re
import sys
import urllib.request

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                    '(KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      'Cache-Control': 'no-cache'}
DROP_CLASSES = {'kh-summary', 'kh-added', 'kh-add', 'kh-editor', 'kh-editor-note',
                'kh-editor-block', 'kh-added-t'}
# selector list built FROM the set above — one source of truth for both engines
DROP_SELECTORS = tuple('.' + c for c in sorted(DROP_CLASSES)) + ('table',)
VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'col', 'area', 'base', 'wbr'}


def _classes(attrs):
    for k, v in attrs:
        if k == 'class' and v:
            return set(v.split())
    return set()


def count_stdlib(html):
    """Counter with no third-party dependency (html.parser only)."""
    from html.parser import HTMLParser

    class P(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.stack = []          # list of bool: True = skip this element's text
            self.all_words = 0
            self.body_words = 0
            self.dropped = 0
            self._in = None

        def handle_starttag(self, tag, attrs):
            if tag in VOID:
                return
            skip = tag == 'table' or bool(_classes(attrs) & DROP_CLASSES)
            self.stack.append(skip)

        def handle_endtag(self, tag):
            if tag in VOID:
                return
            if self.stack:
                self.stack.pop()

        def handle_data(self, data):
            n = len(data.split())
            if not n:
                return
            self.all_words += n
            if any(self.stack):
                self.dropped += n
            else:
                self.body_words += n

    p = P()
    p.feed(html)
    return {'total': p.all_words, 'body': p.body_words, 'dropped': p.dropped,
            'engine': 'stdlib'}


def count_bs4(html):
    from bs4 import BeautifulSoup
    s = BeautifulSoup(html, 'html.parser')
    total = len(s.get_text(' ').split())
    dropped = 0
    for sel in DROP_SELECTORS:
        for tag in s.select(sel):
            dropped += len(tag.get_text(' ').split())
            tag.decompose()
    return {'total': total, 'body': len(s.get_text(' ').split()), 'dropped': dropped,
            'engine': 'bs4'}


def strip_sources(html):
    """(html without the sources block, words inside that block).

    v2 (9 Dec 2026): the visible sources list is references, not prose. Dropped:
    the h2 titled المصادر/المصدر/Sources plus the ul/ol that follows it. Nothing
    else moves - the credit line, the review line and any prose paragraph after
    the heading stay in the count exactly as before, so the floor means the
    same thing it meant when the posts were published.
    """
    m = re.search(r'<h2[^>]*>[^<]*?(?:المصادر|المصدر|Sources)[^<]*?</h2>', html, re.I)
    if not m:
        return html, 0
    rest = html[m.end():]
    lm = re.match(r'\s*<(ul|ol)\b', rest)
    if lm:
        close = '</%s>' % lm.group(1)
        idx = rest.find(close)
        end = m.end() + idx + len(close) if idx != -1 else len(html)
    else:
        end = m.end()
    block = html[m.start():end]
    words = len(re.sub(r'<[^>]+>', ' ', block).split())
    return html[:m.start()] + html[end:], words


def count(html, prefer_bs4=True):
    body_html, src_words = strip_sources(html)
    r = None
    if prefer_bs4:
        try:
            r = count_bs4(body_html)
        except ImportError:
            r = None
    if r is None:
        r = count_stdlib(body_html)
    if src_words:
        r['total'] += src_words
        r['dropped'] += src_words
    r['sourcesDropped'] = src_words
    return r


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--post', type=int)
    ap.add_argument('--html-file')
    ap.add_argument('--no-bs4', action='store_true')
    a = ap.parse_args()
    if a.post:
        url = ('https://khafqa.com/wp-json/wp/v2/posts/%d?_fields=id,link,content&_=%d'
               % (a.post, 0))
        try:
            r = json.load(urllib.request.urlopen(
                urllib.request.Request(url, headers=UA), timeout=60))
        except Exception as e:
            print('ERROR: cannot fetch post %d (%s)' % (a.post, e))
            return 2
        html, ref = r['content']['rendered'], r.get('link', '')
    elif a.html_file:
        html, ref = open(a.html_file, encoding='utf-8').read(), a.html_file
    else:
        print('ERROR: give --post <id> or --html-file <path>')
        return 2
    if not html.strip():
        print('ERROR: empty content')
        return 2
    c = count(html, prefer_bs4=not a.no_bs4)
    print('total %d | body %d | dropped %d | src %d | %s | %s'
          % (c['total'], c['body'], c['dropped'], c.get('sourcesDropped', 0),
             c['engine'], ref))
    return 0


if __name__ == '__main__':
    sys.exit(main())

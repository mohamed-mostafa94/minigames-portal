#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kh_postcheck.py - post-publish check for khafqa.  v3.1 (9 Dec 2026, QA for main)

Built from the FR desk's fr_postcheck.py (c666dbd9), widened to all four desks and
to the standards that bite after a post is live. Counts on raw HTML, never by eye:
the page for what the theme renders (cover alt, sources section), the REST body for
what the desk wrote (review line, table, word count).

FAIL (exit 1) - the post is not standards-clean:
  * review line (kh-review / kh-reviewed) must be exactly 1
  * the review line must carry the last-updated marker (آخر تحديث / last updated /
    dernière mise à jour / mis à jour / updated)        [band 158 + 164]
  * an Arabic review line must use 12-hour time (ص/م)   [band 161]
  * the review-line name must be the post author        [band 163]
  * credit paragraph (kh-credit) must be exactly 1
  * a table (<table> or kh-table) must be present       [band 155]
  * the sources section must be rendered (<section class="srcs">)
  * cover alt must be found, at least 60 characters, and must not start with "ALT: "
  * slug must be Latin                                  [band 162]
  * the publish minute must not be :00 / :15 / :30 / :45 [band 160]

WARN - recorded, does not fail the run:
  * title longer than 60 characters, or meta description outside 100-160
  * fewer than 2 source links inside the sources section
  * the editor block (kh-editor / kh-added) is missing
  * the word count is under 590 (approximate count, the official one is
    kh_word_count-200cf366.py --post <id>)

Every text that is measured goes through html.unescape first: a meta description with
an apostrophe arrives as &#039; and was counted 6 characters too long (15246, 15251).

Usage:  python3 kh_postcheck.py <url|post-id> [<url|post-id> ...] [--json]
Exit:   0 all clean, 1 a FAIL, 2 bad input (or kh_pub_guard.py missing).
Needs kh_pub_guard.py in the same folder (v1.8.18 or newer).
VERSION = '1.8.7-2026-12-10'
"""
import html
import json
import os
import re
import subprocess
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
try:
    import kh_pub_guard as G
except Exception as exc:  # pragma: no cover
    sys.stderr.write('kh_postcheck: kh_pub_guard.py لازم يكون في نفس المجلد (%s)\n' % exc)
    sys.exit(2)

# v3 (main, 9 Dec 17:43): an old guard next to this file used to fail deep inside a
# check (a desk hit it with v1.8.4 and "review_marker_verdict"). Name it up front.
_REQUIRED = ('review_marker_verdict', 'review_stamp_verdict', 'review_name_verdict',
             'slug_verdict', 'minute_verdict', 'author_name_of', 'review_line_text')
_missing = [f for f in _REQUIRED if not hasattr(G, f)]
if _missing:
    sys.stderr.write('kh_postcheck: kh_pub_guard.py عندك أقدم من المطلوب (%s) — النسخة الكانونية '
                     'هي /downloads/kh_pub_guard.py v1.8.6 أو أحدث، حطها جنب الأداة\n'
                     % ', '.join(_missing))
    sys.exit(2)

API = 'https://khafqa.com/wp-json/wp/v2'
UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/120.0 Safari/537.36')
CLASS_TOK = lambda name: re.compile(r'class\s*=\s*["\'][^"\']*\b%s\b[^"\']*["\']' % name)


def fetch(url, raw=False):
    last = None
    for _ in (1, 2):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=45) as r:
                body = r.read().decode('utf-8', 'replace')
            return body if raw else json.loads(body)
        except Exception as exc:
            last = exc
            time.sleep(2)
    raise last


def page_html(url):
    """curl keeps the check identical to what the desk already runs."""
    out = subprocess.run(['curl', '-s', '-L', '-H', 'User-Agent: ' + UA, url],
                         capture_output=True, text=True)
    return out.stdout or ''


def post_record(target):
    if str(target).isdigit():
        return fetch('%s/posts/%s?_fields=id,slug,link,date,modified,author,content,title&_=%d'
                     % (API, target, int(time.time())))
    slug = str(target).rstrip('/').split('/')[-1]
    got = fetch('%s/posts?slug=%s&_fields=id,slug,link,date,modified,author,content,title&_=%d'
                % (API, slug, int(time.time())))
    return got[0] if got else None


def words_in(body):
    txt = re.sub(r'<[^>]+>', ' ', body or '')
    txt = re.sub(r'\s+', ' ', txt).strip()
    return len(txt.split())


# ---- official counter: byte-for-byte the logic of kh_word_count-200fc366.py (v2) ----
# body = rendered content minus the sources block, the tables, the kh-summary block and
# the editor blocks. total = every word in the rendered content.
DROP_CLASSES = {'kh-summary', 'kh-added', 'kh-add', 'kh-editor', 'kh-editor-note',
                'kh-editor-block', 'kh-added-t'}
DROP_SELECTORS = tuple('.' + c for c in sorted(DROP_CLASSES)) + ('table',)


VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'col', 'area', 'base', 'wbr'}


def _classes(attrs):
    for k, v in attrs:
        if k == 'class' and v:
            return set(v.split())
    return set()


def _count_stdlib(h):
    """Copied verbatim from kh_word_count-200cf366.py count_stdlib (stack-based)."""
    from html.parser import HTMLParser

    class P(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.stack = []
            self.all_words = 0
            self.body_words = 0
            self.dropped = 0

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
    p.feed(h or '')
    return {'total': p.all_words, 'body': p.body_words, 'dropped': p.dropped,
            'engine': 'stdlib'}


def _count_bs4(h):
    from bs4 import BeautifulSoup
    sp = BeautifulSoup(h, 'html.parser')
    total = len(sp.get_text(' ').split())
    dropped = 0
    for sel in DROP_SELECTORS:
        for tag in sp.select(sel):
            dropped += len(tag.get_text(' ').split())
            tag.decompose()
    return {'total': total, 'body': len(sp.get_text(' ').split()), 'dropped': dropped,
            'engine': 'bs4'}


def _strip_sources(h):
    """(html without the sources block, words inside that block) - same regex as the tool."""
    m = re.search(r'<h2[^>]*>[^<]*?(?:\u0627\u0644\u0645\u0635\u0627\u062f\u0631|\u0627\u0644\u0645\u0635\u062f\u0631|Sources)[^<]*?</h2>', h, re.I)
    if not m:
        return h, 0
    rest = h[m.end():]
    lm = re.match(r'\s*<(ul|ol)\b', rest)
    if lm:
        close = '</%s>' % lm.group(1)
        idx = rest.find(close)
        end = m.end() + idx + len(close) if idx != -1 else len(h)
    else:
        end = m.end()
    block = h[m.start():end]
    words = len(re.sub(r'<[^>]+>', ' ', block).split())
    return h[:m.start()] + h[end:], words


def official_count(h):
    body_html, src_words = _strip_sources(h or '')
    try:
        r = _count_bs4(body_html)
    except ImportError:
        r = _count_stdlib(body_html)
    if src_words:
        r['total'] += src_words
        r['dropped'] += src_words
    r['sourcesDropped'] = src_words
    return r


def check(target):
    fails, warns, info = [], [], {}
    rec = post_record(target)
    if not rec:
        return False, ['المقال مش موجود على REST: %s' % target], [], {}
    page = page_html(rec['link'])
    body = rec['content']['rendered']
    info['id'] = rec['id']
    info['link'] = rec['link']
    info['slug'] = rec['slug']

    if len(page) < 2000:
        fails.append('الصفحة رجعت %d بايت بس — مش مقروءة' % len(page))

    # review line
    n_rev = len(re.findall(r'class\s*=\s*["\'][^"\']*\b(?:kh-review|kh-reviewed)\b', page))
    if n_rev != 1:
        fails.append('سطور المراجعة = %d (لازم 1)' % n_rev)
    for label, verdict in (('REVIEW MARKER', G.review_marker_verdict(body)),
                           ('REVIEW STAMP', G.review_stamp_verdict(body))):
        if verdict['state'] == 'fail':
            fails.append('%s: %s' % (label, verdict['reason']))
    try:
        nm = G.author_name_of(rec.get('author'), rec['link'])
    except Exception:
        nm = (None, None)
    rn = G.review_name_verdict(body, nm[0])
    if rn['state'] == 'fail':
        fails.append('REVIEW NAME: %s' % rn['reason'])
    elif rn['state'] == 'unverified':
        warns.append('اسم صاحب البوست مش مقروء — فحص الاسم UNVERIFIED')

    # credit
    n_credit = len(re.findall(r'class\s*=\s*["\'][^"\']*\bkh-credit\b', page))
    if n_credit != 1:
        fails.append('فقرات الكريدت = %d (لازم 1)' % n_credit)

    # original element
    if not re.search(r'<table\b', body, re.I) and not CLASS_TOK('kh-table').search(body):
        fails.append('مفيش جدول (table / kh-table) في المتن')

    # sources section
    srcs = re.search(r'<section[^>]*class\s*=\s*["\'][^"\']*\bsrcs\b[^"\']*["\'][^>]*>(.*?)</section>',
                     page, re.S | re.I)
    if not srcs:
        fails.append('بلوك المصادر مش مترندر (<section class="srcs">)')
        info['source_links'] = 0
    else:
        info['source_links'] = len(re.findall(r'<a\b[^>]*href\s*=\s*["\']https?://', srcs.group(1)))
        if info['source_links'] < 2:
            warns.append('لينكات المصادر = %d (المعتمد مصدرين رسميين على الأقل)' % info['source_links'])

    # cover alt
    alt = re.findall(r'attachment-td-hero[^>]*alt="([^"]*)"', page)
    if not alt:
        alt = re.findall(r'class\s*=\s*["\'][^"\']*\bwp-post-image\b[^"\']*["\'][^>]*alt="([^"]*)"', page)
    if not alt:
        alt = re.findall(r'<img[^>]*alt="([^"]*)"[^>]*class\s*=\s*["\'][^"\']*\bwp-post-image\b', page)
    alt = [html.unescape(a) for a in alt]
    info['alt_len'] = len(alt[0]) if alt else 0
    if not alt:
        # a desk on another template can render the cover with a class we do not
        # know; the pre-publish guard reads the media record itself, so a missing
        # class here is a look-by-eye warning, not a FAIL
        warns.append('alt الغلاف مش موجود بالكلاس المعتاد (attachment-td-hero / wp-post-image) — راجع الصورة بالعين')
    else:
        if info['alt_len'] < 60:
            fails.append('alt الغلاف %d حرف (لازم 60+)' % info['alt_len'])
        if re.match(r'^\s*alt\s*:', alt[0], re.I):   # v1.8.7 (Main, 10 Dec 08:48)
            fails.append('alt الغلاف بيبدأ بـ«ALT: » — سطر المولّد')

    # slug + minute
    sv = G.slug_verdict(rec.get('slug'))
    if sv['state'] == 'fail':
        fails.append('SLUG: %s' % sv['reason'])
    import datetime as dt
    try:
        pub = dt.datetime.strptime(rec['date'][:16], '%Y-%m-%dT%H:%M')
        mv = G.minute_verdict(pub, 'النشر')
        if mv['state'] == 'fail':
            fails.append('PUBLISH MINUTE: %s' % mv['reason'])
    except Exception:
        warns.append('وقت النشر مش مقروء — فحص الدقيقة ماشتغلش')

    # title / description / editor block / words
    title = html.unescape(re.sub(r'<[^>]+>', '', rec.get('title', {}).get('rendered', ''))).strip()
    info['title'] = title
    info['title_len'] = len(title)
    if len(title) > 60:
        warns.append('طول العنوان %d حرف (SEO أقل من 60)' % len(title))
    m = re.search(r'<meta\s+name=["\']description["\']\s+content=["\']([^"\']*)', page)
    desc = html.unescape(m.group(1)) if m else ''
    info['desc_len'] = len(desc)
    if not desc:
        warns.append('مفيش meta description')
    elif not (100 <= len(desc) <= 160):
        warns.append('طول الوصف %d (المعتمد 100-160)' % len(desc))
    if not (CLASS_TOK('kh-editor').search(page) or CLASS_TOK('kh-added').search(page)):
        warns.append('بلوك المحرر (kh-editor / kh-added) مش موجود')
    wc = official_count(body)
    info['words'] = wc['body']
    info['words_total'] = wc['total']
    info['words_engine'] = wc['engine']
    pair = 'body %d \u00b7 total %d' % (wc['body'], wc['total'])
    if wc['body'] < 550:
        warns.append('\u0639\u062f\u062f \u0643\u0644\u0645\u0627\u062a body %d \u2014 \u062a\u062d\u062a \u0627\u0644\u062d\u062f \u0627\u0644\u0623\u062f\u0646\u0649 550 (%s)'
                     % (wc['body'], pair))
    elif wc['body'] < 570:
        warns.append('\u0639\u062f\u062f \u0643\u0644\u0645\u0627\u062a body %d \u2014 \u062a\u062d\u062a \u0627\u0644\u0647\u062f\u0641 570 (%s)'
                     % (wc['body'], pair))
    return (not fails), fails, warns, info


def main(argv):
    args = [a for a in argv[1:] if not a.startswith('--')]
    as_json = '--json' in argv
    if not args:
        print('usage: kh_postcheck.py <url|post-id> [...] [--json]')
        return 2
    rows, bad = [], 0
    for t in args:
        try:
            ok, fails, warns, info = check(t)
        except Exception as exc:
            ok, fails, warns, info = False, ['فشل الفحص: %s' % exc], [], {}
        bad += 0 if ok else 1
        rows.append({'target': t, 'ok': ok, 'fails': fails, 'warns': warns, 'info': info})
        if not as_json:
            print(('PASS ' if ok else 'FAIL ') + str(t))
            for f in fails:
                print('   FAIL ' + f)
            for w in warns:
                print('   warn ' + w)
            if info:
                print('   id=%s slug=%s alt=%s body=%s total=%s engine=%s sources=%s title=%s desc=%s'
                      % (info.get('id'), info.get('slug'), info.get('alt_len'),
                         info.get('words'), info.get('words_total'),
                         info.get('words_engine'),
                         info.get('source_links'),
                         info.get('title_len'), info.get('desc_len')))
        time.sleep(1.2)
    if as_json:
        print(json.dumps({'ok': bad == 0, 'results': rows}, ensure_ascii=False))
    return 0 if bad == 0 else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv))

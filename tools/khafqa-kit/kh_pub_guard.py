"""kh_pub_guard.py - pre-publish guard for khafqa.  v1.8.2 (9 Dec 2026, Main + QA)

Refuses to publish when a sentence of the alert block is repeated verbatim in
the article body.

Blocks checked (both together, this is the certified behaviour):
  * .kh-alert   - Arabic alert block (<div class="kh-alert">)
  * .kh-summary - English alert block (<p class="kh-summary">) and the French
                  summary block (<ul class="kh-summary"> with 3 <li>)

Rule (Mohamed, 7 Dec 2026): any sentence longer than 8 words that appears
identically in the alert block and in the body = reject the publish and
return the repeated sentence.

v1.3 (8 Dec): exit codes added (0 OK / 1 REJECTED / 2 bad input) and an
optional --json line for publisher integrations. v1.2 printed the verdict and
exited 0 either way, so a publish path that trusted $? published a rejection.

v1.7.6 (9 Dec 10:26, Main): a LEAD check. The theme prints the excerpt as the
lead above the body, so an excerpt that repeats the article's opening sentence
shows the same text twice (the defect main reported at 10:16). With --excerpt
<text> the guard compares the first 25 words of the excerpt with the body: an
excerpt found verbatim in the body is a problem, and --require-excerpt makes it
a FAIL (new posts) instead of a WARN (old posts). A missing excerpt is a FAIL
under --require-excerpt too, and the 20-30 word range is a WARN.

v1.7.8 (9 Dec 11:41, QA): the LEAD check no longer counts the summary/alert block
as the body. `.kh-summary` and `.kh-alert` restate the lead's facts by design, so
an excerpt found there was reported as "repeated in the body" and would have
blocked a correct post at publish time. The blocks are now stripped before the
comparison; a lead that repeats the article's own opening prose is still a FAIL.

v1.7.9 (9 Dec 12:20, Main + QA): the excerpt range is 20-25 words (was 20-30).
Main's rule from 12:13: every new post carries a manual 20-25 word excerpt and
the gate refuses to publish without one. The range is a WARN; a missing or
body-repeating excerpt is a FAIL only under --require-excerpt, which the publish
path must pass. Measured baseline of the live site (9 Dec): 1,082 of 1,442
published posts have no manual excerpt (WordPress auto-fills it at 56 words
ending in "[...]"), 360 have a manual one, median 24 words.

v1.7.7 (9 Dec 10:41, Main): authenticated media reads. While a post is a draft,
/media/<id> refuses anonymously (401), so every new post came back UNVERIFIED
and the publish path stalled. --auth-user <login> --auth-pass <app password>
(or --auth-file with one line `user:app-password`) lets the guard read the media
with credentials: the authenticated routes are tried first, then the anonymous
ones. With no credentials the behaviour is unchanged (UNVERIFIED, never a pass),
and a credential that does not work also stays UNVERIFIED, with the reason
saying the credentials were tried.

v1.7.5 (9 Dec 09:32, Main): a featured-media check that could not read
anything now reports UNVERIFIED, not a warn that reads like a pass. /media/<id>
refuses anonymously (401 rest_forbidden) while a post is unpublished — exactly
when a desk publishes — so the check was blind at the moment it mattered.
Three routes are tried: /media/<id>, the public media listing (?include=), then
the post's own featured_media field. A link confirmed from the post side is ok
with verified_by=post.featured_media; a read that never succeeds returns
state=unverified, verified:false, and the read errors in the reason.

v1.7.4 (9 Dec 08:32, Main after reviewer's report): the featured-media line in
the text output now follows the media verdict alone (`featured_media.state`).
Before this, a rejected body or cover made that line print "FEATURED MEDIA
REJECTED" while the JSON still said blocking:false, so whoever read the output
thought the media stopped the publish. The word REJECTED on the media line is
gone for good: the media check only ever warns (see v1.7.3).

MERGED FROM: kh_pub_guard 4b1e63e6 (7 Dec, hardened sentence splitting:
numbers, dotted abbreviations, case-insensitive) + kh-summary block support
that the EG-JO-MA copy fbc226d7 had and 4b1e63e6 had lost. One guard, both
block types, no per-desk variants.

COVER (v1.4, Main 8 Dec 2026, after 3034 shipped a 1280x960 cover):
    the guard also refuses a cover that is not exactly 1200x630. Pass the cover
    file with --cover; a publish path should pass --require-cover so a run with
    no cover cannot pass by accident.

Usage as a library:
    from kh_pub_guard import check
    r = check(post_html, covers=['cover.jpg'])
    if not r['ok']:
        raise SystemExit('REJECTED: ' + (r['duplicates'] or [r['covers'][0]['reason']])[0])

Usage from the shell:
    python3 kh_pub_guard.py post.html
    python3 kh_pub_guard.py post.html --cover cover.jpg --require-cover
    python3 kh_pub_guard.py post.html --cover cover.jpg --json

EXIT CODES (v1.3, the authority for a publish path):
    0 = OK, nothing repeated
    1 = REJECTED, a sentence is repeated (do not publish)
    2 = bad input (file not found / unreadable)
Checking $? is the contract. The printed line is for humans; a publish path
must never treat a printed "REJECTED" as success.

v1.8.0 (9 Dec 15:34, Main): ORIGINAL ELEMENT, mandatory. An English article went
out today with no table and no pull quote and the guard passed it. The body must
now carry at least one table (<table>, including the theme's kh-table class) or
one pull quote (<blockquote>); with neither the guard returns ok=False and the
line "ORIGINAL ELEMENT REJECTED: ..." so the desk sees what is missing. No flag
turns this off: it is a publish gate, not a warn. Measured on the 1,454 live
posts (9 Dec 15:35): 991 carry a <table>, 13 a <blockquote>.
v1.8.1 (9 Dec 16:45, Main): DUPLICATE REVIEW LINE, rejected. 15229 shipped with
two review lines because the desk's payload carried one and rest_publish added
its own. The guard now counts elements that both sit in a review-line class
(kh-review / kh-reviewed / km-note / kh-ab-d) AND carry the review label
(المحرر المسؤول / Responsible editor / Rédacteur responsable); more than one is
ok=False with "REVIEW LINE DUPLICATED". Counting the class alone is wrong:
km-note is also used for table and source notes (717, 1065, 1109 would be false
positives). Live baseline (9 Dec 16:45, 1,454 posts): 1,452 have exactly one
review line, 2 have two (5847 and 6714, both left alone by main's order).
The canonical shape is "… — آخر تحديث <date>, <time>": when a post carries two,
the one WITHOUT the last-updated marker is the one to delete.
v1.8.3 (9 Dec 17:00, Main): MEDIA ALT, rejected. The cover generator overwrites
<cover>.alt with its own line, so the media alt can arrive starting with "ALT: "
and with no credit in it. The guard now reads the featured media's alt_text and
refuses to publish when the alt is empty, is a file name, or starts with "ALT: ".
A photo cover whose kh-credit paragraph names a third-party source (CC / Wikimedia
/ Pexels / agency) but whose alt carries no credit token is a WARN for now
(main's order, 17:02: publishing must never stop at any desk for a second, so a
desk that forgets a flag cannot be stopped by this). --alt-credit-block turns that
one part into a REJECT, for the flip once the generators write the credit.
--alt-credit-warn is still accepted and does nothing: a WARN is the default.
Measured on the live library (9 Dec 16:57, 1,466 covers + 259 in-body images):
0 alts start with "ALT: ", 0 are empty, 0 are under 60 characters. The credit part
is the live one: 645 of 1,130 third-party photo covers carry no credit in the alt.
v1.8.4 (9 Dec 17:02, Main): ROUND PUBLISH MINUTE, rejected. 15246 (FR) went out at
17:00:11, a round minute, which Mohamed's rule forbids. The guard now reads the
publish minute and refuses :00 / :15 / :30 / :45. Two sources: --post-date (the
planned slot) and, with --post-publish, the post's own date and modified read back
from REST, because the theme hook stamps the review line with the modified time.
No --post-date is a WARN (the check did not run), never a pass; a post published
before 2026-12-09 17:00 is exempt (no backfill). The spacing check still owns the
11-minute gap; this one owns the minute itself.
v1.8.5 (9 Dec 17:26, Main): three more checks, all read from the post itself.
  * SLUG: the link must be Latin. A slug with Arabic (or any non-Latin) letters is
    a REJECT. 15045 shipped with an Arabic slug and had to be renamed with a
    redirect; the guard should have stopped it.
  * REVIEW STAMP: the first save of the body can leave the Arabic review line in
    24-hour form ("آخر تحديث: …، 17:23") and the second save fixes it. An Arabic
    review line with a time and no ص/م is a REJECT, and the reason tells the desk
    to save the body again and re-check. This is a plugin defect, recorded as open
    in the standards; the guard is the net, not the fix.
  * REVIEW NAME: the name on the review line comes from the post's author and
    nothing else. A desk writing an editor's name is a REJECT. The name is read
    from /users/<id> with credentials, else from the post's JSON-LD byline; when
    neither can be read the check says UNVERIFIED, never a pass.
v1.8.6 (9 Dec 17:37, Main, closing band 158): REVIEW MARKER, rejected. The theme
hook appends its own "— آخر تحديث …" line when the payload's review line does not
carry the marker, so a payload line without it lands as two lines. 15286 published
with the approved marker in the payload and the page carries one line; 15229 and
5847 got two because their payload line had no "آخر تحديث". A review line in the
body without the marker is now a REJECT. No tool or theme change: the rule is the
payload. Markers: آخر تحديث / last updated / dernière mise à jour / mis à jour /
updated. Live baseline (9 Dec 17:37, 1,467 posts): 1,467 review lines, 0 without a
marker, so the check has no false positive on the site.
"""


import html
import re
import sys

VERSION = 'v1.8.28-2026-12-11'

# v1.8.7 (main, 9 Dec 18:25 — Mohamed's voice note 6:24 PM): APPLY BLOCK.
# An article that carries an official application/registration link (visa, marriage
# grant, housing, opportunities, any government platform) must show the link INSIDE
# the body in a highlighted block with a clear button, not only a link at the end.
# Default is WARN (publishing never stops: Mohamed's red line). `--apply-block-block`
# turns the missing block into a REJECT when main flips it.
# v1.8.9 (Mohamed via main, 6:28-6:29 PM): the block sits at the END of the article
# (the reader reads first, then finds the button), and an application report targets
# ~1000 words in the body, not 550 - both are WARNs, publishing never stops.
#
# v1.8.8 (main, 9 Dec 18:27): `_kh_cover_tpl` must carry the real layout name.
# The cover_rotation gate reads that field; an empty field means the gate counts
# nothing. This guard FAILS an empty value - but only when the field is actually
# readable: `_kh_cover_tpl` is NOT in the REST meta schema (28 keys, 13 of them
# _kh_*, and it is not one of them), so an anonymous read cannot tell "empty" from
# "not registered". Unreadable = UNVERIFIED, never a pass and never a block.
MIN_WORDS = 9  # "longer than 8 words"

# Any element carrying kh-alert or kh-summary in its class list.
_BLOCK = re.compile(
    r'<(?P<tag>[a-zA-Z][a-zA-Z0-9]*)'
    r'\b[^>]*class\s*=\s*["\'][^"\']*\b(?:kh-alert|kh-summary)\b[^"\']*["\'][^>]*>',
    re.I)
_CLS = re.compile(r'class\s*=\s*["\']([^"\']*)["\']', re.I)


def _span(src, tag, start):
    """(block_html, end_index) for the <tag> that opens at `start`."""
    pat = re.compile(r'<(/?)%s\b[^>]*>' % re.escape(tag), re.I)
    depth = 0
    i = start
    while True:
        m = pat.search(src, i)
        if not m:
            return src[start:], len(src)
        if m.group(1) == '/':
            depth -= 1
            if depth == 0:
                return src[start:m.end()], m.end()
        else:
            depth += 1
        i = m.end()


def split_alerts(content):
    """List of (start, end, block_html) for every alert/summary block."""
    out, pos = [], 0
    while True:
        m = _BLOCK.search(content, pos)
        if not m:
            return out
        block, end = _span(content, m.group('tag'), m.start())
        out.append((m.start(), end, block))
        pos = max(end, m.end())


def kinds(content):
    """Which block classes were found, for reporting."""
    found = []
    for m in _BLOCK.finditer(content):
        c = _CLS.search(m.group(0))
        for k in ('kh-alert', 'kh-summary'):
            if c and re.search(r'\b%s\b' % k, c.group(1), re.I) and k not in found:
                found.append(k)
    return found


def strip_tags(s):
    s = re.sub(r'<(script|style)\b.*?</\1>', ' ', s, flags=re.S | re.I)
    s = re.sub(r'<br\s*/?>', '\n', s, flags=re.I)
    s = re.sub(r'</(p|li|h[1-6]|div|tr)>', '\n', s, flags=re.I)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = html.unescape(s).replace('\u00a0', ' ')
    return s


_END = re.compile(r'[.!?\u061f\n]+')  # . ! ? ؟ and line breaks only (not ، or ؛)
_MASK = '\u2024'
_KEEP_DOT = [
    re.compile(r'(?<=\d)\.(?=\d)'),                 # 2.8  1.5  0.75
    re.compile(r'(?<=[A-Za-z])\.(?=[A-Za-z]\.)'),   # U.S.  E.U.  N.S.
]
_ABBR = re.compile(
    r'\b(?:Mr|Mrs|Ms|Dr|Prof|St|No|Nos|vs|Inc|Ltd|Co|Corp|Fig|Dept|Gov|Sen|Rep'
    r'|Lt|Col|Gen|Rev|Hon|approx|a\.m|p\.m|U\.S|U\.K|E\.U|U\.N|Ph\.D|M\.D)\.(?=\s)', re.I)


def sentences(text, min_words=MIN_WORDS):
    out = []
    text = _ABBR.sub(lambda m: m.group(0).replace('.', _MASK), text)
    for rx in _KEEP_DOT:
        text = rx.sub(_MASK, text)
    for part in _END.split(text):
        part = part.replace(_MASK, '.')
        p = ' '.join(part.split()).strip(' -\u2013\u2014')
        if len(p.split()) >= min_words:
            out.append(p)
    return out


# ---------------------------------------------------------------------------
# original element (v1.8.0)
# Main, 9 Dec 15:34: an EN article published with no table and no pull quote and
# this guard passed it. The rule (standards band 376 / EN template): every post
# carries at least one original element - a table or a pull quote. Both are
# matched on the body HTML, not on the rendered page.
_TABLE = re.compile(r'<table\b', re.I)
_QUOTE = re.compile(r'<blockquote\b', re.I)
_KHTABLE = re.compile(r'class\s*=\s*["\'][^"\']*\bkh-table\b', re.I)


# ---------------------------------------------------------------------------
# word floor as a WARN (main, 10 Dec 00:55) — publishing never stops on a count.
# The reference number is the body: everything published except the summary block,
# the editor block, the tables and the sources list (band 166 / §0.7). Measured on
# 15545 / 15538 / 15528: the whole gap between "all text" and body was tables +
# editor block, no captions, no Latin-letter effect.
WORD_FLOOR = 550        # under this = WARN "under the floor"
WORD_TARGET = 570       # floor..target-1 = WARN "close to the floor"
_WORD_DROP_CLASSES = {'kh-summary', 'kh-added', 'kh-add', 'kh-editor',
                      'kh-editor-note', 'kh-editor-block', 'kh-added-t'}
_WORD_VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'col',
              'area', 'base', 'wbr'}


def _strip_sources_block(html):
    """Drop the visible sources list: the h2 (المصادر/المصدر/Sources) + the list after it."""
    m = re.search(r'<h2[^>]*>[^<]*?(?:المصادر|المصدر|Sources)[^<]*?</h2>', html, re.I)
    if not m:
        return html
    rest = html[m.end():]
    lm = re.match(r'\s*<(ul|ol)\b', rest)
    if lm:
        close = '</%s>' % lm.group(1)
        idx = rest.find(close)
        end = m.end() + idx + len(close) if idx != -1 else len(html)
    else:
        end = m.end()
    return html[:m.start()] + html[end:]


def body_word_count(content):
    """Words in the body only: no tables, no editor block, no summary, no sources list."""
    from html.parser import HTMLParser
    html = _strip_sources_block(content)

    class P(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.stack = []
            self.n = 0

        def handle_starttag(self, tag, attrs):
            if tag in _WORD_VOID:
                return
            cls = set()
            for k, v in attrs:
                if k == 'class' and v:
                    cls = set(v.split())
            self.stack.append(tag == 'table' or bool(cls & _WORD_DROP_CLASSES))

        def handle_endtag(self, tag):
            if tag in _WORD_VOID:
                return
            if self.stack:
                self.stack.pop()

        def handle_data(self, data):
            if any(self.stack):
                return
            self.n += len(data.split())

    p = P()
    p.feed(html)
    return p.n


def word_warn(content):
    """(count, warn-or-None). Never a reject: main, 10 Dec 00:55."""
    n = body_word_count(content)
    if n < WORD_FLOOR:
        return n, ('تحت حد الكلمات: body = %d كلمة (الحد 550، الهدف 570) — '
                   'النشر مابيتوقفش على عدد الكلمات' % n)
    if n < WORD_TARGET:
        return n, ('قريب من الحد: body = %d كلمة (الهدف 570) — '
                   'النشر مابيتوقفش على عدد الكلمات' % n)
    return n, None


def _selftest_words():
    """Word WARN: two must-fire cases and two must-not-fire cases."""
    prose = '<p>' + ' '.join(['كلمة'] * 500) + '</p>'
    table = '<table><tr><td>' + ' '.join(['خلية'] * 300) + '</td></tr></table>'
    cases = []

    n, w = word_warn(prose + table)
    cases.append(('must-fire under floor (500 prose + 300 table words)', n == 500 and w is not None and 'تحت' in w))

    n, w = word_warn('<p>' + ' '.join(['كلمة'] * 560) + '</p>')
    cases.append(('must-fire near floor (560)', n == 560 and w is not None and 'قريب' in w))

    n, w = word_warn('<p>' + ' '.join(['كلمة'] * 600) + '</p>')
    cases.append(('must-not-fire (600 prose)', n == 600 and w is None))

    n, w = word_warn('<p>' + ' '.join(['كلمة'] * 600) + '</p>' + table)
    cases.append(('must-not-fire: table words are not counted (600 prose + 300 table)', n == 600 and w is None))

    n, w = word_warn('<div class="kh-editor-note">' + ' '.join(['ملاحظة'] * 200) + '</div>'
                     + '<p>' + ' '.join(['كلمة'] * 600) + '</p>')
    cases.append(('must-not-fire: editor block is not counted', n == 600 and w is None))

    n, w = word_warn('<p>' + ' '.join(['كلمة'] * 500) + '</p><h2>المصادر</h2><ul><li>'
                     + ' '.join(['مصدر'] * 120) + '</li></ul>')
    cases.append(('must-not-fire: sources list is not counted (500 prose stays 500)', n == 500 and w is not None and 'تحت' in w))

    bad = [name for name, ok in cases if not ok]
    print('SELFTEST words: %d/%d' % (len(cases) - len(bad), len(cases)))
    for name, ok in cases:
        print('  %s  %s' % ('PASS' if ok else 'FAIL', name))
    return 0 if not bad else 1


# ---------------------------------------------------------------------------
# duplicate title as a WARN (main, 10 Dec 01:33). Two live pages ended up with the
# same title after the 12:56 conversion, so the check is one exact-match search.
def _norm_title(t):
    if isinstance(t, dict):
        t = t.get('rendered') or t.get('raw') or ''
    import html as _html
    t = _html.unescape(re.sub(r'<[^>]+>', ' ', t or ''))   # WP titles carry &#8211; etc.
    for ch in ('\u200f', '\u200e', '&nbsp;', '\xa0'):
        t = t.replace(ch, ' ')
    t = re.sub(r'[\u064b-\u065f\u0670]', '', t)     # Arabic diacritics
    t = re.sub(r'[\u2018\u2019]', "'", t).replace('\u201c', '"').replace('\u201d', '"')
    return re.sub(r'\s+', ' ', t).strip().lower()


def _pick_dup(rows, title, post_id=None):
    """Exact-title matches among the rows, ignoring the post itself."""
    want = _norm_title(title)
    if not want:
        return []
    out = []
    for r in rows or []:
        rid = r.get('id')
        if post_id is not None and str(rid) == str(post_id):   # --post-id arrives as a string
            continue
        if _norm_title(r.get('title')) == want:
            out.append((rid, r.get('link') or ''))
    return out


def title_dup_check(title, post_id=None, api_base=None, timeout=30, auth=None):
    """One search request. Exact duplicates only - a near match is not a defect."""
    import urllib.parse
    api_base = api_base or API_BASE          # API_BASE is defined further down
    url = ('%s/posts?search=%s&per_page=100&_fields=id,title,link,status'
           % (api_base.rstrip('/'), urllib.parse.quote(title)))
    rows = _get_json(url, timeout, auth=auth)
    dup = _pick_dup(rows, title, post_id)
    if dup and post_id is None and len(dup) == 1:
        # v1.8.16: without --post-id the search finds the post itself and read as a
        # duplicate (5 false WARNs in the 01:54 round). One match, no id = can't tell.
        return {'state': 'inconclusive', 'dups': dup,
                'reason': ('فحص تكرار العنوان غير حاسم: لقيت عنوان واحد مطابق ومفيش --post-id '
                           'عشان أفرّق البوست عن نفسه (UNVERIFIED، مش عنوان مكرر)')}
    if dup:
        return {'state': 'duplicate', 'dups': dup,
                'reason': ('عنوان مكرر: نفس العنوان موجود على بوست %s %s — '
                           'لازم عنوان واحد بس يحمله' % (dup[0][0], dup[0][1]))}
    return {'state': 'clear', 'dups': []}


def _selftest_titles():
    """Duplicate-title WARN: must-fire and must-not-fire, offline."""
    rows = [
        {'id': 900, 'title': {'rendered': 'تغطية مباشرة: أرسنال &#8211; ريال مدريد'},
         'link': 'https://khafqa.com/a/'},
        {'id': 901, 'title': {'rendered': 'أرسنال 2-4 ريال مدريد: مبابي وبيلينغهام'},
         'link': 'https://khafqa.com/b/'},
    ]
    cases = []
    d = _pick_dup(rows, 'تغطية مباشرة: أرسنال – ريال مدريد', post_id=999)
    cases.append(('must-fire: same title, different post', bool(d) and d[0][0] == 900))
    d = _pick_dup(rows, 'تغطية مباشرة: أرسنال – ريال مدريد', post_id=900)
    cases.append(('must-not-fire: the post itself', d == []))
    d = _pick_dup(rows, 'أرسنال 2-4 ريال مدريد: مبابي وبيلينغهام (تحديث)', post_id=900)
    cases.append(('must-not-fire: near title, not identical', d == []))
    d = _pick_dup(rows, 'أرسنال 2-4 ريال مدريد: مبابي وبيلينغهام', post_id=900)
    cases.append(('must-fire: exact title on another post (901)', bool(d) and d[0][0] == 901))
    d = _pick_dup(rows, 'عنوان جديد خالص', post_id=None)
    cases.append(('must-not-fire: no match', d == []))
    try:
        import inspect
        src = inspect.getsource(title_dup_check)
        cases.append(('v1.8.16: no post_id + one match -> inconclusive, not duplicate',
                      "len(dup) == 1" in src and "'inconclusive'" in src))
    except Exception:
        cases.append(('v1.8.16: no post_id + one match -> inconclusive', False))
    bad = [n for n, ok in cases if not ok]
    print('SELFTEST titles: %d/%d' % (len(cases) - len(bad), len(cases)))
    for n, ok in cases:
        print('  %s  %s' % ('PASS' if ok else 'FAIL', n))
    return 0 if not bad else 1


def original_element(content):
    """{'ok', 'kind', 'reason'} - one table or one pull quote, else reject."""
    has_table = bool(_TABLE.search(content))
    has_khtable = bool(_KHTABLE.search(content))
    has_quote = bool(_QUOTE.search(content))
    if has_table or has_khtable:
        return {'ok': True, 'kind': 'kh-table' if has_khtable else 'table', 'reason': None}
    if has_quote:
        return {'ok': True, 'kind': 'blockquote', 'reason': None}
    return {'ok': False, 'kind': None,
            'reason': ('مفيش عنصر أصلي في المتن: لازم جدول (<table> أو kh-table) '
                       'أو pull quote (<blockquote>) — الاتنين مش موجودين')}



# ---------------------------------------------------------------------------
# duplicate review line (v1.8.1)
# Main, 9 Dec 16:45: 15229 went out with two review lines - the desk payload
# carried one and rest_publish appended its own. Only an element that sits in a
# review-line class AND carries the review label counts: km-note is also used
# for table and source notes, so a class-only count gives false positives.
_REVIEW_P = re.compile(r'<p\b[^>]*class\s*=\s*["\']([^"\']*)["\'][^>]*>(.*?)</p>', re.I | re.S)
_REVIEW_CLS = re.compile(r'\b(?:kh-review|kh-reviewed|km-note|kh-ab-d)\b', re.I)
# v1.8.2: the label must be followed by a colon (the review line is
# "المحرر المسؤول: <name>"). Without it, the kh-ab-d policy paragraph
# ("ويراجعها المحرر المسؤول محمد أحمد قبل النشر") counted as a second review
# line and made 5847 and 6714 false positives.
_REVIEW_LAB = re.compile(r'(?:المحرر المسؤول|Responsible editor|Rédacteur responsable)\s*[:：]', re.I)


def review_line_count(content):
    """How many review lines the body carries (class + label, both required)."""
    n = 0
    for m in _REVIEW_P.finditer(content):
        if _REVIEW_CLS.search(m.group(1)) and _REVIEW_LAB.search(re.sub(r'<[^>]+>', ' ', m.group(2))):
            n += 1
    return n



def check(content, min_words=MIN_WORDS, covers=None, cover_size=None):
    """{'ok': bool, 'duplicates': [sentence...], 'alert_sentences': n, 'blocks': [...],
    'covers': [cover_check...]}

    `covers` is a list of image paths; every one must be exactly cover_size."""
    cover_size = tuple(cover_size) if cover_size else (COVER_W, COVER_H)
    cover_res = [cover_check(c, cover_size) for c in (covers or [])]
    covers_ok = all(c['ok'] for c in cover_res)
    orig = original_element(content)
    rl = review_line_count(content)
    problems = []
    if not orig['ok']:
        problems.append(orig['reason'])
    if rl > 1:
        problems.append('سطر المراجعة متكرر (%d سطور): المعتمد سطر واحد بس — '
                        'يتشال السطر اللي من غير «آخر تحديث»' % rl)
    alerts = split_alerts(content)
    if not alerts:
        return {'ok': covers_ok and not problems, 'duplicates': [], 'alert_sentences': 0,
                'blocks': [], 'covers': cover_res, 'original': orig,
                'review_lines': rl, 'problems': problems,
                'reason': 'no kh-alert / kh-summary block'}
    alert_text = '\n'.join(strip_tags(a[2]) for a in alerts)
    body = content
    for s, e, _ in reversed(alerts):
        body = body[:s] + '\n' + body[e:]
    body_text = strip_tags(body)
    body_norm = ' '.join(body_text.split()).lower()
    sents = sentences(alert_text, min_words)
    dupes = [s for s in sents if ' '.join(s.split()).lower() in body_norm]
    return {'ok': (not dupes) and covers_ok and not problems, 'duplicates': dupes,
            'alert_sentences': len(sents), 'blocks': kinds(content), 'covers': cover_res,
            'original': orig, 'review_lines': rl, 'problems': problems}


# ---------------------------------------------------------------------------
# cover size (v1.4)
# 3034 was published with a 1280x960 cover on 8 Dec 2026. The guard reads the
# image header itself, so it needs no Pillow on the desks' machines.
COVER_W, COVER_H = 1200, 630


def image_size(path):
    """(width, height, format) read from the file header, or raise ValueError."""
    with open(path, 'rb') as f:
        d = f.read()
    if len(d) < 24:
        raise ValueError('file too small to be an image')
    if d[:8] == b'\x89PNG\r\n\x1a\n' and d[12:16] == b'IHDR':
        return int.from_bytes(d[16:20], 'big'), int.from_bytes(d[20:24], 'big'), 'PNG'
    if d[:3] == b'\xff\xd8\xff':                      # JPEG
        i = 2
        while i < len(d) - 9:
            if d[i] != 0xFF:
                i += 1
                continue
            m = d[i + 1]
            if m in (0xD8, 0xD9) or 0xD0 <= m <= 0xD7 or m == 0x01:
                i += 2
                continue
            seglen = int.from_bytes(d[i + 2:i + 4], 'big')
            if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB,
                     0xCD, 0xCE, 0xCF):
                h = int.from_bytes(d[i + 5:i + 7], 'big')
                w = int.from_bytes(d[i + 7:i + 9], 'big')
                return w, h, 'JPEG'
            i += 2 + seglen
        raise ValueError('JPEG without a frame header')
    if d[:6] in (b'GIF87a', b'GIF89a'):
        return int.from_bytes(d[6:8], 'little'), int.from_bytes(d[8:10], 'little'), 'GIF'
    if d[:4] == b'RIFF' and d[8:12] == b'WEBP':
        fmt = d[12:16]
        if fmt == b'VP8X':
            return (1 + int.from_bytes(d[24:27], 'little'),
                    1 + int.from_bytes(d[27:30], 'little'), 'WEBP')
        if fmt == b'VP8 ':
            return (int.from_bytes(d[26:28], 'little') & 0x3FFF,
                    int.from_bytes(d[28:30], 'little') & 0x3FFF, 'WEBP')
        if fmt == b'VP8L':
            b = int.from_bytes(d[21:25], 'little')
            return (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1, 'WEBP'
        raise ValueError('unreadable WEBP header')
    raise ValueError('not a JPEG/PNG/GIF/WEBP image')


def cover_check(path, want=(COVER_W, COVER_H)):
    """{'ok', 'width', 'height', 'format', 'reason', 'path'} for one cover file."""
    ww, wh = want
    try:
        w, h, fmt = image_size(path)
    except OSError as e:
        return {'ok': False, 'path': path, 'width': None, 'height': None, 'format': None,
                'reason': 'ملف الغلاف مش مقروء: %s' % e}
    except ValueError as e:
        return {'ok': False, 'path': path, 'width': None, 'height': None, 'format': None,
                'reason': 'مش صورة معروفة: %s' % e}
    ok = (w, h) == (ww, wh)
    return {'ok': ok, 'path': path, 'width': w, 'height': h, 'format': fmt,
            'reason': '' if ok else
            'الغلاف %dx%d (%s) — المطلوب %dx%d بالظبط' % (w, h, fmt, ww, wh)}


API_BASE = 'https://khafqa.com/wp-json/wp/v2'
# Main, 9 Dec 2026: the featured-media rule applies to posts published from 06:30
# site time onward. Older posts are exempt from THIS check only (no backfill).
MEDIA_RULE_FROM = '2026-12-09 06:30'


UA_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                  '(KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    'Accept': 'application/json',
}


def _auth_header(auth):
    """v1.7.7: (user, app password) -> Basic header, or None."""
    if not auth:
        return None
    import base64
    tok = base64.b64encode(('%s:%s' % (auth[0], auth[1])).encode('utf-8')).decode('ascii')
    return 'Basic ' + tok


def _get_json(url, timeout=30, auth=None):
    import json
    import time
    import urllib.request
    sep = '&' if '?' in url else '?'
    headers = dict(UA_HEADERS)
    h = _auth_header(auth)
    if h:
        headers['Authorization'] = h
    req = urllib.request.Request(url + sep + '_=%d' % int(time.time()),
                                 headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.load(r)


def _media_record(media_id, api_base=API_BASE, timeout=30, auth=None):
    """The media object we can read anonymously. post_parent is the field that
    says which post the file was uploaded onto."""
    url = ('%s/media/%s?_fields=id,post,post_parent,date,author,source_url,alt_text'
           % (api_base.rstrip('/'), media_id))
    return _get_json(url, timeout, auth=auth)


def _media_list_record(media_id, api_base=API_BASE, timeout=30, auth=None):
    """v1.7.5: the public media listing answers when /media/<id> refuses."""
    url = ('%s/media?include=%s&per_page=1&_fields=id,post,post_parent,date,author,source_url,alt_text'
           % (api_base.rstrip('/'), media_id))
    got = _get_json(url, timeout, auth=auth)
    if isinstance(got, list) and got:
        return got[0]
    raise RuntimeError('media %s مش في القايمة العامة' % media_id)


# v1.7.11 (Main, 9 Dec 13:57): the byline roster is a publish gate, not a report.
# Two match pages were saved with author=3 and nothing stopped it; the theme guard
# (kh-author-guard v3) needs a country term and both posts had none. The roster is
# ids 13-47 (country desks), 48-52 (EN), 53-57 (FR), plus 10 (technology),
# 16 (live coverage) and 8 (هشام الجندي, 3 published articles: 7542 · 7580 · 7786)
# = 47 authors. Main + the standards desk settled the count on 9 Dec 14:01: id 8 was
# the missing one, not 11 and not 12. Account 3 (محمد أحمد) is the editor-in-chief
# line and public pages only, never an article.
ROSTER_IDS = frozenset([8, 10, 16] + list(range(13, 58)))


def _post_author_record(post_id, api_base=API_BASE, timeout=30, auth=None):
    """Read id/status/type/author straight from the post object, never from a flag.

    A page id is not in /posts, so a 404 there falls through to /pages: the record
    comes back with type='page' and the author check skips instead of crying
    UNVERIFIED on every editor-in-chief page (9 Dec 14:03).
    """
    import urllib.error
    base = api_base.rstrip('/')
    q = '?_fields=id,status,type,author'
    try:
        return _get_json('%s/posts/%s%s' % (base, post_id, q), timeout, auth=auth)
    except urllib.error.HTTPError as exc:
        if exc.code != 404:
            raise
    return _get_json('%s/pages/%s%s' % (base, post_id, q), timeout, auth=auth)


def author_roster_check(post_id, api_base=API_BASE, timeout=30, auth=None):
    """(state, author_id, reason) - state is ok / skip / fail / unverified.

    Pages are skipped: the editor-in-chief line and the public pages are the one
    place account 3 is allowed."""
    rec = _post_author_record(post_id, api_base, timeout, auth=auth)
    ptype = (rec.get('type') or 'post')
    try:
        aid = int(rec.get('author'))
    except (TypeError, ValueError):
        return 'unverified', None, 'الكاتب مش رقم مقروء في رد REST'
    if ptype != 'post':
        return 'skip', aid, 'ده %s مش مقال — فحص الكاتب مش بيتطبق' % ptype
    if aid in ROSTER_IDS:
        return 'ok', aid, ''
    status = (rec.get('status') or '')
    # The gate bites before the first publish. An already-published post keeps its
    # legacy byline (1, 4, 7, 8 and 11 still own old articles) so a routine fix to one
    # of them is not blocked; it comes back as a warning instead.
    blocking = status in ('draft', 'future', 'pending', 'auto-draft', '')
    if aid == 3:
        msg = ('البوست كاتبه الحساب 3 (محمد أحمد) — الحساب ده لسطر رئيس التحرير والصفحات '
               'العامة بس، وممنوع على أي مقال. حوّل الـauthor لكاتب من الروستر قبل النشر')
    else:
        msg = ('الكاتب id=%s مش من الروستر (8 · 10 · 13-57 = 47 كاتب). حدّد كاتب من الروستر قبل النشر' % aid)
    if not blocking:
        msg = 'البوست منشور بالفعل بـauthor %s — تحذير مش رفض (سطر قديم)' % aid
    return ('fail' if blocking else 'warn'), aid, msg


def _post_featured(post_id, api_base=API_BASE, timeout=30, auth=None):
    """v1.7.5: the post side of the link — readable for a published post even
    when its media file is not."""
    url = ('%s/posts/%s?_fields=id,status,featured_media'
           % (api_base.rstrip('/'), post_id))
    return _get_json(url, timeout, auth=auth)


def featured_media_verdict(rec, post_id):
    """v1.5: the cover must be uploaded onto this post, not taken from another one.
    Returns (state, message) where state is ok / wrong_parent / unknown."""
    parent = rec.get('post_parent')
    if parent in (None, 0, '0'):
        parent = rec.get('post')
    if parent in (None, 0, '0'):
        return 'unknown', ('الـparent مش مسجل على الميديا (الرفع منفصل عن البوست) — '
                           'الفحص مش قادر يتأكد. الحل: ارفع الميديا بـpost=<id> البوست')
    try:
        parent = int(parent)
    except (TypeError, ValueError):
        return 'unknown', 'الـparent مش رقم مقروء — الفحص مش قادر يتأكد'
    if parent != int(post_id):
        return 'wrong_parent', ('الصورة المميزة مش مرفوعة على البوست ده — خد آي دي الميديا '
                                'من مخرجات الرفع (parent = %d، البوست = %d)'
                                % (parent, int(post_id)))
    return 'ok', ''


# v1.8.3 (Main, 9 Dec 17:00): the media alt. The cover generator overwrites
# <cover>.alt with its own line, so a media record can arrive with an alt that
# starts with "ALT: " and carries no credit. Rule: the alt is written AFTER the
# generator, or set on the media with REST after the upload.
ALT_RULE_FROM = '2026-12-09 17:00'
ALT_CREDIT_TOKENS = ('تصميم خفقة', 'تصميم الغلاف', 'صورة:', 'تصوير', 'CC BY', 'CC0',
                     'CC-BY', 'Wikimedia', 'ويكيميديا', 'كومنز', 'Pexels', 'Unsplash',
                     'Getty', 'رويترز', 'أ.ف.ب', 'AFP', 'Reuters', 'ملكية عامة',
                     'بيكسابي', 'Pixabay', 'فليكر', 'Flickr')
_THIRD_PARTY = ('CC BY', 'CC0', 'CC-BY', 'Wikimedia', 'ويكيميديا', 'كومنز', 'Pexels',
                'Getty', 'رويترز', 'أ.ف.ب', 'AFP', 'Reuters', 'Unsplash', 'ملكية عامة',
                'Pixabay', 'بيكسابي', 'Flickr', 'فليكر')
_ALT_PREFIX = re.compile(r'^\s*alt\s*:', re.I)
_ALT_FILE = re.compile(r'^[\w\-. ]+\.(?:webp|jpe?g|png|gif|avif)$', re.I)
_CREDIT_P = re.compile(
    r'<p\b[^>]*class\s*=\s*["\'][^"\']*\bkh-credit\b[^"\']*["\'][^>]*>(.*?)</p>',
    re.S | re.I)


def credit_line(content):
    """The cover-credit paragraph text, or '' when the body has none."""
    m = _CREDIT_P.search(content or '')
    if not m:
        return ''
    return ' '.join(strip_tags(m.group(1)).split())


def alt_verdict(alt_text, content=None, credit_blocking=False):
    """state is ok / fail / warn; blocking is True only for a fail.

    An unreadable media record never reaches here (featured_media_check says
    unverified and the caller reports UNVERIFIED), so a missing alt here means
    the record was read and the field really is empty.
    """
    alt = (alt_text or '').strip()
    if not alt:
        return {'state': 'fail', 'blocking': True, 'credit': 'missing', 'alt': alt,
                'reason': ('الـalt فاضي — اكتب وصف الصورة والكريدت بعد المولّد، '
                           'أو اضبطه من REST بعد الرفع')}
    if _ALT_PREFIX.match(alt):
        return {'state': 'fail', 'blocking': True, 'credit': 'prefix', 'alt': alt,
                'reason': ('الـalt بيبدأ بـ«ALT: » — ده سطر المولّد مش alt. اكتب الـalt '
                           'بعده، أو اضبطه من REST بعد الرفع')}
    if _ALT_FILE.match(alt):
        return {'state': 'fail', 'blocking': True, 'credit': 'filename', 'alt': alt,
                'reason': 'الـalt اسم ملف — اكتب وصف الصورة والكريدت'}
    cr = credit_line(content)
    if cr and any(k in cr for k in _THIRD_PARTY) and not any(k in alt for k in ALT_CREDIT_TOKENS):
        st = 'fail' if credit_blocking else 'warn'
        return {'state': st, 'blocking': credit_blocking, 'credit': 'missing', 'alt': alt,
                'reason': ('الكريدت مش في الـalt — سطر الكريدت بيقول «%s» والـalt مافيهوش كريدت'
                           % cr[:70])}
    return {'state': 'ok', 'blocking': False, 'credit': 'ok', 'alt': alt, 'reason': ''}


# v1.8.4 (Main, 9 Dec 17:02): the publish minute itself. 15246 (FR) published at
# 17:00:11 and the guard said nothing, because it only ever looked at the gap.
# Mohamed's rule: no round publish times. The theme hook stamps the review line
# with the post's modified time, so the final minute has to be checked too.
ROUND_RULE_FROM = '2026-12-09 17:00'
# v1.8.23 (main, 10 Dec 23:09): the second half of the publish-time rule. A rounded
# minute was already a blocking fail here; a same-language gap under 15 minutes was
# measured nowhere on the desk side, and 10 same-language gaps under 11 minutes went
# live on 10 Dec alone. This measures it in the guard itself. Main's condition: it must
# never stop publishing because the guard itself is unsure - an unreadable input is a
# WARN with the reason, never a pass and never a block.
# v1.8.25 (Main, 11 Dec 06:35, QA bundle): the build Main first numbered v1.8.24, renumbered
# so one number carries one hash - the v1.8.24 hash 85c1cc043b721d5d45c613f23e521f52 belongs
# to an earlier build without FAIL CLOSED and with the 15-minute limit.
# Two changes from v1.8.23:
#   1. LANG_GAP_MINUTES 15 -> 14.
#   2. FAIL CLOSED: lang_gap_verdict never returns 'warn' any more. Every "cannot read"
#      path - no publish time, unknown language, REST error, a non-list answer, no rows,
#      unreadable language of the previous posts, unreadable previous date - is now
#      state=fail, blocking=True, so it lands in problems and the guard exits 1 instead of
#      printing a warn nobody sees. The one legitimate ok stays: "no previous post in the
#      same language". The only way to skip the check is the explicit --no-lang-gap, and
#      that is printed and recorded.
LANG_GAP_MINUTES = 14

# v1.8.26 (Main, 11 Dec 08:52): merged in from the desk-lineage build 6ca99fd8.
# Two files both called v1.8.23 were in circulation: 6ca99fd8 carried the editor-block
# check (and the newer apply/lead rules), a80a9f88 carried the language-gap and cover
# template checks. Neither had both. This build is the union, on the 8372daad base.

EDITOR_BLOCK_MARK = 'ما أضافه المحرر'

EDITOR_BLOCK_CLASSES = ('kh-editor-note', 'kh-editor-block', 'kh-editor',
                        'kh-added', 'kh-added-t', 'kh-add')

APPLY_HEADINGS = ('التقديم', 'كيف أقدم', 'كيفية التقديم', 'خطوات التقديم', 'التسجيل',
                  'how to apply', 'apply now', 'comment postuler', 'inscription')

def editor_block_found(content):
    """(found, how). how is 'text', 'class:<name>' or ''.

    v1.8.23: the phrase OR the markup. An EN/FR post carries the block without the
    Arabic words, so the class list is the thing that travels between languages.
    """
    s = content or ''
    if EDITOR_BLOCK_MARK in s:
        return True, 'text'
    for m in _CLS.finditer(s):
        for tok in m.group(1).lower().split():
            if tok in EDITOR_BLOCK_CLASSES:
                return True, 'class:%s' % tok
    return False, ''

def editor_block_verdict(content, block=True):
    """«ما أضافه المحرر». state: ok / fail / warn.

    block=True (the default since v1.8.22) makes a missing block blocking.
    v1.8.23: found by the Arabic phrase OR by an editor-block class (EN/FR posts).
    """
    found, how = editor_block_found(content)
    if found:
        return {'state': 'ok', 'blocking': False, 'reason': '', 'found_by': how}
    if not block:
        return {'state': 'warn', 'blocking': False, 'found_by': '',
                'reason': 'مفيش بلوك «%s» ولا كلاس محرر — شرط نشر، اتحوّل لتحذير بالأمر'
                          % EDITOR_BLOCK_MARK}
    return {'state': 'fail', 'blocking': True, 'found_by': '',
            'reason': ('مفيش بلوك «%s» ولا كلاس محرر (kh-editor-note/kh-added) — شرط نشر: '
                       'المقال لازم يقول إيه اللي المحرر ضافه' % EDITOR_BLOCK_MARK)}

def _selftest_editor_block():
    """v1.8.23: the four cases Main named - ar+block, en+block, none, ar none."""
    cases = []
    ar_block = '<div class="kh-editor-note">ما أضافه المحرر: جدول الأسعار.</div>'
    en_block = '<div class="kh-editor-note">Editor\'s note: what we added to the source.</div>'
    fr_block = '<ul class="kh-added"><li>Ce que la rédaction a ajouté.</li></ul>'
    plain = '<p>Body with nothing that says what the desk added.</p>'
    v = editor_block_verdict(ar_block)
    cases.append(('must-pass: Arabic post with the block', v['state'] == 'ok' and v['found_by'] == 'text'))
    v = editor_block_verdict(en_block)
    cases.append(('must-pass: English post, block by class', v['state'] == 'ok' and v['found_by'] == 'class:kh-editor-note'))
    v = editor_block_verdict(fr_block)
    cases.append(('must-pass: French post, block by class', v['state'] == 'ok' and v['found_by'] == 'class:kh-added'))
    v = editor_block_verdict(plain)
    cases.append(('must-fire: no block at all', v['state'] == 'fail' and v['blocking'] is True))
    v = editor_block_verdict(plain, block=False)
    cases.append(('must-warn: --editor-block-warn turns it off', v['state'] == 'warn' and v['blocking'] is False))

    bad = [name for name, ok in cases if not ok]
    print('SELFTEST editor_block: %d/%d' % (len(cases) - len(bad), len(cases)))
    for name, ok in cases:
        print('  %s  %s' % ('PASS' if ok else 'FAIL', name))
    return 0 if not bad else 1



def _lang_of_content(content):
    """'ar' / 'fr' / 'en' from the body text itself. Offline, no network."""
    t = strip_tags(content or '')
    ar = len(re.findall(r'[\u0600-\u06FF]', t))
    fr = len(re.findall(r'[\u00e0\u00e2\u00e7\u00e9\u00e8\u00ea\u00eb\u00ee\u00ef\u00f4\u00fb\u00f9\u00fc\u0153]', t))
    latin = len(re.findall(r'[A-Za-z]', t))
    if ar > max(latin, fr):
        return 'ar'
    if fr and fr >= max(3, latin // 20):
        return 'fr'
    return 'en' if latin else None


def _lang_matches(row_lang, want):
    if not row_lang or not want:
        return False
    return str(row_lang).lower().split('-')[0] == str(want).lower().split('-')[0]


def _html_lang_of(link, timeout=20, auth=None, get_text=None):
    """The <html lang> of a post page - the fallback when the REST row has no lang."""
    if not link:
        return None
    try:
        txt = (get_text or _get_text)(link, timeout, auth=auth)
    except Exception:
        return None
    m = re.search(r'<html[^>]*\blang="([^"]+)"', txt or '', re.I)
    return m.group(1) if m else None


def _lang_from_link(link):
    """en / fr from the post URL prefix; ar otherwise. The language lives in the path."""
    m = re.search(r'khafqa\.com/(en|fr)/', link or '')
    return m.group(1) if m else 'ar'


def _lang_from_link(link):
    """en / fr from the post URL prefix; ar otherwise. The language lives in the path."""
    m = re.search(r'khafqa\.com/(en|fr)/', link or '')
    return m.group(1) if m else 'ar'


def lang_gap_verdict(when, want_lang, api_base=API_BASE, auth=None, post_id=None,
                     min_gap=LANG_GAP_MINUTES, timeout=30, get_json=None, get_text=None,
                     warn_only=False):
    """The same-language gap to the previous post, measured - and REPORTED, never enforced.

    v1.8.28 (Main, 11 Dec 08:55): one rule, one place that enforces it. The same-language
    gap is enforced by kh_spacing_check v5.4 (kh_publish runs it in spacing_gate). This
    function measured the same rule a second time, with its own reading of "cannot read",
    and the two disagreed - which stopped a desk (US/CA, post 16854) without protecting
    anything. From here on this verdict is advisory: it always prints what it measured and
    says where the decision is made. state is ok / warn only; blocking is always False.

    v1.8.27 kept: the previous post's language comes from the REST lang field when present
    and from the URL prefix (/en/, /fr/) when it is not, so "no previous post in this
    language" is a real answer, not a read failure.
    """
    def _warn(reason, extra=None):
        out = {'state': 'warn', 'blocking': False, 'gap_minutes': None,
               'lang': want_lang, 'reason': reason, 'decided_by': 'kh_spacing_check'}
        if extra:
            out.update(extra)
        return out

    import datetime as _d
    if when is None:
        return _warn('LANG GAP UNVERIFIED: مفيش وقت نشر — الفجوة مش مقيسة هنا')
    if not want_lang:
        return _warn('LANG GAP UNVERIFIED: اللغة مش معروفة — الفجوة مش مقيسة هنا')
    stamp = when.strftime('%Y-%m-%dT%H:%M:%S')
    url = ('%s/posts?per_page=20&before=%s&orderby=date&order=desc&_fields=id,date,link,lang'
           % (api_base.rstrip('/'), stamp))
    try:
        rows = (get_json or _get_json)(url, timeout, auth=auth)
    except Exception as e:
        return _warn('LANG GAP UNVERIFIED: قراءة REST فشلت (%s: %s) — الفجوة مش مقيسة هنا'
                     % (type(e).__name__, e))
    if not isinstance(rows, list):
        return _warn('LANG GAP UNVERIFIED: رد REST مش قائمة (%s) — الفجوة مش مقيسة هنا'
                     % (str(rows)[:200] or 'فاضي'))
    rows = [r for r in rows if str(r.get('id')) != str(post_id)]
    if not rows:
        return _warn('LANG GAP UNVERIFIED: مفيش بوستات راجعة من الموقع — الفجوة مش مقيسة هنا')

    def _dt(v):
        try:
            return _d.datetime.strptime((v or '')[:16].replace('T', ' '), '%Y-%m-%d %H:%M')
        except ValueError:
            return None

    def _row_lang(r):
        v = r.get('lang')
        if _lang_matches(v, 'en'):
            return 'en'
        if _lang_matches(v, 'fr'):
            return 'fr'
        if _lang_matches(v, 'ar'):
            return 'ar'
        link = r.get('link') or ''
        if not link:
            return None
        return _lang_from_link(link)

    langs = [_row_lang(r) for r in rows]
    same = [r for r, lg in zip(rows, langs) if lg == want_lang]
    if not same and all(lg is None for lg in langs):
        for r in rows[:4]:
            hl = _html_lang_of(r.get('link'), timeout, auth=auth, get_text=get_text)
            if _lang_matches(hl, want_lang):
                same = [r]
                break
        if not same:
            return _warn('LANG GAP UNVERIFIED: لغة البوستات السابقة مش مقروءة — الفجوة مش مقيسة هنا')
    if not same:
        return {'state': 'ok', 'blocking': False, 'gap_minutes': None, 'lang': want_lang,
                'decided_by': 'kh_spacing_check',
                'reason': 'مفيش بوست سابق بنفس اللغة (%s) - مفيش تباعد مطلوب' % want_lang}
    prev = same[0]
    prev_dt = _dt(prev.get('date'))
    if prev_dt is None:
        return _warn('LANG GAP UNVERIFIED: تاريخ البوست السابق مش مقروء — الفجوة مش مقيسة هنا')
    gap = (when - prev_dt).total_seconds() / 60.0
    info = {'gap_minutes': round(gap, 1), 'prev_id': prev.get('id'),
            'prev_time': prev_dt.strftime('%H:%M'), 'lang': want_lang,
            'decided_by': 'kh_spacing_check'}
    if gap < min_gap:
        info.update({'state': 'warn', 'blocking': False,
                     'reason': ('التباعد بنفس اللغة %s: البوست السابق %s (%s) قبله %.1f دقيقة — '
                                'الحد الأدنى %d دقيقة — القرار لـkh_spacing_check'
                                % (want_lang, prev.get('id'), prev_dt.strftime('%H:%M'),
                                   gap, min_gap))})
        return info
    info.update({'state': 'ok', 'blocking': False,
                 'reason': 'التباعد بنفس اللغة %s: %.1f دقيقة بعد %s (%s) - الحد الأدنى %d دقيقة'
                           % (want_lang, gap, prev.get('id'), prev_dt.strftime('%H:%M'), min_gap)})
    return info


ROUND_MINUTES = (0, 15, 30, 45)


def minute_verdict(dt, label='النشر'):
    """state ok / fail for one datetime: :00 :15 :30 :45 are refused."""
    if dt is None:
        return {'state': 'warn', 'blocking': False, 'minute': None,
                'reason': 'فحص دقيقة %s مش متشغّل — الوقت مش معروف' % label}
    if dt.minute in ROUND_MINUTES:
        return {'state': 'fail', 'blocking': True, 'minute': dt.minute,
                'reason': ('دقيقة %s مستديرة (%s) — محمد بيمنع :00/:15/:30/:45. '
                           'أعِد الجدولة على دقيقة مش مستديرة' % (label, dt.strftime('%H:%M')))}
    return {'state': 'ok', 'blocking': False, 'minute': dt.minute,
            'reason': '', 'time': dt.strftime('%H:%M')}


def _post_time_record(post_id, api_base=API_BASE, timeout=30, auth=None):
    """The published time and the final modified time, read from the post."""
    url = ('%s/posts/%s?_fields=id,status,date,modified'
           % (api_base.rstrip('/'), post_id))
    return _get_json(url, timeout, auth=auth)


# v1.8.11: SCHEDULED POST (band 172 — main, 9 Dec 18:37, lesson from the FR desk)
def scheduled_verdict(post_id, api_base=API_BASE, auth=None, block=False, rec=None):
    """A scheduled (status=future) post must not be edited: the save moves
    `modified`, the spacing gate reads it again, and the post is rescheduled to
    another slot (15307: 18:34:30 -> 18:49:30 after a PATCH to _kh_cover_tpl).
    state: ok / warn / fail / skip / unverified. Default WARN (band 172)."""
    if post_id is None:
        return {'state': 'skip', 'blocking': False, 'status': None, 'slot': None,
                'reason': 'فحص المقال المجدول مش متشغّل — مفيش --post-id'}
    if rec is None:
        try:
            rec = _post_time_record(post_id, api_base, auth=auth)
        except Exception as e:
            return {'state': 'unverified', 'blocking': False, 'status': None, 'slot': None,
                    'reason': 'تعذّر قراءة حالة البوست (UNVERIFIED، مش سليم): %s' % e}
    st = (rec.get('status') or '').strip()
    if st != 'future':
        return {'state': 'skip', 'blocking': False, 'status': st, 'slot': None,
                'reason': 'البوست مش مجدول (status=%s) — بند 172 مش بيتطبق' % (st or '?')}
    when = (rec.get('date') or '')[:16].replace('T', ' ')
    msg = ('البوست مجدول (future) على السلوت %s — ممنوع أي PATCH أو تعديل عليه دلوقتي: '
           'الحفظ بيحرّك modified وبيشغّل بوابة التباعد، فالبوست بيتعاد جدولته لسلوت تاني '
           '(15307: 18:34:30 بقى 18:49:30 بسبب PATCH على _kh_cover_tpl). '
           'أجّل التعديل لبعد ما ينشر' % (when[-5:] if when else '?'))
    return {'state': 'fail' if block else 'warn', 'blocking': bool(block),
            'status': st, 'slot': when, 'reason': msg}


def featured_media_check(post_id, media_id, api_base=API_BASE, retry_wait=1.5,
                         auth=None):
    """v1.7.5: verify the link, and say UNVERIFIED when it cannot be read.

    Anonymous REST refuses media that belongs to an unpublished post (401
    rest_forbidden), so a single /media/<id> read is blind exactly when a desk
    publishes. Three routes are tried in order — /media/<id>, the public media
    listing, then the post's own featured_media field — and a read that never
    succeeds comes back as `unverified`, never as a pass (main, 9 Dec 09:32).
    """
    import time
    errors, rec = [], None
    routes = []
    if auth:
        routes.append(('media(auth)', lambda: _media_record(media_id, api_base, auth=auth)))
        routes.append(('media_list(auth)',
                       lambda: _media_list_record(media_id, api_base, auth=auth)))
    routes.append(('media', lambda: _media_record(media_id, api_base)))
    routes.append(('media_list', lambda: _media_list_record(media_id, api_base)))
    for name, fn in routes:
        for attempt in (1, 2):
            try:
                rec = fn()
                break
            except Exception as e:
                errors.append('%s: %s' % (name, e))
                if attempt == 1:
                    time.sleep(retry_wait)
        if rec is not None:
            break
    state, msg, by = 'unknown', '', None
    if rec is not None:
        state, msg = featured_media_verdict(rec, post_id)
        by = 'media' if state == 'ok' else None
    if state != 'ok' and state != 'wrong_parent':
        # the media side is unreadable or records no parent: ask the post instead
        try:
            try:
                pr = _post_featured(post_id, api_base, auth=auth) if auth else None
                if pr is None:
                    raise RuntimeError('no auth')
            except Exception:
                pr = _post_featured(post_id, api_base)
            got = pr.get('featured_media')
            try:
                got = int(got or 0)
            except (TypeError, ValueError):
                got = 0
            if got and got == int(media_id):
                state, by = 'ok', 'post.featured_media'
                msg = ('الربط متأكد من ناحية البوست (featured_media = %s) — '
                       'قراءة ملف الميديا نفسها مش متاحة' % media_id)
            elif got:
                state = 'wrong_parent'
                msg = ('البوست مربوط بميديا تانية (featured_media = %d، المطلوب %s)'
                       % (got, media_id))
            else:
                state = 'wrong_parent'
                msg = 'البوست مفيهوش صورة مميزة مربوطة'
        except Exception as e:
            errors.append('post: %s' % e)
    if state != 'ok' and state != 'wrong_parent':
        state = 'unverified'
        msg = ('تعذّر التحقق من الصورة المميزة — الفحص مش قادر يقرا الميديا ولا البوست '
               '(UNVERIFIED، مش سليم): %s' % ' | '.join(errors[:3]))
        if auth:
            msg += ' [اتجربت صلاحية --auth-user وما نفعتش — راجع اسم المستخدم وكلمة السر]'
    eff = (rec or {}).get('post_parent')
    if eff in (None, 0, '0'):
        eff = (rec or {}).get('post')
    return {'ok': state == 'ok', 'state': state, 'reason': msg,
            'verified': state == 'ok', 'verified_by': by, 'auth_used': bool(auth),
            'media_read': rec is not None,
            'alt_text': (rec or {}).get('alt_text', ''),
            'media_id': (rec or {}).get('id', media_id), 'post_parent': eff,
            'post': (rec or {}).get('post'),
            'post_parent_raw': (rec or {}).get('post_parent'),
            'source_url': (rec or {}).get('source_url', ''),
            'date': (rec or {}).get('date', '')}


def _lead_plain(h):
    h = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', h or '', flags=re.S | re.I)
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', h)).strip()


def _lead_words(s, n=25):
    return re.findall(r'[^\s]+', s or '')[:n]


def _strip_named_blocks(h, names=('kh-summary', 'kh-alert')):
    """v1.7.8: remove whole elements carrying these classes (div/p/ul), nested
    ones included. They restate the lead by design and are not the article body."""
    pat = re.compile(r'<(div|p|ul|section)\b[^>]*class\s*=\s*["\'][^"\']*\b(?:%s)\b[^"\']*["\'][^>]*>'
                     % '|'.join(names), re.I)
    out, i = [], 0
    while True:
        m = pat.search(h, i)
        if not m:
            out.append(h[i:])
            break
        out.append(h[i:m.start()])
        tag = m.group(1).lower()
        j, depth = m.end(), 1
        for t in re.finditer(r'</?%s\b[^>]*>' % tag, h[j:], re.I):
            depth += -1 if t.group(0).startswith('</') else 1
            if depth == 0:
                j = j + t.end()
                break
        i = j
    return ''.join(out)


def lead_verdict(body_html, excerpt, require=False, n=25):
    """v1.7.6: the excerpt is what the theme prints as the lead. It must not
    repeat the article's opening words, and it must be 20-25 words (v1.7.9)."""
    ex = _lead_plain(excerpt or '')
    if not ex:
        return {'state': 'fail' if require else 'warn', 'verified': True,
                'reason': ('مفيش excerpt — مطلوب excerpt يدوي 20-25 كلمة مختلف عن الليد'
                           if require else
                           'مفيش excerpt — الثيم هيطبع الليد فوق المتن')}
    body = _lead_plain(_strip_named_blocks(body_html or ''))
    key = ' '.join(_lead_words(ex, n))
    if key and key in body:
        return {'state': 'fail' if require else 'warn', 'verified': True,
                'reason': ('أول %d كلمة من الـexcerpt مكررة حرفيًا في المتن — الليد لازم '
                           'يكون جملة مختلفة عن أول جملة في المتن' % n)}
    w = len(_lead_words(ex, 200))
    if not (20 <= w <= 25):
        # Main, 10 Dec 08:14: a wrong excerpt COUNT is a STOP wherever an excerpt is
        # required (--require-excerpt), not a WARN. 2.4.1 made it a WARN at 06:43 and
        # Main reverted that at 08:13: the written rule must be enforced by the tool.
        # The message carries the count and the window so the desk fixes it without asking.
        return {'state': 'fail' if require else 'warn', 'verified': True,
                'reason': 'excerpt %d كلمة — النافذة 20-25 (بند 115)' % w}
    return {'state': 'ok', 'verified': True, 'reason': ''}


AUTHOR_LOG = '/downloads/work/pubguard-author.log'


def _author_log(state, post_id, author_id, reason):
    """Append one line per non-OK author verdict (9 Dec 14:05, Main: the rejections
    must be readable after the fact so a real writer that is missing from the roster
    shows up and gets added). Never raises: a logging problem must not stop a check."""
    try:
        import datetime as _dt
        with open(AUTHOR_LOG, 'a', encoding='utf-8') as fh:
            fh.write('%s\t%s\tpost=%s\tauthor=%s\t%s\n' % (
                _dt.datetime.now().strftime('%Y-%m-%d %H:%M:%S'), state, post_id,
                author_id, (reason or '').replace('\n', ' ')[:300]))
    except Exception:
        pass


# v1.8.5 (Main, 9 Dec 17:26): slug, review stamp, review name.
SLUG_RULE_FROM = '2026-12-09 17:30'
_LATIN_SLUG = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
_REVIEW_NAME = re.compile(
    r'(?:المحرر المسؤول|Responsible editor|Rédacteur responsable)\s*:?\s*([^—–\-|،,]+)')
_REVIEW_ARABIC = re.compile(r'(آخر تحديث|المحرر المسؤول)')
_TIME_12 = re.compile(r'\d{1,2}:\d{2}\s*(?:ص|م)(?!\w)|\d{1,2}:\d{2}\s*(?:AM|PM)', re.I)
_TIME_ANY = re.compile(r'\d{1,2}:\d{2}')


def review_line_text(content):
    """The first review-line paragraph's plain text, or ''."""
    for m in _REVIEW_P.finditer(content or ''):
        if _REVIEW_CLS.search(m.group(1)) and _REVIEW_LAB.search(re.sub(r'<[^>]+>', ' ', m.group(2))):
            return ' '.join(strip_tags(m.group(2)).split())
    return ''


def slug_verdict(slug):
    """Latin-only slug. state ok / fail / warn."""
    s = (slug or '').strip()
    if not s:
        return {'state': 'warn', 'blocking': False, 'slug': s,
                'reason': 'السلاج مش مقروء — الفحص ماشتغلش (مش pass)'}
    if re.search(r'[^\x00-\x7F]', s):
        return {'state': 'fail', 'blocking': True, 'slug': s,
                'reason': ('السلاج فيه حروف مش لاتينية (%s) — اللينك لازم يكون لاتيني. '
                           'اضبط السلاج قبل النشر' % s[:70])}
    if not _LATIN_SLUG.match(s.lower()):
        return {'state': 'fail', 'blocking': True, 'slug': s,
                'reason': ('السلاج مش لاتيني نظيف (%s) — حروف صغيرة وأرقام وشُرَط بس' % s[:70])}
    return {'state': 'ok', 'blocking': False, 'slug': s, 'reason': ''}


def review_stamp_verdict(content):
    """Arabic review line must carry ص/م (12-hour). 24-hour form = REJECT."""
    line = review_line_text(content)
    if not line:
        return {'state': 'skip', 'blocking': False, 'line': '',
                'reason': 'مفيش سطر مراجعة — الحضور شغل kh_review_gate'}
    if not _REVIEW_ARABIC.search(line):
        return {'state': 'skip', 'blocking': False, 'line': line[:120],
                'reason': 'سطر مراجعة مش عربي — قاعدة ص/م مش بتتطبق'}
    if _TIME_ANY.search(line) and not _TIME_12.search(line):
        return {'state': 'fail', 'blocking': True, 'line': line[:140],
                'reason': ('سطر المراجعة بصيغة 24 ساعة من غير «ص»/«م» (%s) — ده ستامب أول حفظ. '
                           'احفظ المتن تاني واتأكد من الصيغة قبل النشر' % line[:80])}
    return {'state': 'ok', 'blocking': False, 'line': line[:120], 'reason': ''}


_REVIEW_MARKERS = ('آخر تحديث', 'اخر تحديث', 'last updated', 'dernière mise à jour',
                   'derniere mise a jour', 'mis à jour', 'updated')


def review_marker_verdict(content):
    """The review line must carry the last-updated marker (v1.8.6).

    Without it the theme hook adds its own line at publish time and the post lands
    with two (15229, 5847). One line in the payload, with the marker, by the letter.
    """
    line = review_line_text(content)
    if not line:
        return {'state': 'skip', 'blocking': False, 'line': '',
                'reason': 'مفيش سطر مراجعة — الحضور شغل kh_review_gate'}
    low = line.lower()
    if not any(k in low for k in _REVIEW_MARKERS):
        return {'state': 'fail', 'blocking': True, 'line': line[:140],
                'reason': ('سطر المراجعة في البايلود من غير «آخر تحديث» — الهوك بيضيف سطره '
                           'فالبوست بيطلع بسطرين. اكتب السطر بالصيغة المعتمدة بالحرف '
                           '(… — آخر تحديث <التاريخ>، <الوقت>)')}
    return {'state': 'ok', 'blocking': False, 'line': line[:120], 'reason': ''}


def review_name_verdict(content, author_name):
    """The review-line name must be the post author's name."""
    line = review_line_text(content)
    if not line:
        return {'state': 'skip', 'blocking': False, 'name': None, 'author_name': author_name,
                'reason': 'مفيش سطر مراجعة'}
    m = _REVIEW_NAME.search(line)
    if not m:
        return {'state': 'skip', 'blocking': False, 'name': None, 'author_name': author_name,
                'reason': 'مفيش اسم بعد ليبل المراجعة'}
    got = m.group(1).strip(' .:،,')
    if not author_name:
        return {'state': 'unverified', 'blocking': False, 'name': got, 'author_name': None,
                'reason': ('اسم صاحب البوست مش مقروء (UNVERIFIED، مش سليم) — '
                           'شغّل بـ--auth-user/--auth-pass عشان الفحص يتأكد')}
    if got and (got in author_name or author_name in got):
        return {'state': 'ok', 'blocking': False, 'name': got, 'author_name': author_name,
                'reason': ''}
    return {'state': 'fail', 'blocking': True, 'name': got, 'author_name': author_name,
            'reason': ('اسم سطر المراجعة «%s» مش صاحب البوست «%s» — الاسم من صاحب البوست بس، '
                       'وممنوع أي ديسك يكتب اسم محرر في النص' % (got, author_name))}


def _get_text(url, timeout=30, auth=None):
    import urllib.request
    headers = dict(UA_HEADERS)
    h = _auth_header(auth)
    if h:
        headers['Authorization'] = h
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode('utf-8', 'replace')


def post_identity(post_id, api_base=API_BASE, timeout=30, auth=None):
    """(slug, author_id, link) from the post record, or (None, None, None)."""
    rec = _get_json('%s/posts/%s?_fields=id,slug,author,link' % (api_base.rstrip('/'), post_id),
                    timeout, auth=auth)
    return rec.get('slug'), rec.get('author'), rec.get('link')


def author_name_of(author_id, link=None, api_base=API_BASE, timeout=30, auth=None):
    """(name, source). /users needs credentials; the public page carries JSON-LD."""
    if auth and author_id:
        try:
            rec = _get_json('%s/users/%s?_fields=id,name' % (api_base.rstrip('/'), author_id),
                            timeout, auth=auth)
            nm = (rec.get('name') or '').strip()
            if nm:
                return nm, 'users'
        except Exception:
            pass
    if link:
        try:
            page = _get_text(link, timeout, auth=auth)
        except Exception:
            page = ''
        for b in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', page, re.S):
            for m in re.finditer(r'"author"\s*:\s*(?:\{\s*|\[\s*\{)([^{}]*)\}', b):
                nm = re.search(r'"name"\s*:\s*"([^"]+)"', m.group(1))
                if nm:
                    return html.unescape(nm.group(1)).strip(), 'json-ld'
    return None, None


# ---------------------------------------------------------------------------
# v1.8.7: APPLICATION / REGISTRATION BLOCK (band 170)
APPLY_CLASS = 'kh-apply'
APPLY_BUTTONS = ('قدّم من هنا', 'قدم من هنا', 'سجّل من هنا', 'سجل من هنا',
                 'apply here', 'apply now', 'register here', 'sign up here',
                 'postuler ici', "s'inscrire ici", 'inscrivez-vous ici', 's’inscrire ici')
APPLY_STRONG = ('تقديم', 'التقديم', 'التسجيل', 'سجّل', 'استمارة',
                'apply', 'application', 'register', 'registration',
                'candidature', 'postuler', 'inscription', "s'inscrire", 's’inscrire')
APPLY_AT_END_MIN = 0.60       # v1.8.9 (Mohamed, 6:28 PM): the block sits at the END of the article
APPLY_MIN_WORDS = 1000        # application reports target ~1000 words in the body, not 550


def _apply_window(content):
    """(offset, chunk) of the kh-apply block, or None."""
    m = re.search(r'<div[^>]*class="[^"]*\b%s\b[^"]*"[^>]*>' % APPLY_CLASS, content or '', re.I)
    if not m:
        return None
    return m.start(), (content or '')[m.start():m.start() + 1600]


def apply_block_verdict(content, block=False):
    """Apply/registration block. state: ok / fail / warn / skip.

    block=True makes a MISSING block blocking; a broken block (no link, internal
    link) is blocking either way because the button would go nowhere.
    """
    content = content or ''
    win = _apply_window(content)
    if win is not None:
        pos, chunk = win
        href = re.search(r'<a\b[^>]*href="(https?://[^"]+)"', chunk, re.I)
        if not href:
            return {'state': 'fail', 'blocking': True, 'href': None,
                    'reason': ('بلوك التقديم موجود بس مفيهوش لينك http — الزرار لازم يودّي على '
                               'اللينك الرسمي')}
        if re.search(r'khafqa\.com', href.group(1), re.I):
            return {'state': 'fail', 'blocking': True, 'href': href.group(1),
                    'reason': 'لينك بلوك التقديم داخلي (khafqa.com) — لازم لينك التقديم الرسمي'}
        low = chunk.lower()
        notes = []
        if not any(b.lower() in low for b in APPLY_BUTTONS):
            notes.append('نص الزرار مش المعتمد («قدّم من هنا» / «سجّل من هنا» / Apply here)')
        if pos < APPLY_AT_END_MIN * max(1, len(content)):
            notes.append('البلوك واقع في أول المتن — مكانه آخر المقال بعد المتن كله '
                         '(بعد %d%% من النص)' % int(APPLY_AT_END_MIN * 100))
        # v1.8.20 (Main, 10 Dec 08:57): the apply-body length is INFORMATION, not a WARN.
        # The 1000-word figure is an internal target, not a standard; the article window is
        # the only thing that stops. A WARN demanding 250 more words on a published post is
        # an invitation to pad, and padding is worse than the number. The one exception is a
        # post whose apply steps are genuinely missing - that gets fixed with the missing
        # steps, not with word count.
        _words = len(strip_tags(content).split())
        info = ''
        if _words < APPLY_MIN_WORDS:
            info = ('متن التقديم %d كلمة (الهدف الداخلي %d) — معلومة، مش تحذير ومش شرط'
                    % (_words, APPLY_MIN_WORDS))
        if notes:
            return {'state': 'warn', 'blocking': False, 'href': href.group(1),
                    'reason': ' · '.join(notes), 'info': info}
        return {'state': 'ok', 'blocking': False, 'href': href.group(1), 'reason': '',
                'info': info}
    # v1.8.19: no kh-apply block -> zero inference from the body's words. An explicit
    # apply heading plus an external link raises a QUESTION for the desk; it never rejects
    # and it never blocks. A missing block is a question, not a defect.
    head = None
    for m in re.finditer(r'<h[23]\b[^>]*>(.*?)</h[23]>', content, re.S | re.I):
        txt = ' '.join(strip_tags(m.group(1)).split()).lower()
        if any(k in txt for k in APPLY_HEADINGS):
            head = txt[:60]
            break
    ext = re.search(r'href="(https?://(?!khafqa\.com)[^"]+)"', content, re.I)
    if head and ext:
        return {'state': 'warn', 'blocking': False, 'href': ext.group(1),
                'reason': ('فيه عنوان «%s» ولينك خارجي ومفيش بلوك «%s» — فيه خطوات تسجيل حقيقية؟ '
                           'لو أيوه ضيف البلوك، ولو لأ مفيش حاجة مطلوبة (ده سؤال مش رفض)'
                           % (head, APPLY_CLASS))}
    return {'state': 'skip', 'blocking': False,
            'reason': 'مفيش بلوك تقديم ومفيش عنوان تقديم صريح — مفيش استنتاج من كلمات المتن'}


# ---------------------------------------------------------------------------


def _main(argv):
    rest = argv[1:]
    covers, want, require = [], (COVER_W, COVER_H), False
    post_id, media_id, api_base, post_date = None, None, API_BASE, None
    excerpt_text, require_excerpt = None, False
    auth_user, auth_pass, auth_file = None, None, None
    post_publish = '--post-publish' in sys.argv
    alt_credit_warn = False
    alt_credit_block = False
    apply_block_block = False
    editor_block_block = True
    cover_tpl_block = True
    scheduled_block = False
    title_arg = None
    author_name_arg = None
    lang_arg = None
    lang_gap_min = LANG_GAP_MINUTES
    lang_gap_off = False
    lang_gap_warn = False
    plain = []
    i = 0
    while i < len(rest):
        a = rest[i]
        if a == '--cover' and i + 1 < len(rest):
            covers.append(rest[i + 1]); i += 2; continue
        if a == '--cover-size' and i + 1 < len(rest):
            m = re.match(r'^(\d+)\s*[xX*]\s*(\d+)$', rest[i + 1])
            if not m:
                sys.stderr.write('BAD --cover-size (want 1200x630)\n'); return 2
            want = (int(m.group(1)), int(m.group(2))); i += 2; continue
        if a == '--require-cover':
            require = True; i += 1; continue
        if a == '--lang' and i + 1 < len(rest):
            lang_arg = rest[i + 1]; i += 2; continue
        if a == '--min-lang-gap' and i + 1 < len(rest):
            try:
                lang_gap_min = float(rest[i + 1])
            except ValueError:
                sys.stderr.write('BAD --min-lang-gap (want minutes, e.g. 15)\n'); return 2
            i += 2; continue
        if a == '--no-lang-gap':
            lang_gap_off = True; i += 1; continue
        if a == '--lang-gap-warn':
            lang_gap_warn = True; i += 1; continue
        if a == '--post-id' and i + 1 < len(rest):
            post_id = rest[i + 1]; i += 2; continue
        if a == '--featured-media' and i + 1 < len(rest):
            media_id = rest[i + 1]; i += 2; continue
        if a == '--api-base' and i + 1 < len(rest):
            api_base = rest[i + 1]; i += 2; continue
        if a == '--post-date' and i + 1 < len(rest):
            import datetime as _dt
            raw = rest[i + 1].strip().replace('T', ' ')[:16]
            try:
                post_date = _dt.datetime.strptime(raw, '%Y-%m-%d %H:%M')
            except ValueError:
                sys.stderr.write('BAD --post-date (want YYYY-MM-DDTHH:MM site time)\n'); return 2
            i += 2; continue
        if a == '--excerpt' and i + 1 < len(rest):
            excerpt_text = rest[i + 1]; i += 2; continue
        if a == '--require-excerpt':
            require_excerpt = True; i += 1; continue
        if a == '--auth-user' and i + 1 < len(rest):
            auth_user = rest[i + 1]; i += 2; continue
        if a == '--auth-pass' and i + 1 < len(rest):
            auth_pass = rest[i + 1]; i += 2; continue
        if a == '--auth-file' and i + 1 < len(rest):
            auth_file = rest[i + 1]; i += 2; continue
        if a == '--alt-credit-warn':
            alt_credit_warn = True; i += 1; continue
        if a == '--alt-credit-block':
            alt_credit_block = True; i += 1; continue
        if a in ('--cover-tpl-block', '--cover-tpl-warn'):
            # v1.8.28: accepted and ignored. The _kh_cover_tpl check left the guard for the
            # server gate; the flags stay parseable so no desk's saved command line breaks.
            i += 1; continue
        if a == '--editor-block-warn':
            editor_block_block = False; i += 1; continue
        if a == '--editor-block-block':
            editor_block_block = True; i += 1; continue
        if a == '--apply-block-block':
            apply_block_block = True; i += 1; continue
        if a == '--apply-block-warn':
            apply_block_block = False; i += 1; continue
        if a == '--scheduled-edit-block':
            scheduled_block = True; i += 1; continue
        if a == '--scheduled-edit-warn':
            scheduled_block = False; i += 1; continue
        if a == '--title' and i + 1 < len(rest):
            title_arg = rest[i + 1]; i += 2; continue
        if a == '--author-name' and i + 1 < len(rest):
            author_name_arg = rest[i + 1]; i += 2; continue
        plain.append(a); i += 1
    auth = None
    if auth_file:
        try:
            raw = open(auth_file, encoding='utf-8').read().strip()
        except OSError as e:
            sys.stderr.write('BAD --auth-file: %s\n' % e); return 2
        if ':' not in raw:
            sys.stderr.write('BAD --auth-file (want one line: user:app-password)\n'); return 2
        u, pw = raw.split(':', 1)
        auth = (u.strip(), pw.strip().replace(' ', ''))
    elif auth_user and auth_pass:
        auth = (auth_user.strip(), auth_pass.strip().replace(' ', ''))
    elif auth_user or auth_pass:
        sys.stderr.write('BAD auth: --auth-user و--auth-pass لازم يكونوا مع بعض\n'); return 2
    # Main, 9 Dec 06:28: the featured-media check must NOT stop a desk from
    # publishing while desks are still on the old command. Missing args = WARN.
    media_note = None
    if post_id is None and media_id is None:
        media_note = ('فحص الصورة المميزة مش متشغّل — مفيش --post-id/--featured-media '
                      '(هيتشغّل إلزامي بعد ما التوزيع يوصل للديسكات)')
    elif (post_id is None) != (media_id is None):
        media_note = ('فحص الصورة المميزة مش متشغّل — ناقص %s'
                      % ('--featured-media' if media_id is None else '--post-id'))
    if require and not covers:
        sys.stderr.write('INPUT ERROR: --require-cover was given but no --cover file\n')
        return 2
    if '--selftest' in plain:
        return max(_selftest_words(), _selftest_titles(), _selftest_editor_block())
    args = [a for a in plain if not a.startswith('--')]
    as_json = '--json' in plain
    if args and args[0] != '-':
        try:
            src = open(args[0], encoding='utf-8').read()
        except OSError as e:
            sys.stderr.write('INPUT ERROR: %s\n' % e)
            return 2
    else:
        src = sys.stdin.read()
    res = check(src, covers=covers, cover_size=want)
    _wn, _ww = word_warn(src)
    res['words'] = _wn
    if _ww:
        res.setdefault('warn', []).append(_ww)
    td = None
    if title_arg:
        try:
            td = title_dup_check(title_arg, post_id=post_id, api_base=api_base,
                                 auth=auth)
            if td['state'] in ('duplicate', 'inconclusive'):
                res.setdefault('warn', []).append(td['reason'])
        except Exception as e:
            td = {'state': 'unverified', 'dups': [],
                  'reason': ('تعذّر فحص تكرار العنوان (UNVERIFIED، مش سليم): %s' % e)}
            res.setdefault('warn', []).append(td['reason'])
    else:
        td = {'state': 'skipped', 'dups': [],
              'reason': 'فحص تكرار العنوان مش متشغّل — مفيش --title'}
    lead = None
    if require_excerpt or excerpt_text:
        lead = lead_verdict(src, excerpt_text, require=require_excerpt)
        if lead['state'] == 'fail':
            res['ok'] = False
            res.setdefault('problems', []).append(lead['reason'])
        elif lead['state'] == 'warn':
            res.setdefault('warn', []).append(lead['reason'])
    fm = None
    if media_note is not None:
        fm = {'state': 'warn', 'warn': True, 'blocking': False, 'reason': media_note,
              'media_id': media_id, 'post_parent': None}
    elif post_id is not None and media_id is not None:
        try:
            fm = featured_media_check(post_id, media_id, api_base, auth=auth)
        except Exception as e:
            # v1.7.5 (main, 9 Dec 09:32): a read that never succeeded is UNVERIFIED.
            # It used to come back as a plain warn, which read like a pass.
            fm = {'state': 'unverified', 'warn': True, 'blocking': False,
                  'verified': False, 'verified_by': None, 'media_id': media_id,
                  'post_parent': None,
                  'reason': ('تعذّر التحقق من الصورة المميزة (UNVERIFIED، مش سليم): %s' % e)}
        import datetime as _dt
        _cut = _dt.datetime.strptime(MEDIA_RULE_FROM, '%Y-%m-%d %H:%M')
        fm['exempt'] = bool(post_date is not None and post_date < _cut)
        if fm['exempt']:
            fm['state'] = 'exempt'
            fm['reason'] = 'البوست قبل %s — الفحص ده مش بيتطبق (مفيش backfill)' % MEDIA_RULE_FROM
        elif fm['state'] in ('wrong_parent', 'unknown'):
            # Main, 9 Dec 07:41: attaching media is NOT a publish-time requirement while
            # desks move to the new order. Report it (WARN) and let publishing continue.
            # It becomes hard again once every desk uploads with post=<id>.
            # keep the verdict in `state` so a publish wrapper can tell the two cases
            # apart (wrong_parent = FAIL in a wrapper, unknown = WARN); the guard itself
            # never blocks publishing (main, 9 Dec 07:41 + 08:29)
            fm['warn'] = True
            fm['blocking'] = False
            _fix = ('الإصلاح: PATCH /media/%s {"post":%s}' % (fm.get('media_id'), post_id))
            if fm.get('post_parent') in (None, 0, '0'):
                fm['reason'] = ('الميديا مش مربوطة بالبوست (post فاضي). ' + _fix)
            else:
                fm['reason'] = ('الميديا مربوطة ببوست تاني (parent = %s). ' % fm.get('post_parent')) + _fix
    alt = None
    if fm is not None and fm.get('media_read'):
        try:
            alt = alt_verdict(fm.get('alt_text'), src, credit_blocking=alt_credit_block)
        except Exception as e:
            alt = {'state': 'unverified', 'blocking': False, 'alt': '',
                   'reason': 'تعذّر فحص الـalt (UNVERIFIED، مش سليم): %s' % e}
        import datetime as _dt2
        if post_date is not None and post_date < _dt2.datetime.strptime(ALT_RULE_FROM, '%Y-%m-%d %H:%M'):
            alt['state'] = 'exempt'
            alt['blocking'] = False
            alt['reason'] = 'البوست قبل %s — فحص الـalt مش بيتطبق (مفيش backfill)' % ALT_RULE_FROM
        if alt['state'] == 'fail':
            res['ok'] = False
            res.setdefault('problems', []).append(alt['reason'])
        elif alt['state'] == 'warn':
            res.setdefault('warn', []).append(alt['reason'])
    elif fm is not None and post_id is not None and media_id is not None:
        alt = {'state': 'unverified', 'blocking': False, 'alt': '',
               'reason': ('الـalt مش مقروء — ملف الميديا نفسه مش متاح (UNVERIFIED، مش سليم). '
                          'شغّل بـ--auth-user/--auth-pass، أو اضبط الـalt من REST بعد الرفع')}
    # v1.8.28 (Main, 11 Dec 08:55): the _kh_cover_tpl check is gone from the guard. The key
    # is not a registered REST meta key, so the guard can never read it from a desk machine:
    # it returned 'unverified' on every run - a line telling a desk a check ran when nothing
    # was checked. It belongs to the server gate, which reads the meta directly.
    ct = None
    eb = editor_block_verdict(src, block=editor_block_block)
    if eb['blocking']:
        res['ok'] = False
        res.setdefault('problems', []).append(eb['reason'])
    elif eb['state'] == 'warn':
        res.setdefault('warn', []).append(eb['reason'])
    ap = apply_block_verdict(src, block=apply_block_block)
    if ap['blocking']:
        res['ok'] = False
        res.setdefault('problems', []).append(ap['reason'])
    elif ap['state'] == 'warn':
        res.setdefault('warn', []).append(ap['reason'])
    mn = None
    mfails, mnotes = [], []
    published_state = None
    _time_rec_cache = None
    if post_date is not None:
        mv = minute_verdict(post_date, 'النشر المخطط')
        if mv['state'] == 'fail':
            mfails.append(mv['reason'])
        else:
            mnotes.append('planned=%s' % mv.get('time'))
    else:
        mnotes.append('مفيش --post-date')
    if post_publish and post_id is not None:
        _tr = None
        try:
            _tr = _post_time_record(post_id, api_base, auth=auth)
        except Exception as e:
            published_state = 'unverified'
            mnotes.append('modified مش مقروء: %s' % e)
        if _tr is not None:
            _time_rec_cache = _tr
            import datetime as _dt3

            def _p(v):
                try:
                    return _dt3.datetime.strptime((v or '')[:16].replace('T', ' '), '%Y-%m-%d %H:%M')
                except ValueError:
                    return None
            pub, mod = _p(_tr.get('date')), _p(_tr.get('modified'))
            if pub is not None and pub < _dt3.datetime.strptime(ROUND_RULE_FROM, '%Y-%m-%d %H:%M'):
                published_state = 'exempt'
                mnotes.append('البوست منشور قبل %s — مفيش backfill' % ROUND_RULE_FROM)
            else:
                for _lbl, _val in (('date', pub), ('modified', mod)):
                    if _val is not None and _val.minute in ROUND_MINUTES:
                        mfails.append('دقيقة %s النهائية مستديرة (%s) — محمد بيمنع :00/:15/:30/:45'
                                      % (_lbl, _val.strftime('%H:%M')))
                published_state = 'fail' if mfails else 'ok'
                if not mfails:
                    mnotes.append('date=%s · modified=%s'
                                  % (pub.strftime('%H:%M') if pub else '?',
                                     mod.strftime('%H:%M') if mod else '?'))
    if mfails:
        mn = {'state': 'fail', 'blocking': True, 'minute': None,
              'published': published_state, 'reason': ' · '.join(mfails)}
        res['ok'] = False
        res.setdefault('problems', []).append(mn['reason'])
    elif post_date is not None or published_state == 'ok':
        mn = {'state': 'ok', 'blocking': False, 'minute': None,
              'published': published_state, 'reason': ' · '.join(mnotes)}
    else:
        mn = {'state': 'warn', 'blocking': False, 'minute': None,
              'published': published_state,
              'reason': 'فحص دقيقة النشر مش متشغّل — ' + (' · '.join(mnotes) or 'مفيش وقت')}
        res.setdefault('warn', []).append(mn['reason'])
    lgap = None
    if lang_gap_off:
        # v1.8.25: the only way to skip the gap check. It is recorded, never silent.
        print('LANG GAP OFF: --no-lang-gap صريح - فحص التباعد متوقف في التشغيل ده (متسجل).')
        res.setdefault('warn', []).append('LANG GAP OFF: --no-lang-gap صريح')
    if not lang_gap_off:
        _when = None
        try:
            import datetime as _dtl
            if post_date is not None:
                _when = (_dtl.datetime.strptime(str(post_date)[:16].replace('T', ' '),
                                                '%Y-%m-%d %H:%M')
                         if not isinstance(post_date, _dtl.datetime) else post_date)
            else:
                _when = _dtl.datetime.now()
        except Exception:
            _when = None
        _lang = lang_arg or _lang_of_content(src)
        lgap = lang_gap_verdict(_when, _lang, api_base, auth=auth, post_id=post_id,
                                min_gap=lang_gap_min, warn_only=lang_gap_warn)
        if lgap.get('blocking'):
            res['ok'] = False
            res.setdefault('problems', []).append(lgap['reason'])
        elif lgap['state'] != 'ok':
            res.setdefault('warn', []).append(lgap['reason'])
    au = None
    if post_id is None:
        au = {'state': 'warn', 'author_id': None, 'blocking': False,
              'reason': 'فحص كاتب المقال مش متشغّل — مفيش --post-id'}
    else:
        try:
            _st, _aid, _rs = author_roster_check(post_id, api_base, auth=auth)
            au = {'state': _st, 'author_id': _aid, 'blocking': (_st == 'fail'), 'reason': _rs}
        except Exception as e:
            au = {'state': 'unverified', 'author_id': None, 'blocking': False,
                  'reason': 'تعذّر قراءة كاتب المقال (UNVERIFIED، مش سليم): %s' % e}
        if au['blocking']:
            res['ok'] = False
            res.setdefault('problems', []).append(au['reason'])
    sc = scheduled_verdict(post_id, api_base, auth=auth, block=scheduled_block,
                           rec=_time_rec_cache)
    if sc['blocking']:
        res['ok'] = False
        res.setdefault('problems', []).append(sc['reason'])
    elif sc['state'] in ('warn', 'unverified'):
        res.setdefault('warn', []).append(sc['reason'])
    sl = rv = rn = rm = None
    if post_id is not None:
        _slug = _link = None
        _aid = (au or {}).get('author_id')
        try:
            _slug, _aid2, _link = post_identity(post_id, api_base, auth=auth)
            if _aid is None:
                _aid = _aid2
        except Exception:
            _slug = None
        sl = slug_verdict(_slug)
        rv = review_stamp_verdict(src)
        rm = review_marker_verdict(src)
        _nm = author_name_arg
        if not _nm:
            try:
                _nm, _nmsrc = author_name_of(_aid, _link, api_base, auth=auth)
            except Exception:
                _nm = None
        rn = review_name_verdict(src, _nm)
        for _chk in (sl, rv, rn, rm):
            if _chk is None:
                continue
            if _chk['state'] == 'fail':
                res['ok'] = False
                res.setdefault('problems', []).append(_chk['reason'])
            elif _chk['state'] in ('warn', 'unverified'):
                res.setdefault('warn', []).append(_chk['reason'])
    if as_json:
        import json
        print(json.dumps({'version': VERSION, 'ok': res['ok'],
                          'author': au,
                          'duplicates': res['duplicates'],
                          'alert_sentences': res['alert_sentences'],
                          'blocks': res['blocks'],
                          'words': res.get('words'), 'title_dup': td,
                          'original': res.get('original'),
                          'review_lines': res.get('review_lines'),
                          'problems': res.get('problems', []),
                          'warn': res.get('warn', []),
                          'covers': res.get('covers', []),
                          'featured_media': fm, 'alt': alt, 'minute': mn, 'lang_gap': lgap,
                          'slug': sl, 'review_stamp': rv, 'review_name': rn,
                          'review_marker': rm,
                          'lead': lead, 'apply': ap, 'editor_block': eb,
                          'scheduled': sc}, ensure_ascii=False))
    else:
        print(VERSION, '|', 'OK' if res['ok'] else 'REJECTED',
              '| blocks:', ','.join(res['blocks']) or 'none',
              '| sentences checked:', res['alert_sentences'])
        print('WORDS (body):', res.get('words'))
        for d in res['duplicates']:
            print('REPEATED SENTENCE:', d)
        _rl = res.get('review_lines')
        if _rl is not None:
            print('REVIEW LINES:', _rl, 'OK' if _rl <= 1 else 'DUPLICATED')
        _o = res.get('original')
        if _o is not None:
            if _o['ok']:
                print('ORIGINAL ELEMENT OK:', _o['kind'])
            else:
                print('ORIGINAL ELEMENT REJECTED:', _o['reason'])
        if lead is not None:
            print('LEAD %s: %s' % (lead['state'].upper(), lead['reason'] or 'excerpt ok'))
        if fm is not None:
            if fm['state'] == 'ok':
                print('FEATURED MEDIA OK: media %s is uploaded on post %s' % (fm['media_id'], post_id))
            elif fm['state'] == 'exempt':
                print('FEATURED MEDIA EXEMPT:', fm['reason'])
            elif fm['state'] == 'unverified':
                print('FEATURED MEDIA UNVERIFIED%s:'
                      % (' (post-publish)' if post_publish else ''), fm['reason'])
            elif fm['state'] in ('wrong_parent', 'unknown'):
                # v1.7.4 (main, 9 Dec 08:32): the media banner follows fm['state'] only.
                # It used to read res['ok'], so a rejected body or cover printed
                # "FEATURED MEDIA REJECTED" next to blocking:false and the reader
                # blamed the media for a stop that came from somewhere else.
                print('FEATURED MEDIA WARN%s [%s]:' % (' (post-publish)' if post_publish else '', fm['state']), fm['reason'])
            else:
                print('FEATURED MEDIA WARN%s:' % (' (post-publish)' if post_publish else ''), fm['reason'])
        for _lbl, _chk in (('SLUG', sl), ('REVIEW STAMP', rv), ('REVIEW NAME', rn),
                           ('REVIEW MARKER', rm)):
            if _chk is None:
                continue
            if _chk['state'] == 'ok':
                print('%s OK:' % _lbl, _chk.get('slug') or _chk.get('line') or _chk.get('name') or '')
            elif _chk['state'] == 'skip':
                print('%s SKIPPED:' % _lbl, _chk['reason'])
            elif _chk['state'] == 'fail':
                print('%s REJECTED:' % _lbl, _chk['reason'])
            else:
                print('%s WARN:' % _lbl, _chk['reason'])
        if mn is not None:
            if mn['state'] == 'ok':
                print('PUBLISH MINUTE OK:', mn['reason'] or 'مش مستديرة')
            elif mn['state'] == 'fail':
                print('PUBLISH MINUTE REJECTED:', mn['reason'])
            else:
                print('PUBLISH MINUTE WARN:', mn['reason'])
        if lgap is not None:
            # v1.8.28: the gap is reported here, decided in kh_spacing_check. Always one
            # line, always naming the owner - so a standalone guard run never looks like
            # the gap check passed when it did not run at all.
            print('LANG GAP %s:' % ('OK' if lgap['state'] == 'ok' else 'WARN'),
                  lgap['reason'],
                  '| القرار لـkh_spacing_check (الجارد مش بيوقف النشر على الفجوة)')
        if alt is not None:
            if alt['state'] == 'ok':
                print('ALT OK:', (alt.get('alt') or '')[:70])
            elif alt['state'] == 'exempt':
                print('ALT EXEMPT:', alt['reason'])
            elif alt['state'] == 'fail':
                print('ALT REJECTED:', alt['reason'])
            elif alt['state'] == 'warn':
                print('ALT WARN:', alt['reason'])
            else:
                print('ALT UNVERIFIED:', alt['reason'])
        if ap is not None:
            if ap['state'] == 'ok':
                print('APPLY BLOCK OK:', ap.get('href') or '')
            elif ap['state'] == 'fail':
                print('APPLY BLOCK REJECTED:', ap['reason'])
            elif ap['state'] == 'warn':
                print('APPLY BLOCK WARN:', ap['reason'])
            else:
                print('APPLY BLOCK SKIPPED:', ap['reason'])
        if eb is not None:
            if eb['state'] == 'ok':
                print('EDITOR BLOCK OK:', eb.get('found_by') or '')
            elif eb['state'] == 'fail':
                print('EDITOR BLOCK REJECTED:', eb['reason'])
            elif eb['state'] == 'warn':
                print('EDITOR BLOCK WARN:', eb['reason'])
        for c in res.get('covers', []):
            if c['ok']:
                print('COVER OK: %dx%d %s - %s' % (c['width'], c['height'], c['format'], c['path']))
            else:
                print('COVER REJECTED:', c['reason'], '-', c['path'])
        if not covers and not require:
            print('COVER NOT CHECKED: pass --cover <file> (and --require-cover in a publish path)')
        if au is not None:
            if au['state'] == 'ok':
                print('AUTHOR OK: id=%s is on the author roster' % au['author_id'])
            elif au['state'] == 'skip':
                print('AUTHOR SKIPPED:', au['reason'])
            elif au['state'] == 'fail':
                print('AUTHOR REJECTED: id=%s' % au['author_id'], '-', au['reason'])
                _author_log('fail', post_id, au['author_id'], au['reason'])
            else:
                print('AUTHOR WARN [%s]:' % au['state'], au['reason'])
                _author_log(au['state'], post_id, au['author_id'], au['reason'])
        if sc is not None:
            if sc['state'] == 'skip':
                print('SCHEDULED POST SKIPPED:', sc['reason'])
            elif sc['state'] == 'fail':
                print('SCHEDULED POST REJECTED:', sc['reason'])
            elif sc['state'] == 'unverified':
                print('SCHEDULED POST UNVERIFIED:', sc['reason'])
            else:
                print('SCHEDULED POST WARN:', sc['reason'])
    return 0 if res['ok'] else 1


if __name__ == '__main__':
    sys.exit(_main(sys.argv))

#!/usr/bin/env python3
"""kh_credit_guard.py - pre-publish image-credit guard for khafqa (v11).

Internal desk rule (8 Dec 2026): one approved template per language. A credit that
is not on the template is rejected, and the message shows the desk the template
it should have used. No name guessing.

Approved templates
  ar: صورة: {اسم المصور} — {لينك الترخيص}، عبر ويكيميديا كومنز
  en: Photo: {name}, {licence link}, via Wikimedia Commons
  fr: Photo : {nom}, {licence avec lien}, via Wikimedia Commons

What the check enforces
  1) an explicit label comes before the name. Accepted labels: صورة: /
     صورة الغلاف: / تصوير: / التصوير: / المصوّر: / Photo: / Photo : / Credit: /
     Crédit photo : / Crédit image : / Image credit: / Cover image credit:.
     A bare Latin two-word name (e.g. "Fredrik Moeladi") is also accepted;
  2) the name sits between the marker and the licence, with nothing descriptive
     in between;
  3) the licence is an <a href> to creativecommons.org, unless the credit
     says public domain / ملكية عامة (nothing to link);
  4) the Wikimedia source line is present.

How a credit is found (v10.3)
  The whole document is parsed into a tree and EVERY element is inspected, not
  just top-level blocks. A credit is:
    - any element carrying class="kh-credit" (always checked, even when empty);
    - any element whose text starts with a credit label, wherever it sits -
      a parent, a child, or an element glued inside a body paragraph
      (<p>body text.<small>صورة: ...</small></p>);
    - any text run that starts with a credit label after a <br> or a block
      boundary, for credits typed straight into the paragraph.
  A long body paragraph that merely begins with a word like «تصميم» or «لقطة»
  is not a credit: a label needs a separator, or a short text with a licence /
  source marker.

Exempt (pass without the template)
  - our own designs: «تصميم خفقة» / Khafqa design;
  - agency covers that state the source AND the licence explicitly;
  - source credits: a screenshot from a named channel / account / agency with
    no licence claimed (logged, not rejected) - but a vague source
    («من الإنترنت», «مصدر مجهول») is rejected.

Usage as a library:
    from kh_credit_guard import check
    r = check(post_html)
    if not r['ok']:
        raise SystemExit('REJECTED: ' + r['problems'][0])

Usage from the shell:
    python3 kh_credit_guard.py post.html
    cat post.html | python3 kh_credit_guard.py -

Exit codes: 0 = pass, 1 = reject, 2 = bad input.
"""
import html
import re
import sys
from html.parser import HTMLParser

WIK = re.compile(r'(wikimedia|wikipedia|ويكيميديا|ويكيبيديا)', re.I)
CC = re.compile(r'(CC[ -]?BY(?:[ -]?SA)?|CC0|creative\s?commons)', re.I)
CC_LINK = re.compile(r'''<a\b[^>]*href=["'][^"']*creativecommons\.org[^"']*["']''', re.I)
PD = re.compile(r'(public domain|domaine public|الملكية العامة|ملكية عامة'
                r'|مجال عام|المجال العام|ملك عام|ملك عامة)', re.I)
# v10.8: public-domain / CC0 credits with no author - a valid credit, never invent a name.
PD_NO_NAME = re.compile(
    r'(?i)(public\s+domain|domaine\s+public|ملكية\s+عامة|الملكية\s+العامة'
    r'|مجال\s+عام|المجال\s+العام|ملك\s+عام|ملك\s+عامة|CC0|creative\s+commons\s+zero)')


def _pd_credit(text):
    """v10.9: public-domain / CC0 credit with no author, but it must still be a
    CREDIT line: a real label, then the PD term. Body prose that mentions CC0 is
    not a credit and must not turn a missing credit into a pass."""
    for _lang, rx in _LABELS:
        for m in rx.finditer(text):
            rest = text[m.end():].strip()
            head = re.split(r'[,،|]|\s[\u2014\u2013-]\s|\s-\s', rest)[0].strip(' .;:')
            if PD_NO_NAME.search(head):
                return True
    return False
COPYRIGHT = re.compile(r'(©|\b\(c\)\b|جميع الحقوق محفوظة)')
_YEAR = re.compile(r'\b(19|20)\d{2}\b')
AGENCY = re.compile(
    r'(?<!\w)(NASA|ESA|Reuters|AFP|AP|Getty(?: Images)?|Shutterstock|EPA|DPA'
    r'|Anadolu|EFE|Xinhua|Associated Press|European Space Agency)(?!\w)'
    r'|رويترز|أ\.ب|أسوشيتد\s+برس|فرانس\s+برس|أناضول|الأناضول|وكالة\s+الأناضول'
    r'|الألمانية\s*\(?د\.ب\.أ\)?|د\.ب\.أ|إ\.ف\.إ|شينخوا')
INHOUSE = re.compile(
    r'(?i)(تصميم خفقة|تصميم: خفقة|khafqa design|تصميم داخلي|إعداد خفقة'
    r'|اعداد خفقة|إنتاج خفقة|عمل خفقة|رسم من إعداد خفقة)')

VERSION = "v18"

TEMPLATES = {
    'ar': 'صورة: {اسم المصور} — {لينك الترخيص}، عبر ويكيميديا كومنز',
    'en': 'Photo: {name}, {licence link}, via Wikimedia Commons',
    'fr': 'Photo : {nom}, {licence avec lien}, via Wikimedia Commons',
    'pd': 'صورة: ملك عام، عبر ويكيميديا كومنز  |  Photo: Public domain, via Wikimedia Commons',
}

_LABELS = [
    ('ar', re.compile(r'(?:صورة الغلاف|غلاف المقال|غلاف|صورة|التصوير|تصوير'
                      r'|المصوّ?ر)\s*[:\-\u2013\u2014]\s*')),
    ('fr', re.compile(r'(?:Photo de couverture|Photo|Cr[eé]dit photo'
                      r'|Cr[eé]dit image(?: de couverture)?'
                      r'|Image de couverture)\s+:\s*', re.I)),
    ('en', re.compile(r'(?:Photo|Credit|Image credit|Cover image credit|Photograph)'
                      r'\s*:\s*', re.I)),
    ('ar', re.compile(r'(?:تصوير|المصوّ?ر)\s+(?=[A-Za-z])')),
]
_LATIN_NAME = re.compile(
    r"\b[A-Z\u00c0-\u00de][a-z\u00df-\u00ff'\-]{1,}"
    r"(?:\s+[A-Z\u00c0-\u00de][a-z\u00df-\u00ff'\-]{1,}){1,3}\b")
_SEP = re.compile(r'\s*(?:—|–|-|,|،)\s*')
_LICENCE_CUT = re.compile(
    r'(?i)(?:CC[ -]?BY|CC0|creative\s?commons|public\s+domain|domaine\s+public'
    r'|رخصة|ترخيص|wikimedia|ويكيميديا|via\s+wikimedia|عبر\s+ويكيميديا)')
# v16 (main, 10 Dec 01:46): the source line is house style, not a licence term.
# Six legally correct Arabic credits were rejected only because they wrote
# «الملف الأصلي على ويكيميديا كومنز» instead of «عبر ويكيميديا كومنز». What the
# gate actually needs is a name + a licence + a working licence link; the source
# wording must not decide the verdict, and Arabic and English must be judged alike.
_VIA = re.compile(
    r'(?:'
    r'عبر\s+ويكيميديا\s+كومنز'
    r'|الملف\s+الأصلي\s+على\s+ويكيميديا\s+كومنز'
    r'|من\s+ويكيميديا\s+كومنز'
    r'|على\s+ويكيميديا\s+كومنز'
    r'|ويكيميديا\s+كومنز'
    r'|via\s+wikimedia\s+commons'
    r'|from\s+wikimedia\s+commons'
    r'|original\s+file\s+on\s+wikimedia\s+commons'
    r'|wikimedia\s+commons'
    r')', re.I)
# Hosting platforms (v10.4). A platform stores someone else's photo: it is not
# the author, and it is not a source on its own. One explicit list, used by the
# name check below and by the vague-source check further down. Picture agencies
# that license their own photo (Getty, Shutterstock, Reuters, AFP, AP) hold the
# rights and are deliberately NOT in this list.
_PLATFORM_NAMES = (
    'flickr', 'facebook', 'instagram', 'youtube', 'twitter', 'x', 'tiktok',
    'telegram', 'whatsapp', 'snapchat', 'linkedin', 'threads', 'reddit',
    'pinterest', 'google', 'google images', 'wikimedia', 'wikimedia commons',
    'فلكر', 'جوجل ايمجز', 'جوجل إيمجز', 'ايمجز', 'إيمجز', 'جوجل صور',
    'wikipedia', 'commons',
    'فليكر', 'فيسبوك', 'إنستغرام', 'إنستجرام', 'انستغرام', 'انستجرام',
    'يوتيوب', 'تويتر', 'تيك توك', 'تلجرام', 'تليجرام', 'واتساب', 'سناب شات',
    'سناب', 'لينكدإن', 'ثريدز', 'ريديت', 'بينتريست', 'جوجل', 'صور جوجل',
    'ويكيميديا', 'ويكيميديا كومنز', 'ويكيبيديا', 'كومنز',
)
_PLATFORM_SET = set(_PLATFORM_NAMES)
_PLATFORM_TRIM = re.compile(r'[\s.,;:،؛\-\u2013\u2014|()\[\]"«»\u201c\u201d\'’]+')
_WIK_IN = re.compile(r'(?i)wikimedia|ويكيميديا|كومنز|commons|wikipedia|ويكيبيديا')


def _platform_name(cand):
    """True when the candidate is nothing but a hosting platform's name."""
    return _PLATFORM_TRIM.sub(' ', cand).strip().lower() in _PLATFORM_SET


def _slot_bad(rest, whole=None):
    """v10.5: the author slot hides the source in brackets instead of a name.

    Rejected when a bracket in the slot holds a platform or the via line, or
    when the brackets of the whole credit do not balance. A name that carries
    its own brackets ("Markus3 (Marc ROUSSEL)") is not affected, and a licence
    written in brackets - "تصوير Mustafa Waad Saeed (CC BY-SA 4.0)" - is not a
    bracket problem: the balance test reads the credit before the licence cut.
    """
    w = rest if whole is None else whole
    if w.count('(') != w.count(')') or w.count('[') != w.count(']'):
        return True
    if rest.strip().startswith(('(', '[')):   # the slot opens with a bracket
        return True
    slot = len(rest)
    for m in re.finditer(r'[\(\[]([^\)\]]*)[\)\]]', w):
        if m.start() >= slot:       # brackets after the licence are the source line
            continue
        inner = m.group(1)
        if CC.search(inner) or PD.search(inner):   # a licence in brackets is fine
            continue
        if _platform_name(inner) or _VIA.search(inner) or _WIK_IN.search(inner):
            return True
    return False


def _slot_text(whole):
    """The author slot: from the label to the licence, extended to the end of a
    bracket that opens before the licence (a licence written in brackets after
    the name - "يوسف عادل (CC BY-SA 4.0)" - is a correct credit)."""
    rest = _LICENCE_CUT.split(whole)[0]
    depth = rest.count('(') - rest.count(')') + rest.count('[') - rest.count(']')
    if depth <= 0:
        return rest.strip()
    for j in range(len(rest), len(whole)):
        ch = whole[j]
        if ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
            if depth <= 0:
                return whole[:j + 1].strip()
    return rest.strip()


def _bad_brackets(cand):
    """v10.5: a candidate that opens with a bracket is not the name."""
    return _slot_bad(cand) or cand.strip().startswith(('(', '['))


_NOT_NAME = re.compile(
    r'(?i)^(wikimedia commons|commons|wikipedia|wikimedia|كومنز|ويكيميديا'
    r'|ويكيميديا كومنز|ويكيبيديا|via wikimedia commons|creative commons'
    r'|public domain|domaine public|الملكية العامة|photo|crédit|credit'
    r'|image|تصميم خفقة|وكالة|الوكالة|وكالة أنباء|agency|news agency|stock'
    r'|مصدر|المصدر|مجهول|unknown|غير معروف'
    r'|image credit|cover image credit|photo credit|crédit photo|crédit image'
    r'|image de couverture|photograph|picture'
    r'|komns|komonz|wikimidia|wiki commons|internet|unknown|مصدر مجهول'
    r'|من الإنترنت|من النت)$')

# A label whose colon was already stripped («Crédit image de couverture») is not
# a name (v10.5). Without this the FR cover label itself was read as the
# photographer whenever the author slot held a platform.
_LABEL_BARE = re.compile(
    r'(?i)^(?:cr[eé]dit\s+image\s+de\s+couverture|cr[eé]dit\s+image'
    r'|cr[eé]dit\s+photo|image\s+de\s+couverture|photo\s+de\s+couverture'
    r'|cover\s+image\s+credit|image\s+credit|photo\s+credit|photo|cr[eé]dit'
    r'|credit|image|photograph|picture|screenshot'
    r'|صورة\s+الغلاف|غلاف\s+المقال|غلاف|صورة|التصوير|تصوير|المصوّ?ر|لقطة)\s*$')

_LABEL_PREFIX = re.compile(
    r'(?i)^(?:cover\s+image\s+credit|image\s+credit|photo\s+credit'
    r'|cr[eé]dit\s+photo|cr[eé]dit\s+image(?:\s+de\s+couverture)?'
    r'|image\s+de\s+couverture|photo\s+de\s+couverture|photograph|photo'
    r'|credit|cr[eé]dit'
    r'|صورة\s+الغلاف|غلاف\s+المقال|غلاف|صورة|التصوير|تصوير|المصوّ?ر)'
    r'\s*[:\-\u2013\u2014]\s*')

OWN_PHOTO = re.compile(
    r'(?i)(تصوير\s*خاص|خاص\s*بخفقة|تصوير\s*خفقة|private photo|staff photo'
    r'|our own photo|photo interne)')

# --- credit detection (v10) -------------------------------------------------
# A label at the start of a text run, followed by a separator.
_DET_SEP = re.compile(
    r'(?i)^(?:(?:صورة\s*الغلاف|صورة|التصوير|تصوير|المصوّ?ر|غلاف|لقطة'
    r'|تصميم\s*خفقة|إعداد\s*خفقة|اعداد\s*خفقة)'
    r'\s*[:\-\u2013\u2014]'
    r'|(?:cover\s+image\s+credit|image\s+credit|photo\s+credit'
    r'|cr[eé]dit\s+photo|cr[eé]dit\s+image(?:\s+de\s+couverture)?'
    r'|image\s+de\s+couverture|photo\s+de\s+couverture|photograph|photo'
    r'|credit|cr[eé]dit|screenshot|cover\s+image)\s*:)')
# A label word at the start without a separator: only a credit when the run is
# short AND carries a licence / source marker (otherwise it is prose).
_DET_WORD = re.compile(
    r'(?i)^(?:صورة\s*الغلاف|صورة|التصوير|تصوير|المصوّ?ر|غلاف|لقطة|تصميم'
    r'|cover\s+image\s+credit|image\s+credit|photo\s+credit|cr[eé]dit\s+photo'
    r'|cr[eé]dit\s+image|image\s+de\s+couverture|photograph|photo|credit'
    r'|cr[eé]dit|screenshot)')

_NOSPACE_SOURCE = re.compile(
    r'(?i)^(?:صورة|تصوير|التصوير|المصوّ?ر|غلاف|لقطة|photo|credit|cr[eé]dit|image'
    r'|cover|photograph|screenshot)\s+'
    r'(?:(?:من|على|عبر)\s+)?'
    r'(?:الإنترنت|النت|فيسبوك|يوتيوب|تويتر|إنستغرام|انستغرام|تيك\s*توك|جوجل'
    r'|تلجرام|تليجرام|واتساب|سناب\s*شات|سناب|لينكدإن|ثريدز|ريديت|فليكر'
    r'|بينتريست|صور\s+جوجل'
    r'|flickr|pinterest|telegram|whatsapp|snapchat|linkedin|threads|reddit'
    r'|tiktok|instagram|facebook|youtube|twitter'
    r'|google|مواقع\s+التواصل|وسائل\s+التواصل|منصات\s+التواصل|مواقع\s+أخرى'
    r'|مصدر\s+مجهول|غير\s+معروف|unknown)')

_BREAK_TAGS = {'br', 'hr', 'p', 'div', 'li', 'ul', 'ol', 'figcaption', 'figure',
               'small', 'span', 'section', 'article', 'header', 'footer',
               'blockquote', 'table', 'tr', 'td', 'th', 'h1', 'h2', 'h3', 'h4',
               'h5', 'h6'}
_VOID_TAGS = {'br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'wbr',
              'col', 'area', 'base', 'embed', 'param', 'track'}


class _Node:
    __slots__ = ('tag', 'attrs', 'parent', 'children')

    def __init__(self, tag, attrs, parent):
        self.tag = tag
        self.attrs = attrs
        self.parent = parent
        self.children = []

    def cls(self):
        return (self.attrs.get('class') or '').lower()


class _Tree(HTMLParser):
    def __init__(self):
        HTMLParser.__init__(self, convert_charrefs=True)
        self.root = _Node('#root', {}, None)
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = _Node(tag, dict(attrs), self.stack[-1])
        self.stack[-1].children.append(node)
        if tag not in _VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        node = _Node(tag, dict(attrs), self.stack[-1])
        self.stack[-1].children.append(node)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def _norm(s):
    return re.sub(r'\s+', ' ', s).strip()


def _walk(node):
    yield node
    for ch in node.children:
        if not isinstance(ch, str):
            for n in _walk(ch):
                yield n


LICENCE_HOSTS = ("creativecommons.org", "gnu.org/licenses", "wikimedia.org")


def _licence_href(href):
    """v14: a licence link is any <a> to a licence page, not only creativecommons.org.
    GFDL lives on gnu.org/licenses; some credits link the Wikimedia file page."""
    h = (href or "").lower()
    return any(host in h for host in LICENCE_HOSTS)


def _has_cc(node):
    """Is there a creativecommons.org link anywhere inside this element?"""
    for n in _walk(node):
        if n.tag == 'a' and _licence_href(n.attrs.get('href')):
            return True
    return False


def _node_text(node):
    out = []

    def w(n):
        for ch in n.children:
            if isinstance(ch, str):
                out.append(ch)
            elif ch.tag in ('br', 'hr'):
                out.append(' ')
            elif ch.tag in _BREAK_TAGS:
                out.append(' ')
                w(ch)
                out.append(' ')
            else:
                w(ch)
    w(node)
    return _norm(''.join(out))


def _segments(node):
    """Text runs of an element, split at <br> and block boundaries.

    Returns [(text, has_cc_link_in_that_run)].
    """
    segs, cur, link = [], [], [False]

    def flush():
        t = _norm(''.join(cur))
        if t:
            segs.append((t, link[0]))
        del cur[:]
        link[0] = False

    def w(n):
        for ch in n.children:
            if isinstance(ch, str):
                cur.append(ch)
            elif ch.tag == 'a':
                if _licence_href(ch.attrs.get('href')):
                    link[0] = True
                w(ch)
            elif ch.tag in _BREAK_TAGS:
                flush()
                w(ch)
                flush()
            else:
                w(ch)
    w(node)
    flush()
    return segs


def _is_credit_text(text):
    if not text:
        return False
    if _DET_SEP.match(text):
        return True
    if len(text) <= 200 and _DET_WORD.match(text) and (
            CC.search(text) or PD.search(text) or WIK.search(text)
            or _VIA.search(text) or INHOUSE.search(text) or AGENCY.search(text)):
        return True
    if len(text) <= 200 and INHOUSE.search(text):
        return True
    # a label followed by a space and a source / placeholder word, no colon:
    # «صورة من الإنترنت». Short only, and the word after the label has to name
    # a source - a short content line such as «صورة شخصية حديثة» is not a credit.
    if len(text) <= 90 and _NOSPACE_SOURCE.match(text):
        return True
    # a described image followed by its credit in the same element:
    # "<description>. المصدر: X عبر ويكيميديا كومنز، ترخيص CC BY-SA 4.0"
    if len(text) <= 400 and (CC.search(text) or PD.search(text)) and (
            WIK.search(text) or _VIA.search(text)):
        return True
    return False


def _inside_class(node):
    p = node.parent
    while p is not None:
        if 'kh-credit' in p.cls():
            return True
        p = p.parent
    return False


def _is_descendant(node, ancestor):
    p = node.parent
    while p is not None:
        if p is ancestor:
            return True
        p = p.parent
    return False


_SCRIPT = re.compile(r'(?is)<script\b[^>]*>.*?</script\s*>')
# Escaped tags that reach the page as text (the theme prints a second, escaped
# copy of the credit inside <div class="imgc">). A text run that contains a
# literal tag is not a credit a reader can see, and reading it rejected 8877.
_ESCAPED_MARKUP = re.compile(
    r'(?i)<\s*/?\s*(?:p|small|div|span|a|br|strong|em|figure|figcaption|img'
    r'|h[1-6]|ul|ol|li|table|tr|td)\b[^>]*>')


def _drop_scripts(content):
    """v10.5: JSON-LD and every other <script> is not visible markup.

    The markup credit is the only one a reader sees; a JSON-LD copy escapes its
    links (&#60;a&#62;), so reading it made the gate reject a correct credit.
    """
    return _SCRIPT.sub(' ', content or '')


def credit_candidates(content):
    """Every image-credit element in the document, as dicts.

    Walks the whole tree, so a credit is caught whether it is a top-level block,
    a child element, or an element glued inside a body paragraph.
    """
    tree = _Tree()
    tree.feed(_drop_scripts(content))
    tree.close()
    root = tree.root
    nodes = [n for n in _walk(root) if n is not root]

    escaped = {id(n) for n in nodes if _ESCAPED_MARKUP.search(_node_text(n))}

    out = []

    def add(text, has_class, has_link, tag, where):
        if text:
            for c in out:
                if text == c['text'] or text in c['text']:
                    c['has_class'] = c['has_class'] or has_class
                    c['has_link'] = c['has_link'] or has_link
                    return
        out.append({'text': text, 'has_class': has_class, 'has_link': has_link,
                    'tag': tag, 'where': where})

    # 1) every kh-credit element, outermost only (empty ones included: an empty
    #    credit must fail, not slip through as "nothing to check")
    for n in nodes:
        if id(n) in escaped:
            continue
        if 'kh-credit' in n.cls() and not _inside_class(n):
            add(_node_text(n), True, _has_cc(n), n.tag, 'kh-credit')

    # 2) any element whose own text starts with a credit label, innermost kept
    cand = [n for n in nodes if id(n) not in escaped
            and not _inside_class(n) and _is_credit_text(_node_text(n))]
    for n in cand:
        if any(m is not n and _is_descendant(m, n) for m in cand):
            continue
        add(_node_text(n), False, _has_cc(n), n.tag, 'element')

    # 3) text runs that start with a label (credit typed straight into the text)
    for n in nodes:
        if _inside_class(n) or id(n) in escaped:
            continue
        for text, has_link in _segments(n):
            if len(text) > 350 or not _is_credit_text(text):
                continue
            add(text, False, has_link, n.tag, 'text run')

    return out


def credit_blocks_meta(content):
    """[(text, has_kh_credit_class)] for every image credit in the document."""
    return [(c['text'], c['has_class']) for c in credit_candidates(content)]


def credit_blocks(content):
    """Every credit text, with or without the kh-credit class."""
    return [c['text'] for c in credit_candidates(content)]


def _strip_tags(s):
    return _norm(html.unescape(re.sub(r'<[^>]+>', ' ', s)))


_AR_PARTICLE = re.compile(
    r'(?:^|\s)(?:في|على|من|إلى|الى|مع|بين|حول|وسط|داخل|خارج|عند|أمام|خلف|فوق'
    r'|تحت|بعد|قبل|ضد|عبر|خلفية|غلاف|خبر|مبنى|شارع|مدينة|تراس|مطعم|صورة'
    r'|خاص|خاصة|تصوير|مجهول|مجهولة|الإنترنت|النت|انترنت)(?:\s|$)')
_PAR_BY = re.compile(r'(?i)(?:\bpar\b|\bby\b|\bphoto\s+de\b|\bphoto\b'
                     r'|\bcr[eé]dit\s+photo\s+de\b|تصوير|المصوّ?ر)\s*:?\s+(.+)$')


# v10.7: "by" inside a licence ("CC BY 4.0") is not a by-line. A bracket that
# holds a licence is masked before _PAR_BY runs, so the name in front of it
# survives instead of being replaced by "4.0)".
_LIC_IN_BRACKET = re.compile(
    r'(?i)(CC[ -]?BY|CC0|public\s+domain|domaine\s+public|ملكية\s+عامة|ملك\s+عام'
    r'|مجال\s+عام|رخصة|ترخيص)')


def _mask_licence_brackets(s):
    def repl(m):
        return ' ' * len(m.group(0)) if _LIC_IN_BRACKET.search(m.group(0)) else m.group(0)
    return re.sub(r'[\(\[]([^\)\]]*)[\)\]]', repl, s)


def _trim_par(cand):
    m = _PAR_BY.search(_mask_licence_brackets(cand))
    if m:
        cand = _mask_licence_brackets(cand)[m.start(1):m.end(1)]
    cand = re.split(r'(?i)(?:عبر\s+ويكيميديا|via\s+wikimedia|عبر|via\b)', cand)[0]
    return cand.strip(' .;:،-\u2014\u2013|')


def _plausible(cand, labeled=False):
    """Does this look like a photographer's name rather than a description?

    With an explicit label in front of it, anything 1-6 words that is not a
    known non-name passes: "mustapha ennaimi" is a name even in lower case.
    Without a label the rule stays strict (capitalised Latin name, or Arabic
    up to 5 words).
    """
    cand = _LABEL_PREFIX.sub('', cand.strip(' .;:،-\u2014\u2013|')).strip()
    cand = cand.strip(' .;:،-\u2014\u2013|')
    if not cand or len(cand) > 70:
        return False
    if CC.search(cand) or PD.search(cand) or _NOT_NAME.match(cand):
        return False
    if _platform_name(cand):      # v10.4: a platform is never the author
        return False
    if _LABEL_BARE.match(cand):   # v10.5: a label is not a name
        return False
    if _bad_brackets(cand):       # v10.5: a bracket holding the source, not the name
        return False
    if re.search(r'(?i)wikimedia|ويكيميديا|كومنز|commons|رخصة|ترخيص|licen[cs]e'
                 r'|recadr|resiz|cropp|تصميم', cand):
        return False
    if labeled:
        return 1 <= len(cand.split()) <= 6 and bool(re.search(r'[^\W\d_]', cand))
    if re.search(r'[\u0600-\u06ff]', cand):   # Arabic: compound names run long
        return len(cand.split()) <= 5 and not _AR_PARTICLE.search(cand)
    words = cand.split()
    if len(words) == 1:                    # a Wikimedia username ("stevepb")
        return len(cand) >= 3 and bool(re.search(r'[A-Za-z]', cand))
    if len(words) > 4:
        return False
    return bool(re.search(r"[A-Z\u00c0-\u00de]", cand))


_PLATFORM = re.compile(
    r'(?i)(?<!\w)(?:فيسبوك|فيسبوك\s+ميتا|يوتيوب|إنستغرام|إنستجرام|انستغرام'
    r'|انستجرام|تويتر|تيك\s*توك|تلجرام|تليجرام|واتساب|سناب\s*شات|سناب'
    r'|لينكدإن|ثريدز|ريديت|جوجل'
    r'|فليكر|بينتريست|صور\s+جوجل|flickr|pinterest'
    r'|facebook|youtube|instagram|twitter|tiktok|telegram|whatsapp|snapchat'
    r'|linkedin|threads|reddit|google)(?!\w)')
_PLATFORM_NAME_AFTER = re.compile(
    r'(?i)(?:حساب|قناة|صفحة|account|channel|page)\s+'
    r'(?:الرسمي|الرسمية|official\s+)?([^\s،.,()\[\]]+)')
_PLATFORM_STOP = {'على', 'في', 'من', 'عبر', 'الرسمي', 'الرسمية', 'official',
                  'الإنترنت', 'النت', 'مجهول', 'غير', 'معروف'}


def _design_cover(text):
    """A design-cover line: our own cover artwork, no third-party photo, no licence.
    Standard band 90 (9 Dec 2026): a text/icon cover carries only the design line."""
    if not re.search(r'(?:تصميم\s+الغلاف|تصميم\s+خفقة|Cover\s+design|Design\s+de\s+couverture)',
                     text, re.I):
        return False
    if re.search(r'creativecommons|Wikimedia|Unsplash|Pexels|Pixabay|CC[ -]?BY|CC0|\u00a9', text, re.I):
        return False
    return True


# v15 (main, 9 Dec 2026 23:37): a typographic cover carries «تصميم الغلاف: خفقة»
# and nothing else. A credit that labels itself «صورة الغلاف» / «Photo» while its
# text says the cover is our own design is a contradiction: the reader is told
# there is a photo when there is none. Never a REJECT (publishing must not stop):
# a WARN that names the right label.
_PHOTO_LABEL = re.compile(
    r'(?i)(صورة\s*الغلاف|غلاف\s*المقال|صورة|Photo|Cover photo|Image)')
_DESIGN_LABEL = re.compile(
    r'(?i)(تصميم\s*الغلاف|تصميم\s*خفقة|Cover\s+design|Design\s+de\s+couverture)')


def _photo_label_on_design(text):
    """True when the label promises a photo but the credit describes our own design.

    The photo label has to come FIRST: «صورة الغلاف: تصميم خفقة» is the
    contradiction, «تصميم الغلاف: خفقة» is the correct line and must stay silent.
    """
    m_photo = _PHOTO_LABEL.search(text)
    if not m_photo or m_photo.start() > 12:
        return False
    if not INHOUSE.search(text):
        return False
    m_design = _DESIGN_LABEL.search(text)
    if m_design and m_design.start() < m_photo.start():
        return False
    return True


def _platform_only(text):
    """A platform named on its own (no account, channel or handle) is vague."""
    if not _PLATFORM.search(text) and not re.fullmatch(
            r'(?i)x', _LABEL_PREFIX.sub('', text).strip(' .;:،-\u2013\u2014')):
        return False
    if CC.search(text) or PD.search(text) or WIK.search(text):
        return False
    if '@' in text or re.search(r'https?://', text):
        return False
    m = _PLATFORM_NAME_AFTER.search(text)
    if m and m.group(1) not in _PLATFORM_STOP and not _PLATFORM.match(m.group(1)):
        return False
    if _LATIN_NAME.search(text):
        return False
    if re.search(r'[«"\u201c][^»"\u201d]{2,}[»"\u201d]', text):
        return False
    return True


_SOURCE_MARK = re.compile(
    r'(?i)(لقطة|لقطات|screenshot|يوتيوب|youtube|فيسبوك|facebook|إنستغرام|انستغرام'
    r'|instagram|تويتر|twitter|تيك توك|tiktok|بث|قناة|حساب|google play|app store'
    r'|https?://|وكالة|agency|tv\b|news)')
_ACRONYM = re.compile(r'\(([A-Z][A-Za-z]{1,7}|[\u0600-\u06ff]{2,8})\)')
_GENERIC = set('''فيسبوك يوتيوب تويتر إنستغرام إنستجرام انستغرام انستجرام تيك توك
تلجرام تليجرام واتساب سناب لينكدإن ثريدز ريديت جوجل google facebook youtube
instagram twitter tiktok telegram whatsapp snapchat linkedin threads reddit
صورة الصورة غلاف الغلاف لقطة لقطات فيديو بث قناة حساب الإنترنت النت
مصدر المصدر غير معروف من على في إلى عن مع الرسمي الرسمية وكالة أنباء تصوير تصميم
خفقة خبر موقع صفحة مقطع المقطع المنشور الرسمي'''.split()) | _PLATFORM_SET
_GENERIC_LATIN = set('''photo image credit cover screenshot video channel account
from the official page unknown internet source picture screen'''.split())


def _specific_source(text):
    """A named source (channel, account, agency, institution) - not "the internet"."""
    if _ACRONYM.search(text):
        return True
    if re.search(r'https?://', text):
        return True
    for tok in re.findall(r'[^\s،,.()\[\]/|-]+', text):
        tok = tok.strip('،.:؛|')
        if len(tok) < 2:
            continue
        if tok in _GENERIC or tok.lower() in _GENERIC_LATIN:
            continue
        if re.fullmatch(r'(?i)(cc[ -]?by.*|cc0)', tok):
            continue
        return True
    return False


def _source_credit(text):
    """A credit that names where a screenshot/video came from and carries no licence."""
    if CC.search(text) or PD.search(text) or WIK.search(text):
        return False
    if re.search(r'(?i)(من الإنترنت|من النت|from the internet|مصدر مجهول|unknown source)', text):
        return False
    # a known news agency named on its own is a specific source by definition
    if AGENCY.search(text) and len(text) <= 120:
        return True
    if not (_SOURCE_MARK.search(text) or _ACRONYM.search(text)):
        return False
    return _specific_source(text)


def _agency_exempt(text):
    if not AGENCY.search(text):
        return False
    return bool(PD.search(text) or CC.search(text)
                or re.search(r'(?i)licensed', text)
                or (COPYRIGHT.search(text) and _YEAR.search(text)))


def _name(text):
    """(lang, name, why) - who owns the image, or why we cannot tell."""
    why = None
    blocked = False
    # 1) an explicit label, then the name (optionally after "par"/"by")
    for lang, rx in _LABELS:
        for m in rx.finditer(text):
            whole = text[m.end():].strip()
            rest = _slot_text(whole)
            if _slot_bad(rest, whole):   # v10.5: the source is hidden in brackets
                blocked = True
                continue
            cand = _trim_par(_SEP.split(rest, maxsplit=1)[0])
            if '(' in cand:                 # a bracket after the name is not the name
                cand = cand.split('(')[0].strip(' .;:،-\u2013\u2014|')
            if _plausible(cand, labeled=True):
                return lang, cand, ''
            why = why or ('the name is empty right after the label'
                          if not re.sub(r'[\s.;:،\-\u2013\u2014|]', '', rest)
                          else 'no photographer name between the label and the licence')
    if blocked:
        return None, None, ('no photographer name between the label and '
                            'the licence')
    # 2) the segment right before the licence or the source line
    head = re.split(r'(?i)(CC[ -]?BY|CC0|creative\s?commons|public domain'
                    r'|domaine public|الملكية العامة|wikimedia|ويكيميديا|رخصة'
                    r'|licen[cs]e)', text)[0]
    segs = [x.strip(' .;:،-\u2014\u2013')
            for x in re.split(r'[,،|]|\s[\u2014\u2013-]\s', head)]
    segs = [x for x in segs if x]
    if segs:
        cand = _trim_par(segs[-1])
        if _plausible(cand):
            return 'en', cand, ''
    # 3) a bare Latin two-word name anywhere in the block
    m = _LATIN_NAME.search(text)
    if m and _plausible(m.group(0)):
        return 'en', m.group(0), ''
    return None, None, why or 'no label (صورة: / التصوير: / Photo: / Credit:)'


CAP_LABEL = re.compile(r'(?:المصدر|الصورة|صورة|Source|Photo|Credit|Crédit)\s*[:：]\s*', re.I)


def _labelize(text):
    """A figcaption may carry its credit after «المصدر:» / «Source:» instead of
    the block label. Same three elements required; only the label differs."""
    m = CAP_LABEL.search(text)
    return ('صورة: ' + text[m.end():]) if m else text


WIKI_NAME = re.compile(r'ويكيميديا\s+كومنز|Wikimedia\s+Commons', re.I)


def check_template(text, has_link=False, is_caption=False):
    if not text.strip():
        return False, None, 'the credit block is empty'
    lang, name, why = _name(text)
    if name is None and is_caption:
        m = re.search(r'كومنز\s*\(([^)]{3,60})\)', text)
        if m:
            name, why = m.group(1).strip(), ''
    if name is None:
        # v18 (Main, 10 Dec 09:30): a caption that credits Wikimedia Commons and then names
        # a public-domain licence - «صورة: ويكيميديا كومنز، ملكية عامة» - is a complete
        # credit, because PD asks for no author. 1054 was refused as "the name is empty
        # right after the label" only because the PD term came after the Commons name
        # instead of right after the label. PD without a name is a WARN shape, never a reject.
        if (_pd_credit(text) or re.search(r'\bCC0\b', text, re.I)
                or (is_caption and WIKI_NAME.search(text) and PD.search(text))) and \
                (_VIA.search(text) or (is_caption and WIKI_NAME.search(text))):
            if not has_link and not PD.search(text):
                return False, 'pd', 'the licence is not a link to creativecommons.org'
            return True, 'pd', ''
        return False, lang, why
    if not has_link and not PD.search(text):
        return False, lang, 'the licence is not a link to creativecommons.org'
    if not _VIA.search(text) and not (is_caption and WIKI_NAME.search(text)):
        return False, lang, ('no Wikimedia source line: any of «عبر ويكيميديا كومنز» / '
                             '«الملف الأصلي على ويكيميديا كومنز» / «من ويكيميديا كومنز» / '
                             '"via Wikimedia Commons" / "Wikimedia Commons"')
    return True, lang, ''


IMG = re.compile(r'<img\b', re.I)


def _has_image(content):
    """v11: does the article body carry an image at all?"""
    return bool(IMG.search(_drop_scripts(content)))


def _design_label_warning(text):
    return ('the credit label says photo but the text says the cover is our own '
            'design (الليبل بيقول صورة والغلاف تصميم) - a typographic cover takes '
            '«تصميم الغلاف: خفقة» and nothing else, never «صورة الغلاف» '
            f'| current credit: {text[:180]}')


def check(content, is_page=False):
    problems, blocks, warn = [], [], []
    for cand in credit_candidates(content):
        text = cand['text']
        info = {'credit': text[:300], 'tag': cand['tag'], 'where': cand['where']}
        if not cand['has_class']:
            info['unclassed'] = True
        blocks.append(info)
        if INHOUSE.search(text) and not (WIK.search(text) or CC.search(text)):
            info['result'] = 'معفى: تصميم داخلي (exempt: our own design)'
            if _photo_label_on_design(text):
                warn.append(_design_label_warning(text))
                info['result'] += ' + WARN: الليبل بيقول صورة والغلاف تصميم'
            continue
        if _agency_exempt(text) and not CC.search(text):
            info['result'] = 'معفى: غلاف وكالة بترخيص صريح (exempt: agency cover)'
            continue
        if _design_cover(text):
            info['result'] = 'معفى: تصميم غلاف خفقة (مفيش صورة من مصدر خارجي)'
            if _photo_label_on_design(text):
                warn.append(_design_label_warning(text))
                info['result'] += ' + WARN: الليبل بيقول صورة والغلاف تصميم'
            continue
        if _platform_only(text):
            problems.append(
                'vague source: a platform name with no account or channel '
                '(مصدر مبهم: منصة بدون حساب) - name the account or the channel '
                f'| current credit: {text[:180]}')
            info['result'] = 'مرفوض: مصدر مبهم: منصة بدون حساب'
            continue
        if _source_credit(text):
            info['result'] = 'معفى: كريدت مصدر بدون ترخيص (لقطة)'
            info['source_credit'] = True
            continue
        if OWN_PHOTO.search(text):
            _, nm, _ = _name(text)
            if nm:
                info['result'] = 'معفى: صورة خاصة باسم مصورها (exempt: own photo, named)'
                continue
            problems.append(
                'an own-photo credit with no photographer name '
                f'(use: تصوير: {{الاسم}} — تصوير خاص) | current credit: {text[:180]}')
            info['result'] = 'rejected: own-photo credit with no name'
            continue
        ok, lang, reason = check_template(_labelize(text), cand['has_link'],
                                         is_caption=(cand['tag'] == 'figcaption'))
        if ok:
            info['result'] = f'معتمد: قالب {lang} (ok)'
            continue
        tpl = TEMPLATES.get(lang or 'ar')
        problems.append(
            f"credit is not on the approved template ({reason}) in <{cand['tag']}> "
            f"[{cand['where']}]. Use: {tpl} | current credit: {text[:180]}")
        info['result'] = 'مرفوض: ' + reason
    # v17 (main, 10 Dec 01:49): a YouTube thumbnail pasted into the body is a
    # third-party image with no licence and no credit. 244 and 246 both carried
    # one (i.ytimg.com) with a match-template alt on a fact-check article.
    # WARN, never a reject: publishing must not stop on it. An <iframe> embed of
    # the original video is the sanctioned trend-video practice and is NOT flagged.
    _yt = re.findall(r'<img\b[^>]*src=["\']([^"\']*(?:ytimg\.com|img\.youtube\.com|'
                     r'youtube\.com|youtu\.be)[^"\']*)', content, re.I)
    if _yt:
        warn.append('صورة يوتيوب في المتن من غير كريدت (%d): ثمبنيل مش مشاع إبداعي — '
                    'يتشال من المتن: %s' % (len(_yt), _yt[0][:90]))

    # v11: no credit line at all is a WARN, never a pass - every article has a cover.
    if not blocks and not is_page:
        warn.append('no image credit: the article has no credit line'
                    + (' and the body carries an image' if _has_image(content) else
                       ' (the cover image counts too)')
                    + ' - add the credit block before publishing')
    return {'ok': not problems, 'problems': problems, 'blocks': blocks, 'warn': warn}


# v15 selftest: every case names what the gate MUST do. The MUST-FAIL cases are
# the shape that broke tonight (a photo credit with no name / no licence) plus the
# label contradiction the desks were forced into.
SELFTEST = [
    ('typographic cover, design label',
     '<figure><img src="a.jpg" alt="غلاف تايبوغرافي"></figure>'
     '<p class="kh-credit">تصميم الغلاف: خفقة</p>', True, 0, 0),
    ('typographic cover, short design label',
     '<figure><img src="a.jpg" alt="غلاف تايبوغرافي"></figure>'
     '<p class="kh-credit">تصميم خفقة</p>', True, 0, 0),
    ('photo label on a design cover -> pass + WARN',
     '<figure><img src="a.jpg"></figure>'
     '<p class="kh-credit">صورة الغلاف: تصميم خفقة</p>', True, 0, 1),
    ('MUST FAIL: photo credit, empty name',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة الغلاف: </p>', False, 1, 0),
    ('MUST FAIL: photo credit, name but no licence link',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة الغلاف: أحمد محمد</p>',
     False, 1, 0),
    ('MUST FAIL: photo credit, licence but no "via Wikimedia" line',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة: Daniel Christensen — '
     '<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></p>',
     False, 1, 0),
    ('full photo credit',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة الغلاف: Daniel Christensen — '
     '<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>، '
     'عبر ويكيميديا كومنز</p>', True, 0, 0),
    ('no credit line at all -> pass + WARN',
     '<figure><img src="a.jpg"></figure><p>نص</p>', True, 0, 1),
    # v16: the source line is house style, so every equivalent wording passes,
    # Arabic and English judged the same way. The 6 posts of 10 Dec 01:44 shape.
    ('v16 PASS: «الملف الأصلي على ويكيميديا كومنز»',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة: Arne Müseler / '
     'arne-mueseler.com / CC-BY-SA-3.0 — رخصة <a href="https://creativecommons.org/'
     'licenses/by-sa/3.0/de/">CC BY-SA 3.0 DE</a>، الملف الأصلي على ويكيميديا كومنز.</p>',
     True, 0, 0),
    ('v16 PASS: «من ويكيميديا كومنز»',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة: أحمد محمد — '
     '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>، '
     'من ويكيميديا كومنز</p>', True, 0, 0),
    ('v16 PASS: English "via Wikimedia Commons"',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">Photo: Arne Müseler / '
     'arne-mueseler.com / CC-BY-SA-2.0 — <a href="https://creativecommons.org/'
     'licenses/by-sa/2.0/">license</a>, via Wikimedia Commons.</p>', True, 0, 0),
    ('v16 PASS: English "Wikimedia Commons" alone (same standard as Arabic)',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">Photo: Jane Doe — '
     '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, '
     'Wikimedia Commons.</p>', True, 0, 0),
    ('v16 PASS: source wording before the name (4303 shape)',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة الغلاف: مسقط من الجو — '
     'Arne Müseler / arne-mueseler.com / CC-BY-SA-3.0 — رخصة '
     '<a href="https://creativecommons.org/licenses/by-sa/3.0/de/">CC BY-SA 3.0 DE</a>، '
     'عبر ويكيميديا كومنز.</p>', True, 0, 0),
    ('v17 WARN: youtube thumbnail in the body (244/246 shape)',
     '<figure><img src="a.jpg"></figure>'
     '<p class="kh-credit">صورة: أحمد محمد — '
     '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>، '
     'عبر ويكيميديا كومنز</p>'
     '<p><img src="https://i.ytimg.com/vi/4xO_uNVcYX8/hqdefault.jpg" alt="ملخص المباراة"></p>',
     True, 0, 1),
    ('v17 no WARN: an iframe embed of the original video is allowed',
     '<figure><img src="a.jpg"></figure>'
     '<p class="kh-credit">صورة: أحمد محمد — '
     '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>، '
     'عبر ويكيميديا كومنز</p>'
     '<iframe src="https://www.youtube.com/embed/abc123"></iframe>', True, 0, 0),
    ('v16 MUST FAIL: name + licence link but no Wikimedia source at all',
     '<figure><img src="a.jpg"></figure><p class="kh-credit">صورة: أحمد محمد — '
     '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>',
     False, 1, 0),
]


def selftest():
    bad = 0
    for name, html, want_ok, want_problems, want_warn in SELFTEST:
        r = check(html)
        ok = (r['ok'] == want_ok
              and len(r['problems']) >= want_problems
              and len(r.get('warn') or []) >= want_warn)
        print(('  PASS  ' if ok else '  FAIL  ') + name
              + f" -> ok={r['ok']} problems={len(r['problems'])} warn={len(r.get('warn') or [])}")
        if not ok:
            bad += 1
            for pp in r['problems']:
                print('          P:', pp[:160])
            for w in r.get('warn') or []:
                print('          W:', w[:160])
    print(f'selftest: {len(SELFTEST) - bad}/{len(SELFTEST)} passed')
    return 0 if bad == 0 else 1


def main():
    args = sys.argv[1:]
    if args and args[0] in ('-v', '--version'):
        print(VERSION)
        return 0
    if args and args[0] == '--selftest':
        return selftest()
    page_mode = '--page' in args
    args = [a for a in args if a != '--page']
    if not args:
        print('usage: kh_credit_guard.py <post.html|-> [--page]')
        return 2
    try:
        if args[0] == '-':
            content = sys.stdin.read()
        else:
            with open(args[0], encoding='utf-8') as fh:
                content = fh.read()
    except OSError as e:
        print(f'ERROR: cannot read input ({e})')
        return 2
    if not content.strip():
        print('ERROR: empty input')
        return 2
    r = check(content, is_page=page_mode)
    if r['problems']:
        for p in r['problems']:
            print('REJECT:', p)
        return 1
    if r.get('warn'):
        for w in r['warn']:
            print('WARN:', w)
        return 3
    if not r['blocks']:
        print('PASS: page with no credit line (nothing to check).')
        return 0
    if r['ok']:
        why = '; '.join(sorted({b['result'] for b in r['blocks']}))
        print(f"PASS: {len(r['blocks'])} credit block(s) - {why}")
        for b in r['blocks']:
            if b.get('unclassed'):
                print(f"LOG credit outside a kh-credit block: {b['credit'][:120]}")
        src = [b['credit'][:120] for b in r['blocks'] if b.get('source_credit')]
        for line in src:
            print(f"LOG source-credit (no licence): {line}")
        return 0
    return 0


if __name__ == '__main__':
    sys.exit(main())

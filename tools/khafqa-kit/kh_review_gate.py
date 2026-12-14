#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kh_review_gate.py - review-line gate for khafqa.  v1.4 (8 Dec 2026, QA)

Passes only when the article body carries the CURRENT review line WITH a full
date (day + month + year) and a time:

  AR  المحرر المسؤول: محمد أحمد — آخر تحديث 8 ديسمبر 2026، 2:05 م
  EN  Responsible editor: Mohamed Ahmed – last updated 8 December 2026, 14:05 EET
  FR  Rédacteur responsable : Mohamed Ahmed — dernière mise à jour : 8 décembre 2026, 14:05

FAILS (each with its own reason):
  * the old wording (راجعه / Reviewed by / Révisé par / Relu par) - banned 8 Dec.
    The Arabic label is matched as a whole word, so prose like «ولم نراجعها»
    is not a false hit (v1.4).
  * no review line at all
  * a line with a time but no full date ("آخر تحديث 09:07") - v1.1 passed this
  * a date without a time
  * a partial date (month + year, no day)
  * in Arabic, a 24-hour clock or a time with no ص/م (v1.3): the canonical
    Arabic line is 12-hour with a meridiem - "12:52 م", never "14:05 م".
    The weekday name is allowed but not required.

v1.5.13 (9 Dec 2026) - QUOTE-AGNOSTIC CLASS MATCHING.
  A correct line written class='kh-review' (single quotes, post 2040) was read as
  "no line" because every pattern required class="...". No rule changed.

v1.5.12 (9 Dec 2026) - EMPTY INPUT IS AN ERROR, NOT "NO LINE".
  A 403 from a stale wpApiSettings.nonce returns content.raw of length 0. That is
  not "the post has no review line": --require-raw makes an empty/whitespace body
  an INPUT ERROR (exit 2) so a bad read can never be counted as a missing line.
  Count on content.raw from /posts/<id>?context=edit, never on page HTML (the
  theme repeats the line in side blocks).

v1.5.11 (9 Dec 2026) - THE LINE IS FOUND ANYWHERE, AND COUNTED.
  A correct line appended inside the credit paragraph («… CC BY-SA 4.0 المحرر
  المسؤول: X — آخر تحديث …») was reported as "no line" (258 posts). It is a
  line: now found, and WARN "سطر ملزوق في فقرة" because it needs its own block.
  Two or more lines in one post is WARN "أكتر من سطر مراجعة" (7665, 7835).

v1.5.10 (9 Dec 2026) - compound Latin names are stripped BEFORE the scan,
  wherever they sit (أوبن إيه آي · واي إيه بي · دي إن إيه · إس دي آي · هوريا إيه سي),
  so «إيه» at the start of a sentence inside quotes no longer stops (1632).

v1.5.16 (9 Dec 2026) - «يعني» at the START of a sentence is no longer an
  automatic STOP. It was a false positive on explanatory MSA («يعني التوصيف أن
  اللجنة لم تجد…», 6821) and it blocked a legitimate update of an old post.
  It still stops before إيه/كده/هو/هي/اللي/مش/بقى/ده and after nothing else.
  Clear dialect (مش · مفيش · اللي · ده · كده · دلوقتي …) still STOPs.

v1.5.22 (9 Dec 17:57, main order; numbered above the reserved v1.5.21 package build): THE TIME GAP IS A WARNING, NOT A BLOCK.
  |line time - modified| > 15 min now passes with a warning that prints both
  times and the gap. A publish never stops on a clock difference: 15296 (FR
  desk) was REFUSED on 6 minutes (line 18:00, modified 17:54) and stayed a
  draft while the desk thought the post had failed.

v1.5.20 (9 Dec 11:47, QA): `--legacy-review-line` merges the builder's v1.5.16
exception into this line. By default nothing changes: the old wording
(راجعه / Reviewed by / Révisé|Relu par) is still a FAIL. Passed explicitly, an
old-wording line that is a proper block passes with a warning that the exception
was used, so a desk can publish a post that was already stamped in the old form.

v1.5.19 (9 Dec 2026) - A STAMP PLACEHOLDER IS NOT A GLUED LINE.
  A draft whose line is «المحرر المسؤول: X — آخر تحديث {{STAMP}}» has no real
  date yet, so the gate fell through to the fallback and warned «سطر المراجعة
  ملزوق في فقرة» — a false alarm before every publish (EG-JO-MA desk, 9 Dec
  09:38). A placeholder where the date/time goes is now recognised: the line is
  left for kh-publish-stamp, and label occurrences that carry a placeholder are
  skipped by the glued-line scan. No rule changed for a real line.

v1.5.18 (9 Dec 2026) - A PAGE CARRIES THE SITE EDITOR LINE, NOT ITS AUTHOR'S NAME.
  11156 is a post_type=page whose line reads «المحرر المسؤول: محمد أحمد» — the
  site-wide responsible editor (band 92), not the page author (id 4, أيمن
  الشرقاوي) — and the name check failed it. With --post-type page the name match
  is skipped; every other check (line present, class, date, time, duplicate or
  malformed lines, colloquial) still runs. A page may also be passed with no
  --author at all. No rule changed for posts.

v1.5.17 (9 Dec 2026) - HTML ENTITIES ARE NOT PART OF A NAME.
  A line written with an encoded dash («Daniel Mercer &amp;ndash; last updated
  …», desk report 9 Dec 09:12 on v1.5.15) failed the name match with
  «Daniel Mercer &amp;ndash;» parsed as the name, while the same line with a
  plain dash passed. The line window and the names are now unescaped before
  matching (repeatedly, because &amp;ndash; is double-encoded), and any entity
  that survives is dropped from the comparison. No rule changed.

v1.5.9 (9 Dec 2026) - the colloquial check reads CONTEXT, not a word list.
  «يعني» is MSA after ما/لا/قد/هذا/ذلك/مما/كل/وهو/وهي/أي/ف, and stops only at a
  sentence start or before إيه/كده/هو. «حاجة» «بقي» «ده» «دي» follow the same
  conservative rule, so MSA usage («لا حاجة لـ», «بقي على قيد الحياة») passes.
  --explain prints the sentence and the reason for every STOP.

v1.5.8 (9 Dec 2026) - A LINE WITHOUT THE CLASS IS A WARN, NOT A PASS.
  A correct line written as plain <p><small>Responsible editor: ...</small></p>
  is a real line (106 of 1,391 posts). It now prints WARN and needs a class
  patch; it is not a FAIL and not a clean PASS.
  Colloquial words (محمد, 9 Dec): body + h2 + --title + --excerpt; any hit is
  a STOP for human review, not a warning.

v1.5.7 (8 Dec 2026) - the time equality test runs ONLY at publish time.
  Auditing a published post, `modified` has moved past the line (any later save),
  so a mismatch there is a WARN, not a defect: 215 of 1,391 posts failed on it.
  Pass --expect-modified (publish gate) and a >5 min difference still FAILS.
  SUPERSEDED by v1.5.22: past TIME_TOLERANCE_MIN (15) it is a WARN, never a FAIL.

v1.5.6 (8 Dec 2026) - TWO CORRECTIONS.
  * The line takes `modified` VERBATIM: the API already returns it in site time
    (Africa/Cairo). `modified_gmt` is forbidden and no conversion is applied.
    --expect-modified now takes that local value as-is.
  * <div class="kh-review"> is not one of the two approved forms (4162) and now
    FAILS instead of passing on the class alone.

v1.5.5 (8 Dec 2026) - THE LINE'S TIME IS CHECKED, NOT JUST FOUND.
  --expect-modified takes the post's REST `modified` (UTC) and the gate checks
  the line's time equals it after conversion to Africa/Cairo (tz database, so
  summer time is right). A line written in UTC is 2 hours early in winter and
  3 in summer, and now FAILS with both times printed.

v1.5.4 (8 Dec 2026) - THREE FIXES FROM THE DESKS.
  * The class of the paragraph is NOT a warning any more (--strict-class opts
    back in). The theme adds kh-sw-s to the last paragraph at render time, so a
    rendered page made 5 healthy posts look wrong; the class was never the
    standard.
  * The clock RANGE (00-23, 00-59) is checked BEFORE the Arabic 12-hour rule, so
    "25:99" says "impossible time", not "needs ص/م".
  * --slot "YYYY-MM-DD HH:MM" with --scheduled: a future date is accepted when it
    matches the post's scheduled slot within 15 minutes. Any other future date
    still FAILS.

v1.5.3 (8 Dec 2026) - NO FUTURE DATES, NO IMPOSSIBLE CLOCKS. A line dated after
now (e.g. "30 December 2026" on 8 December) used to PASS; it now FAILS. A clock
that cannot exist ("25:99") also FAILS, and so does a date that is not on the
calendar (31 February). Compared with the site clock in Africa/Cairo, with a
10-minute tolerance for a slow machine.

v1.5.2 (8 Dec 2026) - --defer-review-line. The 894 posts waiting on Mohamed's
decision carry no review line, so a desk editing one of them was blocked on
something that is not its fault. With this flag a MISSING line returns
WARN review_line_deferred (exit 0) instead of FAIL. A line that exists but is
wrong (old label, no full date, 24-hour Arabic) still FAILS: the tolerance
covers absence only, never a wrong line. Use it ONLY on posts on the waiting
list; a new post, or any post that already has a line, runs without it.

v1.5.1 (8 Dec 2026) - A LABEL ONLY COUNTS AS A LINE when the same paragraph
carries a time (HH:MM) and a name right after the label. Prose that happens to
contain the words is not a review line: "Reviewed by the responsible editor."
and "ويراجعه المحرر المسؤول قبل النشر" used to be read as a line (5 EN + 7 AR
posts, 8 Dec), inflating the repair count from 8 to 20.

v1.5 (8 Dec 2026) - --scheduled. A SCHEDULED (future) draft carries NO review
line: the publish hook kh-publish-stamp writes the full line at publish time.
So in --scheduled mode a MISSING line is not a failure (warning only), while a
line that IS present is still validated in full: an old label or a line without
a full date/time still FAILS, because the hook keeps an existing line and never
corrects it (10993). Immediate publish: run WITHOUT --scheduled - the line must
be in the draft, with the POST time, before the guards run.

v1.4 - PRESENCE IS TEXT, NOT CLASS. The class "kh-review" is styling; the line
exists when its text exists. So a body with the correct line but no
class="kh-review" PASSES with a warning (exit 0), and never reports
"no kh-review block". The old label, a missing line, or an incomplete
date/time still FAIL. --strict-class turns the missing class into a FAIL for a
desk that wants it.

Checked on the article BODY (content), not the full page: the theme header
block is not a review line.

Exit codes (the authority for a publish path):
  0 = pass, 1 = fail, 2 = bad input.
Usage: python3 kh_review_gate.py draft.html [--json] [--strict-class] [--scheduled]
                                             [--defer-review-line] [--slot 'YYYY-MM-DD HH:MM']
                                             [--post-type post|page] [--post-link URL]
                                             [--no-link-fetch]
"""
import datetime
import html as _html
import json
import re
import sys
import time
import urllib.error
import urllib.request
from urllib.parse import urljoin, urlparse

try:
    from zoneinfo import ZoneInfo
    SITE_TZ = ZoneInfo('Africa/Cairo')
except Exception:                                    # pragma: no cover
    SITE_TZ = datetime.timezone(datetime.timedelta(hours=2))

FUTURE_TOLERANCE_MIN = 10
TIME_TOLERANCE_MIN = 15   # v1.5.22: warn past this, never block

VERSION = 'v1.5.29-2026-12-14'
LEGACY_REVIEW_LINE = False

NEW = {
    'ar': r'المحرر\s+المسؤول',
    'en': r'Responsible\s+editor',
    'fr': r'Rédacteur\s+responsable',
}
OLD = {
    'ar': r'(?<![\u0621-\u064A])راجعه(?![\u0621-\u064A])',
    'en': r'Reviewed\s+by',
    'fr': r'(?:Révisé|Relu)\s+par',
}
MONTHS = {
    'ar': ['يناير', 'فبراير', 'مارس', 'أبريل', 'ابريل', 'مايو', 'يونيو',
           'يوليو', 'أغسطس', 'اغسطس', 'سبتمبر', 'أكتوبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'],
    'en': ['January', 'February', 'March', 'April', 'May', 'June', 'July',
           'August', 'September', 'October', 'November', 'December'],
    'fr': ['janvier', 'février', 'fevrier', 'mars', 'avril', 'mai', 'juin',
           'juillet', 'août', 'aout', 'septembre', 'octobre', 'novembre', 'décembre', 'decembre'],
}
TIME = re.compile(r'\b\d{1,2}\s*[:.]\s*\d{2}\b')

CANON = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
         'août', 'septembre', 'octobre', 'novembre', 'décembre']
AR_CANON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو',
            'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
EN_CANON = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
            'august', 'september', 'october', 'november', 'december']
MONTH_NO = {'ar': {}, 'en': {}, 'fr': {}}
for _i, _m in enumerate(MONTHS['ar']):
    MONTH_NO['ar'][_m.lower()] = AR_CANON.index(
        {'ابريل': 'أبريل', 'اغسطس': 'أغسطس', 'اكتوبر': 'أكتوبر'}.get(_m, _m)) + 1
for _i, _m in enumerate(MONTHS['en']):
    MONTH_NO['en'][_m.lower()] = EN_CANON.index(_m.lower()) + 1
for _i, _m in enumerate(MONTHS['fr']):
    MONTH_NO['fr'][_m.lower()] = CANON.index(
        {'fevrier': 'février', 'aout': 'août', 'decembre': 'décembre'}.get(_m.lower(), _m.lower())) + 1


def month_no(lang, name):
    return MONTH_NO[lang].get(name.lower())


def line_datetime(line, lang):
    """(datetime, None) or (None, reason) or (None, None) when unparseable."""
    months = '|'.join(re.escape(m) for m in MONTHS[lang])
    d = re.search(r'(\d{1,2})\s+(%s)\s*,?\s*(\d{4})' % months, line, re.I)
    t = re.search(r'(\d{1,2})\s*[:.]\s*(\d{2})', line)
    if not d or not t:
        return None, None
    day, mon, year = int(d.group(1)), d.group(2), int(d.group(3))
    hour, minute = int(t.group(1)), int(t.group(2))
    if minute > 59:
        return None, 'clock minute %02d does not exist (minutes are 00-59)' % minute
    if hour > 23:
        return None, 'clock hour %02d does not exist (hours are 00-23)' % hour
    month = month_no(lang, mon)
    if not month:
        return None, None
    tail0 = line[t.end():t.end() + 12]
    if lang != 'ar':
        # v1.5.22: Latin lines may carry am/pm. Without this «6:00 pm» parsed as
        # 06:00 and the line looked 12 hours off (a false warning after the time
        # gap stopped blocking). Live desks write 24-hour, but the gate must not
        # misread the ones that don't.
        if re.match(r'\s*(p\.?\s*m\.?|pm\b)', tail0, re.I) and hour < 12:
            hour += 12
        elif re.match(r'\s*(a\.?\s*m\.?|am\b)', tail0, re.I) and hour == 12:
            hour = 0
    if lang == 'ar':
        tail = line[t.end():t.end() + 12]
        if re.match(r'\s*(م|مساء|مساءً)', tail):
            if hour > 12:
                return None, ('Arabic line: %d is a 24-hour value with م (must be 1-12)'
                              % hour)
            if hour < 12:
                hour += 12
        elif re.match(r'\s*(ص|صباح)', tail):
            if hour > 12:
                return None, ('Arabic line: %d is a 24-hour value with ص (must be 1-12)'
                              % hour)
            if hour == 12:
                hour = 0
    try:
        return datetime.datetime(year, month, day, hour, minute, tzinfo=SITE_TZ), None
    except ValueError:
        return None, ('date %d/%d/%d is not on the calendar' % (day, month, year))
AR_MERIDIEM = re.compile(r'\s*(ص|م|صباح|مساء|صبح)')


def ar_time_ok(win):
    """Arabic needs a 12-hour clock plus ص/م (or صباحًا / مساءً)."""
    for m in re.finditer(r'\b(\d{1,2})\s*[:.]\s*(\d{2})\b', win):
        hour = int(m.group(1))
        if hour <= 12 and AR_MERIDIEM.match(win[m.end():m.end() + 12]):
            return True
    return False


def review_class(text, label_pat):
    """'kh-review' / 'other:<cls>' / 'none' / None (unknown).

    Presence of the line is decided by TEXT; this only describes styling.
    """
    m = re.search(label_pat, text or "")
    if not m:
        return None
    j = (text or "").rfind("<p", 0, m.start())
    if j < 0:
        return None
    seg = text[j:m.start()]
    mc = re.search(r'class\s*=\s*"([^"]*)"', seg) or re.search(r"class\s*=\s*'([^']*)'", seg)
    if not mc:
        return "none"
    cls = mc.group(1).strip()
    return "kh-review" if "kh-review" in cls.split() else "other:" + cls


def date_re(lang):
    months = '|'.join(re.escape(m) for m in MONTHS[lang])
    return re.compile(r'\b\d{1,2}\s+(?:%s)\s*,?\s*\d{4}\b' % months, re.I)


def _para(text, pos):
    """The <p>...</p> block around a match."""
    j = text.rfind("<p", 0, pos)
    k = text.find("</p>", pos)
    if j < 0:
        j = max(0, pos - 200)
    if k < 0:
        k = min(len(text), pos + 400)
    return text[j:k + 4]


NAME_AFTER = re.compile(r'^\s*[:：\-–—]?\s*([A-Za-z\u0621-\u064A]{2,})')


def is_line(text, m):
    """A label is a review line only with a name after it and a time in the
    same paragraph. Prose mentions fail this and are not lines."""
    para = _para(text, m.start())
    if not TIME.search(para):
        return False
    return bool(NAME_AFTER.match(text[m.end():m.end() + 80]))


def _window(text, start, size=180):
    tail = text[start:start + size]
    return tail.split('\n')[0] if '\n' in tail[:size] else tail


# محمد (9 Dec 2026): فصحى صحفية بس على كل مواقع خفقة.
COLLOQUIAL = ['النهاردة', 'بكرة', 'دلوقتي', 'لسه', 'مفيش', 'اللي', 'ده', 'دي',
              'عشان كده', 'عشان', 'فين', 'ليه', 'إيه', 'مش', 'حاجة', 'كده',
              'بس', 'يعني', 'خلي بالك', 'على طول', 'بتاع', 'بتاعت', 'عايز',
              'هيعمل', 'اتعمل', 'امبارح']
# words that also have a correct MSA use: judge them by context only
AMBIGUOUS = {'يعني', 'حاجة', 'بقي', 'بقى', 'ده', 'دي', 'إيه', 'ايه', 'على طول'}
# v1.5.27 (Main, 10 Dec 11:03): «على طول» means "immediately" AND "along the length of".
# «90 قطعة على طول 6.3 كلم» is an extent, not dialect - a number or a measure word right
# after the phrase settles it.
MEASURE_AFTER = {'كلم', 'كم', 'كيلومتر', 'كيلومترا', 'كيلو', 'متر', 'مترا', 'سم', 'ميل',
                 'مسافة', 'المسافة', 'الطريق', 'الشارع', 'النهر', 'الساحل', 'الحدود',
                 'المحور', 'امتداد', 'الامتداد', 'طوله', 'عرضه', 'الوادي', 'الوادى',
                 'الخط', 'الجبهة', 'الشريط', 'الممر'}
MSA_BEFORE = ['ما', 'لا', 'قد', 'هذا', 'ذلك', 'مما', 'كل', 'وهو', 'وهي', 'أي', 'ف']
COLLO_NEXT = ['إيه', 'ايه', 'كده', 'هو', 'هي', 'اللي', 'مش', 'بقى', 'بقي', 'ده']
# أسماء الحروف في النقل الحرفي للاتيني (أوبن إيه آي · واي إيه بي · هوريا إيه سي · دي إن إيه)
LETTER_TOKENS = {'دي', 'إن', 'ان', 'واي', 'بي', 'سي', 'آي', 'اي', 'جي', 'إتش', 'إس',
                 'تي', 'إم', 'إل', 'كيه', 'إف', 'يو', 'في', 'دبليو', 'زد', 'أوبن',
                 'كي', 'إي', 'أر', 'إيه', 'أ'}
_SENT = re.compile(r'[^.!؟?\n]+')
_WORD = re.compile(r'(?<![\u0621-\u064A])%s(?![\u0621-\u064A])')


_INLINE_LABEL = re.compile(
    r'(?:المحرر المسؤول|مسؤول التحرير|Responsible editor|Rédacteur responsable)\s*:\s*'
    r'([^<—–\-]{2,60}?)\s*[—–\-]\s*(?:آخر تحديث|last updated|dernière mise à jour)', re.I)


def line_probe(text):
    """v1.5.11: كل سطر مراجعة في النص، في أي موضع (بلوك أو ملزوق في فقرة)."""
    return [m.group(1).strip() for m in _INLINE_LABEL.finditer(_plain(text))]


def _unent(s):
    """v1.5.17: HTML entities are not part of a name. The editor can send the
    dash double-encoded (&amp;ndash;), so unescape until stable (max 3 passes)."""
    s = s or ''
    for _ in range(3):
        n = _html.unescape(s)
        if n == s:
            break
        s = n
    return s


def _plain(text):
    body = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', text or '',
                  flags=re.S | re.I)
    return _unent(re.sub(r'<[^>]+>', ' ', body))


def _ctx_ok(sent, word, m):
    """True = the hit really is colloquial here (v1.5.9 context rules)."""
    before = sent[:m.start()].split()
    after = sent[m.end():].split()
    nxt = after[0].strip('،,:؛«»"\'') if after else ''
    prv = before[-1].strip('،,:؛«»"\'') if before else ''
    if word == 'يعني':
        if prv in MSA_BEFORE:
            return False            # ما يعني / هذا يعني
        if nxt in COLLO_NEXT:
            return True             # يعني إيه / يعني كده / يعني هو
        # v1.5.16 (main, 9 Dec 09:01): «يعني» at the start of a sentence is
        # explanatory MSA when what follows is not a colloquial marker
        # (6821: «يعني التوصيف أن اللجنة لم تجد…» was a false STOP that blocked
        # a legitimate update). Only clear dialect stops now.
        return False
    if word in ('إيه', 'ايه'):
        if prv in LETTER_TOKENS or nxt in LETTER_TOKENS or nxt.isdigit():
            return False            # جزء من اسم/اختصار منقول حرفيًا
        return True
    if word == 'حاجة':
        if prv in ('لا', 'بدون', 'أي', 'كل', 'أيضا', 'أيّ'):
            return False            # لا حاجة لـ
        return prv in ('مش', 'فيه', 'مفيش') or not before
    if word in ('بقي', 'بقى'):
        if nxt in ('على', 'من', 'في', 'لـ', 'لدى'):
            return False            # بقي على قيد الحياة / بقي منها
        return nxt in COLLO_NEXT or not before
    if word == 'على طول':
        if nxt and (re.match(r'^[0-9\u0660-\u0669]', nxt) or nxt in MEASURE_AFTER):
            return False            # على طول 6.3 كلم / على طول الطريق = الامتداد
        return True
    if word in ('ده', 'دي'):
        if nxt in COLLO_NEXT:
            return True
        return False                # جزء من اسم أو اختصار لاتيني: سيبها
    return True


_LT_ALT = '|'.join(sorted(LETTER_TOKENS, key=len, reverse=True))
# اسم مركّب منقول حرفيًا: تلات/ربع كلمات من أسماء الحروف ورا بعض
_COMPOUND = re.compile(r'(?:(?:%s)\s+){1,3}(?:%s)' % (_LT_ALT, _LT_ALT))


def colloquial_hits(text):
    """[(word, sentence, why)] — سياق مش قايمة كلمات."""
    body = _plain(text)
    body = _COMPOUND.sub(' ', body)   # v1.5.10: الاسم المركّب يتشال قبل الفحص
    hits = []
    for sm in _SENT.finditer(body):
        sent = sm.group(0).strip()
        if not sent:
            continue
        for w in COLLOQUIAL:
            for m in re.finditer(r'(?<![\u0621-\u064A])' + re.escape(w) + r'(?![\u0621-\u064A])', sent):
                if w in AMBIGUOUS and not _ctx_ok(sent, w, m):
                    continue
                why = ('بداية جملة' if m.start() == 0 else 'سياق عامي')
                if w in AMBIGUOUS:
                    why = 'استخدام عامي (سياق: %s)' % sent[:70]
                hits.append((w, sent[:120], why))
    return hits


_NAME_IN_LINE = re.compile(
    r'(?:المحرر\s+المسؤول|مسؤول\s+التحرير|Responsible\s+editor|Rédacteur\s+responsable)'
    r'\s*:?\s*(.+?)\s*(?:—|–|-{1,2}|آخر\s+تحديث|last\s+updated|dernière)', re.I)


_PLACEHOLDER = re.compile(r'\{\{[^{}]{1,60}\}\}')


def _has_placeholder(s):
    """v1.5.19: a template token ({{STAMP}}, {{AUTHOR}} …) is not content."""
    return bool(_PLACEHOLDER.search(s or ''))


def _norm_name(s):
    """v1.5.14: compare names, not encodings. Drops diacritics/tatweel/spacing and
    unifies alef/ya/ta-marbuta so «مصطفى» and «مصطفى» from different keyboards match."""
    s = _unent(s).strip()
    s = re.sub(r'&[a-zA-Z]{2,8};|&#\d{1,6};', '', s)   # v1.5.17: surviving entity
    s = re.sub(r'[\u064B-\u065F\u0670\u0640]', '', s)
    s = s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا')
    s = s.replace('ى', 'ي').replace('ة', 'ه')
    s = re.sub(r'\s+', '', s)
    return s.lower()


def check(text, scheduled=False, defer=False, strict_class=False, slot=None, expect=None,
          author=None, post_type='post'):
    """(ok, lang, reason, warn) - presence is TEXT, class is only a warning.

    scheduled=True: a missing review line is expected (the publish hook stamps
    it at publish), so it is a warning, not a failure. A line that exists is
    still checked in full.
    """
    for lang, pat in NEW.items():
        m = None
        for cand in re.finditer(pat, text):
            if is_line(text, cand):
                m = cand
                break
        if not m:
            continue
        warn = []
        # v1.5.8: always look at the class so a class-less line is a WARN in
        # normal mode too; --strict-class turns that WARN into a FAIL.
        cls = review_class(text, pat)
        if re.search(r'<div[^>]+class=["\'][^"\']*\bkh-review\b', text):
            return False, lang, ('old block form: <div class="kh-review"> is not one of the '
                                 'two approved forms - use <p class="kh-review"><small>'), warn
        if cls == "none":
            warn.append('line has no class="kh-review" (style only, not a block)')
        elif cls and cls.startswith("other:"):
            warn.append('line sits on class %s, not kh-review (style only, not a block)'
                        % cls.split(":", 1)[1])
        win = _unent(text[m.start():m.start() + 200])
        line = win.split('\n')[0] or win
        _ph = _PLACEHOLDER.search(line)
        if _ph and not date_re(lang).search(line):
            # v1.5.19 (main, 9 Dec 09:38): the date is still a placeholder - the
            # publish hook writes the real line. Not a defect, not a glued line.
            return True, lang, '', warn + [
                'سطر المراجعة لسه بلاسهولدر (%s) — الهوك بيكتبه وقت النشر'
                % _ph.group(0)]
        if not date_re(lang).search(line) and not date_re(lang).search(win[:200]):
            return False, lang, 'no full date (day + month + year) on the review line', warn
        if not TIME.search(line) and not TIME.search(win[:200]):
            return False, lang, 'review line has no time (HH:MM)', warn
        when, why = line_datetime(line if TIME.search(line) else win[:200], lang)
        if why:
            return False, lang, why, warn
        if lang == 'ar' and not ar_time_ok(line) and not ar_time_ok(win[:200]):
            return False, lang, ('Arabic line needs a 12-hour clock with ص/م '
                                 '(24-hour or a bare time is not accepted)'), warn
        if when is not None and expect is not None:
            # v1.5.22 (main, 9 Dec 17:57): a clock difference is NEVER a block.
            # Publishing must not stop on a time gap - 15296 (FR desk) was refused
            # on a 6-minute difference and the post stayed a draft. Within
            # TIME_TOLERANCE_MIN the line passes silently; past it the gate passes
            # with a warning that prints both times and the gap.
            _gap = abs((when - expect).total_seconds())
            if _gap > TIME_TOLERANCE_MIN * 60:
                warn.append('سطر المراجعة %s وmodified %s — فرق %d دقيقة '
                            '(تحذير، مش رفض؛ النشر بيكمل)'
                            % (when.strftime('%Y-%m-%d %H:%M'),
                               expect.strftime('%Y-%m-%d %H:%M'),
                               int(round(_gap / 60.0))))
        elif when is not None:
            # Audit of a published post: `modified` moves on every later save, so an
            # inequality here is not a defect. The equality test runs at publish time
            # via --expect-modified.
            warn.append('time not verified (audit mode: pass --expect-modified at publish)')
        if when is not None:
            now = datetime.datetime.now(SITE_TZ)
            if when > now + datetime.timedelta(minutes=FUTURE_TOLERANCE_MIN):
                if scheduled and slot is not None and \
                        abs((when - slot).total_seconds()) <= 15 * 60:
                    # v1.5.24 (Main, 10 Dec 09:37): this branch used to `return True`
                    # right here. A scheduled post always carries the publish slot on its
                    # review line, so the author-name check below never ran on it - the
                    # v1.5.14 rule had no effect on scheduled publishing at all. The slot
                    # now only cancels the future-time refusal; every later check runs.
                    warn.append('scheduled slot: the line matches the publish slot (%s)'
                                % slot.strftime('%Y-%m-%d %H:%M'))
                else:
                    return False, lang, ('future date/time: the line says %s but the site '
                                         'clock is %s' % (when.strftime('%Y-%m-%d %H:%M'),
                                                          now.strftime('%Y-%m-%d %H:%M'))), warn
        # v1.5.14: the name on the line must be the post author, not just any name.
        if post_type == 'page':
            # v1.5.18 (main, 9 Dec 09:20): a page carries the SITE editor line
            # («المحرر المسؤول: محمد أحمد», band 92), not the page author's name —
            # 11156 was a false FAIL against author id 4. Every other check stays.
            warn.append('post_type=page: مطابقة الاسم متخطّاة — السطر هنا سطر الثيم '
                        '(بند 92)، وauthor الصفحة مش كاتبها')
        elif author:
            _nm = _NAME_IN_LINE.search(line if _NAME_IN_LINE.search(line) else win[:200])
            got = _nm.group(1).strip() if _nm else ''
            if not got or _norm_name(got) != _norm_name(author):
                return False, lang, ('اسم سطر المراجعة مش مطابق لكاتب المقال: السطر بيقول '
                                     '«%s» والمقال منشور باسم «%s» — يتكتب اسم كاتب المقال'
                                     % (got or '؟', author)), warn
        else:
            return False, lang, ('مطابقة اسم سطر المراجعة لازم تتفحص — مرّر --author '
                                 'باسم كاتب المقال (من حقل author في REST)'), warn
        _names = line_probe(text)
        # v1.5.11: السطر جوّه باراجراف تاني (زي الكريدت) = ملزوق، محتاج فصل
        _raw = text or ''
        for _km in re.finditer(r'(?:المحرر المسؤول|مسؤول التحرير|Responsible editor'
                               r'|Rédacteur responsable)', _raw, re.I):
            _win_fwd = _raw[_km.start():_km.start() + 400]
            if _has_placeholder(_win_fwd):
                continue      # v1.5.19: a template token, not a final line
            if not re.search(r'(?:آخر تحديث|last updated|dernière mise à jour)',
                             _win_fwd, re.I):
                continue
            _win = _raw[max(0, _km.start() - 300):_km.start()]
            _opens = re.findall(r'<p[^>]*class=["\']([^"\']*)["\'][^>]*>', _win)
            if _opens and 'kh-review' not in _opens[-1]:
                warn.append('سطر المراجعة ملزوق في فقرة (%s) — محتاج فصل في بلوك لوحده'
                            % (_opens[-1] or 'بدون كلاس'))
            break
        if len(_names) > 1:
            warn.append('أكتر من سطر مراجعة في المقال (%d): %s — يتساب واحد بس'
                        % (len(_names), ' / '.join(_names)))
        hits = colloquial_hits(text)
        if hits:
            words = sorted({h[0] for h in hits})
            return False, lang, ('عامية (توقف لحد مراجعة بشرية): %s — تتحوّل لفصحى'
                                 % '، '.join(words)), warn + ['EXPLAIN: %s في «%s» (%s)'
                                 % (h[0], h[1], h[2]) for h in hits[:6]]
        return True, lang, '', warn
    for lang, pat in OLD.items():
        for cand in re.finditer(pat, text):
            if is_line(text, cand):
                if LEGACY_REVIEW_LINE:
                    return True, lang, '', ['الصيغة القديمة مقبولة بـ--legacy-review-line '
                                            '(استثناء مؤقت — السطر الجاي يتكتب بالصيغة الحالية)']
                return False, lang, ('old wording - banned 8 Dec '
                                     '(use the current label with the date)'), []
    if scheduled:
        # Main, 14 Dec 07:29: --scheduled does NOT excuse a missing review line any more.
        # kh-publish-stamp only REWRITES an existing line (kh_stamp_run returns when no
        # <p> carries the label), so a scheduled post with no line published naked - 32 of
        # them were queued that way. The exemption is gone; a missing line is a FAIL.
        return False, None, ('no review line on a scheduled post - kh-publish-stamp only '
                             'rewrites an existing line, it does not create one. Add the '
                             'line (editor name + slot time) before publishing.'), \
               ['scheduled: review line is required (exemption removed 14 Dec 2026)']
    if defer:
        return True, None, ('review_line_deferred: no review line - this post is on the '
                            'deferred list, waiting for the standards owner decision'), \
               ['review_line_deferred: no line, accepted for a listed post only']
    _stuck = line_probe(text)
    if _stuck:
        _ph = _PLACEHOLDER.search(text)
        if _ph:
            # v1.5.19: the line is a template, not a glued one.
            return True, None, '', ['سطر المراجعة لسه بلاسهولدر (%s) — الهوك بيكتبه وقت النشر'
                                    % _ph.group(0)]
        return True, None, '', ['سطر المراجعة ملزوق في فقرة (مش بلوك لوحده) — محتاج فصل: %s'
                                % _stuck[0]]
    return False, None, 'no review line (text not found in the body)', []


# ---------------------------------------------------------------- v1.5.25
# INTERNAL LINKS (Main, 10 Dec 10:27, ordered as v19 on 10:38).
# A new post needs at least TWO distinct internal links to published articles.
# WARN ONLY for the first 24 hours (Main 10:39): a rule that blocks publishing and
# gets one case wrong stops the whole site.
# Accepted: an <a href> inside the body text pointing at an article on this site that
# answers 200, is not this post, is not a category/archive/feed/search/author/attachment
# page, has a descriptive anchor (not "اضغط هنا"/"read more") and whose anchor is not
# just the target's own title. The same article twice counts once.
# Anything the check could not verify is reported as UNVERIFIED, never as a pass.
# The self-link half of the rule is NOT wired: kh_publish passes no --post-link, and Main
# (10 Dec 10:45) ruled that a constant warning on every post trains people to ignore
# warnings, so a missing --post-link is skipped silently. Uncovered by name in the manifest.
LINK_MIN = 2
LINK_TIMEOUT = 6
LINK_CACHE = '/tmp/kh_links_cache_v2.json'   # v1.5.26: new shape (no redirects followed)
SKIP_PATH = re.compile(r'/(category|tag|author|page|feed|search|comments?|attachment|amp|wp-)\b'
                       r'|/wp-json/|[?&](s|cat|tag|paged|replytocom|preview)=', re.I)
BAD_ANCHOR = re.compile(r'^(?:اضغط هنا|اضغط|هنا|اقرأ المزيد|اقرأ أكثر|المزيد|من هنا|'
                        r'read more|read on|click here|here|more|learn more|'
                        r'en savoir plus|cliquez ici|lire la suite)[\s.!؟…]*$', re.I)
A_TAG = re.compile(r'<a\b([^>]*)>(.*?)</a>', re.S | re.I)
HREF = re.compile(r'href\s*=\s*["\']([^"\']+)["\']', re.I)


def _lt_norm(s):
    s = re.sub(r'[\u064B-\u065F\u0670\u0640]', '', s or '')
    s = re.sub(r'[^\w\u0600-\u06FF]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip().casefold()


def _link_cache():
    try:
        return json.load(open(LINK_CACHE, encoding='utf-8'))
    except Exception:
        return {}


def _split_link(url, base='https://khafqa.com'):
    u = urlparse(urljoin(base, url))
    return (u.netloc.lower().replace('www.', ''), (u.path.rstrip('/') or '/'), u.query)


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """v1.5.26 (Main, 10 Dec 11:03): never follow. A target that redirects is not a 200."""

    def redirect_request(self, req, fp, code, msg, hdrs, newurl):
        return None


_NO_REDIRECT = urllib.request.build_opener(_NoRedirect)


def _link_target(host, path, query, cache):
    """(status, title, location) for one internal URL, cached 6h.

    v1.5.26: redirects are NOT followed. urlopen used to follow a 301 and report the final
    200, so an old slug that now redirects counted as a good internal link - worse than a
    dead link, because the indexer gets a redirect signal instead of a direct link.
    status None = could not verify.
    """
    key = 'https://%s%s%s' % (host, path, ('?' + query) if query else '')
    row = cache.get(key)
    if row and time.time() - row.get('ts', 0) < 6 * 3600:
        return row.get('status'), row.get('title'), row.get('location')
    location, page = '', ''
    try:
        req = urllib.request.Request(key, headers={'User-Agent': 'kh-review-gate/1.5.26',
                                                   'Cache-Control': 'no-cache'})
        with _NO_REDIRECT.open(req, timeout=LINK_TIMEOUT) as r:
            status, page = r.getcode(), r.read(200000).decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        status = e.code
        location = (e.headers.get('Location') or '') if e.headers else ''
        if 300 <= status < 400:
            cache[key] = {'ts': time.time(), 'status': status, 'title': '',
                          'location': location[:300]}
            return status, '', location
        page = ''
    except Exception:
        return None, None, None
    m = re.search(r'<title[^>]*>(.*?)</title>', page, re.S | re.I)
    title = ''
    if m:
        title = re.sub(r'\s+', ' ', _unent(re.sub(r'<[^>]+>', '', m.group(1)))).strip()
    cache[key] = {'ts': time.time(), 'status': status, 'title': title[:200], 'location': ''}
    return status, title, location


def internal_link_warn(html, self_link=None, fetch=True, counts=None):
    """v1.5.25: the internal-link rule, as WARN lines only. Never returns a failure."""
    warns = []
    cache = _link_cache()
    mine = None
    if self_link:
        try:
            mine = _split_link(self_link)[1]
        except Exception:
            mine = None
    seen, good, unverified = [], 0, 0
    for m in A_TAG.finditer(html or ''):
        href = HREF.search(m.group(1))
        if not href:
            continue
        url = _unent(href.group(1)).strip()
        if not url or url.startswith(('#', 'mailto:', 'tel:', 'javascript:', 'data:')):
            continue
        try:
            host, path, query = _split_link(url)
        except Exception:
            continue
        if 'khafqa.com' not in host:
            continue
        if SKIP_PATH.search(path + (('?' + query) if query else '')):
            continue
        if mine and path == mine:
            continue
        if path in seen:
            continue
        seen.append(path)
        anchor = re.sub(r'\s+', ' ', _unent(re.sub(r'<[^>]+>', ' ', m.group(2)))).strip()
        if not fetch:
            good += 1
            continue
        status, title, location = _link_target(host, path, query, cache)
        if status is None:
            unverified += 1
            continue
        if 300 <= status < 400:
            # v1.5.26: a redirect to the SAME path with or without a trailing slash is the
            # same article, just a non-canonical URL - counted, but the desk is told to use
            # the canonical link. Any other redirect (an old slug that now points somewhere
            # else) is not a good internal link: the indexer gets a redirect instead of a
            # direct link, which is worse than a dead one. Main, 10 Dec 11:03.
            _loc = (location or '').strip()
            try:
                _lh, _lp, _lq = _split_link(_loc)
            except Exception:
                _lh = _lp = _lq = ''
            if _lp and _lp.rstrip('/') == path.rstrip('/') and (not _lq):
                # Main, 10 Dec 11:05: a trailing-slash redirect is the same article - accepted
                # SILENTLY. A warning on every link of every post is the noise we rejected for
                # the self-link: after a week nobody reads warnings.
                good += 1
            else:
                warns.append('internal link %s redirects (%s) to %s - the target must answer '
                             '200 directly, not through a redirect'
                             % (path, status, _loc[:120] or '?'))
            continue
        if status in (404, 410) or status >= 500:
            warns.append('internal link %s returns %s' % (path, status))
            continue
        if status != 200:
            warns.append('internal link %s returns %s, not 200' % (path, status))
            continue
        if title and anchor and _lt_norm(anchor) == _lt_norm(title):
            warns.append('internal link %s: the anchor just repeats the target title '
                         '«%s»' % (path, title[:60]))
            continue
        if BAD_ANCHOR.match(anchor or ''):
            warns.append('internal link %s: anchor «%s» is not descriptive'
                         % (path, anchor[:40]))
            continue
        good += 1
    try:
        json.dump(cache, open(LINK_CACHE, 'w', encoding='utf-8'))
    except Exception:
        pass
    if unverified:
        warns.append('internal links: %d target(s) UNVERIFIED (fetch failed) — not counted'
                     % unverified)
    if counts is not None:
        counts['good'] = good
        counts['unverified'] = unverified
    if good < LINK_MIN:
        warns.append('internal links: %d accepted (needs %d distinct published articles, '
                     'body text only)' % (good, LINK_MIN))
    return warns


def main(argv):
    global LEGACY_REVIEW_LINE
    LEGACY_REVIEW_LINE = '--legacy-review-line' in argv[1:]
    args = [a for a in argv[1:] if not a.startswith('--')]
    as_json = '--json' in argv[1:]
    strict = '--strict-class' in argv[1:]
    expect = None
    if '--expect-modified' in argv[1:]:
        j = argv.index('--expect-modified')
        if j + 1 < len(argv):
            raw = argv[j + 1].strip().replace('Z', '+00:00')
            try:
                dt = datetime.datetime.fromisoformat(raw)
            except ValueError:
                sys.stderr.write('INPUT ERROR: --expect-modified wants an ISO timestamp\n')
                return 2
            # v1.5.6: `modified` is already site time. No conversion, ever.
            if dt.tzinfo is not None:
                dt = dt.astimezone(SITE_TZ).replace(tzinfo=None)
            expect = dt.replace(tzinfo=SITE_TZ)
    slot = None
    if '--slot' in argv[1:]:
        j = argv.index('--slot')
        if j + 1 < len(argv):
            try:
                slot = datetime.datetime.strptime(argv[j + 1].strip(),
                                                  '%Y-%m-%d %H:%M').replace(tzinfo=SITE_TZ)
            except ValueError:
                sys.stderr.write('INPUT ERROR: --slot wants "YYYY-MM-DD HH:MM"\n')
                return 2
    extra = ''
    for flag in ('--title', '--excerpt'):
        if flag in argv[1:]:
            j = argv.index(flag)
            if j + 1 < len(argv):
                extra += ' ' + argv[j + 1]
    author = None
    if '--author' in argv[1:]:
        j = argv.index('--author')
        if j + 1 < len(argv):
            author = argv[j + 1].strip()
    post_type = 'post'
    if '--post-type' in argv[1:]:
        j = argv.index('--post-type')
        if j + 1 < len(argv):
            post_type = argv[j + 1].strip().lower()
        if post_type not in ('post', 'page'):
            sys.stderr.write('INPUT ERROR: --post-type wants post or page\n')
            return 2
    scheduled = '--scheduled' in argv[1:]
    defer = '--defer-review-line' in argv[1:]
    post_link = None
    if '--post-link' in argv[1:]:
        j = argv.index('--post-link')
        if j + 1 < len(argv):
            post_link = argv[j + 1].strip()
    if args and args[0] != '-':
        try:
            text = open(args[0], encoding='utf-8').read()
        except OSError as e:
            sys.stderr.write('INPUT ERROR: %s\n' % e)
            return 2
    else:
        text = sys.stdin.read()
    if author is None and not scheduled and not defer and post_type != 'page':
        msg = ('مطابقة اسم سطر المراجعة لازم تتفحص — مرّر --author باسم كاتب المقال '
               '(من حقل author في REST)')
        if as_json:
            print(json.dumps({'version': VERSION, 'verdict': 'FAIL', 'ok': False,
                              'lang': None, 'reason': msg, 'warn': [],
                              'author': None}, ensure_ascii=False))
        else:
            print(VERSION, '|', 'FAIL', '|', msg)
        return 1
    if '--require-raw' in argv[1:] and not (text or '').strip():
        sys.stderr.write('INPUT ERROR: raw فاضي (طول 0) — ده 403 أو nonce قديم، '
                         'مش «مفيش سطر». حدّث الصفحة وخد nonce جديد وأعد الطلب.\n')
        return 2
    ok, lang, reason, warn = check(text, scheduled=scheduled, defer=defer,
                                   strict_class=strict, slot=slot, expect=expect,
                                   author=author, post_type=post_type)
    _link_counts = {}
    warn = warn + internal_link_warn(text, self_link=post_link,
                                    fetch=('--no-link-fetch' not in argv[1:]),
                                    counts=_link_counts)
    # v1.5.29 (Main, 14 Dec 2026 09:28): fewer than LINK_MIN verified internal links is a
    # FAILURE, not a warning. A WARN that still publishes is how orphan pages get made: the
    # article goes live with no path to it and no path out of it.
    if _link_counts.get('good', 0) < LINK_MIN:
        ok = False
        if not reason:
            reason = ('internal links: %d accepted (needs %d distinct published articles, '
                      'body text only)' % (_link_counts.get('good', 0), LINK_MIN))
    if extra:
        h = colloquial_hits(extra)
        if h:
            ok, reason = False, ('عامية في العنوان/الوصف (توقف لحد مراجعة بشرية): %s'
                                 % '، '.join(sorted({x[0] for x in h})))
    if strict and warn:
        ok, reason = False, warn[0]
    if '--explain' not in argv[1:]:
        warn = [w for w in warn if not w.startswith('EXPLAIN:')]
    verdict = 'STOP' if (reason or '').startswith('عامية') else ('FAIL' if not ok else ('WARN' if any(
        w.startswith('line has no class') or w.startswith('line sits on class')
        or w.startswith('internal link') for w in warn) else 'PASS'))
    if as_json:
        print(json.dumps({'version': VERSION, 'verdict': verdict, 'ok': ok, 'lang': lang,
                          'reason': reason, 'warn': warn,
                          'strict_class': strict, 'scheduled': scheduled,
                          'defer_review_line': defer,
                          'slot': slot.strftime('%Y-%m-%d %H:%M') if slot else None,
                          'expect_modified': expect.strftime('%Y-%m-%d %H:%M') if expect else None,
                          'author': author, 'post_type': post_type},
                         ensure_ascii=False))
    else:
        print(VERSION, '|', verdict, '| lang:', lang or '-', '|',
              reason or ('ok (scheduled: line comes from the hook)' if scheduled and not lang else 'ok'))
        for w in warn:
            print('   WARN:', w)
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv))

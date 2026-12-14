# -*- coding: utf-8 -*-
"""Publish a khafqa article over REST only (application password, no browser).

Usage:
  python3 rest_publish.py --payload /downloads/x.json --cover /downloads/x_cover.webp \
      [--gap-min 10] [--dry]

Exit codes: 0 published/ok, 2 blocked (gap / slug / same-topic), 3 error.
Never prints the credential.
"""
import argparse, hashlib, json, os, re, sys, time, datetime

import requests

# Desk-neutral configuration (Main/QA, 9 Dec 2026): nothing about one desk is baked in.
#   KH_VAULT  - folder holding `username` and `password` for this desk's app password
#   --vault   - same, per run
#   KH_BASE   - REST root (defaults to khafqa.com)
#   KH_LANG   - content language for dates/labels: ar (default) | fr | en
#   KH_REVIEWER - fallback reviewer name; normally resolved from --author instead
#   KH_SOURCES_HEADING - the heading that must never appear inside the body
VERSION = "2.7.12-2026-12-14"  # 14 Dec 2026: publishing is opt-in (--publish); default is draft
VERSION_2_7_10 = "2.7.10"  # scheduled posts may carry the publish slot in the review line
VERSION_2_7_9 = "2.7.9"  # 11 Dec 2026: v2.7.2 + the bogus "550-750" warning removed (750 is in no tool, and that counter included summary/editor/tables)
VAULT = os.environ.get("KH_VAULT", "").strip()
BASE = os.environ.get("KH_BASE", "https://khafqa.com/wp-json/wp/v2").rstrip("/")
LANG = os.environ.get("KH_LANG", "ar").strip().lower()

# Main, 9 Dec 05:59 (rule 362 + Mohamed 8 Dec 22:04): the review line carries the
# ARTICLE AUTHOR's name, not a fixed one. main() sets this from --author; the env
# value is only a fallback, and an empty string means "no name to compare against".
EXPECTED_REVIEWER = os.environ.get("KH_REVIEWER", "").strip()
REVIEWER_NAME_RESOLVED = False
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")


def creds():
    if not VAULT:
        sys.exit("no vault: pass --vault DIR or set KH_VAULT to the folder that holds "
                 "this desk's `username` and `password`")
    with open(os.path.join(VAULT, "username")) as f:
        u = f.read().strip()
    with open(os.path.join(VAULT, "password")) as f:
        p = f.read().strip()
    return u, p


def session():
    u, p = creds()
    s = requests.Session()
    s.auth = (u, p)
    s.headers.update({"User-Agent": UA})
    return s


def stamp(dt=None):
    """Reviewer-line time in the canonical card form: «2:05 م» / «9:41 ص» (8 Dec)."""
    dt = dt or datetime.datetime.now()
    if LANG == "ar":
        h, m = dt.hour, dt.minute
        suf = "ص" if h < 12 else "م"
        hh = 12 if h % 12 == 0 else h % 12
        return "%d:%02d %s" % (hh, m, suf)
    return "%02d:%02d" % (dt.hour, dt.minute)



# ---------------- pre-POST payload validation (added 8 Dec 2026) ----------------
_WORD = re.compile(r"[\w\u0600-\u06FF]+")


def _plain(html_text):
    """Visible text with tags stripped; emails/URLs collapsed to one token."""
    t = re.sub(r"<[^>]+>", " ", html_text or "")
    t = re.sub(r"[\w.+-]+@[\w.-]+", " TOK ", t)
    t = re.sub(r"https?://\S+", " TOK ", t)
    return t


def _words(html_text):
    return [w for w in _WORD.findall(_plain(html_text)) if w.strip()]


def _lead(html_text):
    m = re.search(r"<p[^>]*>(.*?)</p>", html_text or "", re.S)
    return m.group(1) if m else ""




_MONTHS = {
    "ar": {1: "يناير", 2: "فبراير", 3: "مارس", 4: "أبريل", 5: "مايو", 6: "يونيو",
           7: "يوليو", 8: "أغسطس", 9: "سبتمبر", 10: "أكتوبر", 11: "نوفمبر", 12: "ديسمبر"},
    "fr": {1: "janvier", 2: "février", 3: "mars", 4: "avril", 5: "mai", 6: "juin",
           7: "juillet", 8: "août", 9: "septembre", 10: "octobre", 11: "novembre",
           12: "décembre"},
    "en": {1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June",
           7: "July", 8: "August", 9: "September", 10: "October", 11: "November",
           12: "December"},
}
SOURCES_HEADING = os.environ.get("KH_SOURCES_HEADING",
                                 {"ar": "المصادر", "fr": "Sources", "en": "Sources"}
                                 .get(LANG, "المصادر"))
# v2.7.7 (Main, 12 Dec 03:45): a category gate - a payload whose categories are missing, empty
# or [1] stops with exit 2 before any POST or media upload.
# v2.7.6 (Main, 11 Dec 13:44): the suffix is OPTIONAL. stamp() writes 24h without a suffix for
# en/fr, so a mandatory Arabic suffix made the tool refuse the very line it had just written
# (measured: 16765 en and 16646 fr -> "review line without a time"; 16826 ar passed).
_REV_TIME = re.compile(r"(\d{1,2}):(\d{2})\s*(مساءً|مساء|صباحًا|صباحا|ظهرًا|ظهرا|عصرًا|عصرا|ص|م)?")


def _review_name(content):
    """The name on the kh-review line only (never the whole body)."""
    m = re.search(r'<p[^>]*class=[\'"]?[^>]*kh-review[^>]*>(.*?)</p>', content, re.S)
    if not m:
        return None
    t = re.sub(r"<[^>]+>", " ", m.group(1))
    t = re.sub(r"\s+", " ", t).strip()
    mm = re.search(r"(?:المحرر المسؤول|Responsible editor|Rédacteur responsable)\s*[:\u060C]?\s*(.+)", t)
    if not mm:
        return None
    name = mm.group(1).lstrip(" \u2014\u2013\u2011-\u060C:,")
    # a compound name keeps its hyphen: Jean-Pierre Dupont must not become "Jean"
    name = re.split(r"\s+[\u2014\u2013\u2011-]\s+|(?:^|\s+)(?:آخر تحديث|Last updated|Dernière mise à jour)", name, maxsplit=1)[0]
    name = re.sub(r"\s+", " ", name).strip(" \u060C,:")
    return name or None


def _norm_name(s):
    """Arabic letter folding so مصطفي/مصطفى or a stray space never changes the verdict."""
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", s or "")   # tashkeel + tatweel
    for a, b in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي")):
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).strip().casefold()


def reviewer_problems(html_text, now=None, publish_at=None):
    """Gate 15: reviewer line must exist, carry the publish date, and not be in the future.

    Main, 14 Dec 06:51: a SCHEDULED post is the one case where the review line is
    supposed to be a future time - it must carry the publish slot. So when `publish_at`
    (the payload's `date`) is still in the future, the stamp has to equal that slot to
    the minute and the line's date has to be the slot's date; every other future stamp
    stays refused, and so does a published post with a future stamp.
    """
    now = now or datetime.datetime.now()
    _pub = None
    if publish_at:
        try:
            _pub = datetime.datetime.strptime(str(publish_at)[:19], "%Y-%m-%dT%H:%M:%S")
        except Exception:
            _pub = None
    scheduled = _pub is not None and _pub > now + datetime.timedelta(minutes=2)
    out = []
    if "{{" in html_text or "}}" in html_text:
        out.append("فيه {{ }} متبقي في المحتوى النهائي")
    line = ""
    for cand in re.findall(r"(?:%s)[^<]*" % _REV_LINE, html_text):
        line = cand
        break
    if not line:
        out.append("مفيش سطر المراجعة")
        return out
    m = _REV_TIME.search(line)
    if not m:
        out.append("سطر المراجعة من غير وقت")
    else:
        hh, mm, suf = int(m.group(1)), int(m.group(2)), m.group(3)
        # v2.7.6: no suffix = a 24-hour clock (en/fr) - keep the hour as written.
        # «ص»/«م» = الصيغة المختصرة في كارت النصوص (8 ديسمبر)
        if suf in ("صباحًا", "صباحا", "ص"):
            hh = 0 if hh == 12 else hh
        elif suf in ("ظهرًا", "ظهرا"):
            hh = 12 if hh == 12 else hh
        elif suf in ("عصرًا", "عصرا", "مساءً", "مساء", "م"):
            hh = hh + 12 if hh < 12 else hh
        rev = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
        if scheduled:
            _exp = _pub.replace(second=0, microsecond=0)
            _got = _pub.replace(hour=hh, minute=mm, second=0, microsecond=0)
            if _got != _exp:
                out.append("سطر المراجعة مش وقت الجدولة: مكتوب (%02d:%02d) والبوست مجدول %s"
                           % (hh, mm, _exp.strftime("%H:%M")))
        elif rev > now + datetime.timedelta(minutes=2):
            out.append("سطر المراجعة بوقت مستقبلي (%02d:%02d)" % (hh, mm))
        # NOTE (Main, 8 Dec 11:57): no +/-5 check here. The site stores no POST time -
        # `date`/`modified` are the publish/edit times - so the gate cannot measure the
        # distance to the POST. The stamp itself is the only record of the POST time; the
        # publish report carries the delta (reviewStampPostDelta) for our own bookkeeping.
    _ref = _pub if scheduled else now
    today = "%d %s %d" % (_ref.day, _MONTHS.get(LANG, _MONTHS["ar"])[_ref.month], _ref.year)
    if today not in line:
        out.append("تاريخ سطر المراجعة مش تاريخ النشر (%s)" % today)
    return out



# ---- word-count gate (Main, 14 Dec 06:54) -------------------------------------------
# The cap used to live in a separate tool; when that tool was missing the gate said
# "WORDS UNVERIFIED" and let the publish through. A gate that says "not sure" and
# continues is not a gate, so the count is enforced HERE, in the path that publishes.
# Same body definition as kh_word_count.py (the approved §0.7/§0.13 counter): drop the
# summary block, the editor blocks, tables and the sources list; keep the lead, the h2
# headings, the paragraphs, the lists, the credit line and the review line.
WORD_MIN = 550
WORD_MAX = 750
_WC_DROP_CLASSES = {'kh-summary', 'kh-added', 'kh-add', 'kh-editor', 'kh-editor-note',
                    'kh-editor-block', 'kh-added-t'}
_WC_VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'col', 'area', 'base', 'wbr'}


def _wc_strip_sources(html):
    """Drop the h2 المصادر/المصدر/Sources and the list right after it (references, not prose)."""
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


def body_word_count(html):
    """Words in the body only, with no third-party dependency (html.parser)."""
    from html.parser import HTMLParser

    class _P(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.stack = []
            self.body = 0

        def handle_starttag(self, tag, attrs):
            if tag in _WC_VOID:
                return
            cls = set()
            for k, v in attrs:
                if k == 'class' and v:
                    cls = set(v.split())
            self.stack.append(tag == 'table' or bool(cls & _WC_DROP_CLASSES))

        def handle_endtag(self, tag):
            if tag in _WC_VOID:
                return
            if self.stack:
                self.stack.pop()

        def handle_data(self, data):
            n = len(data.split())
            if n and not any(self.stack):
                self.body += n

    p = _P()
    p.feed(_wc_strip_sources(html or ''))
    return p.body


def word_count_gate(html):
    """Refuse (not warn) when the body is outside the word window."""
    n = body_word_count(html)
    out = []
    if n < WORD_MIN:
        out.append("عدد كلمات المتن %d — أقل من الحد %d" % (n, WORD_MIN))
    elif n > WORD_MAX:
        out.append("عدد كلمات المتن %d — أكتر من السقف %d" % (n, WORD_MAX))
    return {"body": n, "problems": out}


def reviewer_stamp(html_text, on_date=None):
    """The reviewer-line time as a datetime, with the date taken from on_date."""
    on_date = on_date or datetime.date.today()
    for cand in re.findall(r"(?:%s)[^<]*" % _REV_LINE, html_text):
        m = _REV_TIME.search(cand)
        if not m:
            continue
        hh, mm, suf = int(m.group(1)), int(m.group(2)), m.group(3)
        if suf is None:
            pass  # 24-hour clock (en/fr): the hour is already 0-23
        elif suf in ("صباحًا", "صباحا", "ص"):
            hh = 0 if hh == 12 else hh
        elif suf in ("ظهرًا", "ظهرا"):
            hh = 12 if hh == 12 else hh
        elif suf in ("عصرًا", "عصرا", "مساءً", "مساء", "م"):
            hh = hh + 12 if hh < 12 else hh
        return datetime.datetime.combine(on_date, datetime.time(hh, mm))
    return None


def _stamp_post_delta(html_text, posted_at):
    """Minutes between the reviewer stamp and our own recorded POST time (report only)."""
    if not posted_at:
        return None
    rev = reviewer_stamp(html_text)
    if rev is None:
        return None
    try:
        hh, mm, ss = [int(x) for x in str(posted_at).split(":")]
    except Exception:
        return None
    post = rev.replace(hour=hh, minute=mm, second=ss)
    return int(round((post - rev).total_seconds() / 60.0))


def review_vs_modified(html_text, modified_iso, date_iso=None):
    """Check mark (Main, 8 Dec 11:56): only a real edit after publication counts.

    `modified` more than two minutes after the publish time means a human edit happened
    after the POST, and then the reviewer stamp must be at or after that edit (minutes,
    not seconds), otherwise the line is re-stamped and the gates re-run on the new text.
    A `modified` equal to the publish time, or within two minutes of it, is the schedule's
    own write and is ignored.
    """
    def _dt(v):
        try:
            return datetime.datetime.strptime(str(v)[:19], "%Y-%m-%dT%H:%M:%S")
        except Exception:
            return None
    mod = _dt(modified_iso)
    if mod is None:
        return []
    date = _dt(date_iso)
    if date is not None and (mod - date) <= datetime.timedelta(minutes=2):
        return []
    rev = reviewer_stamp(html_text, mod.date())
    if rev is None:
        return []
    # Main, 8 Dec 12:00: one minute of slack is normal - the line is written before the
    # request and the server stamps `modified` a fraction of a second later.
    if rev.replace(second=0) < mod.replace(second=0) - datetime.timedelta(minutes=1):
        return ["سطر المراجعة (%s) أقدم من آخر تعديل على المحتوى (%s)" %
                (rev.strftime("%H:%M"), mod.strftime("%Y-%m-%d %H:%M"))]
    return []


COVER_LOG = "/downloads/cover_log.json"


SITE_ROOT = "https://khafqa.com"


def content_maps(s):
    """The ten content maps named in the standards (8 Dec), read from sitemap_index.xml.

    The index also lists page/country/author maps; those carry no articles.
    """
    try:
        r = s.get(SITE_ROOT + "/sitemap_index.xml", timeout=40)
        maps = re.findall(r"<loc>([^<]+)</loc>", r.text) if r.status_code == 200 else []
    except Exception:
        maps = []
    out = []
    for m in maps:
        name = m.rsplit("/", 1)[-1]
        if (name.startswith("post-sitemap")
                or re.match(r"kh-[a-z]{2}-sitemap", name)
                or re.match(r"sitemap-kh-[a-z]{2}\.xml$", name)):
            out.append(m)
    return out


def sitemap_slug_check(s, slug, lang="ar"):
    """Standards (8 Dec): the maps are the third confirmation after the searches and the slug.

    They catch published articles the API search misses. Matching is on the slug, because
    Arabic keywords do not survive into URLs. Best effort: a map that will not load is
    skipped rather than failing the run.
    """
    if not slug:
        return []
    wanted = content_maps(s)
    if not wanted:
        wanted = [SITE_ROOT + "/post-sitemap.xml", SITE_ROOT + "/post-sitemap2.xml"]
    hits = []
    for m in wanted:
        try:
            r = s.get(m, timeout=40)
            if r.status_code != 200:
                continue
            locs = re.findall(r"<loc>([^<]+)</loc>", r.text)
        except Exception:
            continue
        for loc in locs:
            if loc.rstrip("/").rsplit("/", 1)[-1] == slug and loc not in hits:
                hits.append(loc)
    return hits


def dedupe_hits(s, kw, lang, slug=None, exclude_id=None):
    """Gate 1 (standards, 8 Dec 2026): /wp/v2/search first, then the slug, then titles.

    `/posts?search=` misses articles that exist, so it is no longer the first check.
    /search returns drafts and scheduled posts too, which is what actually prevents a
    duplicate. Every hit is then read with context=edit to get its date, status and
    _kh_lang, because only same-language coverage counts as a duplicate.
    """
    lang = (lang or "ar").lower()
    hits = []
    seen = set()
    if exclude_id:
        try:
            seen.add(int(exclude_id))
        except Exception:
            pass

    def _add(kind, pid, date, status, title, link):
        if not pid:
            return
        try:
            pid = int(pid)
        except Exception:
            return
        if pid in seen:
            return
        seen.add(pid)
        hits.append({"kind": kind, "id": pid, "date": (date or "")[:10],
                     "status": status, "title": (title or "")[:90], "link": link})

    # 1) posts + pages search with status=any: this is what actually sees drafts and
    #    scheduled posts on this site (standards 8 Dec, measured on 10048)
    for kind in ("posts", "pages"):
        try:
            r = s.get(BASE + "/" + kind, params={"search": kw, "per_page": 10, "status": "any",
                                                 "context": "edit",
                                                 "_fields": "id,date,link,title,status,meta"}, timeout=40)
        except Exception:
            continue
        if r.status_code != 200:
            continue
        for p in r.json():
            plang = ((p.get("meta") or {}).get("_kh_lang") or "ar").lower()
            if plang != lang:
                continue
            if kw and kw in (p.get("title") or {}).get("raw", ""):
                _add(kind, p.get("id"), p.get("date"), p.get("status"),
                     (p.get("title") or {}).get("raw", ""), p.get("link"))

    # 2) the slug we are about to use
    if slug:
        try:
            r = s.get(BASE + "/posts", params={"slug": slug, "status": "any", "context": "edit",
                                               "_fields": "id,date,link,title,status,meta",
                                               "_cb": int(time.time())}, timeout=40)
            for p in (r.json() if r.status_code == 200 else []):
                plang = ((p.get("meta") or {}).get("_kh_lang") or "ar").lower()
                if plang == lang:
                    _add("slug", p.get("id"), p.get("date"), p.get("status"),
                         (p.get("title") or {}).get("raw", ""), p.get("link"))
        except Exception:
            pass

    # 3) the maps: the documented third confirmation
    for _u in sitemap_slug_check(s, slug, lang):
        if not any(h.get("link") == _u for h in hits):
            hits.append({"kind": "sitemap", "id": 0, "date": "", "status": "publish",
                         "title": "", "link": _u})

    # 4) /wp/v2/search as an extra pass: it misses drafts here, but it still catches
    #    published posts the other endpoints miss, so it costs one call and stays
    try:
        r = s.get(BASE + "/search", params={"search": kw, "per_page": 20, "subtype": "post,page",
                                            "_cb": int(time.time())}, timeout=40)
        items = r.json() if r.status_code == 200 else []
    except Exception:
        items = []
    for it in items:
        _id = it.get("id")
        _sub = (it.get("subtype") or "post").strip()
        t = it.get("title") or ""
        if not _id or (kw and kw not in t):
            continue
        try:
            d = s.get(BASE + "/" + _sub + "s/%d" % int(_id),
                      params={"context": "edit", "_cb": int(time.time()),
                              "_fields": "id,date,link,title,status,meta"}, timeout=40)
            if d.status_code != 200:
                continue
            p = d.json()
        except Exception:
            continue
        plang = ((p.get("meta") or {}).get("_kh_lang") or "ar").lower()
        if plang != lang:
            continue
        _add(_sub, p.get("id"), p.get("date"), p.get("status"),
             (p.get("title") or {}).get("raw", ""), p.get("link"))

    return hits


def cover_rotation(tpl, when=None):
    """Gate 14 (warning only): never the same template twice in a row, max 3 a day."""
    out = []
    if not tpl:
        return out
    when = when or datetime.datetime.now()
    try:
        log = json.load(open(COVER_LOG, encoding="utf-8"))
    except Exception:
        log = []
    if log and log[-1].get("tpl") == tpl:
        out.append("نفس قالب الغلاف (%s) زي المقال اللي قبله" % tpl)
    today = when.strftime("%Y-%m-%d")
    used = len([e for e in log if e.get("date") == today and e.get("tpl") == tpl])
    if used >= 3:
        out.append("قالب الغلاف %s استُخدم %d مرات النهاردة (الحد 3)" % (tpl, used))
    return out


def log_cover(tpl, post_id, when=None):
    if not tpl:
        return
    when = when or datetime.datetime.now()
    try:
        log = json.load(open(COVER_LOG, encoding="utf-8"))
    except Exception:
        log = []
    log.append({"date": when.strftime("%Y-%m-%d"), "tpl": tpl, "post": post_id,
                "at": when.strftime("%H:%M")})
    json.dump(log, open(COVER_LOG, "w", encoding="utf-8"), ensure_ascii=False, indent=1)



BANNED_TOPICS = {
    "حرب": "حرب", "سياسة": "سياسة", "انتخابات": "سياسة", "إرهاب": "إرهاب",
    "البنزين": "أسعار", "الدولار": "أسعار", "الذهب": "ذهب", "الفضة": "فضة",
    "البورصة": "بورصة", "مشاهير": "مشاهير", "مسلسل": "ترفيه", "أغنية": "ترفيه",
    "الأبراج": "تنجيم", "تنجيم": "تنجيم", "فيلم": "ترفيه",
}


def banned_topic_warnings(text):
    """Gate 18 (warning only): flag words that sit on the banned-topic list."""
    plain = _plain(text)
    out = []
    for word, label in BANNED_TOPICS.items():
        _pat = r"(?<![\w\u0600-\u06FF])(?:ال|وال|بال|لل|و|ب|ل|ف)?" + re.escape(word) + r"(?![\w\u0600-\u06FF])"
        if re.search(_pat, plain):
            out.append("كلمة على قائمة المنع: %s (%s)" % (word, label))
    return out


def backup_post(s, pid):
    """Save a post's content + meta before any PATCH, so an edit can be undone."""
    import os
    r = s.get(BASE + "/posts/%d" % int(pid), params={"context": "edit"}, timeout=60)
    if r.status_code != 200:
        return None
    d = r.json()
    os.makedirs("/downloads/backups", exist_ok=True)
    path = "/downloads/backups/post-%d-%s.json" % (int(pid), datetime.datetime.now().strftime("%Y%m%d-%H%M%S"))
    json.dump({"id": d["id"], "date": d["date"], "modified": d["modified"],
               "title": d["title"]["raw"], "slug": d.get("slug"),
               "content": d["content"]["raw"], "meta": d.get("meta") or {},
               "country": d.get("country")}, open(path, "w", encoding="utf-8"), ensure_ascii=False)
    return path



_CREDIT_LABELS = ("صورة:", "صورة الغلاف:", "تصميم الغلاف:", "تصوير:", "التصوير:", "المصوّر:", "Photo:", "Photo :",
                  "Credit:", "Crédit photo :", "Crédit image de couverture :", "Cover image credit:")
_REV_LINE_NEW = r"(?:المحرر المسؤول|Responsible editor|Rédacteur responsable)\s*:"
_REV_LINE = (r"(?:المحرر المسؤول|Responsible editor|Rédacteur responsable|راجعه|Reviewed by|Révisé par)\s*:")

_PLATFORM_WORDS = ("wikimedia commons", "wikipedia", "flickr", "via wikimedia")


def credit_rules(html_text):
    """Op sheet section 3: one credit, a real label, never a platform in the name slot."""
    out = []
    blocks = re.findall(r'<[a-z]+[^>]*class="[^"]*kh-credit[^"]*"[^>]*>(.*?)</[a-z]+>', html_text, re.S | re.I)
    lines = [re.sub(r"<[^>]+>", " ", b).strip() for b in blocks]
    if not lines:
        # a credit typed straight into the body still counts
        for m in re.finditer(r"(?:صورة|تصوير|Photo|Crédit photo)\s*:", html_text):
            seg = re.sub(r"<[^>]+>", " ", html_text[m.start():m.start() + 160]).strip()
            lines.append(seg)
            break
    if not lines:
        if "تصميم خفقة" not in html_text:
            out.append("مفيش كريدت للصورة")
        return out
    if len(lines) > 1:
        out.append("الكريدت مكرر (%d مرات)" % len(lines))
    line = lines[0]
    if not any(line.startswith(l) or (" " + l) in line for l in _CREDIT_LABELS):
        if "تصميم خفقة" not in line:
            out.append("الكريدت مش على ليبل معتمد (المصدر: مش ليبل كريدت)")
    low = line.lower()
    head = low[:80]
    for plat in _PLATFORM_WORDS:
        if plat in head and "عبر ويكيميديا كومنز" not in line and "via wikimedia" not in low:
            out.append("اسم المنصة (%s) واقف مكان اسم المصور" % plat)
            break
    return out


def stop_line(gate, code, ident=""):
    """Op sheet section 8: one line to the standards owner, no explanation."""
    return "STOP | %s | %s | %s" % (ident or "-", gate, code)


def public_read(pid, base=None):
    """Anonymous read of a post: (status, http_code, link). Gate 11 uses this."""
    pub = requests.Session()
    pub.headers.update({"User-Agent": UA})
    try:
        rr = pub.get((base or BASE) + "/posts/%d" % int(pid),
                     params={"_cb": int(time.time())}, timeout=40)
        if rr.status_code != 200:
            return None, rr.status_code, ""
        j = rr.json()
        return j.get("status"), rr.status_code, (j.get("link") or "")
    except Exception as e:
        return None, 0, "read error: %s" % str(e)[:100]


def public_get(url):
    """Anonymous GET of a URL; returns the HTTP status (0 on error)."""
    pub = requests.Session()
    pub.headers.update({"User-Agent": UA})
    try:
        return pub.get(url, timeout=40, allow_redirects=True).status_code
    except Exception:
        return 0


def _review_gate_hardstop(html, author_name, modified=None, scheduled_slot=None):
    """v2.7.9 (Main, 13 Dec 15:12): the review gate is a HARD STOP on this publish path too.

    rest_publish never called kh_review_gate, so every desk publishing through it shipped
    colloquial Arabic with no check at all (23 published articles). Same contract as kh_publish:
    a non-zero exit refuses the publish and prints the reason (word + sentence).
    """
    import tempfile as _tf
    import subprocess  # module-level import is local-only in this file
    gate = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kh_review_gate.py")
    if not os.path.isfile(gate):
        gate = "/downloads/kh_review_gate.py"
    if not os.path.isfile(gate):
        print("REFUSED: kh_review_gate.py not found - nothing published", file=sys.stderr)
        return 1
    tmp = None
    try:
        with _tf.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
            f.write(html or "")
            tmp = f.name
        cmd = [sys.executable, gate, tmp, "--author", (author_name or "").strip()]
        if modified:
            cmd += ["--expect-modified", str(modified)]
        if scheduled_slot:
            # Main, 14 Dec 06:51: a scheduled post carries the publish slot in its review
            # line; the gate knows that form only with --scheduled + --slot.
            cmd += ["--scheduled", "--slot", str(scheduled_slot)]
        pr = subprocess.run(cmd, capture_output=True, text=True, timeout=150)
        txt = ((pr.stdout or "") + (pr.stderr or "")).strip()
        if txt:
            print(txt)
        if pr.returncode != 0:
            print("REFUSED: kh_review_gate did not pass - nothing published", file=sys.stderr)
            return 1
        return 0
    except Exception as e:
        print("REFUSED: kh_review_gate could not run (%s) - doubt is a delay, not a pass."
              % str(e)[:120], file=sys.stderr)
        return 1
    finally:
        if tmp:
            try:
                os.unlink(tmp)
            except OSError:
                pass

def post_status_action(status):
    """What to do with the status the site answered after a publish POST.

    The spacing gate lives on the server (Main, 8 Dec 2026 11:05): a `future` answer
    means the site scheduled the post to keep its distance from the last same-language
    post, and it publishes itself at that time. That is not a failure and must never be
    forced with a second POST carrying status=publish.
    """
    st = (status or "").strip().lower()
    if st == "future":
        return "scheduled"
    if st == "publish":
        return "ok"
    return "draft-fix"


def auth_status(s, pid):
    """Status of the post as the site reports it, read with the edit context."""
    try:
        j = s.get(BASE + "/posts/%d" % int(pid),
                  params={"context": "edit", "_cb": int(time.time())}, timeout=60).json()
        return (j or {}).get("status")
    except Exception:
        return None


def report_scheduled(s, pid, post, alt, tpl):
    """The site answered `future`: record the scheduled post and leave it alone.

    No PATCH, no second POST. It publishes at the time the gate picked.
    """
    v = {}
    try:
        v = s.get(BASE + "/posts/%d" % int(pid),
                  params={"context": "edit", "_cb": int(time.time())}, timeout=60).json() or {}
    except Exception:
        v = {}
    vm = v.get("meta") or {}
    out = {"id": v.get("id") or pid, "status": v.get("status") or post.get("status") or "future",
           "scheduled": True,
           "scheduledFor": v.get("date") or post.get("date"),
           "link": v.get("link") or post.get("link"),
           "author": v.get("author"), "scope": vm.get("_kh_scope", ""),
           "country": v.get("country"),
           "srcLines": len([x for x in (vm.get("_td_src") or "").split("\n") if x.strip()]),
           "alt": alt or "",
           "note": "future = بوابة التباعد على السيرفر؛ المقال هينشر لوحده، مفيش بوست تاني"}
    try:
        log_cover(tpl, out["id"])
    except Exception:
        pass
    print(json.dumps(out, ensure_ascii=False))
    return 0


def excerpt_problem(exc, content):
    """Why a payload excerpt must not be sent, or None if it is usable.

    Main (8 Dec 2026 5:56 PM): the first paragraph shows twice on the page when the
    excerpt copies the lead. An excerpt is allowed only as one hand-written sentence
    that states the report's angle. Anything else is dropped rather than sent - the
    theme then writes its own and nothing repeats.

    بند 115 (9 Dec 2026, corrected 9 Dec 14:43): the window is 20-25 words - the same
    window kh_pub_guard v1.7.9+ enforces - and a new or edited post must carry one
    (see the hard excerpt gate below).
    """
    exc = (exc or "").strip()
    if not exc:
        return None
    _n = lambda t: " ".join(re.sub(r"<[^>]+>", " ", t or "").split())
    e = _n(exc)
    first = ""
    m = re.search(r"<p[^>]*>(.*?)</p>", content or "", re.S)
    if m:
        first = _n(m.group(1))
    w = len(e.split())
    if w < 20 or w > 25:
        return "excerpt %d كلمة — النافذة 20-25 (بند 115)" % w
    if first and (e[:60] in first or first[:60] in e):
        return "excerpt نسخة من الليد/أول فقرة"
    return None


def validate(P, meta, cover_path):
    """Pre-POST gate. Returns (hard, warn).

    hard = exit 2, never publish (breaks the site or the licence).
    warn = publish anyway, say it loudly in the report (Main, 8 Dec 09:02:
           a formal slip must never stop a publish).
    """
    hard, warn = [], []
    title = (P.get("title") or "").strip()
    kw = (meta.get("_kh_kw") or "").strip()
    desc = (meta.get("_kh_desc") or "").strip()
    kht = (meta.get("_kh_title") or "").strip()
    content = P.get("content") or ""
    src = meta.get("_td_src") or ""

    # ---- HARD: metadata that the theme needs to publish at all
    for k, v in (("_kh_kw", kw), ("_kh_desc", desc), ("_kh_title", kht)):
        if not v:
            hard.append("meta %s فاضي" % k)
    for k in (meta or {}):
        if k.startswith("_yoast_"):
            hard.append("البايلود فيه مفتاح %s (ممنوع)" % k)

    # ---- excerpt (Main, 8 Dec 5:56 PM): an excerpt that copies the lead is the reason
    # the theme prints the first paragraph twice. A bad one is dropped before the POST
    # in main(); this only says so in the report. Absent = nothing is sent at all.
    _xp = excerpt_problem(P.get("excerpt"), content)
    # Main, 10 Dec 08:13-08:14: the excerpt window is a HARD stop, not a WARN, and a
    # missing excerpt stops too. 2.4.1 made a wrong count a WARN at 06:43; Main reverted
    # that after the rule turned out to be advisory in the tool itself while the desks
    # were being told it was a stop. A hand-written 20-25 word excerpt is two minutes of
    # work and the theme prints it as the lead, so nothing is created without one.
    # Same rule and same window as kh_pub_guard.lead_verdict (--require-excerpt).
    if not (P.get("excerpt") or "").strip():
        hard.append("مفيش excerpt — لازم إكسبت مكتوب بإيد 20-25 كلمة مختلف عن الليد")
    elif _xp:
        hard.append("إكسبت مرفوض: %s" % _xp)

    # ---- HARD: country / language / scope (op sheet 8 Dec 09:08: only WRONG values block;
    # an empty value is acceptable for a general article and for Arabic)
    # Main, 9 Dec 14:39: for the Gulf desks the country code lives in the `country`
    # taxonomy and `_kh_scope` is empty on purpose (it is an Egypt-only field), so an
    # empty scope is no longer a hard stop - only a WRONG value blocks.
    SCOPE_ID = {"eg": 39, "jo": 17, "ma": 18, "sa": 11, "ae": 12, "kw": 13, "om": 14}
    scope = (meta.get("_kh_scope") or "").strip().lower()
    lang = (meta.get("_kh_lang") or "").strip().lower()
    country = P.get("country") or []
    if isinstance(country, (int, str)):
        country = [country]
    country = [int(c) for c in country if str(c).strip().isdigit()]
    if scope and scope not in ("eg", "jo", "ma", "sa", "ae", "kw", "om"):
        hard.append("_kh_scope غير معروف: %s" % scope)
    if lang and lang not in ("ar", "en", "fr"):
        hard.append("_kh_lang غير مسموح: %s" % lang)
    if scope in SCOPE_ID and country and SCOPE_ID[scope] not in country:
        hard.append("_kh_scope=%s بس country مش %d" % (scope, SCOPE_ID[scope]))
    if 39 in country and scope and scope != "eg":
        hard.append("country=39 بس _kh_scope مش eg")
    if country and not scope:
        warn.append("كود البلد في تاكسونومي country (%s) و_kh_scope فاضي - مقبول"
                    % ",".join(str(c) for c in country))
    if scope and not country:
        warn.append("_kh_scope=%s من غير country" % scope)

    # ---- HARD: sources
    # The desks write _td_src as <p>Title | <a href="URL">domain</a></p> blocks with NO
    # newline between them (Gulf, 9 Dec 2026: 3 sources, one line -> "less than two
    # lines" + "one domain"). Split on the block boundaries first and keep plain
    # newlines as the fallback for text payloads.
    _flat = re.sub(r"<\s*/\s*p\s*>", "\n", src, flags=re.I)
    _flat = re.sub(r"<\s*br\s*/?\s*>", "\n", _flat, flags=re.I)
    _flat = re.sub(r"<\s*p[^>]*>", "\n", _flat, flags=re.I)
    lines = [x.strip() for x in _flat.split("\n") if x.strip()]
    urls = []
    for ln in lines:
        # a source line is `Title | URL` OR `Title | <a href="URL">URL</a>` - the desks
        # write both, so the URL is read from the markup first (Main/QA, 9 Dec 2026)
        _found = re.findall(r'href=["\']([^"\']+)["\']', ln)
        if not _found:
            # the EN desk writes _td_src as bare URLs, one per line, with no title and
            # no markup; a plain `Title | URL` line is caught by the same scan
            _found = re.findall(r'https?://[^\s<>"\']+', re.sub(r"<[^>]+>", " ", ln))
        _us = [x.strip().rstrip(').,;:\u00bb"\'') for x in _found] if _found else []
        if not _us:
            hard.append("سطر مصدر من غير ' | ' ولا رابط: %s" % ln[:60])
            continue
        for u in _us:
            if not u.startswith("http"):
                hard.append("سطر مصدر من غير URL: %s" % ln[:60])
            else:
                urls.append(u)
    if len(urls) < 2:
        hard.append("المصادر أقل من مصدرين (%d)" % len(urls))
    doms = set(re.sub(r"^https?://([^/]+).*$", r"\1", u).lower() for u in urls)
    # Main, 9 Dec 14:41: the rule is confirmation, not domain counting. Two or more links
    # from one official domain (gov.uk, ato.gov.au, caf.fr, legifrance) are the primary
    # source for the same story -> publish with a WARN. Two independent domains = clean.
    # A single link is still a hard stop (checked above).
    if len(urls) >= 2 and len(doms) < 2:
        warn.append("المصادر كلها من دومين واحد (%s) - مقبول لو الدومان رسمي؛ الأفضل مصدر تاني مستقل لو القصة فيها رقم متنازع عليه"
                    % ",".join(sorted(doms)))
    for u in urls:
        if "garaanews.com" in u.lower():
            hard.append("مصدر ممنوع: garaanews")

    # ---- HARD: slug, cover, leftover placeholder
    slug = (P.get("slug") or "").strip()
    if slug and not re.match(r"^[a-z0-9-]+$", slug):
        hard.append("السلاج مش لاتيني: %s" % slug)
    # {{STAMP}} is expected in the payload; the final-content check lives in reviewer_problems()
    try:
        from PIL import Image
        im = Image.open(cover_path)
        # kh_pub_guard refuses anything but exactly 1200x630 (COVER_W/COVER_H), so this
        # tool must refuse it too - a 675 cover passes here and dies at the gate.
        if im.size != (1200, 630):
            hard.append("الغلاف %dx%d مش 1200x630 (البوابة بترفض أي مقاس تاني)" % im.size)
        if (im.format or "").lower() != "webp":
            hard.append("الغلاف مش webp (%s)" % im.format)
    except Exception as e:
        hard.append("الغلاف مش مقروء: %s" % str(e)[:80])

    # ---- WARN: shape and style (never blocks)
    if not (48 <= len(title) <= 58):
        warn.append("طول العنوان %d (المستهدف 48-58)" % len(title))
    lead_w = len(_words(_lead(content)))
    if lead_w > 35:
        warn.append("الليد %d كلمة (الحد 35)" % lead_w)
    if kw and kw not in title:
        warn.append("الكلمة المفتاحية مش في العنوان")
    if kw and kw not in _plain(_lead(content)):
        warn.append("الكلمة المفتاحية مش في الليد")
    if kht and kht != title:
        warn.append("_kh_title مختلف عن العنوان")
    # v2.7.3 (Main, 11 Dec 10:03): the "550-750" warning is gone. 750 exists in no tool
    # and this counter counted the summary, the editor block and the tables too, so it
    # printed a number that was 112 words above the official one on post 17033 (775 vs
    # 663). The word number now comes from kh_pub_guard.word_warn in gate 0, and the
    # official count is kh_word_count body. One number, one place.
    if "<table" not in content:
        warn.append("مفيش جدول")
    if "ما أضافه المحرر" not in content:
        hard.append("مفيش بلوك «ما أضافه المحرر» (شرط نشر)")
    if "kh-alert" not in content:
        warn.append("مفيش بلوك kh-alert")
    _old_rev = bool(re.search(r"راجعه\s*:|Reviewed by\s*:|Révisé par\s*:", content))
    _new_rev = bool(re.search(_REV_LINE_NEW, content))
    if _old_rev:
        hard.append("سطر المراجعة بالصيغة القديمة الممنوعة (استخدم: المحرر المسؤول: <اسم كاتب المقال> / Responsible editor: <author>)")
    elif not _new_rev:
        hard.append("مفيش سطر المراجعة")
    else:
        # Name check is a WARN, never a block (Main/QA, 9 Dec 06:52). The single reference
        # for the reviewer name is kh_review_gate, and the hook writes the line from
        # post_author at publish time. This script must never stop a valid publish.
        if not REVIEWER_NAME_RESOLVED:
            warn.append("تعذّر قراءة اسم كاتب المقال (--author) — فحص الاسم اتجاهل")
        else:
            _nm = _review_name(content)
            if _nm is None:
                warn.append("سطر المراجعة من غير اسم مقروء")
            elif _norm_name(_nm) != _norm_name(EXPECTED_REVIEWER):
                warn.append("سطر المراجعة باسم %s مش اسم كاتب المقال (%s)" % (_nm, EXPECTED_REVIEWER))
    if not (meta.get("_kh_alt_ar") or "").strip():
        warn.append("_kh_alt_ar فاضي")
    # a sources block in the body is forbidden: the sources live in _td_src only
    if re.search(r"<h[1-4][^>]*>\s*%s\s*</h[1-4]>" % re.escape(SOURCES_HEADING), content) \
            or re.search(r"_td_src", content):
        hard.append("بلوك مصادر جوه المتن (المصادر مكانها _td_src بس)")
    # an image inside the body with no photographer name next to it
    for _img in re.findall(r"<img[^>]*>", content):
        warn.append("صورة جوه المتن — اتأكد إن اسم المصور مكتوب")
        break
    warn += banned_topic_warnings(content)
    return hard, warn


# ---- word gate (v2.7.2, Main 11 Dec 09:00). The number AND the severity come from
# kh_pub_guard.word_warn, never typed here. v2.7.1 hard-coded 590 and would have refused
# 570-589 on this path while the guard allowed them: the 20-word safety margin had been
# typed into the floor. Reading the guard's verdict also keeps the two paths in step when
# the guard changes: v1.8.28 never rejects (2-tuple, warn only), v1.8.29 rejects under
# WORD_FLOOR (3-tuple with a state). One number, one place.
# A check that cannot read its input DEFERS (warn, publishing continues). Only a real
# verdict blocks, and it prints the guard's own message, never a generic sentence.
def word_gate(content):
    """Return (verdict, n, msg). verdict: ok|warn|reject|unverified."""
    try:
        import kh_pub_guard as _pg
    except Exception as e:
        return ('unverified', None,
                'WORDS UNVERIFIED: الجارد مش مقروء هنا — النشر بيكمّل | runner error: %s'
                % str(e)[:160])
    try:
        res = _pg.word_warn(content)
    except Exception as e:
        return ('unverified', None,
                'WORDS UNVERIFIED: عدّاد الجارد وقع — النشر بيكمّل | runner error: %s'
                % str(e)[:160])
    if isinstance(res, tuple) and len(res) == 3:
        n, msg, state = res
        state = (state or 'ok').strip().lower()
    elif isinstance(res, tuple) and len(res) == 2:
        # v1.8.28: (count, warn-or-None) and it never rejects by design
        n, msg = res
        state = 'warn' if msg else 'ok'
    else:
        return ('unverified', None,
                'WORDS UNVERIFIED: رد الجارد مش مفهوم — النشر بيكمّل | %r' % (res,))
    if n is None:
        return ('unverified', None,
                'WORDS UNVERIFIED: الجارد رجّع عدد فاضي — النشر بيكمّل')
    if state == 'fail':
        return ('reject', n, 'WORDS REJECTED: %s' % (msg or ('body = %d' % n)))
    if state == 'warn':
        return ('warn', n, 'WORDS WARN: %s' % (msg or ('body = %d' % n)))
    return ('ok', n, 'WORDS OK: body = %d كلمة' % n)


KH_CATEGORIES = {2, 3, 4, 5, 6, 10}   # real terms: trending, sports, tech-games, misc, videos, fact-check

# 14 Dec 2026 (Main): a desk must be able to prove which build it runs.
if '--version' in sys.argv:
    # 14 Dec 2026 (Main): one line - version, date, md5 - so a desk can match the build it holds.
    try:
        _md5 = hashlib.md5(open(os.path.abspath(__file__), "rb").read()).hexdigest()
    except Exception:
        _md5 = "unavailable"
    print("rest_publish %s | md5 %s" % (VERSION, _md5))
    sys.exit(0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--payload", required=True)
    ap.add_argument("--cover", required=True)
    ap.add_argument("--author", type=int)
    ap.add_argument("--slug")
    ap.add_argument("--post-id", type=int, help="publish this existing draft instead of creating a new post")
    ap.add_argument("--dry", action="store_true")
    # Main, 14 Dec 2026: a desk published by accident because publishing was the default.
    # Publishing is now opt-in: without --publish the post is left as a draft.
    ap.add_argument("--publish", action="store_true",
                    help="actually publish; without this the post is left as a draft")
    ap.add_argument("--vault", help="folder with username/password for this desk (or set KH_VAULT)")
    a = ap.parse_args()

    global EXPECTED_REVIEWER, REVIEWER_NAME_RESOLVED, VAULT
    if a.vault:
        VAULT = a.vault.strip()
    if a.author:
        try:
            _u = session().get(BASE + "/users/%d" % int(a.author), params={"_fields": "name"}, timeout=30)
            if _u.ok and (_u.json() or {}).get("name"):
                EXPECTED_REVIEWER = _u.json()["name"]
                REVIEWER_NAME_RESOLVED = True
        except Exception as _e:
            print(json.dumps({"warn": "author-name lookup failed: %s" % str(_e)[:80]}, ensure_ascii=False))

    # ---- author gate (Main, 9 Dec 14:41: merge the EG-JO-MA copy's gate): the shared REST
    # user is 3 almostafa; bylines belong to the 47 desk accounts. Never publish as 3 and
    # never as an id that is not a desk byline account.
    AUTHOR_ROSTER = set([8, 10] + list(range(13, 58)))
    _aid = a.author
    if not _aid:
        try:
            _me = session().get(BASE + "/users/me", params={"context": "edit", "_fields": "id"},
                                timeout=30)
            if _me.ok:
                _aid = int((_me.json() or {}).get("id") or 0) or None
        except Exception as _e:
            print(json.dumps({"warn": "users/me lookup failed: %s" % str(_e)[:80]}, ensure_ascii=False))
    if _aid is not None:
        _aid = int(_aid)
        if _aid == 3:
            print(stop_line(str(_aid), "author-3", "meta"))
            print(json.dumps({"err": "author", "problems": [
                "author=3 (almostafa، الحساب المشترك) ممنوع - استخدم حساب الديسك"]}, ensure_ascii=False))
            return 2
        if _aid not in AUTHOR_ROSTER:
            print(stop_line(str(_aid), "author-roster", "meta"))
            print(json.dumps({"err": "author", "problems": [
                "author=%d مش على روستر الديسكات (8 · 10 · 13-57)" % _aid]}, ensure_ascii=False))
            return 2

    P = json.load(open(a.payload, encoding="utf-8"))
    meta = P.get("meta", {})

    # ---- category gate (Main, 12 Dec 2026 03:45, tightened v2.7.8). The payload's categories go straight to
    # REST, and nothing downstream looks at them: a payload with no categories, an empty list,
    # or the default [1] publishes as «غير مصنّف» and the post looks fine in the response.
    # Four posts reached the site that way from one desk. Refuse BEFORE any POST or media upload.
    _raw = P.get("categories")
    _cats = []
    if isinstance(_raw, (list, tuple)):
        for _c in _raw:
            try:
                _cats.append(int(_c))
            except (TypeError, ValueError):
                pass
    elif isinstance(_raw, (int, float)) or (isinstance(_raw, str) and _raw.strip().isdigit()):
        _cats = [int(_raw)]
    # v2.7.8 (12 Dec 2026, Main 05:19): excluding only id 1 was not enough. [0], [-5] and an id
    # that does not exist passed this gate, WordPress then dropped the invalid term, and the post
    # published as «غير مصنّف» - the exact defect this gate exists to stop. A category now has to
    # be one of the site's real terms. If a NEW category is ever added to the site, add its id here
    # or every post that uses it is refused before the POST.
    _real = [_c for _c in _cats if _c in KH_CATEGORIES]
    if not _real:
        print(stop_line((P.get("slug") or P.get("title") or "")[:60], "category", "meta"))
        print(json.dumps({"err": "category", "problems": [
            "التصنيف ناقص: payload.categories فاضي أو [1] - النشر ممنوع من غير تصنيف حقيقي"]},
            ensure_ascii=False))
        return 2
    kw = meta.get("_kh_kw", "")
    _errs, _warns = validate(P, meta, a.cover)
    if _warns:
        print(json.dumps({"warns": _warns}, ensure_ascii=False))
    if _errs:
        print(stop_line((P.get("slug") or P.get("title") or "")[:60], "payload", "meta"))
        print(json.dumps({"err": "payload", "problems": _errs}, ensure_ascii=False))
        return 2
    s = session()

    # ---- gate 1: same-topic guard (Main, 8 Dec: it must actually block, not just print)
    _hits = dedupe_hits(s, kw, meta.get("_kh_lang"), slug=P.get("slug"),
                         exclude_id=getattr(a, "post_id", None))
    _today = datetime.date.today().isoformat()
    _same_day = [h for h in _hits if h.get("date") == _today]
    _older = [h for h in _hits if h.get("date") != _today]
    if _same_day:      # Mohamed: no repeat of the same topic in the same day
        print(stop_line(_same_day[0].get("link") or _same_day[0]["id"], "duplicate-topic", "sources"))
        print(json.dumps({"err": "duplicate_topic_today", "hits": _same_day[:3]}, ensure_ascii=False))
        return 2
    if _older:         # a different day: the desk decides update vs new angle
        _warns = _warns + ["نفس الموضوع موجود قبل كده: %s (id %s) %s" % (h["title"], h["id"], h["link"]) for h in _older[:2]]
        print(json.dumps({"warns": _warns[-2:]}, ensure_ascii=False))

    # ---- gate 14: cover template rotation (warning only)
    _tpl = (P.get("_kh_cover_tpl") or "").strip().upper()
    _rot = cover_rotation(_tpl)
    if _rot:
        _warns = _warns + _rot
        print(json.dumps({"warns": _rot}, ensure_ascii=False))

    # ---- gap check: newest Arabic post
    r = s.get(BASE + "/posts", params={"per_page": 8, "orderby": "date", "order": "desc",
                                       "context": "edit", "_cb": int(time.time())}, timeout=40)
    if r.status_code != 200:
        print(json.dumps({"err": "read", "s": r.status_code}, ensure_ascii=False))
        return 3
    posts = r.json()
    ar = [p for p in posts if ((p.get("meta") or {}).get("_kh_lang") or "ar") == "ar"]
    last = ar[0] if ar else None
    mins = 999.0
    if last:
        dt = datetime.datetime.strptime(last["date"], "%Y-%m-%dT%H:%M:%S")
        mins = (datetime.datetime.now() - dt).total_seconds() / 60.0
    plan = {"warns": _warns, "lastArId": last["id"] if last else None,
            "lastArDate": last["date"] if last else None,
            "minsSince": round(mins, 1)}

    # ---- gate 0: body word count — the guard's own verdict, not a number typed here (v2.7.2)
    _wc_html = (P.get("content") or "").replace("{{STAMP}}", stamp())
    _wv, _body_n, _wmsg = word_gate(_wc_html)
    plan["bodyWords"] = _body_n
    plan["wordVerdict"] = _wv
    print(_wmsg)
    if _wv == 'reject':
        print(stop_line(P.get("slug") or "", "word-count", "body"))
        print(json.dumps({"err": "word_count", "body": _body_n,
                          "rule": "verdict من kh_pub_guard.word_warn (الأرضية عند الجارد)"},
                         ensure_ascii=False))
        return 2
    if _wv in ('warn', 'unverified'):
        _warns = _warns + [_wmsg]
        plan["warns"] = _warns
    # the ceiling is unchanged from 2.7.1 (770): no decision moved it
    if _body_n is not None and _body_n > 770:
        print(stop_line(P.get("slug") or "", "word-count", "body"))
        print(json.dumps({"err": "word_count", "body": _body_n, "rule": "body <= 770"},
                         ensure_ascii=False))
        return 2

    # ---- publish-time clock rule (Main, 8 Dec 09:05): no forbidden windows at all.
    # Only two timing rules remain: the 11-minute same-language gap (kh_spacing_check,
    # which also refuses rounded minutes :00 :15 :30 :45) and the trend-first rule.
    _now = datetime.datetime.now()
    plan["now"] = _now.strftime("%H:%M")

    # ---- slug check
    r = s.get(BASE + "/posts", params={"slug": P["slug"], "status": "any",
                                       "_fields": "id,status,title,link"}, timeout=40)
    holders = r.json() if r.status_code == 200 else []
    if holders:
        plan["slugTaken"] = [{"id": h["id"], "status": h["status"]} for h in holders]

    # ---- unified spacing gate (kh_spacing_check.py): same language, all desks
    # exit 0 = ok, 1 = wait, 2 = API down, 3 = data missing.
    # It runs immediately before the POST, never earlier (internal operating rule).
    import subprocess
    _lang = (meta.get("_kh_lang") or "ar").strip().lower() or "ar"

    def _gate():
        try:
            # v3 needs credentials: without them scheduled posts are invisible (exit 2)
            _u, _pw = creds()
            _pwf = os.path.join(VAULT, "password")
            _env = dict(os.environ)
            _env["KH_WP_USER"] = _u
            _env["KH_WP_PASS_FILE"] = _pwf
            # 2026-12-13 15:10: kh_spacing_check v5.13 refuses to run without --post-id.
            # Here the post does not exist yet (it is created by the POST below), so 0 is the
            # honest value: nothing to exclude, and a draft is not in the spacing queue.
            _pr = subprocess.run([sys.executable, "/downloads/kh_spacing_check.py", _lang,
                                  "--post-id", "0",
                                  "--user", _u, "--password-file", _pwf],
                                 capture_output=True, text=True, timeout=90, env=_env)
            return {"exit": _pr.returncode,
                    "out": ((_pr.stdout or "") + ("" if _pr.returncode == 0 else ((" | " + _pr.stderr) if _pr.stderr else ""))).strip()}
        except Exception as e:
            return {"exit": 2, "out": "runner error: %s" % str(e)[:200]}
    # ---- credit guard (kh_credit_guard.py) on the final HTML
    import tempfile
    _final = P["content"].replace("{{STAMP}}", stamp())
    try:
        _cf = tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8")
        _cf.write(_final)
        _cf.close()
        _cg = subprocess.run([sys.executable, "/downloads/kh_credit_guard.py", _cf.name],
                             capture_output=True, text=True, timeout=60)
        cg = {"exit": _cg.returncode,
              "out": ((_cg.stdout or "") + ((" | " + _cg.stderr) if _cg.stderr else "")).strip()}
    except Exception as e:
        cg = {"exit": 2, "out": "runner error: %s" % str(e)[:200]}
    plan["creditGuard"] = cg
    _ce = credit_rules(_final)
    plan["creditRules"] = _ce
    if _ce:
        print(stop_line(P.get("slug") or "", "credit-rules", "credit"))
        print(json.dumps({"err": "credit_rules", "problems": _ce}, ensure_ascii=False))
        return 2

    # ---- gate 15: reviewer line (date + not in the future) and no leftover {{ }}
    plan["reviewer"] = reviewer_problems(_final, publish_at=P.get("date"))
    if plan["reviewer"]:
        print(stop_line(P.get("slug") or "", "reviewer-line", "editor-block"))
        print(json.dumps({"err": "reviewer_line", "problems": plan["reviewer"]}, ensure_ascii=False))
        return 2

    # ---- gate 16: body word count, enforced in this path (Main, 14 Dec 06:54)
    _wc = word_count_gate(_final)
    plan["wordCount"] = _wc
    if _wc["problems"]:
        print(stop_line(P.get("slug") or "", "word-count", "editor-block"))
        print(json.dumps({"err": "word_count", "body": _wc["body"], "problems": _wc["problems"]},
                         ensure_ascii=False))
        return 2

    # ---- gate 6: no alert sentence repeated in the body (kh_pub_guard)
    try:
        import kh_pub_guard
        # v1.4 (Main, 8 Dec 4:27 PM): the guard also enforces a 1200x630 cover, so the
        # publish path passes the cover file itself and never runs cover-blind.
        pg = kh_pub_guard.check(_final, covers=[a.cover])
    except Exception as e:
        pg = {"ok": False, "duplicates": ["runner error: %s" % str(e)[:120]]}
    plan["pubGuard"] = {"ok": pg.get("ok"), "duplicates": pg.get("duplicates", [])[:2]}
    if not pg.get("ok"):
        print(stop_line(P.get("slug") or "", "alert-duplicate", "editor-block"))
        print(json.dumps({"err": "pub_guard"}, ensure_ascii=False))
        return 2

    # ---- gate 6b: excerpt / lead (بند 115، 9 Dec 2026). The theme prints the excerpt as
    # the lead above the body, so a new post must carry a hand-written excerpt of 20-25
    # words whose opening is not the body's first sentence. Missing or copied = STOP:
    # the publish path never sends a post without one (it used to drop it and go on).
    try:
        import kh_pub_guard as _pgmod
        _lead = _pgmod.lead_verdict(_final, (P.get("excerpt") or ""), require=True)
    except Exception as e:
        _lead = {"state": "fail", "reason": "runner error: %s" % str(e)[:120]}
    plan["lead"] = {"state": _lead.get("state"), "reason": _lead.get("reason")}
    if _lead.get("state") == "fail":
        print(stop_line(P.get("slug") or "", "excerpt", "editor-block"))
        print(json.dumps({"err": "excerpt", "problems": [_lead.get("reason")]}, ensure_ascii=False))
        return 2
    if _lead.get("state") == "warn":
        _warns = _warns + ["الليد: %s" % _lead.get("reason")]
        plan["warns"] = _warns

    # ---- gate 7: every link in the body and in _td_src resolves to the right page (kh_link_check)
    _urls = re.findall(r'href="(https?://[^"]+)"', _final)
    _urls += [x.split(" | ", 1)[1].strip() for x in (meta.get("_td_src") or "").split("\n")
              if " | " in x and x.split(" | ", 1)[1].strip().startswith("http")]
    _urls = list(dict.fromkeys(_urls))
    if _urls:
        _kws = ",".join([w for w in re.split(r"[\s,،]+", kw) if w]) or "خفقة"
        try:
            _lr = subprocess.run([sys.executable, "/downloads/kh_link_check.py"] + _urls + ["--kw", _kws],
                                 capture_output=True, text=True, timeout=180)
            _lout = (_lr.stdout or "") + (_lr.stderr or "")
            _mf = re.search(r"FAIL:\s*(\d+)", _lout)
            _nfail = int(_mf.group(1)) if _mf else None
        except Exception as e:
            _lout, _nfail = "runner error: %s" % str(e)[:150], None
        plan["linkCheck"] = {"fails": _nfail, "tail": _lout.strip().splitlines()[-1:] if _lout else []}
        if _nfail is None or _nfail > 0:
            print(stop_line(P.get("slug") or "", "link-check", "sources"))
            print(json.dumps({"err": "link_check", "detail": plan["linkCheck"]}, ensure_ascii=False))
            return 2

    if a.dry:
        plan["siteSpacing"] = _gate()
        print(json.dumps(plan, ensure_ascii=False))
        return 0
    pid_guess = P.get("slug") or P.get("title") or ""
    if cg.get("exit") != 0:
        plan["err"] = "credit_guard"
        print(stop_line(pid_guess, "credit-guard", "credit"))
        print(json.dumps(plan, ensure_ascii=False))
        return 2
    if holders and not a.slug:
        plan["err"] = "slug_taken"
        print(stop_line(P.get("slug") or "", "slug-taken", "meta"))
        print(json.dumps(plan, ensure_ascii=False))
        return 2

    # ---- upload cover
    alt = meta.get("_kh_alt_ar", "")
    fname = "kh-%s-1200x630.webp" % P["slug"][:40]
    with open(a.cover, "rb") as f:
        r = s.post(BASE + "/media", files={"file": (fname, f.read(), "image/webp")}, timeout=120)
    if r.status_code not in (200, 201):
        print(json.dumps({"err": "upload", "s": r.status_code, "msg": r.text[:300]}, ensure_ascii=False))
        return 3
    media = r.json()
    if alt:
        s.post(BASE + "/media/%d" % media["id"], json={"alt_text": alt}, timeout=60)

    # ---- spacing gate: last thing before the POST
    sp = _gate()
    plan["siteSpacing"] = sp
    if sp.get("exit") != 0:
        plan["err"] = {1: "spacing", 2: "spacing_api", 3: "spacing_nodata"}.get(sp.get("exit"), "spacing_error")
        print(stop_line(P.get("slug") or "", plan["err"], "spacing"))
        print(json.dumps(plan, ensure_ascii=False))
        return 2

    # ---- gate 16: one light check that the site answers, then the agreed random delay
    _site = public_get("https://khafqa.com/")
    plan["siteHttp"] = _site
    if _site != 200:
        print(stop_line(P.get("slug") or "", "site-down", "other"))
        print(json.dumps({"err": "site_down", "http": _site}, ensure_ascii=False))
        return 2
    import random
    _delay = random.randint(0, 5)
    plan["delaySeconds"] = _delay
    time.sleep(_delay)
    # rounded minutes (:00 :15 :30 :45) are refused; if the delay landed on one, step off it
    for _ in range(12):
        _t = datetime.datetime.now()
        if _t.minute % 15 == 0 and _t.second <= 20:
            time.sleep(3)
        else:
            break
    plan["postedAt"] = datetime.datetime.now().strftime("%H:%M:%S")

    # ---- publish
    # the reviewer stamp must be the POST time (Main, 8 Dec 11:55): re-stamp after the
    # random delay so the gates' earlier copy cannot leave the byline a minute behind
    if "{{STAMP}}" in P["content"]:
        _final = P["content"].replace("{{STAMP}}", stamp())
    body = dict(P)
    if a.slug:
        body["slug"] = a.slug
    body["status"] = "publish"
    body["featured_media"] = media["id"]
    if a.author:
        body["author"] = a.author
    body["content"] = _final
    # ---- excerpt (Main, 8 Dec 5:56 PM): never send a copy of the lead.
    # A dropped excerpt must be replaced by a hand-written one right after the publish
    # (rest_excerpt.py), otherwise the theme generates its own from the lead (Main, 6:01 PM).
    _excerpt_dropped = None
    if "excerpt" in body:
        _xp = excerpt_problem(body.get("excerpt"), _final)
        if _xp:
            body.pop("excerpt", None)
            _excerpt_dropped = _xp
            print("WARN: excerpt dropped - %s | EXCERPT_PENDING: PATCH a hand-written one with rest_excerpt.py" % _xp, file=sys.stderr)
    # --post-id: publish an existing draft in place (the Jordan daily slot flow).
    # A PATCH on that draft is the same publish transition, so the server-side gate
    # and the `future` handling below apply unchanged.
    if getattr(a, "post_id", None):
        # publishing a draft in place: the draft keeps its creation time unless we set it,
        # so stamp the real publication moment (never done on an already-published post)
        body["date"] = datetime.datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
    _target = BASE + ("/posts/%d" % a.post_id if getattr(a, "post_id", None) else "/posts")
    # v2.7.9 (Main, 13 Dec 15:12): hard stop before ANY publish POST (create and --post-id both
    # land here, and the post-fix re-POST below carries this same already-checked body).
    try:
        _me = s.get(BASE + "/users/me", params={"_fields": "id,name"}, timeout=30).json() or {}
        _aname = (_me.get("name") or "").strip()
    except Exception:
        _aname = ""
    _slot = None
    try:
        _d = datetime.datetime.strptime(str(body.get("date"))[:19], "%Y-%m-%dT%H:%M:%S")
        if _d > datetime.datetime.now() + datetime.timedelta(minutes=2):
            _slot = _d.strftime("%Y-%m-%d %H:%M")
    except Exception:
        _slot = None
    if _review_gate_hardstop(body.get("content"), _aname, scheduled_slot=_slot) != 0:
        return 4
    r = s.post(_target, json=body, timeout=120)
    if r.status_code not in (200, 201):
        print(json.dumps({"err": "publish", "s": r.status_code, "msg": r.text[:400]}, ensure_ascii=False))
        return 3
    post = r.json()

    # ---- gate 11 (8 Dec 2026): the POST answer is not proof of publication.
    # The theme can return draft quietly (empty _td_src, missing country/_kh_lang).
    # Verify with an ANONYMOUS read of the post and of its permalink.
    pid = post["id"]
    # ---- attachment binding (Main/QA, 9 Dec 7:41): the cover is uploaded BEFORE the post
    # exists, so media.post stays 0 and the attachment is orphaned. Bind it here, and prove
    # it with a read instead of trusting the write.
    try:
        s.post(BASE + "/media/%d" % int(media["id"]), json={"post": int(pid)}, timeout=60)
        _mv = s.get(BASE + "/media/%d" % int(media["id"]),
                    params={"context": "edit", "_fields": "id,post"}, timeout=60)
        _mjp = (_mv.json() or {}).get("post") if _mv.ok else None
        plan["mediaPost"] = {"id": int(media["id"]), "post": _mjp, "ok": int(_mjp or 0) == int(pid)}
        if int(_mjp or 0) != int(pid):
            print("WARN: media %s not bound to post %s (media.post=%s)" % (media["id"], pid, _mjp),
                  file=sys.stderr)
    except Exception as _e:
        plan["mediaPost"] = {"id": int(media["id"]), "error": str(_e)[:80]}
    attempts = []
    # ---- server-side spacing gate (Main, 8 Dec 11:05): `future` is not a failure.
    if post_status_action(post.get("status")) == "scheduled":
        return report_scheduled(s, pid, post, alt, _tpl)
    st, code, plink = public_read(pid)
    attempts.append({"read": "public", "status": st, "http": code})
    if st != "publish" and not a.publish:
        # Main, 14 Dec 2026: publishing is opt-in. Without --publish the post stays a draft.
        _st = auth_status(s, pid)
        if post_status_action(_st) == "scheduled":
            return report_scheduled(s, pid, post, alt, _tpl)
        print(json.dumps({"ok": True, "id": pid, "status": _st, "draft": True,
                          "link": post.get("link")}, ensure_ascii=False))
        return 0
    if st != "publish":
        # before any fix, ask the site: a `future` answer is the gate, not a draft
        if post_status_action(auth_status(s, pid)) == "scheduled":
            return report_scheduled(s, pid, post, alt, _tpl)
        # v2.7.1 patch 2 (Main, 11 Dec): the publish fix must carry the body and the title,
        # not {"status":"publish"} alone - a status-only POST lets the theme hook reset
        # _kh_title and leaves the stored body to chance.
        fix = {"status": "publish",
               "title": body.get("title"),
               "content": body.get("content")}
        fixm = {k: meta[k] for k in ("_td_src", "_kh_kw", "_kh_desc", "_kh_title",
                                     "_kh_scope", "_kh_lang", "_kh_alt_ar")
                if k in meta and meta[k] not in ("", None)}
        if fixm:
            fix["meta"] = fixm
        s.post(BASE + "/posts/%d" % pid, json=fix, timeout=90)
        st, code, plink = public_read(pid)
        attempts.append({"read": "public-after-fix", "status": st, "http": code})
    if st != "publish":
        print(stop_line(pid, "not-published", "meta"))
        print(json.dumps({"err": "not_published", "id": pid, "attempts": attempts}, ensure_ascii=False))
        return 2
    link_http = public_get(plink or post.get("link") or "")
    if link_http != 200:
        print(stop_line(pid, "permalink", "other"))
        print(json.dumps({"err": "permalink", "id": pid, "link": plink, "http": link_http,
                          "attempts": attempts}, ensure_ascii=False))
        return 2

    # ---- gate 11b (8 Dec, Main): the permalink must sit on the right path.
    # Egypt articles live on the root; any other scope needs its own country/language prefix.
    _pl = plink or post.get("link") or ""
    _scope = (meta.get("_kh_scope") or "").strip().lower()
    # Main, 9 Dec 14:39: with _kh_scope empty the country comes from the `country`
    # taxonomy; derive the expected prefix from it so the Gulf desks get the same
    # check (a taxonomy-derived miss is a warn, an explicit wrong scope still stops).
    _CTRY_CODE = {11: "sa", 12: "ae", 13: "kw", 14: "om", 17: "jo", 18: "ma", 39: "eg"}
    _code, _from_tax = _scope, False
    if not _code:
        for _c in (P.get("country") or []):
            try:
                _c = int(_c)
            except Exception:
                continue
            if _c in _CTRY_CODE:
                _code, _from_tax = _CTRY_CODE[_c], True
                break
    _has_prefix = bool(re.search(r"khafqa\.com/(sa|ae|kw|om|jo|ma|eg|en|fr|us)/", _pl))
    if _code and _code != "eg" and not _has_prefix:
        if _from_tax:
            print(json.dumps({"warns": ["بادئة البلد مش في اللينك: %s (country=%s)" % (_pl, _code)]}, ensure_ascii=False))
        else:
            print(stop_line(pid, "permalink-prefix", "other"))
            print(json.dumps({"err": "permalink_prefix", "id": pid, "link": _pl, "scope": _code}, ensure_ascii=False))
            return 2
    if _code == "eg" and _has_prefix:
        print(json.dumps({"warns": ["مقال مصري طلع ببادئة بلد: %s" % _pl]}, ensure_ascii=False))

    v = s.get(BASE + "/posts/%d" % post["id"],
              params={"context": "edit", "_cb": int(time.time())}, timeout=60).json()
    vm = v.get("meta") or {}
    raw = (v.get("content") or {}).get("raw", "")
    # ---- author check (Main, 8 Dec 12:00): a create POST can silently ignore `author`
    _author_sent = a.author if a.author else P.get("author")
    _author_got = v.get("author")
    _author_fix = None
    try:
        _mismatch = bool(_author_sent) and bool(_author_got) and int(_author_got) != int(_author_sent)
    except Exception:
        _mismatch = False
    if _mismatch:
        _mod_before_author = v.get("modified")
        # Main, 9 Dec 14:51: the meta set must ride along, or the theme's kh-rest-title
        # hook resets _kh_title to the post title on this very PATCH.
        _keep = {k: vm[k] for k in ("_td_src", "_kh_kw", "_kh_desc", "_kh_title",
                                    "_kh_scope", "_kh_lang", "_kh_alt_ar")
                 if k in vm and vm[k] not in ("", None)}
        r = s.post(BASE + "/posts/%d" % post["id"],
                   json={"author": int(_author_sent), "meta": _keep}, timeout=60)
        _author_fix = {"sent": int(_author_sent), "got_before": _author_got,
                       "http": r.status_code, "modified_before": _mod_before_author}
        try:
            v = s.get(BASE + "/posts/%d" % post["id"],
                      params={"context": "edit", "_cb": int(time.time())}, timeout=60).json()
            vm = v.get("meta") or {}
            raw = (v.get("content") or {}).get("raw", "")
            _author_fix["after"] = v.get("author")
            _want = _keep.get("_kh_title") or ""
            _got = vm.get("_kh_title") or ""
            _author_fix["kh_title_after"] = _got[:60]
            if _want and _got != _want:
                _fx = dict(_keep)
                _fx["_yoast_wpseo_title"] = _want
                s.post(BASE + "/posts/%d" % post["id"], json={"meta": _fx}, timeout=60)
                v = s.get(BASE + "/posts/%d" % post["id"],
                          params={"context": "edit", "_cb": int(time.time())}, timeout=60).json()
                vm = v.get("meta") or {}
                _author_fix["title_restored"] = True
                _author_fix["kh_title_final"] = (vm.get("_kh_title") or "")[:60]
        except Exception as e:
            _author_fix["after"] = None
            _author_fix["error"] = str(e)[:120]

    # NOTE (standards 20.3, 8 Dec 12:00): no follow-up patch to touch up the stamp.
    # The stamp is written in the publish POST itself; a 1-minute lag is tolerated, and an
    # extra patch would only move `modified` and recreate the warning it tries to fix.
    out = {"id": v["id"], "link": v.get("link"), "status": v.get("status"),
           "slug": v.get("slug"), "author": v.get("author"), "date": v.get("date"),
           "focuskw": vm.get("_yoast_wpseo_focuskw", ""),
           "yoastTitle": vm.get("_yoast_wpseo_title", ""),
           "srcLines": len([x for x in (vm.get("_td_src") or "").split("\n") if x.strip()]),
           "scope": vm.get("_kh_scope", ""), "country": v.get("country"),
           "alt": (v.get("featured_media") and alt) or "",
           "excerptPending": _excerpt_dropped,
           "excerptLive": ((v.get("excerpt") or {}).get("raw") or "")[:160],
           "placeholderLeft": "{{STAMP}}" in raw,
           "reviewer": bool(re.search(_REV_LINE_NEW, raw)),
           "hasTable": "<table" in raw,
           "hasEditor": "ما أضافه المحرر" in raw,
           "h1": (v.get("title") or {}).get("raw", ""),
           "linkPrefixed": _has_prefix,
           "reviewStamp": review_vs_modified(raw, v.get("modified"), v.get("date")),
           "reviewStampPostDelta": _stamp_post_delta(raw, plan.get("postedAt")),
           "authorSent": _author_sent, "authorFix": _author_fix,
           "verified": {"status": st, "link_http": link_http, "attempts": attempts}}
    log_cover(_tpl, pid)
    print(json.dumps(out, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())

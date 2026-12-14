#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kh_link_check.py - does every link in an article actually go where it claims?

  python3 kh_link_check.py --post 9460
  python3 kh_link_check.py --post 9460 --kw "المصري اليوم,اليوم السابع"
  python3 kh_link_check.py https://example.com/a https://example.com/b --kw "كلمات,مفتاحية"

WHY
  On 2026-12-08 the EG-JO-MA desk published 9460 with two invented sources: a
  guessed numeric id on youm7/masrawy that resolved to an unrelated sports
  article, and a shortened slug that returned 404. Nobody opened a link before
  POST. A 200 alone does not save you: the wrong article was a 200.

WHAT IT CHECKS
  For every <a href> in the post body and every link in the post's _td_src
  meta (the sources card), it fetches the page and reports:
    status      HTTP code after redirects
    final_url   where it actually landed (a different URL is printed)
    title       <title> / og:title of the page
    overlap     how many of the article's keywords appear in that title

VERDICTS
  PASS   2xx and the title shares at least one keyword with the article
  FAIL   only the clear cases: 404/410, a redirect that lands on the site home,
         a home/index page that is not the source, or an empty shell / error page
  WARN   a bot wall (401/403/429/503, or a block-page title like "Message
         d'erreur"), a 5xx, an unreadable page, or a title that shares no
         keyword with the article. A source headline often paraphrases the
         story: a title mismatch is WARN and never stops a publish (main, 9 Dec
         09:38 - the FAIL made desks swap a good source for a weaker one).
         Government sites answer 403 to scripts and 200 to a browser; a WARN here
         means "open it and read the title", never "broken link".
  SKIP   licence and Commons file pages (creativecommons.org, commons.wikimedia.org,
         wikimedia.org, wikipedia.org, wikidata.org): credit links, not sources.
         They are still fetched: a licence/file link that 404s is a FAIL, because
         the credit then points at nothing.

REDIRECTS
  The final URL after redirects is always printed. A redirect to the site home
  is a FAIL; a redirect to another page on the same story is judged on that
  page's title and passes when the keywords are there.

SELF TEST
  python3 kh_link_check.py --self-test   14 fixed cases that must never regress,
  including the revenuquebec 403 block page (must be WARN, never FAIL), a real
  Arabic headline containing the word خطأ (PASS, not a block page), an English
  headline on an Arabic article (WARN, never FAIL) and a section index page
  like quebec.ca/nouvelles (FAIL).

KEYWORDS
  Taken from meta._kh_kw (the focus keyword) plus the article title, minus
  stopwords. Pass --kw to add more (comma separated).

EXIT CODE
  0 all links pass (WARN allowed) | 1 at least one FAIL | 2 bad input

LIMITS
  A site that blocks scripts looks like WARN, never FAIL (legifrance,
  revenuquebec, some newswires answer 403 to plain requests and 200 to a real
  browser). The script retries with full browser headers; if the title still
  cannot be read it says WARN and you open it with web_fetch or a browser. It
  never calls a link broken because of a code alone. And it cannot tell you
  whether the article is the right *source* for the claim, only that the page
  is the one you meant to cite.

  v1.4.17 (2026-12-09, main): a title that shares no keyword with the article is
WARN, not FAIL. A 200 page on the same story whose source headline paraphrases
the article was failing the link check and stopping a publish, so desks replaced
a good source with a weaker one. FAIL stays for the real breakage: 404/410, a
redirect to the site home, a home/index page, and an empty shell or error page.

v1.4.8 (2026-12-08): a multilingual site is no longer a FAIL. German and
  Italian titles are recognised, and when the page declares its language
  versions (<link rel=alternate hreflang>) the tool fetches the version the
  article is written in and judges that one (parlament.ch served the German
  page for a French article, 10741). If the declared language is missing it is
  WARN, never FAIL: the page is right, the server just answered in another
  language.

  v1.4.6 (2026-12-08): a domain this sandbox cannot reach (servicesaustralia
  .gov.au answered nothing at all) used to sit there printing nothing. Every
  link now has a hard deadline: one attempt gets PROFILE_TIMEOUT seconds, the
  whole link gets FETCH_DEADLINE, and a network failure stops after the first
  profile and comes back as WARN with the reason on the line. A sandbox
  network problem is never a broken link.
"""

import html
import json
import re
import socket
import sys
import threading
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

VERSION = "v1.4.17"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36")
SITE = "https://khafqa.com/wp-json/wp/v2/posts/"

STOP = set("""في من على إلى عن أن إن هذا هذه ذلك تلك مع بعد قبل بين الذي التي الذين ما لا لم لن قد كان كانت يكون
هو هي هم نحن أنا أنت كل بعض غير حتى ثم أو و لكن كما منذ خلال عند ضد نحو حول دون سوى أي أيار
the a an and or of to in on for with from by at as is are was were be been it its this that these
those after before between over under new says said will would can could not no than then them
le la les de des du et ou en dans pour par sur au aux avec sans ce cette ces qui que dont
""".split())

# titles that mean "you landed on a home page", not on the article
GENERIC = {"accueil", "home", "homepage", "الصفحة الرئيسية", "الرئيسية", "الصفحه الرئيسيه",
           "startseite", "accueil | revenu quebec", "welcome",
           # section indexes / news feeds: a listing is not a source
           "nouvelles", "news", "actualites", "actualite", "اخبار", "الاخبار", "newsroom",
           "salle de presse", "press room", "communiques", "بيانات صحفية"}

# a news listing is never a source, not even on an official domain
NEWS_INDEX = {"nouvelles", "news", "actualites", "actualite", "اخبار", "الاخبار", "newsroom",
              "news releases", "press releases", "communiques", "communiques de presse",
              "media center", "mediacenter", "news and events", "اخبار مصر"}

# licence / file-page links live in the credit line, they are not sources
SKIP_DOMAINS = ("creativecommons.org", "commons.wikimedia.org", "wikimedia.org",
                "wikipedia.org", "wikidata.org")

# official / government domains: a bot wall here is normal, never a broken link
OFFICIAL_HINTS = (".gov", ".gouv", ".gc.ca", ".gob.", ".gov.", ".int", "europa.eu", "legifrance",
                  "revenuquebec.ca", "canada.ca", "admin.ch", "urssaf", "impots.gouv.fr",
                  "service-public.fr", "gov.uk", ".mil", "un.org", "worldbank.org",
                  "imf.org", "oecd.org", "fao.org", "unesco.org", "unicef.org", "wfp.org",
                  "ilo.org", "unep.org", "undp.org", "unctad.org", "ohchr.org", "oif.org",
                  "afdb.org", "ipcc.ch",
                  "quebec.ca", "gouv.qc.ca", "gov.ab.ca", "gov.bc.ca", "gov.on.ca",
                  "vlaanderen.be", "belgium.be")

BLOCK_TITLE = re.compile(
    r"(message d erreur|erreur 40[0-9]|acces refuse|access denied|forbidden|attention required|"
    r"just a moment|captcha|are you a robot|blocked|temporarily unavailable|"
    r"service indisponible|تم حجب|ممنوع الوصول|غير متاح مؤقتا)", re.I)


def is_official(dom):
    """Label-aware: '.gov' matches x.gov.uk, 'canada.ca' must NOT match
    radio-canada.ca, 'legifrance' matches the legifrance label."""
    d = dom.lower()
    labels = d.split(".")
    for h in OFFICIAL_HINTS:
        h = h.lower().strip(".")
        # suffix hints (canada.ca, gc.ca, gov.uk) must sit on a real label boundary,
        # so 'radio-canada.ca' and 'somethinggov.uk' do not pass
        if d == h or d.endswith("." + h):
            return True
        # bare-label hints (urssaf, legifrance, gob, gov) match one label only
        if "." not in h and h in labels:
            return True
    return False


def is_block_title(t):
    """A block page has a SHORT generic title. A long real headline that happens
    to contain the word 'error' (e.g. «خطأ واحد يلغي طلبك») is not a block page."""
    if not t or len(t.split()) > 6:
        return False
    return bool(BLOCK_TITLE.search(norm(t)))

AR_MAP = {"أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ؤ": "و", "ة": "ه", "ﻻ": "لا"}


def norm(s):
    s = unicodedata.normalize("NFKC", s or "")
    s = re.sub(r"[\u064B-\u0652\u0670\u0640]", "", s)  # harakat + tatweel
    s = "".join(AR_MAP.get(ch, ch) for ch in s)
    s = unicodedata.normalize("NFKD", s)
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    return s.lower()


def toks(text):
    out = []
    for t in re.findall(r"[0-9a-zA-Z\u0600-\u06FF]+", norm(text)):
        if len(t) >= 3 and t not in STOP and not t.isdigit():
            out.append(t)
    return out


def keywords(post=None, extra=None):
    kws = []
    if post:
        meta = post.get("meta") or {}
        kws.append(meta.get("_kh_kw") or "")
        kws.append(((post.get("title") or {}).get("rendered") or ""))
    if extra:
        kws.append(extra)
    seen, out = set(), []
    for k in kws:
        for t in toks(k):
            if t not in seen:
                seen.add(t)
                out.append(t)
    return out


PROFILES = [
    {"User-Agent": UA, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
     "Accept-Language": "ar,en;q=0.8,fr;q=0.7"},
    # full browser headers: some government/news sites 403 the thin request
    {"User-Agent": UA,
     "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
     "Accept-Language": "ar,en-US;q=0.9,en;q=0.8,fr;q=0.7",
     "Accept-Encoding": "identity", "Connection": "keep-alive",
     "Upgrade-Insecure-Requests": "1", "Sec-Fetch-Dest": "document",
     "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Site": "none", "Sec-Fetch-User": "?1",
     "Cache-Control": "no-cache", "DNT": "1"},
]


def _title_of(text):
    for pat in (r'<meta[^>]+property=["\']og:title["\'][^>]+content=["\']([^"\']+)',
                r'<meta[^>]+name=["\']twitter:title["\'][^>]+content=["\']([^"\']+)',
                r"<title[^>]*>(.*?)</title>",
                r"<h1[^>]*>(.*?)</h1>"):
        m = re.search(pat, text, re.I | re.S)
        if m:
            t = re.sub(r"<[^>]+>", " ", m.group(1))
            t = re.sub(r"\s+", " ", t).strip()
            if t:
                return t
    return ""


def keywords_broad(post=None, extra=None):
    """Wider pool (excerpt + first lines of the body). Used only to soften a
    mismatch into WARN: a source headline often paraphrases the story, and a
    false FAIL costs more than a missed one."""
    kws = list(keywords(post, extra))
    if post:
        kws.append(((post.get("excerpt") or {}).get("rendered") or ""))
        body = (post.get("content") or {}).get("rendered") or ""
        kws.append(re.sub(r"<[^>]+>", " ", body)[:900])
    seen, out = set(), []
    for k in kws:
        for t in toks(k):
            if t not in seen:
                seen.add(t); out.append(t)
    return out


def post_text(post):
    """Everything the article itself says, as raw text, for entity comparison."""
    if not post:
        return ""
    parts = [((post.get("title") or {}).get("rendered") or ""),
             ((post.get("excerpt") or {}).get("rendered") or "")]
    body = (post.get("content") or {}).get("rendered") or ""
    parts.append(re.sub(r"<[^>]+>", " ", body))
    return "\n".join(parts)


NUMWORDS = {
    "un": "1", "deux": "2", "trois": "3", "quatre": "4", "cinq": "5", "six": "6",
    "sept": "7", "huit": "8", "neuf": "9", "dix": "10", "onze": "11", "douze": "12",
    "treize": "13", "quatorze": "14", "quinze": "15", "seize": "16", "vingt": "20",
    "trente": "30", "quarante": "40", "cinquante": "50", "soixante": "60",
    "cent": "100", "mille": "1000",
    "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "seven": "7",
    "eight": "8", "nine": "9", "ten": "10", "eleven": "11", "twelve": "12",
    "twenty": "20", "thirty": "30", "forty": "40", "fifty": "50", "hundred": "100",
    "thousand": "1000",
}


def entities(text):
    """(numbers, names) found in a string: figures written either way, proper
    names and acronyms. Used only to soften a mismatch - a shared figure or a
    shared name means the page is about the same thing, so it is WARN, never
    FAIL. A source headline rewording the story must never cost a FAIL."""
    raw = text or ""
    t = norm(raw)
    nums = set(re.findall(r"\d+", t))
    for w in re.findall(r"[a-z\u00e0-\u00ff']+", t):
        if w in NUMWORDS:
            nums.add(NUMWORDS[w])
    props = set()
    seen_first = False
    for m in re.finditer(r"[A-Za-z\u00c0-\u00de][\w'\u2019-]{2,}", raw):
        if not seen_first:
            seen_first = True
            continue          # the first word is capitalised by position, not by meaning
        w = norm(m.group(0))
        if len(w) >= 3 and w not in STOP:
            props.add(w)
    for a in re.findall(r"\b[A-Z]{3,}\b", raw):
        props.add(norm(a))
    return nums, props


def shared_entities(title, ents):
    """Names or figures the page title and the article have in common."""
    if not ents:
        return []
    tn, tp = entities(title)
    an, ap = ents
    return sorted((tn & an) | (tp & ap))


# --- light language ID for latin-script titles -------------------------------
# A source headline in another language can never match the article's keywords,
# so a mismatch is WARN, never FAIL. Dutch matters: vlaanderen.be publishes in it.
LANG_WORDS = {
    "nl": {"de", "het", "een", "van", "voor", "met", "wordt", "naar", "bij", "niet", "ook",
           "kan", "per", "op", "dat", "die", "zijn", "worden", "heeft", "meer", "tot", "aan",
           "om", "als", "dan", "maar", "uit", "over", "door", "deze", "dit", "hun", "wij"},
    "fr": {"le", "la", "les", "des", "du", "pour", "avec", "sur", "est", "dans", "une", "par",
           "au", "aux", "qui", "que", "pas", "plus", "sont", "sera", "seront", "cette", "ce",
           "son", "sa", "ses", "leur", "leurs", "aurait", "selon", "entre", "dont", "mais"},
    "en": {"the", "of", "and", "to", "in", "for", "with", "on", "is", "are", "will", "be",
           "that", "this", "from", "by", "as", "at", "it", "its", "has", "have", "was", "were",
           "not", "more", "than", "after", "over", "about", "says", "said"},
    # v1.4.8: de/it added. A Swiss or EU site serves the same page in de/fr/it/en
    # from one domain (parlament.ch served the German page for a French article
    # and the tool called it FAIL). Recognising the language turns that into
    # WARN, and the hreflang alternate below turns it into a real check.
    "de": {"der", "die", "das", "und", "in", "den", "von", "zu", "mit", "sich", "des", "auf",
           "für", "ist", "im", "dem", "nicht", "ein", "eine", "als", "auch", "es", "an",
           "werden", "aus", "hat", "dass", "sie", "nach", "wird", "bei", "einer", "um", "am",
           "sind", "noch", "wie", "einem", "über", "einen", "zum", "war", "haben", "nur",
           "oder", "aber", "vor", "zur", "bis", "mehr", "durch", "sein", "wurde", "wir",
           "was", "wenn", "schon", "jede", "alles", "waren", "kann", "soll", "sowie"},
    "it": {"il", "lo", "la", "i", "gli", "le", "di", "del", "della", "dei", "delle", "un",
           "una", "e", "che", "per", "con", "non", "si", "da", "dal", "sono", "come", "più",
           "anche", "nel", "nella", "alla", "allo", "agli", "degli", "tra", "fra", "questo",
           "questa", "quello", "quella", "ha", "hanno", "essere", "stato", "stata", "molto",
           "tutti", "tutte", "dove", "quando", "perché", "ma", "se", "dopo", "prima", "sarà"},
}


def lang_of(text):
    """Best-effort language of a title. 'ar', a latin code, or 'other' when unsure."""
    t = norm(text)
    if script_of(text) == "ar":
        return "ar"
    toks = re.findall(r"[a-zà-ÿ']+", t)
    if not toks:
        return "other"
    score = {k: sum(1 for w in toks if w in words) for k, words in LANG_WORDS.items()}
    best = max(score, key=score.get)
    ranked = sorted(score.values(), reverse=True)
    if score[best] < 2 or (len(ranked) > 1 and score[best] == ranked[1]):
        return "other"
    return best


def script_of(text):
    """'ar' or 'latin' - enough to know whether a token match is even possible."""
    ar = sum(1 for ch in text if "\u0600" <= ch <= "\u06FF")
    letters = sum(1 for ch in text if ch.isalpha())
    if not letters:
        return "none"
    return "ar" if ar / letters >= 0.4 else "latin"


PROFILE_TIMEOUT = 10   # seconds for one attempt
FETCH_DEADLINE = 24    # hard cap for one link, whatever the network does


def _net_reason(e):
    """Say why the sandbox could not reach the host, or "" if this is not that."""
    inner = getattr(e, "reason", None)
    for cand in (e, inner):
        if isinstance(cand, socket.gaierror):
            return "الدومين مش بيتحلّ من الساندبوكس (DNS)"
        if isinstance(cand, (socket.timeout, TimeoutError)):
            return f"مفيش رد في {PROFILE_TIMEOUT} ثانية"
        if isinstance(cand, ConnectionRefusedError):
            return "الاتصال اترفض"
    return ""


def _alternates(page, base):
    """{lang: absolute url} from <link rel="alternate" hreflang=...>.

    A multilingual site declares every language version of the page here. That is
    what lets the tool check the version the article is written in instead of
    failing because the server answered in German."""
    out = {}
    for m in re.finditer(r'<link[^>]+rel=["\']alternate["\'][^>]*>', page, re.I):
        tag = m.group(0)
        lg = re.search(r'hreflang=["\']([a-zA-Z-]+)["\']', tag)
        hr = re.search(r'href=["\']([^"\']+)["\']', tag)
        if not lg or not hr:
            continue
        code = lg.group(1).lower().split("-")[0]
        if code in ("x-default",):
            continue
        try:
            out.setdefault(code, urllib.parse.urljoin(base, html.unescape(hr.group(1))))
        except Exception:
            pass
    return out


def fetch(url, timeout=PROFILE_TIMEOUT):
    """Two header profiles, one hard deadline, always an answer.

    A blocked request is reported as blocked, never as a broken link: the verdict
    must rest on the title, not on the code alone. A network failure belongs to
    this sandbox, so it stops after the first profile instead of burning the
    second one, and the whole call is capped so a dead host cannot hang the run.
    """
    box = {}

    def attempt():
        last = {"status": None, "final_url": url, "title": "", "error": "", "blocked": False}
        for prof in PROFILES:
            req = urllib.request.Request(url, headers=prof)
            try:
                with urllib.request.urlopen(req, timeout=timeout) as r:
                    raw = r.read(400000)
                    ctype = r.headers.get("Content-Type", "")
                    title = ""
                    alts = {}
                    if "html" in ctype or not ctype:
                        page = raw.decode("utf-8", "replace")
                        title = _title_of(page)
                        alts = _alternates(page, r.geturl())
                    textlen = len(re.sub(r'<[^>]+>', ' ', page)) if page else 0
                    box["r"] = {"status": r.status, "final_url": r.geturl(), "title": title,
                                "alts": alts, "error": "", "blocked": False,
                                "textlen": textlen}
                    return
            except urllib.error.HTTPError as e:
                last = {"status": e.code, "final_url": url, "title": "", "error": f"HTTP {e.code}",
                        "blocked": e.code in (401, 403, 429, 503)}
                if not last["blocked"]:
                    box["r"] = last
                    return
            except Exception as e:
                why = _net_reason(e)
                if why:
                    box["r"] = {"status": None, "final_url": url, "title": "", "error": why,
                                "blocked": True, "unreachable": True}
                    return
                last = {"status": None, "final_url": url, "title": "", "error": str(e)[:120],
                        "blocked": True}
        box["r"] = last

    t = threading.Thread(target=attempt, daemon=True)
    t.start()
    t.join(FETCH_DEADLINE)
    if t.is_alive():
        return {"status": None, "final_url": url, "title": "", "blocked": True,
                "unreachable": True,
                "error": f"مفيش رد في {FETCH_DEADLINE} ثانية — الدومين مش بيتفتح من الساندبوكس"}
    return box.get("r") or {"status": None, "final_url": url, "title": "", "blocked": True,
                            "unreachable": True, "error": "مفيش نتيجة من الطلب"}


def _unescape(u):
    for _ in range(4):
        n = html.unescape(u)
        if n == u:
            break
        u = n
    return u


def links_in(html_text):
    raw = re.findall(r'<a\b[^>]*href=["\']([^"\']+)["\']', html_text or "", re.I)
    return [_unescape(u) for u in raw]


def meta_links(post):
    meta = (post or {}).get("meta") or {}
    raw = meta.get("_td_src")
    if not raw:
        return []
    if isinstance(raw, list):
        items = [str(x) for x in raw]
    else:
        s = str(raw).strip()
        try:
            d = json.loads(s)
            items = [str(x) for x in d] if isinstance(d, list) else [s]
        except Exception:
            # v1.4.16: newlines only. A comma is part of the URL - Commons file
            # names carry them, and splitting on commas truncated real links.
            items = [x for x in re.split(r"[\r\n]+", s) if x.strip()]
    out = []
    for it in items:
        m = re.search(r"https?://[^\s\"'<>]+", it)
        if m:
            out.append(_unescape(m.group(0)))
    return out


def _use_alternate(link, res, kws, post_lang=None):
    """If the server answered in another language but the page declares the
    article's language, judge the article's language version instead.

    Returns (res, note). res is the alternate's fetch result when one was used,
    otherwise the original with res['multilingual'] set when the page declares
    other languages at all. Pure network, no verdict logic: the self-test stubs
    res dicts and never calls it."""
    alts = (res or {}).get("alts") or {}
    if not alts:
        return res, ""
    kw_lang = post_lang or lang_of(" ".join(kws))
    title = (res or {}).get("title") or ""
    if kw_lang in ("other", "ar") or script_of(" ".join(kws) or kw_lang) != "latin":
        res = dict(res)
        res["multilingual"] = True
        return res, ""
    if not title or lang_of(title) == kw_lang:
        return res, ""
    want = alts.get(kw_lang)
    if not want or url_key(want) == url_key(res.get("final_url") or link):
        res = dict(res)
        res["multilingual"] = True
        return res, ""
    alt = fetch(want)
    if alt.get("status") and 200 <= alt["status"] < 300 and alt.get("title"):
        alt = dict(alt)
        alt["alt_used"] = want
        return alt, f"[اتفحصت النسخة «{kw_lang}» اللي الموقع بيعلنها: {want}] "
    res = dict(res)
    res["multilingual"] = True
    return res, ""


def url_key(u):
    p = urllib.parse.urlparse(u)
    host = p.netloc.lower().removeprefix("www.")
    path = re.sub(r"/+$", "", p.path.lower())
    q = p.query
    return host + path + (("?" + q) if q else "")


HOME_SEGS = {"", "fr", "en", "ar", "home", "accueil", "index.html", "index.php"}


ARTICLE_Q = re.compile(r'(?:^|&)(?:id|artc|p|page_id|article|article_id|story|story_id|news|'
                       r'news_id|post|post_id|nid|cid|sid|aid|item|item_id|content|content_id|'
                       r'doc|docid|newsid|v|vid)(?:=|&|$)', re.I)


def is_home(u):
    """A homepage is a bare path. A URL whose QUERY loads an article is not a
    homepage, whatever its path looks like: jehat.net/?act=artc&id=144248 is an
    article (v1.4.9, Gulf desk report 8 Dec). Any key=value query means the URL
    addresses something specific, so the path alone never decides."""
    parts = urllib.parse.urlparse(u)
    q = parts.query or ""
    if q and "=" in q:
        return False
    if ARTICLE_Q.search(q):
        return False
    path = parts.path.strip("/").lower()
    return path in HOME_SEGS or path.split("/")[-1] in {"index.html", "index.php"}


DEAD_PATH = re.compile(r'(not[-_]available|not[-_]found|/404\b|/error\b|page[-_]not[-_]found)', re.I)
DEAD_TITLE = re.compile(r'(المحتوى غير متوفر|المحتوى غير متاح|الصفحة غير موجودة|الصفحة غير متاحة|'
                        r'not found|page not available|content not available|page introuvable|'
                        r'contenu non disponible|\b404\b)', re.I)
MIN_TEXT = 300


def dead_page(link, res):
    """(reason) when a 200 is really a dead-page redirect or an empty shell."""
    final = res.get("final_url") or link
    path = urllib.parse.urlparse(final).path or ""
    if DEAD_PATH.search(path):
        return 'المسار النهائي صفحة خطأ: %s' % final[:90]
    title = res.get("title") or ""
    if DEAD_TITLE.search(title):
        return 'عنوان الصفحة بيقول مش موجود: «%s»' % title[:60]
    return None


def verdict(link, res, kws, internal, broad=None, ents=None, post_lang=None):
    if "/cdn-cgi/l/email-protection" in link:
        return "SKIP", "لينك تشفير إيميل من Cloudflare — مش لينك بيتفتح بالعين", []
    title = res.get("title") or ""
    status = res.get("status")
    final = res.get("final_url") or link
    dom = urllib.parse.urlparse(link).netloc.lower()
    official = is_official(dom)
    if status is None:
        if res.get("unreachable"):
            err = res.get("error") or ""
            return "WARN", (f"الدومين مش بيرد من الساندبوكس ({err}) — تحقق بـweb_fetch "
                            f"قبل ما تعتبره ميت"), []
        return "WARN", f"تعذّر الفتح ({res.get('error')}) — افتحه بالعين أو بـweb_fetch", []
    blocked = bool(res.get("blocked")) or status in (401, 403, 429, 503) or is_block_title(title)
    if blocked:
        return "WARN", (f"{status or ''} {('[' + title[:40] + '] ') if title else ''}"
                        f"حماية بوتس مش لينك بايظ — افتحه بـweb_fetch/المتصفح وخد العنوان من هناك"), []
    if status >= 500:
        return "WARN", f"{status}: السيرفر واقع — أعد المحاولة بعد شوية", []
    if status in (404, 410):
        return "FAIL", f"{status}: اللينك مش موجود", []
    why_dead = dead_page(link, res)
    if why_dead:
        return "FAIL", why_dead, []
    if status >= 400:
        return "WARN", f"{status}: مش مقروء للفاحص — افتحه بالعين", []
    redirected = url_key(final) != url_key(link)
    if redirected and is_home(final) and not is_home(link):
        return "FAIL", f"التحويل ودّاه للصفحة الرئيسية: {final}", []
    if internal:
        return "PASS", f"{status} (لينك داخلي)", []
    if is_home(link):
        if official:
            return "WARN", (f"{status} صفحة رئيسية لموقع رسمي — لو الصفحة دي هي الأداة/الخدمة نفسها "
                            f"يبقى تمام، لو لأ هات لينك الصفحة اللي فيها الرقم"), []
        return "WARN", (f"{status} دومين عريان/صفحة رئيسية — الصفحة مش ميتة، "
                        f"بس مش مصدر خبر بعينه: {link}"), []
    tl = res.get("textlen")
    if tl is not None and tl < MIN_TEXT:
        if not title:
            return "WARN", f"{status} النص قصير ({tl} حرف) والصفحة من غير عنوان — افتحها بالعين", []
        if any(k and k in norm(title) for k in kws):
            return "WARN", (f"{status} النص قصير ({tl} حرف) بس العنوان فيه كلمة من الخبر — "
                            f"محتوى مبني بالجافاسكربت، الصفحة مش بايظة"), []
        return "FAIL", (f"صفحة فاضية ({tl} حرف) وعنوانها مش من الخبر: "
                        f"«{title[:50]}» — صفحة تحويل مش محتوى"), []
    if not title:
        return "WARN", f"{status} بس الصفحة من غير عنوان — افتحها بالعين", []
    hit = [k for k in kws if k in norm(title)]
    if norm(title) in GENERIC and not hit:
        if official and norm(title) not in NEWS_INDEX:
            return "WARN", (f"{status} صفحة فهرس/رئيسية لموقع رسمي «{title[:40]}» — "
                            f"هات لينك البيان نفسه"), []
        return "FAIL", (f"{status} صفحة فهرس/رئيسية «{title[:40]}» مش مصدر"
                        + (" — حتى على موقع رسمي، فهرس أخبار مش بيان" if official else "")), []
    if kws and not hit:
        where = f" بعد التحويل لـ {final}" if redirected else ""
        kw_script = script_of(" ".join(kws))
        title_script = script_of(title)
        kw_lang = post_lang or lang_of(" ".join(kws))
        title_lang = lang_of(title)
        # v1.4.8: the post's own language is known from its URL (/fr/, /en/, /ar/),
        # so a page served in another language of a multilingual domain is WARN,
        # never FAIL - the French version exists, the server just answered in German.
        if post_lang and post_lang not in ("other", "ar") and \
                title_lang not in ("other", post_lang):
            return "WARN", (f"{status} الصفحة بلغة «{title_lang}» والمقال «{post_lang}»{where}: "
                            f"«{title[:70]}» — الموقع بيقدّم نفس الصفحة بلغات، افتح نسخة "
                            f"«{post_lang}» من نفس النطاق واتأكد"), []
        if (kw_script != title_script and "none" not in (kw_script, title_script)) or \
           ("other" not in (kw_lang, title_lang) and kw_lang != title_lang):
            return "WARN", (f"{status} العنوان بلغة/كتابة مختلفة عن المقال{where} «{title[:70]}» "
                            f"— التطابق اللغوي مستحيل، افتحها بعينك"), []
        if broad and [k for k in broad if k in norm(title)]:
            return "WARN", (f"{status} العنوان مش مطابق لكلمات المقال{where} بس فيه كلمات مشتركة "
                            f"مع المتن «{title[:70]}» — افتحه بعينك"), []
        shared = shared_entities(title, ents)
        if shared:
            return "WARN", (f"{status} العنوان مالوش كلمات مشتركة{where} بس فيه نفس الكيان "
                            f"({' · '.join(shared[:4])}): «{title[:70]}» — افتحه بعينك"), []
        if official:
            return "WARN", (f"{status} موقع رسمي والعنوان مالوش علاقة{where}: «{title[:70]}» "
                            f"— افتحه بالعين وخد العنوان الحقيقي"), []
        if res.get("multilingual") or res.get("alt_used"):
            return "WARN", (f"{status} الموقع بيقدّم نفس الصفحة بأكتر من لغة والعنوان اللي رجع "
                            f"بلغة تانية{where}: «{title[:70]}» — افتح نسخة لغة المقال"), []
        # v1.4.17 (main, 9 Dec 09:38): a title mismatch is WARN. The page answered
        # 200 on the same story; a paraphrasing source headline must never stop a
        # publish or push a desk to swap a good source for a weaker one.
        return "WARN", (f"{status} العنوان مالوش كلمات مشتركة مع المقال{where}: "
                         f"«{title[:90]}» — الصفحة مفتوحة، افتحها بعينك"), []
    note = f"{status} — «{title[:90]}»"
    if redirected:
        note += f" (التحويل لـ {final}: نفس الموضوع)"
    return "PASS", note, hit


# fixed cases: these must never regress. run with --self-test
SELF_TEST = [
    ("revenuquebec 403 block page",
     "https://www.revenuquebec.ca/fr/entreprises/taxes/taxe-sur-les-carburants/taux-de-la-taxe/",
     {"status": 403, "final_url": "https://www.revenuquebec.ca/fr/", "title": "Message d'erreur",
      "blocked": True},
     ["taxe", "carburants"], "WARN"),
    ("legifrance 403", "https://www.legifrance.gouv.fr/",
     {"status": 403, "final_url": "https://www.legifrance.gouv.fr/", "title": "", "blocked": True},
     ["loi"], "WARN"),
    ("a 200 page on another story is WARN, not FAIL (v1.4.17)", "https://www.almasryalyoum.com/news/details/4430242",
     {"status": 200, "final_url": "https://www.almasryalyoum.com/news/details/4430242",
      "title": "الأهلي يهزم الزمالك في الدوري", "blocked": False}, ["المدارس", "اليابانية"], "WARN"),
    ("short slug 404", "https://www.youm7.com/story/abc",
     {"status": 404, "final_url": "https://www.youm7.com/story/abc", "title": "", "blocked": False},
     ["المدارس"], "FAIL"),
    ("redirect to home page", "https://example.com/news/12345",
     {"status": 200, "final_url": "https://example.com/", "title": "Accueil", "blocked": False},
     ["ضريبة"], "FAIL"),
    ("redirect to another page, same story", "https://example.com/news/12345",
     {"status": 200, "final_url": "https://example.com/news/12345-final",
      "title": "Taux de la taxe sur les carburants", "blocked": False},
     ["taxe", "carburants"], "PASS"),
    ("good source", "https://www.albayan.ae/economy/business/uae-economy/1570027",
     {"status": 200, "final_url": "https://www.albayan.ae/economy/business/uae-economy/1570027",
      "title": "«أبوظبي العالمي» يعزز مكانته أكبر مركز مالي دولي", "blocked": False},
     ["ابوظبي", "العالمي"], "PASS"),
    ("real headline containing the word خطأ is not a block page",
     "https://www.elwatannews.com/news/details/8411816",
     {"status": 200, "final_url": "https://www.elwatannews.com/news/details/8411816",
      "title": "«خطأ واحد يلغي طلبك نهائيا».. ضوابط التقديم في المدارس المصرية اليابانية 2027/2028 - الوطن",
      "blocked": False}, ["المدارس", "اليابانية"], "PASS"),
    ("english headline on an arabic article is WARN, never FAIL",
     "https://news.nakoda.ai/article/dubai-finance-gitex-ai-payment-reconciliation-digital-dirham",
     {"status": 200,
      "final_url": "https://news.nakoda.ai/article/dubai-finance-gitex-ai-payment-reconciliation-digital-dirham",
      "title": "Dubai Finance Shows AI Payment Reconciliation at Gitex 2026, Gives No Savings Figures",
      "blocked": False}, ["مالية", "دبي", "المدفوعات"], "WARN"),
    ("section index page is not a source", "https://www.quebec.ca/nouvelles",
     {"status": 200, "final_url": "https://www.quebec.ca/nouvelles", "title": "Nouvelles",
      "blocked": False}, ["quebec", "chomage"], "FAIL"),
    ("official tool home page is WARN not FAIL", "https://fonds-prevention-argile.beta.gouv.fr/",
     {"status": 200, "final_url": "https://fonds-prevention-argile.beta.gouv.fr/",
      "title": "Fonds de prévention des risques naturels majeurs", "blocked": False},
     ["simulateur", "retrait", "gonflement"], "WARN"),
    ("paraphrased headline sharing only body words is WARN not FAIL",
     "https://www.lesaffaires.com/communique-de-presse/le-gouvernement-pose-un-premier-geste",
     {"status": 200,
      "final_url": "https://www.lesaffaires.com/communique-de-presse/le-gouvernement-pose-un-premier-geste",
      "title": "Le gouvernement pose un premier geste pour proteger le portefeuille des familles",
      "blocked": False}, ["contribution", "reduite"], "WARN",
     ["gouvernement", "familles", "portefeuille"]),
    ("dutch source headline on a french article is WARN, never FAIL",
     "https://www.vlaanderen.be/loopbaankrediet",
     {"status": 200, "final_url": "https://www.vlaanderen.be/loopbaankrediet",
      "title": "Loopbaankrediet: een lening voor je loopbaan", "blocked": False},
     ["credit", "formation", "pour", "les", "travailleurs"], "WARN"),
    ("FAO english page on a french article is WARN, never FAIL",
     "https://www.fao.org/worldfoodsituation/foodpricesindex/en/",
     {"status": 200, "final_url": "https://www.fao.org/worldfoodsituation/foodpricesindex/en/",
      "title": "FAO Food Price Index declines in November, led by maize and sugar prices",
      "blocked": False}, ["indice", "prix", "alimentaires"], "WARN"),
    ("404 stays FAIL even on an official domain", "https://www.fao.org/gone-page-xyz",
     {"status": 404, "final_url": "https://www.fao.org/gone-page-xyz", "title": "", "blocked": False},
     ["prix"], "FAIL"),
    ("DNS failure stays WARN (v1.4.15)",
     "https://www.servicesaustralia.gov.au/child-care-subsidy",
     {"status": None, "final_url": "https://www.servicesaustralia.gov.au/child-care-subsidy",
      "title": "", "blocked": True, "unreachable": True,
      "error": "DNS: الدومين مش بيتحلّ"},
     ["child", "care", "subsidy"], "WARN"),
    ("paraphrased source headline sharing only body terms is WARN, not FAIL (9627 darb24)",
     "https://fr.darb24.com/2026/12/07/le-gouvernement-decide-de-liquider-les-dettes-fiscales-accumulees-pour-les-voitures-de-plus-de-dix-ans/",
     {"status": 200,
      "final_url": "https://fr.darb24.com/2026/12/07/le-gouvernement-decide-de-liquider-les-dettes-fiscales-accumulees-pour-les-voitures-de-plus-de-dix-ans/",
      "title": "Le gouvernement décide de liquider les dettes fiscales accumulées pour les voitures de plus de dix ans",
      "blocked": False},
     ["arrieres", "vignette", "automobile", "effaces"], "WARN",
     ["voiture", "dettes", "vignette", "anciens"]),
    ("a shared figure alone softens the mismatch to WARN",
     "https://example.com/a",
     {"status": 200, "final_url": "https://example.com/a",
      "title": "Voitures de plus de 10 ans : les dettes effacées", "blocked": False},
     ["vignette", "automobile"], "WARN", [], ({"10"}, set())),
    ("german page for a french article on a multilingual domain is WARN, never FAIL (10741)",
     "https://www.parlament.ch/de/ratsbetrieb/suche-curia-vista/geschaeft?AffairId=20265000",
     {"status": 200,
      "final_url": "https://www.parlament.ch/de/ratsbetrieb/suche-curia-vista/geschaeft?AffairId=20265000",
      "title": "Geschäft: Preisentwicklung bei den Krankenkassenprämien", "blocked": False,
      "alts": {"de": "https://www.parlament.ch/de/x", "fr": "https://www.parlament.ch/fr/x",
               "it": "https://www.parlament.ch/it/x", "en": "https://www.parlament.ch/en/x"},
      "multilingual": True},
     ["surveillance", "prix", "independance"], "WARN"),
    ("italian page on a french article is WARN, never FAIL",
     "https://www.admin.ch/it/premi",
     {"status": 200, "final_url": "https://www.admin.ch/it/premi",
      "title": "Premi: il Consiglio federale riduce i contributi", "blocked": False},
     ["surveillance", "prix", "independance"], "WARN"),
    ("german parliament.ch page for a french post (10741) is WARN, never FAIL",
     "https://www.parlament.ch/press-releases/Pages/mm-gpk-n-2026-09-10.aspx",
     {"status": 200,
      "final_url": "https://www.parlament.ch/press-releases/Pages/mm-gpk-n-2026-09-10.aspx",
      "title": "Unabhaengigkeit und Steuerung der Preisueberwachung: GPK-N empfiehlt Aktualisierung",
      "blocked": False, "alts": {}},
     ["surveillance", "prix", "surveillant", "independance"], "WARN", None, None, "fr"),
    ("no overlap at all is WARN, not FAIL (v1.4.17)",
     "https://example.com/b",
     {"status": 200, "final_url": "https://example.com/b",
      "title": "Résultats du championnat de football", "blocked": False},
     ["vignette", "automobile"], "WARN", [], ({"10"}, {"maroc"})),
]


EXTRA_SELF_TEST = [
    ("petra dead path after redirect (v1.4.10)", "https://petra.gov.jo/ar/index.php/ar/news/x",
     {"status": 200, "title": "المحتوى غير متوفر",
      "final_url": "https://petra.gov.jo/ar/not-available", "textlen": 900},
     ["البترا"], "FAIL"),
    ("200 but empty shell, title unrelated (v1.4.11)", "https://example.com/empty",
     {"status": 200, "title": "News", "final_url": "https://example.com/empty", "textlen": 40},
     ["خبر"], "FAIL"),
    ("cloudflare email-protection is not a link (v1.4.12)", "https://khafqa.com/cdn-cgi/l/email-protection#abc",
     {"status": 404, "title": "", "final_url": "https://khafqa.com/cdn-cgi/l/email-protection#abc"},
     ["خبر"], "SKIP"),
    ("ASP.NET shell, title matches the news (v1.4.11)", "https://traffic.moi.gov.eg/x.aspx?ServiceID=2",
     {"status": 200, "title": "خدمات المرور - تجديد الرخصة", "final_url": "https://traffic.moi.gov.eg/x.aspx?ServiceID=2",
      "textlen": 149}, ["خدمات المرور"], "WARN"),
    ("jehat query id article (v1.4.9)", "https://www.jehat.net/?act=artc&id=144248",
     {"status": 200, "title": "جهات | خبر عاجل عن الاسعار", "final_url": "https://www.jehat.net/?act=artc&id=144248"},
     ["الاسعار"], "PASS"),
    ("bare domain stays a homepage (v1.4.13)", "https://www.jehat.net/",
     {"status": 200, "title": "جهات - الرئيسية", "final_url": "https://www.jehat.net/"},
     ["الأسعار"], "WARN"),
    ("dead DNS is a WARN, the sandbox is not the judge (v1.4.15)", "https://no-such-domain-khafqa.invalid/x",
     {"status": None, "unreachable": True, "error": "الدومين مش بيتحلّ من الساندبوكس (DNS)",
      "blocked": True},
     ["خبر"], "WARN"),
    ("sandbox timeout is a WARN (v1.4.14)", "https://slow.example.com/x",
     {"status": None, "unreachable": True, "error": "مفيش رد في 25 ثانية", "blocked": True},
     ["خبر"], "WARN"),
    ("official platform homepage is a WARN not a FAIL (v1.4.13)", "https://rer.sa/",
     {"status": 200, "title": "السجل العقاري", "final_url": "https://rer.sa/"},
     ["السجل العقاري"], "WARN"),
]


def self_test():
    bad = 0
    cases = SELF_TEST + EXTRA_SELF_TEST
    for case in cases:
        name, link, res, kws, want = case[:5]
        broad = case[5] if len(case) > 5 else None
        ents = case[6] if len(case) > 6 else None
        pl = case[7] if len(case) > 7 else None
        got, note, _ = verdict(link, res, kws, False, broad, ents, pl)
        ok = got == want
        bad += 0 if ok else 1
        print(f"  {'ok  ' if ok else 'FAIL'} {name}: {got} (متوقع {want}) — {note[:80]}")
    for src, want in (("/en/x/", "https://khafqa.com/en/x/"),
                      ("//cdn.example.com/y", "https://cdn.example.com/y"),
                      ("example.com/a", "https://example.com/a"),
                      ("https://a.b/c,d", "https://a.b/c,d")):
        if _absolute(src) != want:
            bad += 1
            print(f"  FAIL _absolute({src!r}) = {_absolute(src)!r} (متوقع {want!r})")
    print(f"self-test: {len(cases) + 4 - bad}/{len(cases) + 4} ok")
    return 1 if bad else 0


def _absolute(u):
    """Resolve a link to an absolute URL before checking it. A relative path in
    our own body points at khafqa.com, so it is a real link, not a broken one."""
    u = (u or "").strip()
    if u.startswith("//"):
        return "https:" + u
    if u.startswith("/"):
        return "https://khafqa.com" + u
    if re.match(r"^https?://", u, re.I):
        return u
    if re.match(r"^[\w.-]+\.[a-z]{2,}(?:/|$)", u, re.I):
        return "https://" + u
    return u


def run(urls, kws, internal_domains=("khafqa.com",), broad=None, ents=None, post_lang=None):
    rows = []
    for u in urls:
        u = _absolute(u)
        if not re.match(r"^https?://", u, re.I):
            rows.append({"url": u, "verdict": "FAIL", "note": "مش لينك كامل (مفيش https://)", "title": ""})
            continue
        dom = urllib.parse.urlparse(u).netloc.lower()
        if any(dom == d or dom.endswith("." + d) for d in SKIP_DOMAINS):
            res = fetch(u)
            st = res.get("status")
            if st is None or res.get("blocked"):
                rows.append({"url": u, "verdict": "WARN", "note":
                             f"لينك رخصة/ملف كومنز ومش مقروء ({st or res.get('error')}) — افتحه بالعين",
                             "status": st, "title": ""})
            elif st >= 400:
                rows.append({"url": u, "verdict": "FAIL", "status": st, "title": "",
                             "note": f"لينك الرخصة/الملف مش فاتح ({st}) — الكريدت بيوّدي لمكان غلط"})
            else:
                rows.append({"url": u, "verdict": "SKIP", "status": st, "title": res.get("title", ""),
                             "note": f"{st} — لينك رخصة/ملف كومنز، مش مصدر"})
            continue
        internal = any(dom == d or dom.endswith("." + d) for d in internal_domains)
        res = fetch(u)
        res, alt_note = _use_alternate(u, res, kws, post_lang)
        v, note, hit = verdict(u, res, kws, internal, broad, ents, post_lang)
        if alt_note:
            note = alt_note + note
        rows.append({"url": u, "verdict": v, "note": note, "status": res.get("status"),
                     "final_url": res.get("final_url"), "title": res.get("title", ""),
                     "keywords_hit": hit, "internal": internal})
    return rows


def load_post(pid):
    url = f"{SITE}{pid}?_fields=id,link,title,content,excerpt,meta._kh_kw,meta._td_src&_={int(__import__('time').time())}"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read())


def main(argv):
    if "--self-test" in argv:
        return self_test()
    args = [a for a in argv if not a.startswith("--")]
    as_json = "--json" in argv
    kw_extra = ""
    if "--kw" in argv:
        i = argv.index("--kw")
        if i + 1 < len(argv):
            kw_extra = argv[i + 1]
            if kw_extra in args:
                args.remove(kw_extra)
    post = None
    if "--post" in argv:
        i = argv.index("--post")
        if i + 1 >= len(argv):
            print("usage: --post <id>"); return 2
        pid = argv[i + 1]
        if pid in args:
            args.remove(pid)
        try:
            post = load_post(pid)
        except Exception as e:
            print(f"could not read post {pid}: {e}"); return 2
        urls = []
        for u in links_in((post.get("content") or {}).get("rendered", "")) + meta_links(post):
            if u not in urls:
                urls.append(u)
    else:
        urls = [u for u in args if u not in (kw_extra,)]
    if not urls:
        print(__doc__); return 2
    post_lang = None
    if post:
        seg = [x for x in urllib.parse.urlparse(post.get("link") or "").path.split("/") if x]
        first = seg[0].lower() if seg else ""
        post_lang = first if first in ("en", "fr", "ar") else ("ar" if post else None)
    kws = keywords(post, kw_extra)
    broad = keywords_broad(post, kw_extra) if post else None
    ents = entities(post_text(post)) if post else None
    rows = run(urls, kws, broad=broad, ents=ents, post_lang=post_lang)
    fails = [r for r in rows if r["verdict"] == "FAIL"]
    if as_json:
        print(json.dumps({"version": VERSION, "post": (post or {}).get("id"),
                          "keywords": kws, "links": rows,
                          "fail": len(fails)}, ensure_ascii=False, indent=1))
    else:
        print(f"kh_link_check {VERSION} | {len(rows)} لينك | كلمات: {' '.join(kws[:8])}")
        for r in rows:
            print(f"  {r['verdict']:4s} {r['url']}")
            print(f"       {r['note']}")
            if r.get("final_url") and r["final_url"] != r["url"]:
                print(f"       وصل لـ: {r['final_url']}")
        print(f"FAIL: {len(fails)} | WARN: {sum(1 for r in rows if r['verdict']=='WARN')} | "
              f"PASS: {sum(1 for r in rows if r['verdict']=='PASS')} | "
              f"SKIP: {sum(1 for r in rows if r['verdict']=='SKIP')}")
        if fails:
            print("متـنشرش قبل ما اللينكات دي تتصلّح أو تتشال.")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

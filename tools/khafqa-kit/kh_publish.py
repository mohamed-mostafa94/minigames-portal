#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
v1.1.6 (proposal, 10 Dec 21:55): Main sent a v1.1.3-based file carrying three new checks
(minute-precision publish minute, duplicate STOP exit 7, post-publish date/slug WARN). It had
lost the v1.1.4 scheduled-slot flags and the v1.1.5 desk-side spacing gate, so this file is
that file plus those two restored verbatim. Not installed pending Main's approval.kh_publish.py v1.1.6 - the only publish path for khafqa. Nothing publishes without the gate.

v1.1.3 (10 Dec 2026, Main 08:34 - live defect): the country taxonomy has ELEVEN terms, not
seven. v1.1.2 only knew the Arabic-market codes, so the EN and FR desks could not --create at
all. All 11 are mapped now (read from /wp/v2/country, not from memory), a raw term id is still
accepted, and a bad value prints the whole table instead of just "wrong".
v1.1.2 (10 Dec 2026, Main 08:26): --country accepts `none` = a payload with NO country key
(general content on the root) - an announced exception, not a silent absence; any other
unknown value is still a STOP. --alt/--alt-file are passed straight to kh_upload_cover.py so a
new cover lands with its real alt on the first write instead of being repaired later.
v1.1.1 (10 Dec 2026, Main 08:23): (1) --country is REQUIRED with --create - a create with no
country term landed on the root with an encoded Arabic slug (15606); refused before the first
network call. (2) --create --dry no longer POSTs a draft or uploads a cover: zero network,
prints the payload and the local checks, stops. (3) --gate/--guard/--upload default to the
folder this script sits in (the package folder), then /downloads, and a MISSING tool is a
STOP before the first network call - a publish path with no gate must never run.
v1.1.0 (10 Dec 2026): cover STOP (Gulf desk) + the kh_post_once pre-flight folded in (four
_kh_*/_td_* keys must be non-empty before the first network call) + the excerpt window wording
says 20-25, matching kh_pub_guard. Settings stay outside the file: --vault/--gate/--guard/
--upload/--base, each also as KH_*.

Order (Main, 9 Dec 2026):
    post -> kh_review_gate --author <post author name> -> kh_pub_guard --post-id/--featured-media
    -> publish. Any FAIL = no publish.

Modes (every desk passes its own paths; nothing desk-specific is built in)
  A) existing post:   kh_publish.py --post 1234 --vault /home/sandbox/.vault/<desk>-app-password-<id>/
  B) new post:        kh_publish.py --create --title T --content-file body.html --excerpt-file lead.txt
                      --author-id 10 --vault /home/sandbox/.vault/<desk>-app-password-<id>/
                      --country ae|none --categories 2 [--lang ar] [--cover cover.webp]
                      [--alt "..."] [--alt-file cover.alt]
                      [--meta-json meta.json] [--keep-draft] [--dry]
  Paths: --vault (required) --gate --guard --upload --base, each also as KH_VAULT / KH_GATE /
  KH_GUARD / KH_UPLOAD / KH_BASE. --excerpt-file is required with --create and its text goes
  into the payload and to the guard as one and the same value.

New posts are created as draft first, the cover is uploaded with post=<id> (kh_upload_cover.py),
then the gate and the guard run, and only then the post is flipped to publish.

Exit codes: 0 published/kept-as-asked, 1 gate refused, 2 guard refused, 3 no cover,
            4 bad input, 5 publish call failed, 6 verification failed.
"""
import argparse, base64, datetime, hashlib, json, os, re, subprocess, sys, tempfile, time
import urllib.request, urllib.error, urllib.parse

VERSION = 'v1.1.37-2026-12-14'   # 14 Dec 2026: publishing is opt-in (--publish); default is draft
# v1.1.37 (Main, 14 Dec 10:36): the number has to beat the dangerous build, not just be newer.
# v1.1.36-2026-12-13 (md5 94f765ba) is the one that published at 10:13 because publish was the
# default; v1.1.35 was the fix but numbered lower, so any desk comparing numbers stayed on the
# broken one. v1.1.37 is v1.1.35's content under a number above 1.1.36, and --version now prints
# version + date + md5 on one line so a desk can match it without thinking.
# v1.1.31 (Main, 13 Dec 11:25): `categories` was missing from this list, so the --post read
# returned a post with no categories at all and match_exception() saw None and refused every
# match page on the path the desks actually publish with. One constant now, asserted by
# --selftest, so a field the checks need cannot silently drop out of the read again.
POST_FIELDS = ('id,status,link,modified,date,author,featured_media,content,excerpt,slug,'
               'title,meta,country,kh_topic,categories,tags')
# v1.1.26 (Main, 12 Dec 13:00): v1.1.25 was built on the distributed v1.1.22 base and lost
# four fixes that live only in v1.1.24-p1p2 - the --version handler, KH_CATEGORIES, the
# Arabic draft-link fallback in _post_lang, and the create-side topic read-back. This build
# is p1p2 plus the v1.1.25 topic work and PUBVER, so no fix is traded for another.
PUBVER = '1.1.28'   # stamp written on the cover media row of every post this build publishes
# v1.1.24-p1 (Main, 12 Dec 2026 12:05): --version used to fall through to argparse, print
# the usage text and exit 0 - a false success signal for a desk checking which build it runs.
if '--version' in sys.argv:
    # v1.1.37 (Main, 14 Dec 10:36): one line - version, date, md5 - so a desk can match the
    # build it holds against the build we shipped without opening anything else.
    try:
        _md5 = hashlib.md5(open(os.path.abspath(__file__), 'rb').read()).hexdigest()
    except Exception:
        _md5 = 'unavailable'
    print('kh_publish %s | md5 %s' % (VERSION, _md5))
    sys.exit(0)
# v1.1.22 (12 Dec 2026, Main 05:33): a category has to be one of the site's real terms.
# Refusing only id 1 let [0], [-5] and non-existent ids through: WordPress dropped the
# invalid term, the post published as «غير مصنّف», and the response still looked successful.
KH_CATEGORIES = {2, 3, 4, 5, 6, 10}   # live /wp-json/wp/v2/categories 12 Dec: trending, sports,
                                      # tech-games, misc, videos, fact-check (id 1 uncategorized,
                                      # 0 posts, always refused). Add a new category here too.
UA = 'KhafqaEditorial/1.0'

# Main, 9 Dec 10:34: one copy that runs on every desk. Nothing desk-specific is hardcoded.
# Resolution order for each path: CLI flag -> environment variable -> built-in default.
# The vault has NO default: it names one desk's account, so it must always be given.
#   --vault   KH_VAULT   (required)  folder holding the WordPress application-password files
#                                    'username' and 'password'
#   --gate    KH_GATE    default /downloads/kh_review_gate.py
#   --guard   KH_GUARD   default /downloads/kh_pub_guard.py
#   --upload  KH_UPLOAD  default /downloads/tools/kh_upload_cover.py  (needed only with --cover)
#   --base    KH_BASE    default https://khafqa.com/wp-json
_HERE = os.path.dirname(os.path.abspath(__file__))


def _pkg(name):
    """v1.1.1: the package folder wins, /downloads is the fallback.

    A desk that unpacks the package anywhere gets its own tools by default; the old
    hardcoded /downloads/tools/kh_upload_cover.py pointed at a folder that does not exist
    on a fresh desk, so --upload was dead by default.
    """
    here = os.path.join(_HERE, name)
    if os.path.isfile(here):
        return here
    return '/downloads/' + name


CFG = {
    'vault': None,
    'gate': _pkg('kh_review_gate.py'),
    'guard': _pkg('kh_pub_guard.py'),
    'spacing': _pkg('kh_spacing_check.py'),
    'upload': _pkg('kh_upload_cover.py'),
    'base': 'https://khafqa.com/wp-json',
}
DESK = None
FLAGS = {'vault': '--vault (or KH_VAULT)', 'gate': '--gate (or KH_GATE)',
         'guard': '--guard (or KH_GUARD)', 'spacing': '--spacing (or KH_SPACING)',
         'upload': '--upload (or KH_UPLOAD)',
         'base': '--base (or KH_BASE)'}


def fail(what, code, body):
    """Main, 9 Dec 10:43: every failure prints the HTTP code and WordPress's own message
    verbatim. A generic line once cost time diagnosing a 401 blind."""
    print('%s FAILED: HTTP %s' % (what, code), file=sys.stderr)
    if isinstance(body, dict):
        raw = body.get('error') or json.dumps(body, ensure_ascii=False)
    else:
        raw = str(body)
    print('   wordpress raw: %s' % raw[:800], file=sys.stderr)


def parse_ids(raw):
    """'2,5' or '2 5' or [2,5] -> [2,5]; anything non-numeric is refused."""
    if raw is None:
        return []
    if isinstance(raw, (list, tuple)):
        items = list(raw)
    else:
        items = [x for x in re.split(r'[,\s]+', str(raw).strip()) if x]
    out = []
    for x in items:
        try:
            out.append(int(x))
        except (TypeError, ValueError):
            return []
    return out


def need_file(key, what, hint=''):
    path = CFG.get(key) or ''
    if not path or not os.path.isfile(path):
        print('BAD INPUT: %s not found at %r - pass %s%s'
              % (what, path, FLAGS[key], (' ' + hint) if hint else ''), file=sys.stderr)
        return None
    return path


def vault_error():
    """None when the vault is usable, else the message to print (exit code 4)."""
    vault = (CFG.get('vault') or '').rstrip('/')
    if not vault:
        return ('BAD INPUT: no vault folder - pass %s, e.g. '
                '--vault /home/sandbox/.vault/<desk>-app-password-<id>/' % FLAGS['vault'])
    if not (os.path.isfile(vault + '/username') and os.path.isfile(vault + '/password')):
        return ('BAD INPUT: vault %r has no readable username/password files - pass %s'
                % (vault, FLAGS['vault']))
    return None


def creds():
    vault = (CFG.get('vault') or '').rstrip('/') + '/'
    return (open(vault + 'username').read().strip(), open(vault + 'password').read().strip())


def api(path, data=None, method=None):
    u, p = creds()
    req = urllib.request.Request(CFG['base'] + path, data=data, method=method or ('POST' if data is not None else 'GET'))
    req.add_header('Authorization', 'Basic ' + base64.b64encode(('%s:%s' % (u, p)).encode()).decode())
    req.add_header('User-Agent', UA)
    req.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, {'error': e.read()[:400].decode('utf-8', 'replace')}


def public(url):
    req = urllib.request.Request(url)
    req.add_header('User-Agent', 'Mozilla/5.0')
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            return r.status, r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, ''


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    return p.returncode, (p.stdout or '') + (p.stderr or '')


def authed_media_state(post_id, media_id):
    """Read the media row with the desk's own credentials and say whether it belongs to this post.
    Returns None when the read itself fails (the guard's verdict then stands)."""
    try:
        s, rec = api('/wp/v2/media/%s?context=edit&_fields=id,post,post_parent,source_url' % media_id)
    except Exception:
        return None
    if s != 200 or not isinstance(rec, dict) or 'id' not in rec:
        return None
    parent = rec.get('post_parent')
    if parent in (None, 0, '0'):
        parent = rec.get('post')
    try:
        parent = int(parent)
    except (TypeError, ValueError):
        return {'state': 'unknown', 'warn': True, 'blocking': False, 'verified': False,
                'verified_by': 'authed', 'media_id': rec.get('id'),
                'post_parent': rec.get('post_parent'),
                'reason': 'الميديا مش مربوطة بأي بوست (post فاضي) — مش قادر أتأكد إنها على البوست ده'}
    if parent != int(post_id):
        return {'state': 'wrong_parent', 'warn': True, 'blocking': True, 'verified': False,
                'verified_by': 'authed', 'media_id': rec.get('id'), 'post_parent': parent,
                'reason': ('الميديا مربوطة ببوست تاني (parent = %d) — مش البوست %d'
                           % (parent, int(post_id)))}
    return {'state': 'ok', 'warn': False, 'blocking': False, 'verified': True,
            'verified_by': 'authed', 'media_id': rec.get('id'), 'post_parent': parent,
            'reason': 'متحقق بقراءة مسجّلة الدخول (البوست لسه مش منشور)'}


def guard_supports(guard_path, flag):
    """True only when this kh_pub_guard version knows the flag. An older guard would treat an
    unknown flag's value as a source file, so a flag is never passed blind."""
    try:
        with open(guard_path, encoding='utf-8', errors='replace') as f:
            src = f.read()
    except OSError:
        return False
    return flag in src


def auth_file():
    """Write 'user:app-password' to a 0600 temp file for the guard's --auth-file. Returns None
    (so the guard stays UNVERIFIED) when the vault has no usable credentials."""
    try:
        user, pw = creds()
    except Exception:
        return None
    if not user or not pw:
        return None
    fd, path = tempfile.mkstemp(prefix='kh-auth-', suffix='.txt')
    try:
        os.write(fd, ('%s:%s' % (user, pw)).encode())
    finally:
        os.close(fd)
    os.chmod(path, 0o600)
    return path


PLANNED_MINUTE = None


def _now_cairo():
    try:
        from zoneinfo import ZoneInfo
        return datetime.datetime.now(ZoneInfo('Africa/Cairo'))
    except Exception:
        return datetime.datetime.now()


def _wait_seconds(now):
    """Seconds to wait so the publish minute is not :00/:15/:30/:45. 0 when already clean.

    21:30:04 -> 58s (the next clean minute is 21:31). 21:44:59 -> 0 (21:44 is clean).
    The cap is 62s: a rounded minute can only cost one minute of waiting.
    """
    if now.minute % 15:
        return 0
    return 60 - now.second + 2


def publish_minute():
    """The intended publish minute on the site clock (Africa/Cairo), 'YYYY-MM-DD HH:MM'.

    --post-date wins when the caller set one (that is the planned minute); otherwise the
    publish happens now, so now is the minute the guard must judge."""
    if PLANNED_MINUTE:
        return str(PLANNED_MINUTE).replace('T', ' ')[:16]
    now = _now_cairo()
    # Mohamed forbids :00/:15/:30/:45 as a publish minute. v1.1.9 (10 Dec, after 16083 went live
    # at 21:30:04): the old code rewrote the minute to now-1 and handed that to the guard, so the
    # guard passed a minute the site never used. A publish that lands on a rounded minute now
    # WAITS for the next minute boundary (at most 62 seconds) and publishes on a clean minute.
    # It never reports a minute other than the one it publishes on, and it never refuses.
    wait_s = _wait_seconds(now)
    if wait_s:
        print('NOTE: الدقيقة %s مستديرة (ممنوع :00/:15/:30/:45) - هنستنى %d ثانية وننشر على أول دقيقة نظيفة.'
              % (now.strftime('%H:%M'), wait_s), flush=True)
        time.sleep(wait_s)
        now = _now_cairo()
    if now.minute % 15 == 0:
        # The clock came back onto a rounded minute while we waited (NTP step). Doubt is a delay.
        now = now.replace(second=0, microsecond=0) + datetime.timedelta(minutes=1)
        print('NOTE: الساعة رجعت على دقيقة مستديرة بعد الانتظار - النشر على %s.'
              % now.strftime('%H:%M'), flush=True)
    return now.strftime('%Y-%m-%d %H:%M')


def planned_slot():
    """The planned publish slot as a datetime, or None when no --post-date was given.

    v1.1.27 (Main, 13 Dec 06:51): the spacing check must judge the SLOT the desk planned,
    not the minute the tool happens to run on. A draft for a later slot was refused because
    the gap was measured against 'now'."""
    if not PLANNED_MINUTE:
        return None
    # v1.1.33 (Main, 13 Dec 15:11): keep the SECONDS. Truncating to [:16] measured 22:58:44 as
    # 22:58:00 - 44 seconds lost, which is not marginal against a 660/840 s floor.
    raw = str(PLANNED_MINUTE).replace('T', ' ').strip()
    for fmt, n in (('%Y-%m-%d %H:%M:%S', 19), ('%Y-%m-%d %H:%M', 16)):
        try:
            return datetime.datetime.strptime(raw[:n], fmt)
        except ValueError:
            continue
    return None


def gate_when(post):
    """v1.1.33 (Main, 13 Dec 15:11): the slot the spacing check must judge.

    --post-date wins. Otherwise a `future` post is measured on its OWN scheduled date with its
    seconds, not on the minute the tool happens to run: a dry run on a scheduled post used to
    compare it with 'now' and report a collision that does not exist. A published post (a
    correction) keeps measuring now.
    """
    planned = planned_slot()
    if planned is not None:
        return planned
    if (post or {}).get('status') == 'future':
        raw = str(post.get('date') or '').replace('T', ' ').strip()
        for fmt, n in (('%Y-%m-%d %H:%M:%S', 19), ('%Y-%m-%d %H:%M', 16)):
            try:
                return datetime.datetime.strptime(raw[:n], fmt)
            except ValueError:
                continue
    return None

def _sched_args(post):
    """v1.1.4 (Main, 10 Dec 09:37): a scheduled post carries the publish slot on its review
    line, and at create time that slot is in the future. The gate read it as a wrong clock
    and refused, so the post stayed a draft every time. kh_review_gate has told a planned
    slot from a wrong one since v1.5 (--scheduled --slot) but nothing ever passed the flags.
    Only a post the site reports as `future` gets them; an ordinary publish is checked
    exactly as before."""
    if (post or {}).get('status') != 'future':
        return []
    raw = (post.get('date') or '')
    try:
        slot = datetime.datetime.strptime(raw[:16].replace('T', ' '), '%Y-%m-%d %H:%M')
    except ValueError:
        return []
    return ['--scheduled', '--slot', slot.strftime('%Y-%m-%d %H:%M')]


STAMP_TOKEN = '{{STAMP}}'


STAMP_LANGS = ('ar', 'en', 'fr')
_MON = {
    'ar': ('', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس',
           'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'),
    'fr': ('', 'janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
           'septembre', 'octobre', 'novembre', 'décembre'),
    'en': ('', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
           'September', 'October', 'November', 'December'),
}


def stamp_value(lang, dt=None):
    """The {{STAMP}} value in the post's own language, as the site writes it (kh_stamp_when).

    v1.1.16 (Main, 11 Dec 13:43): v1.1.15 wrote one Arabic 12-hour time with no date, which the
    review gate rejects for any non-Arabic post and closed the fr / en / us desks. The language
    is required; there is no default.
    """
    if lang not in STAMP_LANGS:
        raise ValueError('stamp_value needs a language in %r, got %r' % (STAMP_LANGS, lang))
    dt = dt or datetime.datetime.now()
    d, m, y = dt.day, dt.month, dt.year
    if lang == 'fr':
        return '%d %s %d, %02d:%02d' % (d, _MON['fr'][m], y, dt.hour, dt.minute)
    if lang == 'en':
        return '%d %s %d, %02d:%02d EET' % (d, _MON['en'][m], y, dt.hour, dt.minute)
    h12 = dt.hour % 12 or 12
    return '%d %s %d، %d:%02d %s' % (d, _MON['ar'][m], y, h12, dt.minute,
                                     'ص' if dt.hour < 12 else 'م')


def fill_stamp(text, lang, dt=None):
    """Replace {{STAMP}} with the full, language-correct date. lang must be known.

    v1.1.16: an unknown language raises here and the caller stops before touching the post.
    """
    if not text or STAMP_TOKEN not in text:
        return text
    return text.replace(STAMP_TOKEN, stamp_value(lang, dt))


def _post_lang(post):
    """ar / en / fr read from the post itself, or None when it cannot be read (v1.1.15).

    A DRAFT's link is https://khafqa.com/?p=16853 with no /fr/ prefix, so every draft was read
    as Arabic and the gate applied the 14-minute same-language floor instead of the 12-minute
    site floor. Order: meta _kh_lang -> slug prefix (fr-/en-) -> link prefix -> None.
    """
    meta = post.get('meta') or {}
    if isinstance(meta, dict):
        for k in ('_kh_lang', 'kh_lang'):
            v = meta.get(k)
            if isinstance(v, str) and v.strip().lower() in ('ar', 'en', 'fr'):
                return v.strip().lower()
    slug = (post.get('slug') or '').strip().lower()
    m = re.match(r'^(en|fr)[-_]', slug)
    if m:
        return m.group(1)
    link = (post.get('link') or '')
    m = re.search(r'khafqa\.com/(en|fr)(?:/|$)', link)
    if m:
        return m.group(1)
    # v1.1.24-p2 (Main, 12 Dec 2026): 834 of 1,711 published posts carry no _kh_lang at all.
    # Arabic is the site default and the admin publisher deletes the key for Arabic on purpose
    # (inc-svc2.php:1211), so an empty value is the normal Arabic state, not a missing one.
    # A draft link is ?p=<id> with no language signal, so an Arabic draft read as None and the
    # language gate refused it in the middle of publishing. Root or a country path IS Arabic.
    if re.search(r'khafqa\.com/(?:sa|ae|kw|om|jo|ma)(?:/|$)', link) or re.search(r'khafqa\.com/(?:\?|$)', link):
        return 'ar'
    return None



# v1.1.17 (Main, 11 Dec 2026): the language path a post must land in, and the check that it did.
# A draft's link is always ?p=<id>, so the path can only be verified after the status flip; a
# post on the root or in another desk's path is a silent penalty, not a cosmetic bug.
COUNTRY_PATH = {39: '', 17: 'jo', 18: 'ma', 11: 'sa', 12: 'ae', 13: 'kw', 14: 'om',
                41: 'en', 42: 'en', 43: 'en', 44: 'en'}
# v1.1.18 (Main, 11 Dec 23:11): the segments a link can start with. An Egyptian post belongs
# on the root, so its expected segment is '' - and the first path segment of a root permalink
# is the SLUG, not ''. Comparing got == '' therefore failed on every Egyptian post.
KNOWN_SEGMENTS = set(v for v in COUNTRY_PATH.values() if v) | {'en', 'fr'}


def _path_segment(link):
    if not link or 'khafqa.com' not in link:
        return '?'
    rest = link.split('khafqa.com', 1)[-1]
    if rest.startswith('/?'):
        return '?'
    return rest.strip('/').split('/')[0]


def _expected_path(lang, country_ids):
    """The first path segment this post must sit in. Unknown is refused, never defaulted."""
    if lang == 'fr':
        return 'fr'
    if lang == 'en':
        return 'en'
    if lang == 'ar':
        ids = [i for i in (country_ids or []) if isinstance(i, int)]
        if len(ids) != 1:
            return None
        return COUNTRY_PATH.get(ids[0])
    return None


def check_published_path(post_id, lang, country_ids, out):
    """Report where the published post landed. NEVER a failure code (main, 11 Dec 23:11).

    This runs AFTER the status flip, so the post is already live. A non-zero exit here would
    tell the desk "failed" about a post that published, and the desk's retry is a duplicate -
    the most dangerous defect in the stack. So every problem is a loud warning plus a recorded
    reason, and the exit is always 0.

    v1.1.18 fixes three measured cases:
      * Egypt (country 39) belongs on the root, so the expected segment is '' - and the first
        path segment of a root permalink is the slug. 17291/17269/17131/16834/16750 all failed.
      * an Arabic post with no country term is allowed by the standards (section 16), so it is
        a warning, not a stop (16837).
      * an unknown language is reported, never defaulted to a path.
    No automatic repair: re-POSTing `country` on a live post to move a permalink is a silent
    site edit driven by this tool's own expectation, and with the root bug it would have fired
    on every Egyptian post.
    """
    exp = _expected_path(lang, country_ids)
    if exp is None:
        print('PATH WARN: مسار البوست %s مش معروف (lang=%r, country=%r) - مش بنفترض مسار، '
              'والبوست منشور. الديسك يراجع مساره.' % (post_id, lang, country_ids))
        out['path_check'] = {'expected': None, 'lang': lang, 'country': country_ids}
        return 0
    s, p = api('/wp/v2/posts/%d?context=edit&_fields=id,link,country' % post_id)
    if s != 200:
        print('PATH WARN: مقدرتش أقرا لينك البوست %s بعد النشر (HTTP %s).' % (post_id, s))
        out['path_check'] = {'expected': exp, 'read': s}
        return 0
    got = _path_segment(p.get('link', ''))
    out['path_check'] = {'expected': exp, 'got': got}
    if exp == '':
        ok = got not in KNOWN_SEGMENTS
    else:
        ok = (got == exp)
    if ok:
        return 0
    print('PATH WARN: البوست %s نزل على /%s/ والمفروض /%s/ - البوست منشور، ومساره محتاج مراجعة '
          'من الديسك (مفيش تصليح تلقائي).' % (post_id, got, exp or 'الروت'))
    return 0


def spacing_gate(post, out, when=None):
    """v1.1.5 (Main, 10 Dec 11:56): the publish path must measure the gap itself.

    Why: kh_review_gate never measured spacing, and kh_publish ran only the gate and the guard,
    so nothing on the desk side measured it at all - the server plugin was the only thing left,
    and it let 15902 11:49:37 -> 15915 11:52:48 through at 3.2 minutes. Main's rule: a check that
    cannot read its input defers, it never passes. Exit 0 here means the gap was measured and is
    clean; anything else stops the publish.
    """
    sp = need_file('spacing', 'kh_spacing_check.py')
    if not sp:
        return 7
    u, _ = creds()
    vault = (CFG.get('vault') or '').rstrip('/')
    slot = (when or datetime.datetime.now().replace(microsecond=0)).strftime('%Y-%m-%dT%H:%M:%S')
    lang = _post_lang(post)
    if lang is None:
        # v1.1.17 (Main, 11 Dec): unknown is not Arabic and it is not a WARN. A missing language
        # used to fall back to the 14-minute same-language floor and close a slot nobody could
        # explain. Refused with a code instead.
        print('STOP: لغة البوست %s مش معروفة (مفيش _kh_lang، ولا سلَغ en-/fr-، ولا لينك /en//fr/). '
              'مفيش نشر ومفيش أرضية مفترضة - ظبّط _kh_lang أو السلَغ.' % post.get('id'),
              file=sys.stderr)
        out['lang'] = None
        return 4
    out.setdefault('lang', lang)
    # v1.1.32 (Main, 13 Dec 15:09): kh_spacing_check v5.13 requires --post-id, otherwise it
    # refuses to run (it cannot tell the post being published from another desk's). Without this
    # the whole publish path stopped on ERROR.
    print('MEASURED AT: %s (post status %s) - the gap is judged on this second.'
          % (slot.replace('T', ' '), (post or {}).get('status') or '?'))
    cmd = [sys.executable, sp, lang, '--at', slot,
           '--post-id', str(post.get('id') or 0),
           '--user', u, '--password-file', vault + '/password']
    code, txt = run(cmd)
    out['spacing'] = {'exit': code, 'output': txt.strip().splitlines()[:6]}
    print(txt.strip())
    # Main, 10 Dec 11:58: belt and braces. Refuse on the word WAIT even if the exit code says 0,
    # so a future spacing tool that prints a warning but exits clean cannot reopen this hole.
    if 'WAIT' in (txt or '').upper():
        print('REFUSED: the spacing check printed WAIT - nothing published (exit code was %d).'
              % code, file=sys.stderr)
        return 7
    if code == 0:
        return 0
    if code == 1:
        print('REFUSED: the gap to the previous post is under 11 minutes - nothing published.',
              file=sys.stderr)
        return 7
    print('REFUSED: the spacing check could not read the last post (exit %d). Doubt is a delay, '
          'not a pass - nothing published.' % code, file=sys.stderr)
    return 7


def resolve_country(post):
    """The post's country ids: the taxonomy first, then the meta, then nothing (v1.1.21).

    Main, 12 Dec 00:30: 3413 had term 13 in the taxonomy and None in _kh_country. A guard that
    reads only the meta warns about a post whose country is perfectly clear - and a meta that
    disagrees with the taxonomy is the worse case. The taxonomy wins; the meta is the fallback.
    """
    ids = [i for i in (post.get('country') or []) if isinstance(i, int)]
    if ids:
        return ids, 'taxonomy'
    m = (post.get('meta') or {}).get('_kh_country')
    if isinstance(m, int):
        return [m], 'meta'
    if isinstance(m, str) and m.strip().isdigit():
        return [int(m.strip())], 'meta'
    if isinstance(m, (list, tuple)):
        got = [int(x) for x in m if str(x).strip().isdigit()]
        if got:
            return got, 'meta'
    return [], 'none'


def gate_and_guard(post, body, author_name, out, excerpt=None):
    """Run both checks on the exact body that will be published. Returns exit code or 0."""
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as f:
        f.write(body)
        tmp = f.name
    try:
        gate = need_file('gate', 'kh_review_gate.py')
        if not gate:
            return 4
        guard = need_file('guard', 'kh_pub_guard.py')
        if not guard:
            return 4
        code, txt = run([sys.executable, gate, tmp, '--author', author_name,
                         '--expect-modified', post['modified']] + _sched_args(post))
        out['gate'] = {'exit': code, 'output': txt.strip().splitlines()[:6]}
        print(txt.strip())
        if code != 0:
            print('REFUSED: kh_review_gate did not pass - nothing published', file=sys.stderr)
            return 1
        media = post.get('featured_media') or 0
        if not media:
            print('REFUSED: post has no featured_media - no publishing without a cover', file=sys.stderr)
            return 3
        # Main, 9 Dec 10:31: pub_guard v1.7.6 lead check. The excerpt is the exact value stored on the
        # post (the one the theme prints as the lead), read from the same REST object we publish.
        # Main, 9 Dec 10:33: --create passes the exact variable it put in the payload;
        # --post falls back to the excerpt stored on the post itself.
        if excerpt is None:
            excerpt = ((post.get('excerpt') or {}).get('raw')) or ''
        excerpt = (excerpt or '').strip()
        # Main, 9 Dec 10:42: never pass an empty --excerpt. An empty value is how a flag gets
        # swallowed by the next argument, so an empty excerpt is a STOP, not a flag.
        if not excerpt:
            print('STOP: البوست مفيهوش excerpt - لازم excerpt يدوي 20-25 كلمة مختلف عن الليد '
                  'قبل النشر (مفيش نشر من غير excerpt)', file=sys.stderr)
            return 4
        cmd = [sys.executable, guard, tmp, '--excerpt', excerpt, '--require-excerpt',
               '--post-id', str(post['id']), '--featured-media', str(media), '--json']
        # v1.1.20 (Main, 12 Dec 00:24): the desk's own profile goes to the guard, so the ownership
        # check added in v1.8.29 runs on every publish path instead of warning that no desk was
        # declared. guard_supports() is checked first so an older guard cannot fail on the flag.
        _desk = (DESK or '').strip()
        if _desk and guard_supports(guard, '--desk'):
            _cid, _src = resolve_country(post)
            out['country_source'] = _src
            _log = os.path.join(tempfile.gettempdir(), 'kh_desk_ownership.log')
            cmd += ['--desk', _desk, '--post-country', ','.join(str(i) for i in _cid),
                    '--post-lang', (_post_lang(post) or ''), '--desk-log', _log]
            print('desk ownership: %s · country from %s (%s) · log %s'
                  % (_desk, _src, ','.join(str(i) for i in _cid) or '-', _log))
        # Main, 9 Dec 10:41: guard v1.7.7 can read /media/<id> with the desk's credentials
        # (--auth-file, or --auth-user/--auth-pass), which is what makes the cover check work on a
        # draft. The credentials come from the same vault; they go in a 0600 temp file, never argv.
        authfile = None
        try:
            if guard_supports(guard, '--auth-file'):
                authfile = auth_file()
                if authfile:
                    cmd += ['--auth-file', authfile]
            elif guard_supports(guard, '--auth-user'):
                _u, _p = creds()
                cmd += ['--auth-user', _u, '--auth-pass', _p]
            # Main, 10 Dec 21:44: the guard's minute check is about the PLANNED publish minute,
            # not the draft's stored creation date. Passing post['date'] made every draft created
            # on a rounded minute (20:15, 21:30) permanently unpublishable.
            date = publish_minute()
            if date:
                cmd += ['--post-date', date]
            code, txt = run(cmd)
        finally:
            if authfile:
                try:
                    os.unlink(authfile)
                except OSError:
                    pass
        verdict = {}
        for line in reversed(txt.strip().splitlines()):
            line = line.strip()
            if line.startswith('{'):
                try:
                    verdict = json.loads(line)
                except ValueError:
                    pass
                break
        fm = verdict.get('featured_media') or {}
        # Main, 9 Dec 10:39: an anonymous /media/<id> answers 401 while the post is unpublished, so
        # the guard can come back unverified on a brand-new draft even when the cover is correctly
        # attached. We hold the desk's credentials, so we settle it here with an authenticated read.
        if fm.get('state') in ('unverified', 'unknown', None):
            authed = authed_media_state(post['id'], media)
            if authed:
                fm.update(authed)
        out['guard'] = {'exit': code, 'verdict': {'ok': verdict.get('ok'),
                                                  'featured_media': {k: fm.get(k) for k in
                                                                     ('state', 'reason', 'media_id', 'post_parent', 'exempt')}}}
        print('kh_pub_guard', verdict.get('version', ''), '|', 'OK' if verdict.get('ok') else 'REJECTED',
              '| featured media:', fm.get('state', '-'))
        if fm.get('reason'):
            print('   ', fm['reason'])
        if code != 0:
            print('REFUSED: kh_pub_guard did not pass - nothing published', file=sys.stderr)
            return 2
        # Main, 9 Dec 08:30: media attached to a DIFFERENT post (guard state
        # 'wrong_parent' on v1.7.2) is a hard stop here - it can steal another post's
        # cover. Missing args / zero media keep their current behaviour.
        parent = fm.get('post_parent')
        if fm.get('state') == 'wrong_parent':
            print('REFUSED: featured media %s belongs to post %s, not %s - nothing published'
                  % (fm.get('media_id'), parent, post['id']), file=sys.stderr)
            return 2
        # v1.1.5 (Main, 10 Dec 11:56) kept in v1.1.6: measure the gap here, on the desk side,
        # before anything goes live. The server plugin alone let 3.2 minutes through once.
        sp_code = spacing_gate(post, out, gate_when(post))
        if sp_code:
            return sp_code
        return 0
    finally:
        os.unlink(tmp)


def post_checks(post, body, out):
    """The three checks --post used to skip (v1.1.20). Returns an exit code or 0."""
    # 1. meta pre-flight: an empty _kh_* key wipes the theme meta on a live post.
    _miss = meta_preflight(post.get('meta') or {}, body)
    if _miss:
        print('STOP: مفتاح ميتا فاضي: %s - البوست مش هيتنشر بمفتاح فاضي (بيمسح ميتا الثيم).'
              % ', '.join(_miss), file=sys.stderr)
        if '_td_credit' in _miss:
            print('  لو سطر الكريدت مكتوب في المتن خلاص (بلوك kh-credit أو فقرة «صورة الغلاف: …» '
                  'قبل سطر المراجعة) سيب الميتا فاضية.', file=sys.stderr)
        return 4
    out['meta_preflight'] = 'ok'
    # 1b. the source must be visible in the body (v1.1.29, Main 13 Dec 10:57).
    # v1.1.31: the decision lives in source_verdict() so --selftest can exercise it.
    _verdict, _detail = source_verdict(post, body)
    if _verdict == 'stop':
        print('STOP: مفيش لينك مصدر رسمي جوه المتن. المصدر في _td_src لوحده مش كفاية — '
              'القارئ وجودل لازم يشوفوه. حط لينك المصدر الرسمي كـ<a href> في المتن وأعد.'
              + (('  (%s)' % _detail) if _detail else ''), file=sys.stderr)
        return 5
    if _verdict == 'match-exempt':
        print('WARN: البوست ده تغطية ماتش (رياضة + مسابقة + جولة) — مفيش لينك مصدر في المتن، '
              'بيمرق بتحذير مش برفض. يفضل إضافة لينك رسمي.')
        out['body_source'] = 'match-exempt'
    else:
        out['body_source'] = _detail
    # 2. credit guard on the exact body - the same tool pub_one runs before publishing.
    cg = _pkg('kh_credit_guard.py')
    if cg and os.path.exists(cg):
        with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as f:
            f.write(body)
            tmp = f.name
        try:
            code, txt = run([sys.executable, cg, tmp])
            out['credit_guard'] = {'exit': code, 'output': txt.strip().splitlines()[:4]}
            print('CREDIT GUARD exit', code)
            for line in (txt or '').strip().splitlines()[:4]:
                print('  ', line)
            if code != 0:
                print('REFUSED: kh_credit_guard did not pass - nothing published', file=sys.stderr)
                return 3
        finally:
            try:
                os.unlink(tmp)
            except OSError:
                pass
    else:
        print('WARN: kh_credit_guard مش موجود على القرص - فحص الكريدت مش متشغّل')
    # 3. country: a post with no country term lands on the root and leaves its market lists.
    ids, _src = resolve_country(post)
    out['country_source'] = _src
    if not ids:
        print('WARN: البوست من غير country term - مش هيظهر في قوايم البلد. لو ده مقصود (تقنية أو '
              'محتوى عام) كمّل؛ لو لأ، ظبّط البلاد قبل النشر.')
    out['country'] = ids
    return 0


def _read_media_description(mid):
    """Current media description text, or '' when it cannot be read."""
    import re as _re
    s, r = api('/wp/v2/media/%d?context=edit&_fields=id,description' % mid)
    if s != 200:
        return ''
    try:
        d = json.loads(r).get('description') or {}
    except Exception:
        return ''
    if isinstance(d, dict):
        return (d.get('raw') or d.get('rendered') or '')
    return str(d)


def merge_pubver(existing, ver):
    """Keep every part of the description except an old kh_pub_ver token, then add the new one."""
    import re as _re
    base = _re.sub(r'\s*\|?\s*kh_pub_ver\s+\S+', '', existing or '').strip(' |')
    tok = 'kh_pub_ver %s' % ver
    return (base + ' | ' + tok) if base else tok


def stamp_pubver(post_id, mid, out):
    """v1.1.22 (Main, 12 Dec 06:54): write the publisher's own version on the cover media row.

    Why the media row and not the post: the site exposes only the meta keys it registers, so a
    new `_kh_pub_ver` key would be stored and invisible over REST; and any post write after the
    publish moves `modified`, which is what the review line prints. The media `description` is a
    core field, public on REST, and never shown to a reader (the attachment page 200s straight
    to the image file).

    Never blocks: every failure prints a WARN and the exit code is untouched.
    """
    if not mid:
        print('PUBVER: مفيش featured_media - الختم ما اتكتبش (البوست منشور، مش فشل)')
        out['pubver'] = {'version': PUBVER, 'media': 0, 'ok': False, 'why': 'no featured_media'}
        return
    # 13 Dec 10:09 (Main 2026-12-12 22:17): this used to WRITE the description outright, which
    # deleted the cover tool's own «layout: … | photo_src: …» line. Merge instead: keep the
    # existing description, replace only the kh_pub_ver token.
    _existing = _read_media_description(mid)
    if _existing and 'layout:' not in _existing:
        # 13 Dec 10:10 (Main 2026-12-12 22:17): the caption must always carry the layout line.
        # A caption without it means the cover skipped the generator's own description.
        print('PUBVER WARN: وصف الميديا %s مفيهوش «layout:» — الكابشن ناقص' % mid)
        out['pubver_layout_missing'] = True
    desc = merge_pubver(_existing, PUBVER)
    s, r = api('/wp/v2/media/%d' % mid,
               json.dumps({'description': desc}).encode())
    ok = (s == 200)
    out['pubver'] = {'version': PUBVER, 'media': mid, 'ok': ok, 'http': s}
    if ok:
        print('PUBVER %s on media %s' % (PUBVER, mid))
    else:
        print('PUBVER WARN: ختم الميديا %s فشل (HTTP %s) - البوست منشور، الختم ناقص'
              % (mid, s))


def topics_check(topics, lang=None):
    """v1.1.24 (Main, 12 Dec 2026): WordPress never validates kh_topic ids. An id that does not
    exist, or one that belongs to another taxonomy, is dropped silently and the create still
    answers 201 - the post then publishes with no topic and the desk thinks it is done. So the
    taxonomy is read BEFORE the payload is sent, and any id that is not there is a STOP.
    Returns (terms, error)."""
    s, terms = api('/wp/v2/kh_topic?per_page=100&_fields=id,slug,name')
    if s != 200 or not isinstance(terms, list):
        return None, ('STOP: مش قادر أقرا kh_topic (HTTP %s) - الفحص مقفول، مفيش إنشاء.' % s)
    have = {int(t['id']): t for t in terms}
    missing = [i for i in topics if int(i) not in have]
    if missing:
        pool = [t for t in terms if lang is None or str(t.get('slug', '')).startswith(lang + '-')]
        pool.sort(key=lambda t: t['name'])
        avail = '\n'.join('  %s = %s (%s)' % (t['id'], t['name'], t['slug']) for t in pool)
        return None, ('STOP: --topic فيه ids مش موجودة في kh_topic: %s\n'
                      'المتاح%s:\n%s'
                      % (', '.join(str(m) for m in missing),
                         '' if lang is None else (' للغة ' + lang), avail))
    return [have[int(i)] for i in topics], None


def publish(post_id, out, dry=False, keep_draft=False, excerpt=None, topics=None):
    # v1.1.1: no gate, no guard -> stop before the first request, not after two reads.
    _miss_tool = require_tools()
    if _miss_tool:
        print('STOP: الباقة ناقصة أداة (gate/guard) - مفيش أي طلب شبكة ومفيش نشر.',
              file=sys.stderr)
        return _miss_tool
    s, post = api('/wp/v2/posts/%d?context=edit&_fields=%s' % (post_id, POST_FIELDS))
    if s != 200:
        fail('READ', s, post)
        return 4
    # v1.1.34 (Main, 13 Dec 15:14): a scheduled post is NOT published with --post. It goes live
    # by itself at its slot, and any PATCH on it moves `modified`, which re-runs the spacing gate
    # and reschedules it (15307: 18:34:30 -> 18:49:30). kh_pub_guard blocks that on purpose. Say
    # it here, in the desk's own language, instead of letting the guard answer a vague REJECTED.
    if (post.get('status') or '') == 'future' and not globals().get('FORCE_SCHEDULED'):
        _slot = (post.get('date') or '')[:19].replace('T', ' ')
        print('STOP: البوست %s مجدول (future) على السلوت %s - مش بيتنشر بـ--post.' % (post_id, _slot),
              file=sys.stderr)
        print('      البوست بينشر لوحده في معاده. أي PATCH عليه بيحرّك modified وبيعيد جدولته '
              '(15307: 18:34:30 بقى 18:49:30).', file=sys.stderr)
        print('      عايز سلوت تاني؟ kh_reserve (flip) هو المسار، مش --post. '
              'عايز تعدّل المحتوى؟ استنى لحد ما ينشر.', file=sys.stderr)
        out['scheduled'] = {'id': post_id, 'slot': _slot, 'action': 'refused-by-design'}
        return 5
    s, user = api('/wp/v2/users/%d?_fields=name' % post['author'])
    if s != 200:
        fail('AUTHOR READ', s, user)
        return 4
    author_name = user.get('name', '').strip()
    # v1.1.26: --topic is honoured on --post too (the path every desk publishes with) and is
    # checked against the live taxonomy BEFORE anything is written.
    if topics:
        _pl = _post_lang(post)
        if _pl == 'ar':
            print('STOP: --topic ممنوع على بوست عربي - مفيش terms عربية في kh_topic.', file=sys.stderr)
            return 4
        _tk_terms, _tk_err = topics_check(topics, _pl)
        if _tk_err:
            print(_tk_err, file=sys.stderr)
            return 4
        out['kh_topic_planned'] = [int(t['id']) for t in _tk_terms]
    out['post'] = post_id
    out['author'] = author_name
    out['version'] = VERSION
    body = post['content']['raw']
    stamp_pending = STAMP_TOKEN in body
    if stamp_pending:
        # v1.1.16: the language is resolved BEFORE any substitution, and an unknown language
        # stops the publish. Nothing is written to the post yet.
        stamp_lang = _post_lang(post)
        if stamp_lang is None:
            print('STOP: البوست فيه {{STAMP}} واللغة مش معروفة (مفيش _kh_lang، ولا سلَغ en-/fr-، '
                  'ولا لينك /en//fr/). مش بنفترض عربي - النشر واقف.', file=sys.stderr)
            return 4
        out['stamp_lang'] = stamp_lang
        body = fill_stamp(body, stamp_lang)
        print('STAMP: token -> %s (%s) - substituted in memory, not saved yet'
              % (stamp_value(stamp_lang), stamp_lang))
    # v1.1.20 (Main, 12 Dec 00:24): --post used to skip three checks the create path had, so a
    # desk publishing an existing draft heard nothing about its credit, its meta, or its country.
    # They run here, on the same body that goes out, before the gate.
    _pc = post_checks(post, body, out)
    if _pc:
        return _pc
    code = gate_and_guard(post, body, author_name, out, excerpt=excerpt)
    if code:
        return code
    dup, dup_err = duplicate_check(post, out)
    if dup_err:
        print('STOP: فحص التكرار ما قدرش يقرأ الموقع - الفحص مقفول (exit 7). %s' % dup_err,
              file=sys.stderr)
        return 7
    if dup:
        print('STOP: فيه مقال تاني بنفس الموضوع على الموقع — مفيش نشر. %s' % dup, file=sys.stderr)
        return 7
    if dry or keep_draft:
        # v1.1.18 (Main, 11 Dec 23:02): --dry writes NOTHING. This return sits ABOVE the STAMP
        # SAVE, because that save is a real POST and it used to run before this line: a dry run
        # on a draft holding {{STAMP}} wrote the substituted body into the draft. The checks
        # above still ran on the substituted body in memory, so dry still tests what a publish
        # would do.
        print('checks passed; post left as %s (dry/keep-draft)' % post['status'])
        out['status'] = post['status']
        return 0
    if stamp_pending:
        # the checks passed on the substituted body, so saving it now cannot leave a half-fixed
        # post behind. The publish POST that follows only sends the status.
        s2, r2 = api('/wp/v2/posts/%d' % post_id, json.dumps({'content': body}).encode())
        if s2 != 200:
            fail('STAMP SAVE', s2, r2)
            return 4
        print('STAMP: saved after the checks')
    if post['status'] == 'publish':
        print('already published; checks passed')
        out['status'] = 'publish'
        stamp_pubver(post_id, post.get('featured_media'), out)
        return 0
    _queued_date = None
    if post['status'] == 'future':
        # v1.1.28 (Main, 13 Dec 07:00): a queued post must be publishable by --post. Until now
        # this branch printed SCHEDULED and returned, so a `future` post could never be flipped
        # - and with the new rule (a reservation is saved as `future`) that is every post.
        # The queued slot becomes the publish date; the POST below does the flip and verifies it.
        _queued_date = (post.get('date') or '')[:19]
        when = (post.get('date') or '')[:16].replace('T', ' ')
        print('SCHEDULED %s - flipping the queued post to publish on its own slot' % when)
        out['was_scheduled_for'] = post.get('date')
    # v1.1.27 (Main, 13 Dec 06:51): send the planned slot as `date`. Without it the post
    # went live on the draft's own date (18519: published 06:44, date 06:25) and the
    # review line then read the draft time. The slot is what the desk planned.
    _pub_when = planned_slot()
    if _pub_when is None and _queued_date:
        try:
            _pub_when = datetime.datetime.strptime(_queued_date.replace('T', ' ')[:16], '%Y-%m-%d %H:%M')
        except ValueError:
            _pub_when = None
    if _pub_when is None:
        _pub_when = datetime.datetime.strptime(publish_minute(), '%Y-%m-%d %H:%M')
    _pub_date = _pub_when.strftime('%Y-%m-%dT%H:%M:%S')
    _pub_body = {'status': 'publish', 'date': _pub_date}
    if topics:
        _pub_body['kh_topic'] = [int(x) for x in topics]
    s, r = api('/wp/v2/posts/%d' % post_id, json.dumps(_pub_body).encode())
    status_back = r.get('status') if isinstance(r, dict) else None
    out['publish'] = {'status_code': s, 'status': status_back}
    if s == 200 and status_back == 'future':
        # Main, 9 Dec 10:40: the spacing gate queues a new publish as `future`. That is success,
        # not a failure - and it is never posted a second time.
        when = ((r.get('date') or '')[:16]).replace('T', ' ')
        print('SCHEDULED %s - queued by the spacing gate, nothing re-posted' % when)
        out['status'] = 'future'
        out['scheduled_for'] = r.get('date')
        stamp_pubver(post_id, post.get('featured_media'), out)
        return 0
    if s != 200 or status_back != 'publish':
        fail('POST', s, r)
        return 5
    _date_back = (r.get('date') or '')
    _want = _pub_date.replace('T', ' ')[:16]
    _got = _date_back.replace('T', ' ')[:16]
    out['date_check'] = {'sent': _want, 'server': _got, 'match': (_want == _got)}
    if _want != _got:
        print('DATE MISMATCH: بعتنا %s والسيرفر حط %s - راجع السبيسينج قبل ما تعتبره منشور صح'
              % (_want, _got), file=sys.stderr)
    else:
        print('DATE OK: %s' % _got)
    link = r.get('link', '')
    out['link'] = link
    # v1.1.17 (Main, 11 Dec): the published post must sit in its own language path.
    _cid = [i for i in (r.get('country') or []) if isinstance(i, int)]
    _pc = check_published_path(post_id, _post_lang(post), _cid, out)
    if _pc:
        return _pc
    # a link that already carries a query string (?p=16853) turned '?cb=' into
    # '?p=16853?cb=...', the live check failed with exit 6 and the desk was told FAILED for a
    # post that had actually published.
    _sep = '&' if '?' in link else '?'
    code, html = public(link + _sep + ('cb=%d' % int(time.time())))
    out['live'] = {'status_code': code}
    if code != 200:
        # v1.1.19 (Main, 11 Dec 23:12): the post is already live here, so a non-200 cannot
        # mean "nothing happened". Exit 6 told the desk FAILED about a post that published,
        # and the desk's retry is a duplicate. Warn, record it, and keep the exit at 0. The
        # diagnostics below still run.
        print('LIVE WARN: البوست %s منشور، بس الصفحة رجّعت HTTP %s - ده مش فشل نشر، بس محتاج '
              'مراجعة: %s' % (post_id, code, link))
        out['live_check'] = {'status_code': code, 'published': True, 'needs_review': True}
    else:
        out['live_check'] = {'status_code': code, 'published': True, 'needs_review': False}
        print('PUBLISHED', post_id, link)
    # v1.1.24: read the topic back after the publish - a silent drop is a warning, not success.
    if topics:
        s5, _after = api('/wp/v2/posts/%d?context=edit&_fields=kh_topic' % post_id)
        _ab = [int(x) for x in (_after.get('kh_topic') or [])] if s5 == 200 else []
        out['kh_topic'] = _ab
        if sorted(_ab) != sorted(topics):
            print('TOPIC WARN بعد النشر: اتبعت %s والموقع بيقول %s - البوست %s منشور فعلاً '
                  'والـtopic مش متسجل. صلّحه.' % (topics, _ab, post_id), file=sys.stderr)
            return 8
    stamp_pubver(post_id, post.get('featured_media'), out)   # after the post is live, never before
    publish_date_check(post_id, out)
    review_line_after_publish(post_id, r.get('modified'), author_name, out)
    return 0



def _norm_title(t):
    t = re.sub(r'<[^>]+>', ' ', t or '')
    t = re.sub(r'[^\w\s]', ' ', t, flags=re.UNICODE)
    return re.sub(r'\s+', ' ', t).strip().lower()


def duplicate_check(post, out):
    """Main, 10 Dec 21:47 / 21:59: a live post on the same topic must stop the publish, not
    surface as a -2 slug after the fact.

    v1.1.8 (10 Dec 22:14, Main): the SLUG WARN was false on any slug ending in a year - the
    four digits read as a duplicate suffix. A 4-digit number in 1900-2099 is a year, not a -N.

    v1.1.7 (10 Dec 22:00, Main): two defects found on the live miss 6936/9563.
      (1) The title scan read `status=publish` only. It now reads publish + future + draft,
          because a queued post is a duplicate the moment it goes live, and a draft is one
          keystroke away from it.
      (2) Every read failed OPEN: a non-200, a non-list body or an empty title.raw silently
          skipped the signal and the publish went through. Reads now fail CLOSED - the caller
          gets an error and stops with exit 7. An unreadable site is not a clean site.
    Two hard signals only, so this cannot stop a publish on a guess: another post holding the
    same base slug, or another post whose title normalises to the same words.
    Returns (hit_description_or_None, error_or_None)."""
    slug = post.get('slug') or ''
    base = re.sub(r'-\d+$', '', slug)
    title = ((post.get('title') or {}).get('raw') or '')
    if not slug.strip() and not title.strip():
        return None, 'البوست اللي بننشره مالوش slug ولا عنوان مقروء - مفيش مقارنة تتاخد'
    hits = []
    if base:
        q = urllib.parse.quote(base)
        s, res = api('/wp/v2/posts?slug=%s&status=any&context=edit&_fields=id,slug,title,status,date,link' % q)
        if s != 200:
            return None, 'قراءة السلاج فشلت (HTTP %s) %s' % (s, str(res)[:160])
        if not isinstance(res, list):
            return None, 'قراءة السلاج رجعت شكل غلط: %s' % str(res)[:160]
        for x in res:
            if not ((x.get('title') or {}).get('raw')):
                return None, 'نتيجة السلاج %s جاية من غير عنوان - الفحص مقفول' % x.get('id')
        hits += [x for x in res if x.get('id') != post.get('id')]
    nt = _norm_title(title)
    if nt:
        q = urllib.parse.quote(title[:80])
        s, res = api('/wp/v2/posts?status%%5B%%5D=publish&status%%5B%%5D=future&status%%5B%%5D=draft'
                     '&search=%s&per_page=20&context=edit&_fields=id,slug,title,status,date,link' % q)
        if s != 200:
            return None, 'قراءة العناوين فشلت (HTTP %s) %s' % (s, str(res)[:160])
        if not isinstance(res, list):
            return None, 'قراءة العناوين رجعت شكل غلط: %s' % str(res)[:160]
        for x in res:
            if x.get('id') == post.get('id'):
                continue
            raw = (x.get('title') or {}).get('raw')
            if not raw:
                return None, 'نتيجة العنوان %s جاية من غير عنوان - الفحص مقفول' % x.get('id')
            if _norm_title(raw) == nt and x not in hits:
                hits.append(x)
    out['duplicate'] = [{'id': x.get('id'), 'slug': x.get('slug'), 'status': x.get('status'),
                         'date': x.get('date'), 'link': x.get('link'),
                         'title': ((x.get('title') or {}).get('raw') or '')[:90]} for x in hits]
    if not hits:
        return None, None
    x = hits[0]
    return ('%s (id %s) — %s — %s — %s' % (((x.get('title') or {}).get('raw') or '')[:70],
            x.get('id'), x.get('status'), (x.get('date') or '')[:10], x.get('link'))), None


def publish_date_check(post_id, out):
    """Main, 10 Dec 21:46: a post that goes live must carry the real publish time, and a slug
    ending in -N means another post holds the clean slug. Both are WARNs: the post is already
    live, so this reports rather than blocks."""
    s, p = api('/wp/v2/posts/%d?context=edit&_fields=id,date,status,slug' % post_id)
    if s != 200:
        fail('POST-PUBLISH DATE READ', s, p)
        out['date_check'] = {'checked': False}
        return
    now = datetime.datetime.now()
    date = p.get('date') or ''
    try:
        stale = abs((now - datetime.datetime.strptime(date, '%Y-%m-%dT%H:%M:%S')).total_seconds()) > 600
    except ValueError:
        stale = True
    slug = p.get('slug') or ''
    # v1.1.8 (Main, 10 Dec 22:14): a slug that ends in a plausible year is not a -N suffix.
    # 16139 raised SLUG WARN on "...-2026" although no post held a duplicate of it: the year
    # in the slug read as the number a duplicate suffix would carry.
    _sm = re.search(r'-(\d+)$', slug)
    dup = bool(_sm) and not (len(_sm.group(1)) == 4 and 1900 <= int(_sm.group(1)) <= 2099)
    out['date_check'] = {'checked': True, 'date': date, 'stale': stale, 'slug': slug, 'slug_suffix': dup}
    if stale:
        print('DATE WARN: the server date is %s but the post went live now (%s) - set post_date to the'
              ' real publish time' % (date.replace('T', ' ')[:16], now.strftime('%Y-%m-%d %H:%M')))
    if dup:
        print('SLUG WARN: slug %s ends in %s - another post holds the clean slug; check for a duplicate'
              % (slug, slug[slug.rfind('-'):]))


def review_line_after_publish(post_id, modified, author_name, out):
    """Main, 9 Dec 10:45 (FR report): the gate runs BEFORE the POST and publishing moves
    `modified`, so the pre-publish comparison is not the real one. Re-read the saved post and
    re-check the review line against the modified the server returned.

    Graduated rollout: WARN only today. It becomes a hard stop tomorrow only if there are no
    false alarms - and that flip is Main's call, not this script's.
    """
    s, post = api('/wp/v2/posts/%d?context=edit&_fields=id,modified,content,author,date,status' % post_id)
    if s != 200:
        fail('POST-PUBLISH READ', s, post)
        out['review_line'] = {'checked': False}
        return
    now_modified = post.get('modified') or modified or ''
    gate = need_file('gate', 'kh_review_gate.py')
    if not gate:
        out['review_line'] = {'checked': False}
        return
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as f:
        f.write((post.get('content') or {}).get('raw') or '')
        tmp = f.name
    try:
        code, txt = run([sys.executable, gate, tmp, '--author', author_name,
                         '--expect-modified', now_modified] + _sched_args(post))
    finally:
        os.unlink(tmp)
    out['review_line'] = {'checked': True, 'exit': code, 'modified': now_modified,
                          'output': txt.strip().splitlines()[:4]}
    if code == 0:
        print('REVIEW LINE OK after publish (modified %s)' % now_modified[:16].replace('T', ' '))
    else:
        # WARN today. Never blocks - the post is already live.
        print('REVIEW LINE WARN after publish (WARN only today, not a stop): modified %s'
              % now_modified[:16].replace('T', ' '))
        for line in txt.strip().splitlines()[:2]:
            print('   ', line[:200])


META_REQUIRED = ('_kh_title', '_kh_kw', '_kh_desc', '_td_src', '_td_credit')


# v1.1.1 (Main, 10 Dec 08:23): `--country` is required on --create. 15606 reached the site with
# no country term and landed on the ROOT with an encoded Arabic slug; the payload built here
# never carried the taxonomy. The map is the one rest_publish already validates against
# (SCOPE_ID), so a desk can write the code it knows and the tool sends the term id.
# v1.1.3 (Main, 10 Dec 08:34): read live from https://khafqa.com/wp-json/wp/v2/country
# (11 terms). v1.1.2 carried only the seven Arabic-market codes, so the EN and FR desks could
# not create a post at all. A raw term id is still accepted; the error prints this whole table.
COUNTRY_TABLE = [
    (39, 'eg', 'مصر'), (17, 'jo', 'الأردن'), (18, 'ma', 'المغرب'),
    (11, 'sa', 'السعودية'), (12, 'ae', 'الإمارات'), (13, 'kw', 'الكويت'),
    (14, 'om', 'عُمان'), (41, 'uk', 'المملكة المتحدة'), (42, 'us', 'الولايات المتحدة'),
    (43, 'ca', 'كندا'), (44, 'au', 'أستراليا'),
]
COUNTRY_CODES = {code: tid for tid, code, _ in COUNTRY_TABLE}
COUNTRY_IDS = {tid for tid, _, _ in COUNTRY_TABLE}


def country_help():
    """The whole table, one line, for every country error message."""
    return ' · '.join('%s=%d %s' % (code, tid, name) for tid, code, name in COUNTRY_TABLE)


def parse_country(raw):
    """'ae' / '12' / 'ae,12' -> [12]. `none` -> [] (general content, no country key).

    Raises ValueError on anything unrecognised: `none` is the only way to say "no country",
    so a typo can never publish a country-less post by accident.
    """
    toks = [t for t in str(raw or '').replace(' ', '').split(',') if t]
    if [t.lower() for t in toks] == ['none']:
        return []
    ids = []
    for tok in str(raw or '').replace(' ', '').split(','):
        if not tok:
            continue
        low = tok.lower()
        if low in COUNTRY_CODES:
            ids.append(COUNTRY_CODES[low])
        elif tok.isdigit() and int(tok) in COUNTRY_IDS:
            ids.append(int(tok))
        elif tok.isdigit():
            raise ValueError('%s رقم ترم مش من ترمات country (%s)'
                             % (tok, ', '.join(str(i) for i in sorted(COUNTRY_IDS))))
        else:
            raise ValueError('%s مش كود بلد ولا رقم ترم' % tok)
    if not ids:
        raise ValueError('فاضي')
    return sorted(set(ids))


def require_tools(need_upload=False):
    """v1.1.1: the gate and the guard must exist BEFORE the first network call.

    gate_and_guard already refused when a tool was missing, but only after the post and
    author reads - and a publish path that starts talking to the site before it knows it
    has a gate is the wrong shape. Returns an exit code (4) or None.
    """
    if not need_file('gate', 'kh_review_gate.py'):
        return 4
    if not need_file('guard', 'kh_pub_guard.py'):
        return 4
    if need_upload and not need_file('upload', 'kh_upload_cover.py (needed with --cover)'):
        return 4
    return None


CREDIT_BLOCK_RE = re.compile(r'class\s*=\s*["\'][^"\']*\bkh-credit\b', re.I)


CREDIT_LEAD = ('صورة الغلاف', 'تصميم الغلاف', 'صورة', 'تصوير', 'Photo', 'Image',
               'Crédit', 'Credit', 'Source', 'المصدر', 'Getty', 'Reuters', 'Wikimedia',
               'Cover image credit', 'Cover')


def has_credit_block(html):
    """True when the body carries a kh-credit BLOCK (the class only)."""
    return bool(CREDIT_BLOCK_RE.search(html or ''))


def has_credit(html):
    """True when the body already shows a cover credit, class or not (Main, 11 Dec 00:02).

    Wide on purpose. The Gulf desk audited four posts my narrow check counted as defects
    (6086/6121/6093/7919): each had its credit written as a plain paragraph or a <small>
    with no kh-credit class. To the reader the credit was there, so the post was not a
    defect. What we refuse is a post where the reader sees no credit at all.

    The test is: a kh-credit block anywhere, OR a line anywhere before the review line that
    STARTS with a credit phrase and then a colon - «صورة الغلاف:», «تصميم الغلاف:»,
    «تصوير:», «Photo:», «Photo :», «Image:», «Crédit photo :», «Credit:», «Source:»,
    «المصدر:». Starting the line is what keeps a mid-sentence mention of a source from
    passing as a credit.
    """
    if not html:
        return False
    if CREDIT_BLOCK_RE.search(html):
        return True
    m = re.search(r'class\s*=\s*["\'][^"\']*kh-review', html, re.I)
    head = html[:m.start()] if m else html
    text = re.sub(r'<[^>]+>', '\n', head).replace('&nbsp;', ' ')
    for line in text.split('\n'):
        t = line.strip()
        if not t:
            continue
        low = t.lower()
        for lead in CREDIT_LEAD:
            if not low.startswith(lead.lower()):
                continue
            rest = t[len(lead):].strip()
            if re.match(r'^[^:：]{0,14}[:：]', rest):
                return True
    return False


MATCH_CAT_ID = 3   # «رياضة» — match coverage lives here (124 posts, read 13 Dec 2026)
_COMP_RX = re.compile(r'الدوري|كأس|دوري أبطال|يوروبا|كونفرنس|UEL|UCL|CAF|كوبا|مونديال|كأس العالم|البطولة', re.I)
_ROUND_RX = re.compile(r'الجولة|جولة|MD\s?\d|دور الـ|دور الـ 16|ربع النهائي|نصف النهائي|مرحلة', re.I)


def match_exception(cats, body):
    """v1.1.30 (Main, 13 Dec 2026 11:20): match coverage is reporting, not copying.

    Narrow on purpose - all three must hold, otherwise the strict source rule stands:
      1. the post is in the sports category (id 3), not a slug or a word in the title;
      2. the body names the competition;
      3. the body names the round or stage.
    """
    try:
        ids = {int(c) for c in (cats or [])}
    except (TypeError, ValueError):
        ids = set()
    if MATCH_CAT_ID not in ids:
        return False, ''
    if not _COMP_RX.search(body or ''):
        return False, 'مفيش اسم مسابقة في المتن'
    if not _ROUND_RX.search(body or ''):
        return False, 'مفيش اسم جولة أو مرحلة في المتن'
    return True, ''


def source_verdict(post, body):
    """v1.1.31: the one place that decides whether the body shows an official source.

    ('ok', host) | ('match-exempt', '') | ('stop', why).
    """
    _ok, _host = body_source_check(body)
    if _ok:
        return 'ok', _host
    _mx, _why = match_exception((post or {}).get('categories'), body)
    if _mx:
        return 'match-exempt', ''
    return 'stop', _why


MATCH_BODY = ('<p>يستضيف الفريق ضيفه مساء الخميس ضمن منافسات <strong>الدوري</strong> '
              'الأردني، في لقاء يدخل ضمن <strong>الجولة 12</strong> من الموسم الحالي.</p>')


def selftest():
    """v1.1.31: offline checks for the --post match path. No network, no writes."""
    fails = []
    ran = []
    fields = [f.strip() for f in POST_FIELDS.split(',')]

    def chk(name, cond, extra=''):
        ran.append(name)
        print(('PASS  ' if cond else 'FAIL  ') + name + (('  - ' + str(extra)) if (extra and not cond) else ''))
        if not cond:
            fails.append(name)

    # 1. the read that broke the exception must ask for the fields the checks use.
    for f in ('categories', 'tags', 'kh_topic', 'country', 'meta', 'content'):
        chk('POST_FIELDS asks for %s' % f, f in fields, POST_FIELDS)

    # 2. a --post-shaped read carries categories, so a real match body is exempt.
    v = source_verdict({'id': 1, 'status': 'future', 'categories': [3], 'tags': [11]}, MATCH_BODY)
    chk('match post on the --post path (cat 3 + competition + round) -> match-exempt',
        v == ('match-exempt', ''), v)

    # 3. regression: exactly what the old read returned (no categories key) -> refused.
    v_old = source_verdict({'id': 1, 'status': 'future'}, MATCH_BODY)
    chk('old read without categories -> stop (the reported bug)', v_old[0] == 'stop', v_old)

    # 4. the exception stays narrow.
    chk('non-sports post without a source -> stop',
        source_verdict({'categories': [1]}, MATCH_BODY)[0] == 'stop')
    chk('sports post with no competition -> stop',
        source_verdict({'categories': [3]}, '<p>الجولة 12 من الموسم.</p>')[0] == 'stop')
    chk('sports post with no round -> stop',
        source_verdict({'categories': [3]}, '<p>الدوري الأردني.</p>')[0] == 'stop')
    chk('sports post with competition + round, wrong category id -> stop',
        source_verdict({'categories': [1, 2]}, MATCH_BODY)[0] == 'stop')

    # 5. a real source link passes on any post.
    v_ok = source_verdict({'categories': [1]},
                          '<p><a href="https://petra.gov.jo/x">بترا</a></p>')
    chk('body with an official <a href> -> ok', v_ok == ('ok', 'petra.gov.jo'), v_ok)

    print('')
    print('%d checks, %d failed' % (len(ran), len(fails)))
    return 1 if fails else 0


def body_source_check(body):
    """v1.1.29 (Main, 13 Dec 2026 10:57): the reader must see the source.

    76 of 136 reserved posts carried the official source in _td_src only - invisible to the
    reader and to Google, which is exactly what makes a page look copied. A body with no
    outbound link to an official source is refused before the publish request is sent.
    """
    for m in re.finditer(r'<a\b[^>]*href=["\'](https?://[^"\']+)["\']', body or '', re.I):
        host = re.sub(r'^https?://', '', m.group(1)).split('/')[0].lower()
        host = re.sub(r'^www\.', '', host)
        if host and 'khafqa.com' not in host:
            return True, host
    return False, ''


def meta_preflight(meta, body=''):
    """Keys that are empty in this meta dict and must not be (Main, 10 Dec 08:17).

    v1.1.10 (Main, 10 Dec 11:58 PM, Gulf desk request): _td_credit is in this list. The theme
    appends the kh-credit block from that meta and only when it is non-empty (inc-kh.php:544),
    so an empty _td_credit publishes a post with no credit line and nothing stops it - 16361 and
    16364 went live that way on 10 Dec. Refusing here costs one line in --meta-json; the post
    value is: source-image credit when the cover is an outside photo, "تصميم الغلاف: خفقة" when
    the cover is our own design. _kh_credit / _kh_scope / _kh_live / _kh_alt_ar / _kh_cover_tpl
    stay out: empty by design, and refusing one of those would block a good post.

    v1.1.11 (Main, 11 Dec 00:00, widened 00:02): _td_credit counts as satisfied when the body
    already SHOWS a credit - a kh-credit block, or a plain paragraph with the credit phrase.
    The 7-day audit (839 posts) found 733 with an empty _td_credit and the credit written into
    the body by the desk, so a meta-only stop would have refused the way every desk publishes.
    The narrow class-only test also flagged four Gulf posts that did carry a visible credit.
    What is refused is a post where the reader sees no credit: empty meta AND no credit text.
    """
    miss = []
    for k in META_REQUIRED:
        if str(((meta or {}).get(k) or '')).strip():
            continue
        if k == '_td_credit' and has_credit(body):
            continue
        miss.append(k)
    return miss


def slugify_title(title):
    """v1.1.12 (QA spec, 11 Dec): a slug built locally from the title.

    15606 reached the site with an encoded Arabic slug because create() never sent a slug
    and WordPress built one from the Arabic title. Only latin letters and digits survive
    here; an Arabic-only title returns '' and the caller refuses before any network call.
    """
    t = (title or '').strip().lower()
    t = re.sub(r'[^a-z0-9]+', '-', t).strip('-')
    if len(t) > 70:
        t = t[:70].rstrip('-')
    return t


def create(a, out):
    out['version'] = VERSION
    # v1.1.12 (QA spec, 11 Dec): the slug. This is the first refusal in --create: it
    # needs no tool on disk and no network, so a desk with an Arabic-only title always
    # hears about --slug instead of finding an encoded slug on the site afterwards. --slug is used verbatim; without it the slug is
    # derived here from the title, and a title with no latin letters is refused BEFORE the
    # first network call (that is the 15606 case: an encoded Arabic slug on the site).
    slug = (getattr(a, 'slug', None) or '').strip().lower()
    if slug:
        if not re.match(r'^[a-z0-9-]+$', slug):
            print('STOP: --slug لازم يكون حروف لاتينية صغيرة وأرقام وشرطات بس (وصل: %r).\n'
                  '  أمثلة: --slug kuwait-milled-asphalt-plazas-claim-december-2026'
                  % slug, file=sys.stderr)
            return 4
    else:
        slug = slugify_title(a.title)
        if not slug:
            print('STOP: العنوان مفيهوش حروف لاتينية، فالسلاج مش هيتولد صح (حالة 15606: سلاج '
                  'عربي متشفّر على الموقع).\n  مرّر --slug صريح.\n'
                  '  أمثلة: --slug kuwait-milled-asphalt-plazas-claim-december-2026 · '
                  '--slug morocco-cow-hides-claim-denial-december-2026', file=sys.stderr)
            return 4
        print('slug (مشتق من العنوان):', slug)
    # Main, 10 Dec 08:12: refuse before creating anything. 15651 reached the site with
    # featured_media=0 and had to be repaired on a scheduled post; a create without a cover
    # is now a hard stop here, not a draft that gets fixed later.
    # v1.1.1: the gate and the guard must be on disk before anything else happens.
    _miss_tool = require_tools(need_upload=bool(a.cover))
    if _miss_tool:
        print('STOP: الباقة ناقصة أداة - مفيش إنشاء ومفيش طلب شبكة قبل ما الأدوات تبقى موجودة.',
              file=sys.stderr)
        return _miss_tool
    if not a.cover:
        print('STOP: --create needs --cover - مفيش إنشاء بوست من غير غلاف (featured_media صفر مرفوض)',
              file=sys.stderr)
        return 4
    # v1.1.1 (Main, 10 Dec 08:23): no country, no create. A post with no country term lands
    # on the site root with an encoded Arabic slug - that is exactly what 15606 did today.
    # Refused before the first network call, not defaulted and not optional.
    if not (a.country or '').strip():
        print('STOP: --create needs --country - بوست من غير country بينزل على جذر الموقع '
              'بسلاج عربي متشفّر (15606).\n  القيم المقبولة: %s\n  أو `none` للمحتوى العام '
              'اللي من غير بلد (البايلود بيطلع من غير مفتاح country خالص).'
              % country_help(), file=sys.stderr)
        return 4
    try:
        country_ids = parse_country(a.country)
    except ValueError as e:
        print('STOP: --country غلط (%s).\n  القيم المقبولة: %s\n  أو `none` للمحتوى العام.'
              % (e, country_help()), file=sys.stderr)
        return 4
    # Main, 10 Dec 08:17: the pre-flight from kh_post_once lives here now, so every desk
    # gets it and nobody has to keep a second publish script. Refuse BEFORE the first
    # network call: an empty _kh_* key wipes the theme meta, and a post that reaches the
    # site without one has to be repaired afterwards. The four keys below are the ones
    # that are never empty on a real post (0 of the last 50 published posts had any of
    # them empty); _kh_credit / _kh_scope / _kh_live / _kh_alt_ar / _kh_cover_tpl are empty
    # by design and are deliberately NOT checked here.
    _meta_pre = {}
    if a.meta_json:
        try:
            _meta_pre = json.load(open(a.meta_json, encoding='utf-8')) or {}
        except (OSError, ValueError) as e:
            print('META JSON READ FAILED:', e, file=sys.stderr)
            return 4
    # v1.1.11: the credit rule needs the body too, so read it before the pre-flight.
    _body_for_credit = ''
    if a.content_file:
        try:
            _body_for_credit = open(a.content_file, encoding='utf-8').read()
        except OSError:
            _body_for_credit = ''
    _miss = meta_preflight(_meta_pre, _body_for_credit)
    if _miss:
        print('STOP: مفتاح ميتا فاضي: %s - البوست مش هيتنشر بمفتاح فاضي (بيمسح ميتا الثيم). '
              'املأه في --meta-json.' % ', '.join(_miss), file=sys.stderr)
        if '_td_credit' in _miss:
            print('  _td_credit: الغلاف صورة من مصدر → الكريدت. الغلاف تصميم خفقة → '
                  '«تصميم الغلاف: خفقة». من غيره القالب مش بيضيف بلوك kh-credit والنشر بيكمّل من غيره.',
                  file=sys.stderr)
            print('  لو سطر الكريدت مكتوب في المتن خلاص - بلوك class="kh-credit" أو فقرة فيها '
                  '«صورة الغلاف: …» / «تصميم الغلاف: …» / «Photo: …» قبل سطر المراجعة - سيب الميتا '
                  'فاضية وزوّد --meta-json من غير المفتاح. الرفض دلوقتي على الاتنين مع بعض بس: '
                  'ميتا فاضية ومفيش كريدت ظاهر في المتن.', file=sys.stderr)
        return 4
    _ok_src, _host = body_source_check(_body_for_credit)
    if not _ok_src:
        _mx, _why = match_exception(getattr(a, 'categories', None), _body_for_credit)
        if _mx:
            print('WARN: تغطية ماتش (رياضة + مسابقة + جولة) — بيمرق بتحذير مش برفض.')
        else:
            print('STOP: مفيش لينك مصدر رسمي جوه المتن. المصدر في _td_src لوحده مش كفاية — '
                  'القارئ وجودل لازم يشوفوه. حط لينك المصدر الرسمي كـ<a href> في المتن وأعد.'
                  + (('  (%s)' % _why) if _why else ''), file=sys.stderr)
            return 5
    body = open(a.content_file, encoding='utf-8').read()
    if STAMP_TOKEN in body:
        # the file the guard reads and the payload that goes to the API must carry the same
        # substituted text - never a token in one and a time in the other.
        _sl = a.lang or _meta_pre.get('_kh_lang')
        if _sl not in STAMP_LANGS:
            print('STOP: المتن فيه {{STAMP}} واللغة مش معروفة (مرّر --lang). مش بنفترض عربي.',
                  file=sys.stderr)
            return 4
        body = fill_stamp(body, _sl)
        _tmp = tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8')
        _tmp.write(body)
        _tmp.close()
        a.content_file = _tmp.name
        print('STAMP: token -> %s (%s)' % (stamp_value(_sl), _sl))
    # Main, 9 Dec 10:33: every new post needs a hand-written excerpt (pub_guard v1.7.6
    # --require-excerpt). No excerpt file = hard stop, nothing created.
    if not a.excerpt_file:
        print('STOP: --create needs --excerpt-file - كل بوست جديد لازم excerpt يدوي '
              '(20-25 كلمة، مختلف عن أول جملة في المتن). مفيش إنشاء من غير excerpt.',
              file=sys.stderr)
        return 4
    try:
        with open(a.excerpt_file, encoding='utf-8') as f:
            excerpt = f.read().strip()
    except OSError as e:
        print('EXCERPT FILE READ FAILED:', e, file=sys.stderr)
        return 4
    if not excerpt:
        print('STOP: ملف الـexcerpt فاضي - اكتب 20-25 كلمة مختلفة عن الليد.',
              file=sys.stderr)
        return 4
    upload = None
    if a.cover:
        # check before creating anything, so a missing uploader leaves no orphan draft
        upload = need_file('upload', 'kh_upload_cover.py (needed for --cover)',
                           hint='- this is the shared cover uploader, it has to be copied to this '
                                'desk first (same file on every desk, --vault passed separately)')
        if not upload:
            return 4
    # Main, 9 Dec 10:45 (EN desk bug): a new post used to be created with no category, so it landed
    # in Uncategorized (id 1) and the desk PATCHed it after publishing. Category is now required up
    # front, and Uncategorized itself is refused. kh_topic has EN/FR terms only, so --topic is
    # optional and refused for Arabic.
    cats = parse_ids(a.categories)
    if not cats:
        print('STOP: --create needs --categories <id[,id]> - النشر في Uncategorized ممنوع. '
              'التصنيفات: 2 trending · 3 sports · 4 tech-games · 5 misc · 6 videos · 10 fact-check',
              file=sys.stderr)
        return 4
    # v1.1.22 (Main, 12 Dec 2026 05:33): see KH_CATEGORIES. A category that is not one of the
    # site's real terms is refused here, before any POST; WordPress would otherwise drop it and
    # publish the post as «غير مصنّف» while the response still looked successful.
    _bad = [c for c in cats if c not in KH_CATEGORIES]
    if _bad:
        print('STOP: تصنيف مش على الموقع: %s - التصنيفات الحقيقية: 2 trending · 3 sports · '
              '4 tech-games · 5 misc · 6 videos · 10 fact-check'
              % ','.join(str(c) for c in _bad), file=sys.stderr)
        return 4
    meta = {}
    if a.meta_json:
        meta = json.load(open(a.meta_json, encoding='utf-8'))
    if a.lang:
        meta['_kh_lang'] = a.lang
    lang = a.lang or meta.get('_kh_lang')
    # v1.1.20 (Main, 12 Dec 00:23): no draft is created without a readable language. Four old
    # drafts fell out of readiness because _kh_lang was empty, and a readiness number built on
    # them was wrong. Refused here, before the POST, with both ways to fix it named.
    _lang_val = (lang or '').strip().lower()
    if _lang_val not in STAMP_LANGS:
        print('STOP: --create محتاج لغة معروفة - _kh_lang لازم يكون واحد من %s (وصل: %r).\n'
              '  مرّر --lang ar|en|fr، أو ضيف "_kh_lang" في --meta-json.\n'
              '  مفيش إنشاء مسودة من غير لغة: المسودة بتسقط من الجاهزية وبعدين حد يعدّها بالغلط.'
              % ('/'.join(STAMP_LANGS), lang), file=sys.stderr)
        return 4
    topics = parse_ids(a.topic)
    topic_names = ''
    if topics:
        if not lang:
            print('STOP: --topic محتاج --lang (en أو fr) - مفيش terms عربية في kh_topic',
                  file=sys.stderr)
            return 4
        if lang == 'ar':
            print('STOP: --topic ممنوع على بوست عربي - مفيش terms عربية في kh_topic. '
                  'استخدم --categories بس.', file=sys.stderr)
            return 4
        _tk_terms, _tk_err = topics_check(topics, lang)
        if _tk_err:
            print(_tk_err, file=sys.stderr)
            return 4
        topic_names = ', '.join('%s (%s)' % (t['name'], t['id']) for t in _tk_terms)
    payload = {'title': a.title, 'content': body, 'excerpt': excerpt, 'status': 'draft',
               'author': a.author_id, 'categories': cats, 'meta': meta, 'slug': slug}
    if country_ids:
        # v1.1.2: `--country none` sends NO country key at all - that is the general-content
        # path, and it is explicit in the command line, never a silent absence.
        payload['country'] = country_ids
    if topics:
        payload['kh_topic'] = topics
    if a.post_date:
        payload['date'] = a.post_date
    if a.dry:
        # v1.1.1 (Main, 10 Dec 08:23): --create --dry used to POST a real draft and upload the
        # cover, then stop before publish - a real draft and a real image left on the site.
        # Now it builds the payload, runs the checks that need no network, prints, and stops.
        guard = CFG.get('guard')
        code, txt = run([sys.executable, guard, a.content_file, '--cover', a.cover,
                         '--require-cover', '--excerpt', excerpt, '--require-excerpt'])
        out['dry_guard'] = {'exit': code}
        print(txt.strip()[-2000:])
        print(json.dumps({'dry': True, 'would_post': {'title': a.title,
                          'status': payload['status'], 'author': payload['author'],
                          'categories': cats, 'country': country_ids,
                          'excerpt_words': len(excerpt.split()),
                          'meta_keys': sorted(meta), 'body_bytes': len(body.encode())}},
                         ensure_ascii=False))
        print('DRY: مفيش أي طلب شبكة - مفيش مسودة ومفيش رفع غلاف.', file=sys.stderr)
        return 0 if code == 0 else 1
    s, r = api('/wp/v2/posts', json.dumps(payload).encode())
    if s not in (200, 201):
        fail('CREATE', s, r)
        return 4
    pid = r['id']
    out['created'] = pid
    # v1.1.24: the server answers 201 for an unknown or foreign kh_topic id and stores nothing,
    # so the value the site actually kept is read back here and a mismatch is not a success.
    _tk_back = [int(x) for x in (r.get('kh_topic') or [])]
    out['kh_topic'] = _tk_back
    if topics and sorted(_tk_back) != sorted(topics):
        print('TOPIC WARN: اتبعت %s والموقع رجّع %s - الـtopic مش متسجل. المسودة %s موجودة '
              'ومش هتتنشر.' % (topics, _tk_back, pid), file=sys.stderr)
        print('TOPIC WARN: sent %s, stored %s - draft %s left unpublished'
              % (topics, _tk_back, pid))
        return 8
    # v1.1.12: the slug the site actually stored must be clean latin. Anything else is a
    # hard stop with the slug printed, so the desk sees it instead of finding /kw// later.
    _ret_slug = (r.get('slug') or '')
    out['slug'] = _ret_slug
    if not re.match(r'^[a-z0-9-]+$', _ret_slug):
        print('SLUG FAIL: %s' % _ret_slug, file=sys.stderr)
        print('SLUG FAIL: %s' % _ret_slug)
        print('  المسودة %s اتعملت بسلاج غير سليم - صلّحه قبل النشر.' % pid, file=sys.stderr)
        return 5
    print('created draft', pid, '| slug:', _ret_slug,
          '| topic:', topic_names if topics else '-')
    if a.cover:
        up_cmd = [sys.executable, upload, '--post', str(pid), '--file', a.cover, '--set-featured',
                  '--vault', CFG['vault'], '--base', CFG['base']]
        # v1.1.2: the uploader can write alt_text at upload time (--alt / --alt-file); without
        # one of them it falls back to a sidecar <image>.alt and refuses when that is missing.
        if getattr(a, 'alt', None):
            up_cmd += ['--alt', a.alt]
        if getattr(a, 'alt_file', None):
            up_cmd += ['--alt-file', a.alt_file]
        code, txt = run(up_cmd)
        out['cover'] = {'exit': code, 'output': txt.strip()[-400:]}
        print(txt.strip())
        if code != 0:
            print('COVER UPLOAD FAILED - post left as draft', file=sys.stderr)
            return 3
    return publish(pid, out, dry=a.dry, keep_draft=(a.keep_draft or not a.publish), excerpt=excerpt, topics=topics)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--post', type=int)
    ap.add_argument('--create', action='store_true')
    ap.add_argument('--title')
    ap.add_argument('--content-file')
    ap.add_argument('--excerpt-file')
    ap.add_argument('--categories', help='comma-separated category ids for --create (required)')
    ap.add_argument('--topic', help='comma-separated kh_topic term ids (EN/FR only, optional)')
    ap.add_argument('--author-id', type=int)
    ap.add_argument('--lang', choices=['ar', 'en', 'fr'])
    ap.add_argument('--cover')
    ap.add_argument('--meta-json')
    ap.add_argument('--country',
                    help='country term id or code for --create (eg/jo/ma/sa/ae/kw/om) - required')
    ap.add_argument('--alt', help='cover alt text, passed to kh_upload_cover.py (60-125 chars)')
    ap.add_argument('--alt-file', help='file holding the cover ALT line, passed to the uploader')
    ap.add_argument('--slug', help='explicit slug for --create (latin, digits, dashes); '
                                   'derived from the title when omitted, and an Arabic-only '
                                   'title without --slug is refused (v1.1.12)')
    ap.add_argument('--post-date')
    ap.add_argument('--keep-draft', action='store_true')
    # Main, 14 Dec 2026: a desk published by accident because publishing was the default.
    # Publishing now needs --publish; without it the post stays a draft.
    ap.add_argument('--publish', action='store_true',
                    help='actually publish; without this the post is left as a draft')
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--force-scheduled', action='store_true',
                    help='allow --post on a future post (escape hatch; the guard still decides)')
    ap.add_argument('--desk', default=None,
                    help='desk profile for the ownership guard: gulf / eg-jo-ma / fr / uk-au '
                         '/ us-ca / tech / night / evergreen / review')
    ap.add_argument('--selftest', action='store_true',
                    help='offline checks for the --post match path; no network, no writes')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--vault', help='folder with the app-password files username/password (required)')
    ap.add_argument('--gate', help='path to kh_review_gate.py')
    ap.add_argument('--guard', help='path to kh_pub_guard.py')
    ap.add_argument('--upload', help='path to kh_upload_cover.py (needed with --cover)')
    ap.add_argument('--base', help='REST base, default https://khafqa.com/wp-json')
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    global DESK
    DESK = (getattr(a, 'desk', None) or '').strip()
    global PLANNED_MINUTE
    PLANNED_MINUTE = a.post_date
    globals()['FORCE_SCHEDULED'] = bool(getattr(a, 'force_scheduled', False))
    for key in CFG:
        val = getattr(a, key, None) or os.environ.get('KH_' + key.upper())
        if val:
            CFG[key] = val
    CFG['vault'] = (CFG.get('vault') or '').rstrip('/')
    err = vault_error()
    if err:
        print(err, file=sys.stderr)
        return 4
    out = {}
    if a.create:
        if not (a.title and a.content_file and a.author_id):
            ap.error('--create needs --title, --content-file and --author-id')
            return 4
        code = create(a, out)
    elif a.post:
        code = publish(a.post, out, dry=a.dry, keep_draft=(a.keep_draft or not a.publish),
                       topics=parse_ids(a.topic))
    else:
        ap.error('pass --post <id> or --create ...')
        return 4
    if a.json:
        print(json.dumps(out, ensure_ascii=False))
    return code


if __name__ == '__main__':
    sys.exit(main())

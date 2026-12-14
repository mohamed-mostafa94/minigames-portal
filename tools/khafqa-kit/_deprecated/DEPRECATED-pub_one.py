#!/usr/bin/env python3
"""Desk helper v2: stamp reviewer line, run credit+pub guards, publish WITHOUT reserving a slot,
then make the reviewer line carry the time the gate actually assigned (Main 10:38 rule).

usage: python3 pub_one.py <payload.json> <html> <cover.webp> <excerpt_file> <author_id> <author_name>
"""
import json, re, subprocess, sys, datetime, os, base64, urllib.request, urllib.error, random

VAULT = (os.environ.get('KH_VAULT') or '').rstrip('/')
# 14 Dec 2026 (Main): no vault path baked into code — a hardcoded path is the 401 we ate
# when the credential moved. The desk passes its own folder in KH_VAULT.
if not VAULT:
    raise SystemExit('ERROR: set KH_VAULT to the desk vault folder')
BASE = 'https://khafqa.com'
payload, htmlf, cover, excf, author, aname = sys.argv[1:7]
now = datetime.datetime.now()
VERSION = 'v1.1.13'
MONTHS = {
    'ar': ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
    'fr': ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
    'en': ['January','February','March','April','May','June','July','August','September','October','November','December'],
}
LABEL = {
    'ar': 'المحرر المسؤول: %s — آخر تحديث %s',
    'fr': 'Rédacteur responsable : %s — dernière mise à jour : %s',
    'en': 'Responsible editor: %s – last updated %s',
}


def stamp_date(lang, dt):
    """Full date + time in the post's language, matching kh_stamp_when / kh_review_gate."""
    if lang == 'fr':
        return '%d %s %d, %02d:%02d' % (dt.day, MONTHS['fr'][dt.month - 1], dt.year, dt.hour, dt.minute)
    if lang == 'en':
        return '%d %s %d, %02d:%02d EET' % (dt.day, MONTHS['en'][dt.month - 1], dt.year, dt.hour, dt.minute)
    h12 = dt.hour % 12 or 12
    return '%d %s %d، %d:%02d %s' % (dt.day, MONTHS['ar'][dt.month - 1], dt.year, h12, dt.minute,
                                     'ص' if dt.hour < 12 else 'م')


def review_line(lang, name, dt=None):
    dt = dt or datetime.datetime.now()
    return '<p class="kh-review"><small>' + (LABEL[lang] % (name, stamp_date(lang, dt))) + '</small></p>'


def post_lang(d, html):
    """v1.1.13 (Main, 11 Dec 13:44): the line was always Arabic, so every en/fr post carried an
    Arabic review line. Language from meta _kh_lang -> slug prefix -> link prefix -> None (stop)."""
    meta = d.get('meta') or {}
    v = (meta.get('_kh_lang') or '').strip().lower()
    if v in MONTHS:
        return v
    slug = (d.get('slug') or '').strip().lower()
    m = re.match(r'^(en|fr)[-_]', slug)
    if m:
        return m.group(1)
    m = re.search(r'khafqa\.com/(en|fr)(?:/|$)', (d.get('link') or ''))
    if m:
        return m.group(1)
    if 'lang' in d and (d.get('lang') or '').lower() in MONTHS:
        return d['lang'].lower()
    return None


d = json.load(open(payload, encoding='utf-8'))
_LANG = post_lang(d, open(htmlf, encoding='utf-8').read())
if _LANG is None:
    print('STOP: لغة البوست مش معروفة (مفيش _kh_lang، ولا سلَغ en-/fr-، ولا لينك /en//fr/). '
          'مش بنفترض عربي - مفيش نشر.')
    sys.exit(4)
stamp = review_line(_LANG, aname, now)
s = open(htmlf, encoding='utf-8').read()
if 'kh-review' in s:
    s = re.sub(r'<p class="kh-review">.*?</p>', stamp, s, flags=re.S)
else:
    s = s + '\n\n' + stamp
open(htmlf, 'w', encoding='utf-8').write(s)
d['content'] = s
json.dump(d, open(payload, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

c = subprocess.run(['python3', '/downloads/kh_credit_guard.py', htmlf], capture_output=True, text=True)
print('CREDIT GUARD exit', c.returncode, (c.stdout or '').strip()[-120:])
if c.returncode != 0:
    print('STOP: credit guard failed'); sys.exit(3)

ex = open(excf, encoding='utf-8').read().strip()
g = subprocess.run(['python3', '/downloads/kh_pub_guard.py', htmlf, '--cover', cover, '--require-cover',
                    '--auth-file', '/tmp/kh_auth.txt', '--excerpt', ex, '--require-excerpt'],
                   capture_output=True, text=True)
print('GUARD exit', g.returncode)
for line in (g.stdout or '').splitlines():
    # v1.1.12 (QA spec, 11 Dec): LANG GAP added. The guard prints its spacing verdict as
    # "LANG GAP OK/WARN/REJECTED:" and this filter never showed it, so a warn passed unseen.
    if any(k in line for k in ('REJECTED', 'LEAD', 'WORDS', 'COVER', 'ORIGINAL', 'LANG GAP')):
        print(' ', line)
if g.returncode != 0 or 'REJECTED' in (g.stdout or ''):
    print('STOP: guard did not pass'); sys.exit(2)

# ---- duplicate check (Main 10 Dec 21:54): same base slug (minus -N) or same normalised title => exit 7
import urllib.parse
def _norm_title(t):
    t = re.sub(r'<[^>]+>', ' ', t or '')
    t = re.sub(r'[^\w\s]', ' ', t, flags=re.UNICODE)
    return re.sub(r'\s+', ' ', t).strip().lower()
def _api_get(path):
    u = open(VAULT + '/username').read().strip(); pw = open(VAULT + '/password').read().strip()
    rq = urllib.request.Request(BASE + '/wp-json' + path + '&cb=%d' % random.randint(1, 10**9), headers={
        'Authorization': 'Basic ' + base64.b64encode((u + ':' + pw).encode()).decode(), 'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(rq, timeout=40) as resp:
        return json.load(resp)
try:
    _slug = re.sub(r'-\d+$', '', d.get('slug') or '')
    _title = d.get('title') or ''
    _hits = []
    if _slug:
        _hits += _api_get('/wp/v2/posts?slug=%s&status=any&context=edit&_fields=id,slug,title,status,date,link' % urllib.parse.quote(_slug))
        _hits += [x for x in _api_get('/wp/v2/posts?slug=%s&status=any&context=edit&_fields=id,slug,title,status,date,link' % urllib.parse.quote(_slug + '-2')) if x not in _hits]
    _nt = _norm_title(_title)
    if _nt:
        for x in _api_get('/wp/v2/posts?status=publish,future,draft&search=%s&per_page=10&context=edit&_fields=id,slug,title,status,date,link' % urllib.parse.quote(_title[:80])):
            if _norm_title((x.get('title') or {}).get('raw') or '') == _nt and x not in _hits:
                _hits.append(x)
    if _hits:
        for x in _hits:
            print('DUPLICATE id=%s status=%s date=%s link=%s' % (x.get('id'), x.get('status'), x.get('date'), x.get('link')))
        print('STOP | duplicate | %s' % (d.get('slug') or ''))
        sys.exit(7)
    print('DUP CHECK OK')
except SystemExit:
    raise
except Exception as e:
    print('STOP: duplicate check failed to run: %r' % (e,)); sys.exit(8)

env = dict(os.environ); env['KH_VAULT'] = VAULT
r = subprocess.run(['python3', '/downloads/rest_publish.py', '--payload', payload, '--cover', cover,
                    '--author', author], capture_output=True, text=True, env=env, timeout=300)
print('PUBLISH exit', r.returncode)
print((r.stdout or '')[-1400:])
if r.returncode != 0:
    print((r.stderr or '')[-400:]); sys.exit(r.returncode)

# ---- what did the gate decide?
info = {}
for ln in reversed((r.stdout or '').splitlines()):
    ln = ln.strip()
    if ln.startswith('{') and '"id"' in ln:
        try:
            info = json.loads(ln); break
        except Exception:
            pass
pid = info.get('id')
when = info.get('scheduledFor') or info.get('date')
status = info.get('status')
print('RESULT id=%s status=%s when=%s link=%s' % (pid, status, when, info.get('link')))
if not pid or not when:
    sys.exit(0)

# ---- reviewer line must carry the gate's time
def auth():
    u = open(os.path.join(VAULT, 'username')).read().strip()
    p = open(os.path.join(VAULT, 'password')).read().strip()
    return 'Basic ' + base64.b64encode(('%s:%s' % (u, p)).encode()).decode()

def get_post():
    url = '%s/wp-json/wp/v2/posts/%d?context=edit&cb=%d' % (BASE, int(pid), random.randint(10**6, 10**9))
    req = urllib.request.Request(url); req.add_header('Authorization', auth())
    req.add_header('User-Agent', 'khafqa-desk/1.0'); req.add_header('Accept', 'application/json')
    with urllib.request.urlopen(req, timeout=45) as resp:
        return json.loads(resp.read().decode())

try:
    post = get_post()
except Exception as e:
    print('WARN readback failed:', str(e)[:120]); sys.exit(0)

raw = (post.get('content') or {}).get('raw', '') or ''
m = re.search(r'<p class="kh-review">.*?</p>', raw, flags=re.S)
if not m:
    print('WARN no reviewer line found in post'); sys.exit(0)
cur = m.group(0)
try:
    dt = datetime.datetime.fromisoformat(when)
except Exception:
    dt = None
if dt is None:
    print('WARN unparseable when:', when); sys.exit(0)
th = dt.hour % 12 or 12
wsuf = 'ص' if dt.hour < 12 else 'م'
want = ('<p class="kh-review"><small>المحرر المسؤول: %s — آخر تحديث %s، %d:%02d %s</small></p>'
        % (aname, ar_date(dt), th, dt.minute, wsuf))
if cur.strip() == want.strip():
    print('REVIEWER OK — already carries the gate time %02d:%02d' % (dt.hour, dt.minute))
    sys.exit(0)
open('/tmp/kh_find.txt', 'w', encoding='utf-8').write(cur)
open('/tmp/kh_repl.txt', 'w', encoding='utf-8').write(want)
penv = dict(os.environ)
penv['KH_REST_USER'] = open(os.path.join(VAULT, 'username')).read().strip()
penv['KH_REST_APP_PASSWORD'] = open(os.path.join(VAULT, 'password')).read().strip()
p = subprocess.run(['python3', '/downloads/patch_helper.py', str(pid), '/tmp/kh_find.txt', '/tmp/kh_repl.txt', '--rest'],
                   capture_output=True, text=True, env=penv, timeout=180)
print('REVIEWER PATCH exit', p.returncode, (p.stdout or '')[-500:])

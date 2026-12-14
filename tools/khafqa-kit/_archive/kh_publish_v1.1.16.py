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
import argparse, base64, datetime, json, os, re, subprocess, sys, tempfile, time
import urllib.request, urllib.error, urllib.parse

VERSION = 'v1.1.16-2026-12-11'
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
    return None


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
        # unknown is not Arabic: say it, then measure with the strictest floor we have
        print('WARN: the language of post %s could not be read (no _kh_lang, no fr-/en- slug, '
              'no /fr//en/ link). Measuring the gap with the strictest floor.' % post.get('id'),
              file=sys.stderr)
        out['lang'] = None
        lang = 'ar'
    out.setdefault('lang', lang)
    cmd = [sys.executable, sp, lang, '--at', slot,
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
        sp_code = spacing_gate(post, out)
        if sp_code:
            return sp_code
        return 0
    finally:
        os.unlink(tmp)


def publish(post_id, out, dry=False, keep_draft=False, excerpt=None):
    # v1.1.1: no gate, no guard -> stop before the first request, not after two reads.
    _miss_tool = require_tools()
    if _miss_tool:
        print('STOP: الباقة ناقصة أداة (gate/guard) - مفيش أي طلب شبكة ومفيش نشر.',
              file=sys.stderr)
        return _miss_tool
    s, post = api('/wp/v2/posts/%d?context=edit&_fields=id,status,link,modified,date,author,'
                  'featured_media,content,excerpt,slug,title,meta'
                  % post_id)
    if s != 200:
        fail('READ', s, post)
        return 4
    s, user = api('/wp/v2/users/%d?_fields=name' % post['author'])
    if s != 200:
        fail('AUTHOR READ', s, user)
        return 4
    author_name = user.get('name', '').strip()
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
    code = gate_and_guard(post, body, author_name, out, excerpt=excerpt)
    if code:
        return code
    if stamp_pending:
        # the checks passed on the substituted body, so saving it now cannot leave a half-fixed
        # post behind. The publish POST that follows only sends the status.
        s2, r2 = api('/wp/v2/posts/%d' % post_id, json.dumps({'content': body}).encode())
        if s2 != 200:
            fail('STAMP SAVE', s2, r2)
            return 4
        print('STAMP: saved after the checks')
    dup, dup_err = duplicate_check(post, out)
    if dup_err:
        print('STOP: فحص التكرار ما قدرش يقرأ الموقع - الفحص مقفول (exit 7). %s' % dup_err,
              file=sys.stderr)
        return 7
    if dup:
        print('STOP: فيه مقال تاني بنفس الموضوع على الموقع — مفيش نشر. %s' % dup, file=sys.stderr)
        return 7
    if dry or keep_draft:
        print('checks passed; post left as %s (dry/keep-draft)' % post['status'])
        out['status'] = post['status']
        return 0
    if post['status'] == 'publish':
        print('already published; checks passed')
        out['status'] = 'publish'
        return 0
    if post['status'] == 'future':
        # Main, 9 Dec 10:40: a post the spacing gate already scheduled is NOT reposted - a second
        # POST moves `modified` and breaks the review line. Checks passed, nothing to do.
        when = (post.get('date') or '')[:16].replace('T', ' ')
        print('SCHEDULED %s - already queued for publishing, nothing re-posted' % when)
        out['status'] = 'future'
        out['scheduled_for'] = post.get('date')
        return 0
    s, r = api('/wp/v2/posts/%d' % post_id, json.dumps({'status': 'publish'}).encode())
    status_back = r.get('status') if isinstance(r, dict) else None
    out['publish'] = {'status_code': s, 'status': status_back}
    if s == 200 and status_back == 'future':
        # Main, 9 Dec 10:40: the spacing gate queues a new publish as `future`. That is success,
        # not a failure - and it is never posted a second time.
        when = ((r.get('date') or '')[:16]).replace('T', ' ')
        print('SCHEDULED %s - queued by the spacing gate, nothing re-posted' % when)
        out['status'] = 'future'
        out['scheduled_for'] = r.get('date')
        return 0
    if s != 200 or status_back != 'publish':
        fail('POST', s, r)
        return 5
    link = r.get('link', '')
    out['link'] = link
    # a link that already carries a query string (?p=16853) turned '?cb=' into
    # '?p=16853?cb=...', the live check failed with exit 6 and the desk was told FAILED for a
    # post that had actually published.
    _sep = '&' if '?' in link else '?'
    code, html = public(link + _sep + ('cb=%d' % int(time.time())))
    out['live'] = {'status_code': code}
    if code != 200:
        print('LIVE CHECK FAILED: HTTP %s %s' % (code, link), file=sys.stderr)
        return 6
    print('PUBLISHED', post_id, link)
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
    body = open(a.content_file, encoding='utf-8').read()
    if STAMP_TOKEN in body:
        # the file the guard reads and the payload that goes to the API must carry the same
        # substituted text - never a token in one and a time in the other.
        _sl = a.lang or meta.get('_kh_lang')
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
    if 1 in cats:
        print('STOP: التصنيف 1 (uncategorized) ممنوع - اختار تصنيف حقيقي '
              '(2 trending · 3 sports · 4 tech-games · 5 misc · 6 videos · 10 fact-check)',
              file=sys.stderr)
        return 4
    meta = {}
    if a.meta_json:
        meta = json.load(open(a.meta_json, encoding='utf-8'))
    if a.lang:
        meta['_kh_lang'] = a.lang
    lang = a.lang or meta.get('_kh_lang')
    topics = parse_ids(a.topic)
    if topics:
        if not lang:
            print('STOP: --topic محتاج --lang (en أو fr) - مفيش terms عربية في kh_topic',
                  file=sys.stderr)
            return 4
        if lang == 'ar':
            print('STOP: --topic ممنوع على بوست عربي - مفيش terms عربية في kh_topic. '
                  'استخدم --categories بس.', file=sys.stderr)
            return 4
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
    # v1.1.12: the slug the site actually stored must be clean latin. Anything else is a
    # hard stop with the slug printed, so the desk sees it instead of finding /kw// later.
    _ret_slug = (r.get('slug') or '')
    out['slug'] = _ret_slug
    if not re.match(r'^[a-z0-9-]+$', _ret_slug):
        print('SLUG FAIL: %s' % _ret_slug, file=sys.stderr)
        print('SLUG FAIL: %s' % _ret_slug)
        print('  المسودة %s اتعملت بسلاج غير سليم - صلّحه قبل النشر.' % pid, file=sys.stderr)
        return 5
    print('created draft', pid, '| slug:', _ret_slug)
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
    return publish(pid, out, dry=a.dry, keep_draft=a.keep_draft, excerpt=excerpt)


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
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--vault', help='folder with the app-password files username/password (required)')
    ap.add_argument('--gate', help='path to kh_review_gate.py')
    ap.add_argument('--guard', help='path to kh_pub_guard.py')
    ap.add_argument('--upload', help='path to kh_upload_cover.py (needed with --cover)')
    ap.add_argument('--base', help='REST base, default https://khafqa.com/wp-json')
    a = ap.parse_args()
    global PLANNED_MINUTE
    PLANNED_MINUTE = a.post_date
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
        code = publish(a.post, out, dry=a.dry, keep_draft=a.keep_draft)
    else:
        ap.error('pass --post <id> or --create ...')
        return 4
    if a.json:
        print(json.dumps(out, ensure_ascii=False))
    return code


if __name__ == '__main__':
    sys.exit(main())

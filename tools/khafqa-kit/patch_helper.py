"""Patch one khafqa post, safely, in two modes.

v14 (2026-12-10, approved by Main 09:17): every status GET carries a cache
buster. A 09:14 GET of post 15714 returned status "future" from a cached body
while the post had been published at 09:09:30 - one cached read raised a false
"the cron is down" alarm and a desk published it by hand again. _request() now
appends _=<ms> to every GET url, and the browser-mode fetches do the same. A
status read without a cache buster is not a status read.
v13 (2026-12-10, approved by Main 08:44): body_changed. The site can FREEZE
post_modified (theme stamp _kh_updated holds it), so modified_moved:false is NOT
proof the body did not move. Every content patch now hashes the body before and
after (md5, 12 hex) and reports body_changed:true/false from the read-back, and
when body_changed is true while modified_moved is false it returns
warning:modified_frozen_while_body_changed. Never treat modified as evidence of a
change - read the field you changed.
v10 (2026-12-08): find/repl files are read with newline='' so CRLF matches the stored body (v9 read universal newlines and broke every multi-line find).
v9 (2026-12-08): reports modified LOCAL (site time), never modified_gmt - v8 printed GMT and desks read it as site time.
v8 (2026-12-08): --meta key=value (repeatable). Changes ONLY the meta keys you
name, in one POST, without the caller having to read and re-send the whole
_kh_*/_td_* set. Reads the post first, refuses if a key does not exist on the
post, refuses _kh_updated (the theme stamp owns it), and logs old/new for every
key it changes. A meta-only call sends no content at all. After the write it
reads the post back, checks the named keys hold what was sent, and warns if any
other _kh_*/_td_* key moved.

The payload still carries the full _kh_*/_td_* set, unchanged, with the named
keys replaced. That is not decoration: measured on a draft 2026-12-08, the theme
rewrites _kh_title from the post title on any save whose meta payload leaves
_kh_title out (write _kh_title, then write _td_src alone, and _kh_title snaps
back to the headline while _yoast_wpseo_title keeps the SEO value). Sending the
set back exactly as read is what keeps every key you did not name still. The
_yoast_* mirrors are never sent, so a change to _kh_kw/_kh_desc/_kh_title shows
up in them; those are reported as meta_theme_synced, not as damage.
v7 (2026-12-08): never sends _kh_updated back (it is the theme stamp; sending it
froze the stamp on real edits).
v6 (2026-12-08): --desc fills an EMPTY _kh_desc in the same patch; --force-desc
overwrites a live one and logs it.

MODE 1 - browser JS (default, cookie session):
  python3 patch_helper.py <post_id> <find_file> <repl_file> <out.js> [--meta k=v ...]
  then: tools cloud_browser execute-js --script-file <out.js>

MODE 2 - plain REST with an application password (no browser):
  export KH_REST_USER='kh-gulf'
  export KH_REST_APP_PASSWORD='...'          # read it from the vault, never hardcode
  python3 patch_helper.py <post_id> <find_file> <repl_file> --rest
  python3 patch_helper.py <post_id> --rest --meta _kh_scope=world --meta _td_src=...
  optional: --base https://khafqa.com   --dry-run (read + validate only, no write)
            --meta key=value   (repeatable; only these keys are written)
            --allow-any-meta   (permit keys outside _kh_* / _td_* / kh_lang)
            --desc "..."       (fills _kh_desc when it is empty, in the same patch)
            --force-desc       (with --desc: overwrite an existing, different _kh_desc)

With no <find_file>/<repl_file> the call is meta-only: content is never sent, so
the body cannot move. With them, the body is patched and only the keys named by
--meta (or, when --meta is absent, the whole set v7 sent) go with it.

Both modes refuse to write when:
  * the old text is not present in the body          (find_not_present)
  * the old text appears more than once              (find_ambiguous)
  * _kh_kw / _kh_title is empty before the patch     (meta_empty_before_patch)
  * _kh_desc is empty and no --desc was given        (meta_empty_before_patch)
  * _kh_desc already holds different text than --desc(desc_already_set)
  * a --meta key does not exist on the post          (meta_key_missing)
  * a --meta key is _kh_updated                      (meta_key_forbidden)
  * a --meta key is outside the allowed families     (meta_key_not_allowed)
  * every --meta value already equals the stored one (meta_no_change)
  * the post is not readable with context=edit       (read_failed)

Every write is followed by a read-back: target keys are checked against the value
that was sent, and any key that was not named is compared before/after. A change
there raises meta_collateral_change with the key names.

Log: one tab-separated line per changed key goes to patch_helper-meta.log
(next to this file, or $KH_PATCH_LOG): timestamp, post id, who ran it, key,
old/new length, old/new preview. Browser mode cannot write files, so it returns
the lines in `log_lines` for the caller to append.
"""
import base64
import getpass
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

META_PREFIXES = ('_kh_', '_td_')
# v7: _kh_updated is the theme's stamp, not patch data. Sending the old value back
# inside the payload overrode the theme (REST meta wins over save_post), so a real
# edit moved post_modified but left the stamp stale. Never send it, never set it.
META_EXCLUDE = ('_kh_updated',)
META_FORBIDDEN = ('_kh_updated',)
META_EXTRA = ('kh_lang',)
# kh_topic is a top-level REST field, not a meta key: it never appears inside meta.
TOPIC_FIELD = 'kh_topic'
VERSION = 'v14'

UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36')


def _allowed_key(k):
    return k.startswith(META_PREFIXES) or k in META_EXTRA


def _preview(v, n=120):
    s = '' if v is None else str(v)
    return s[:n]


def _same(a, b):
    """Meta values come back as strings, lists or numbers; compare on text."""
    if isinstance(a, (list, dict)) or isinstance(b, (list, dict)):
        return json.dumps(a, sort_keys=True, ensure_ascii=False) == \
               json.dumps(b, sort_keys=True, ensure_ascii=False)
    return str('' if a is None else a) == str('' if b is None else b)


def parse_meta_pairs(pairs):
    """--meta k=v (repeatable) -> (dict, error dict or None)."""
    out = {}
    for p in pairs:
        if '=' not in p:
            return None, {'error': 'meta_bad_format', 'given': p,
                          'hint': 'use --meta key=value (one flag per key)'}
        k, v = p.split('=', 1)
        k = k.strip()
        if not k:
            return None, {'error': 'meta_bad_format', 'given': p, 'hint': 'empty key'}
        if k in out and out[k] != v:
            return None, {'error': 'meta_duplicate_key', 'key': k,
                          'hint': 'the same key was given twice with different values'}
        out[k] = v
    return out, None


def validate_meta(meta_in, requested, allow_any=False):
    """Check every requested key against what the post really holds.

    Returns dict: errors[], targets[], changed{key:new}, unchanged[], existing[].
    """
    existing = sorted(meta_in.keys())
    errors = []
    changed = {}
    unchanged = []
    for k, v in requested.items():
        if k in META_FORBIDDEN:
            errors.append({'error': 'meta_key_forbidden', 'key': k,
                           'why': 'the theme owns this stamp; a real change moves it',
                           'hint': 'drop the key - never write it by hand'})
            continue
        if k == TOPIC_FIELD:
            errors.append({'error': 'not_a_meta_key', 'key': k,
                           'why': 'kh_topic is a top-level REST field, not a meta key',
                           'hint': 'it is carried automatically on a content patch'})
            continue
        if not _allowed_key(k) and not allow_any:
            errors.append({'error': 'meta_key_not_allowed', 'key': k,
                           'why': 'only _kh_* / _td_* / kh_lang are patch data',
                           'hint': 'pass --allow-any-meta if this key is really intended'})
            continue
        if k not in meta_in:
            errors.append({'error': 'meta_key_missing', 'key': k,
                           'why': 'the post does not hold this key, so it cannot be edited',
                           'hint': 'create-and-set is not supported; check the key name',
                           'existing_keys': existing})
            continue
        if _same(meta_in.get(k), v):
            unchanged.append(k)
        else:
            changed[k] = v
    return {'errors': errors, 'changed': changed, 'unchanged': unchanged,
            'existing_keys': existing}


def log_meta(pid, changed, meta_in):
    """One line per changed key so every meta edit is on record."""
    path = os.environ.get('KH_PATCH_LOG') or os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'patch_helper-meta.log')
    who = os.environ.get('KH_REST_USER') or ''
    if not who:
        try:
            who = getpass.getuser()
        except Exception:
            who = 'unknown'
    ts = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    lines = []
    for k, v in sorted(changed.items()):
        old = meta_in.get(k)
        lines.append('%s\tpost=%s\tby=%s\tmeta\t%s\told_len=%d\tnew_len=%d\told=%r\tnew=%r' % (
            ts, pid, who, k, len('' if old is None else str(old)),
            len(str(v)), _preview(old), _preview(v)))
    try:
        with open(path, 'a', encoding='utf-8') as f:
            f.writelines(l + '\n' for l in lines)
        return {'log': path, 'log_lines': len(lines)}
    except Exception as e:
        return {'log': 'log_failed: %s' % e, 'log_lines': len(lines)}


def log_force_desc(pid, old, new):
    path = os.environ.get('KH_PATCH_LOG') or os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'patch_helper-desc.log')
    who = os.environ.get('KH_REST_USER') or ''
    if not who:
        try:
            who = getpass.getuser()
        except Exception:
            who = 'unknown'
    line = '%s\tpost=%s\tby=%s\tdesc_overwrite\told_len=%d\tnew_len=%d\told=%r\tnew=%r\n' % (
        time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), pid, who,
        len(old or ''), len(new or ''), (old or '')[:120], (new or '')[:120])
    try:
        with open(path, 'a', encoding='utf-8') as f:
            f.write(line)
        return path
    except Exception as e:
        return 'log_failed: %s' % e


JS_TEMPLATE = r"""return await (async () => {
  const getNonce = async () => {
    if (window.__khNonce && window.__khNonce.length > 5) return window.__khNonce;
    const r = await fetch('/wp-admin/admin-ajax.php?action=rest-nonce', {credentials:'include'});
    const n = (await r.text()).trim();
    if (n && n.length > 5) window.__khNonce = n;
    return n;
  };
  const nonce = await getNonce();
  if (!nonce || nonce.length < 5) return {error:'no_nonce'};
  const H = {credentials:'include', headers:{'X-WP-Nonce':nonce}};
  const POST_ID = __ID__;
  const FIND = __FIND__;
  const REPL = __REPL__;
  const DESC = __DESC__;
  const FORCE = __FORCE__;
  const META_SET = __META__;
  const META_ONLY = __META_ONLY__;
  const pResp = await fetch('/wp-json/wp/v2/posts/' + POST_ID + '?context=edit&_=' + Date.now(), H);
  const p = await pResp.json();
  if (!p || !p.id) return {error:'read_failed'};
  const before = p.modified;  // v9: site-local, NOT modified_gmt
  const topicReadable = Object.prototype.hasOwnProperty.call(p, 'kh_topic');
  const topicBefore = topicReadable ? p.kh_topic : null;
  const emptyTopic = (v) => (v === null || v === undefined || (Array.isArray(v) && v.length === 0));
  const metaIn = p.meta || {};
  const raw = (p.content && p.content.raw) || '';
  // ---- requested meta keys (v8)
  const reqKeys = Object.keys(META_SET || {});
  const forb = reqKeys.filter(k => k === '_kh_updated');
  if (forb.length) return {error:'meta_key_forbidden', keys:forb, hint:'the theme owns this stamp'};
  const missingKeys = reqKeys.filter(k => !Object.prototype.hasOwnProperty.call(metaIn, k));
  if (missingKeys.length) return {error:'meta_key_missing', keys:missingKeys, existing_keys:Object.keys(metaIn)};
  const same = (a,b) => JSON.stringify(a===undefined?null:a) === JSON.stringify(b===undefined?null:b);
  const changedKeys = reqKeys.filter(k => !same(metaIn[k], META_SET[k]));
  if (reqKeys.length && !changedKeys.length && !DESC) return {error:'meta_no_change', keys:reqKeys};
  const beforeSnapshot = {};
  for (const k of Object.keys(metaIn)) beforeSnapshot[k] = metaIn[k];
  // ---- content
  let newContent = raw;
  if (!META_ONLY) {
    const occ = raw.split(FIND).length - 1;
    if (occ === 0) return {error:'find_not_present', modified_before:before};
    if (occ > 1) return {error:'find_ambiguous', occurrences:occ, modified_before:before};
    newContent = raw.replace(FIND, REPL);
  }
  // ---- meta payload: named keys only when --meta was used, else the v7 full set
  const meta = {};
  for (const k of Object.keys(metaIn)) {
    if ((k.indexOf('_kh_') === 0 || k.indexOf('_td_') === 0 || k === 'kh_lang') && k !== '_kh_updated') meta[k] = metaIn[k];
  }
  for (const k of changedKeys) meta[k] = META_SET[k];
  if (!metaIn._kh_kw) return {error:'meta_empty_before_patch', missing:['_kh_kw']};
  if (!metaIn._kh_title) return {error:'meta_empty_before_patch', missing:['_kh_title']};
  const descBefore = (metaIn._kh_desc || '').length;
  let descForced = false;
  let descOld = '';
  if (!reqKeys.includes('_kh_desc')) {
    if (!descBefore) {
      if (!DESC) return {error:'meta_empty_before_patch', missing:['_kh_desc'], hint:'pass --desc'};
      meta._kh_desc = DESC;
    } else if (DESC && DESC !== metaIn._kh_desc) {
      if (!FORCE) return {error:'desc_already_set', desc_before:descBefore, desc_given:DESC.length, hint:'pass --force-desc'};
      descForced = true; descOld = metaIn._kh_desc; meta._kh_desc = DESC;
    }
  }
  const payload = {meta: meta};
  // status echo: a meta-only PATCH without status can drop a published post to draft
  if (p.status) payload.status = p.status;
  if (!META_ONLY) payload.content = newContent;
  if (topicReadable && !META_ONLY) payload.kh_topic = topicBefore;
  const r = await fetch('/wp-json/wp/v2/posts/' + POST_ID, {method:'POST', credentials:'include', headers:{'Content-Type':'application/json','X-WP-Nonce':nonce}, body: JSON.stringify(payload)});
  const j = await r.json();
  const afterResp = await fetch('/wp-json/wp/v2/posts/' + POST_ID + '?context=edit&_fields=id,status,date,modified,meta,kh_topic,content&_=' + Date.now(), H);
  const after = await afterResp.json();
  const am = after.meta || {};
  const topicAfter = (after.kh_topic === undefined) ? null : after.kh_topic;
  const warns = [];
  if (after.status !== 'publish') warns.push('not_publish');
  if ((metaIn._td_src||'').length > 0 && !(am._td_src||'').length) warns.push('src_lost');
  if (!topicReadable && !META_ONLY) warns.push('topic_not_readable');
  if (topicReadable && !emptyTopic(topicBefore) && emptyTopic(topicAfter) && !META_ONLY) warns.push('topic_lost');
  if (DESC && !descBefore && (am._kh_desc||'').length !== DESC.length) warns.push('desc_not_saved');
  // v8 verification: named keys must hold the sent value; unnamed keys must not move
  const notSaved = changedKeys.filter(k => !same(am[k], META_SET[k]));
  if (notSaved.length) warns.push('meta_not_saved');
  const moved = Object.keys(beforeSnapshot).filter(k =>
    !changedKeys.includes(k) && k !== '_kh_updated' && !same(beforeSnapshot[k], am[k]));
  const synced = moved.filter(k => k.indexOf('_yoast_') === 0);
  const collateral = moved.filter(k => k.indexOf('_yoast_') !== 0);
  if (collateral.length) warns.push('meta_collateral_change');
  const logLines = changedKeys.map(k => POST_ID + '\t' + k + '\told=' + JSON.stringify(beforeSnapshot[k]||'').slice(0,140) + '\tnew=' + JSON.stringify(META_SET[k]||'').slice(0,140));
  return {tool:'patch_helper v12', id:j.id, http:r.status, mode:(META_ONLY?'meta-only':'content'),
          status:j.status, status_after:after.status, date:j.date,
          modified_before_local:before, modified_local:after.modified,
          modified_moved: before !== after.modified,
          meta_targets:reqKeys, meta_changed:changedKeys, meta_not_saved:notSaved,
          meta_collateral:collateral, meta_theme_synced:synced, log_lines:logLines,
          content_unchanged: META_ONLY ? (raw === ((after.content||{}).raw||'')) : null,
          kw:(am._kh_kw||'').length, desc:(am._kh_desc||'').length, title:(am._kh_title||'').length,
          desc_before:descBefore, desc_given:(DESC||'').length, desc_filled:(!descBefore && !!DESC),
          desc_forced:descForced,
          desc_overwritten: descForced ? {before_len:descBefore, after_len:(DESC||'').length, before_preview:descOld.slice(0,120)} : null,
          lang:am._kh_lang, scope:(am._kh_scope||'').length, src:(am._td_src||'').length,
          topic_before:topicBefore, topic_after:topicAfter, topic_sent:(topicReadable && !META_ONLY),
          warning:(warns[0]||'none'), warnings:warns};
})();"""


def build_js(pid, find, repl, out, desc='', force_desc=False, meta_set=None, meta_only=False):
    js = (JS_TEMPLATE
          .replace('__ID__', str(int(pid)))
          .replace('__FIND__', json.dumps(find, ensure_ascii=True))
          .replace('__REPL__', json.dumps(repl, ensure_ascii=True))
          .replace('__DESC__', json.dumps(desc or '', ensure_ascii=True))
          .replace('__FORCE__', 'true' if force_desc else 'false')
          .replace('__META__', json.dumps(meta_set or {}, ensure_ascii=True))
          .replace('__META_ONLY__', 'true' if meta_only else 'false'))
    open(out, 'w', encoding='utf-8').write(js)
    return {'tool': 'patch_helper ' + VERSION, 'out': out, 'post': int(pid),
            'mode': 'meta-only' if meta_only else 'content',
            'meta_targets': sorted((meta_set or {}).keys()), 'js_bytes': len(js),
            'note': 'browser mode: run the js, then append result.log_lines to patch_helper-meta.log'}


def _auth_header(user, password):
    raw = ('%s:%s' % (user, password)).encode('utf-8')
    return 'Basic ' + base64.b64encode(raw).decode('ascii')


def _nocache(url):
    """v14: append a unique query param so no proxy/object cache can answer."""
    sep = '&' if '?' in url else '?'
    return '%s%s_=%d' % (url, sep, int(time.time() * 1000))


def _request(method, url, auth, body=None):
    if method.upper() == 'GET':
        url = _nocache(url)
    data = json.dumps(body).encode('utf-8') if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header('Authorization', auth)
    req.add_header('User-Agent', UA)
    req.add_header('Accept', 'application/json')
    if data is not None:
        req.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=45) as r:
            return r.status, json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        payload = e.read().decode('utf-8', 'replace')
        try:
            parsed = json.loads(payload)
        except Exception:
            parsed = {'raw': payload[:400]}
        return e.code, parsed


def run_rest(pid, find, repl, base, dry_run, desc='', force_desc=False,
             meta_set=None, allow_any=False, meta_only=False):
    user = os.environ.get('KH_REST_USER', '').strip()
    password = os.environ.get('KH_REST_APP_PASSWORD', '').strip()
    if not user or not password:
        return {'error': 'missing_credentials',
                'hint': 'set KH_REST_USER and KH_REST_APP_PASSWORD (read the app password from the vault)'}
    auth = _auth_header(user, password)
    base = base.rstrip('/')
    url = '%s/wp-json/wp/v2/posts/%d?context=edit' % (base, int(pid))
    st, p = _request('GET', url, auth)
    if st != 200 or not isinstance(p, dict) or 'id' not in p:
        return {'error': 'read_failed', 'http': st, 'detail': p}
    before = p.get('modified')
    topic_readable = TOPIC_FIELD in p
    topic_before = p.get(TOPIC_FIELD) if topic_readable else None
    raw = (p.get('content') or {}).get('raw', '') or ''
    meta_in = p.get('meta') or {}
    meta_set = meta_set or {}
    result = {'tool': 'patch_helper ' + VERSION, 'post': int(pid),
              'mode': 'meta-only' if meta_only else 'content',
              'modified_before': before, 'status_before': p.get('status'),
              'topic_before': topic_before, 'topic_sent': (topic_readable and not meta_only)}

    # ---- v8: validate the named keys against the real post first
    v = validate_meta(meta_in, meta_set, allow_any)
    if v['errors']:
        first = v['errors'][0]
        out = dict(first)
        out.update({'post': int(pid), 'errors': v['errors'],
                    'meta_targets': sorted(meta_set.keys()),
                    'existing_keys': v['existing_keys'],
                    'wrote': False})
        return out
    changed = v['changed']
    result['meta_targets'] = sorted(meta_set.keys())
    result['meta_changed'] = sorted(changed.keys())
    result['meta_unchanged'] = sorted(v['unchanged'])
    if meta_set and not changed and not desc:
        result.update({'error': 'meta_no_change', 'wrote': False,
                       'why': 'every named key already holds that value',
                       'hint': 'nothing was sent, so the post did not move'})
        return result

    # ---- content
    if not meta_only:
        if find not in raw:
            return {'error': 'find_not_present', 'http': st, 'modified_before_local': before}
        result['occurrences'] = raw.count(find)
        if result['occurrences'] > 1 and not dry_run:
            result['error'] = 'find_ambiguous'
            return result
        # v13: hash the body so a frozen `modified` cannot hide a real change
        result['body_len_before'] = len(raw)
        result['body_hash_before'] = hashlib.md5(raw.encode('utf-8')).hexdigest()[:12]
        _planned = raw.replace(find, repl, 1)
        result['body_len_planned'] = len(_planned)
        result['body_hash_planned'] = hashlib.md5(_planned.encode('utf-8')).hexdigest()[:12]
        result['body_changed_planned'] = (result['body_hash_planned'] != result['body_hash_before'])

    # ---- meta payload: the full set as read (see the module docstring: the theme
    # rewrites _kh_title from the post title when a save omits it), named keys replaced
    meta = {k: val for k, val in meta_in.items()
            if (k.startswith(META_PREFIXES) or k in META_EXTRA) and k not in META_EXCLUDE}
    meta.update(changed)
    missing = [k for k in ('_kh_kw', '_kh_title')
               if not meta_in.get(k) and k not in meta_set]
    if missing:
        return {'error': 'meta_empty_before_patch', 'missing': missing}
    desc_before = len(meta_in.get('_kh_desc') or '')
    desc = desc or ''
    desc_forced = False
    desc_old = ''
    if '_kh_desc' not in meta_set:
        if not desc_before:
            if not desc:
                return {'error': 'meta_empty_before_patch', 'missing': ['_kh_desc'],
                        'hint': 'pass --desc "..." to fill it in the same patch'}
            meta['_kh_desc'] = desc
        elif desc and desc != meta_in.get('_kh_desc'):
            if not force_desc:
                return {'error': 'desc_already_set', 'desc_before': desc_before,
                        'desc_given': len(desc), 'hint': 'pass --force-desc to overwrite'}
            desc_forced = True
            desc_old = meta_in.get('_kh_desc') or ''
            meta['_kh_desc'] = desc
    result.update({'meta_sent_count': len(meta),
                   'meta_keys': len(meta),
                   'desc_before': desc_before, 'desc_given': len(desc),
                   'desc_filled': (not desc_before and bool(desc)),
                   'desc_forced': desc_forced})

    if dry_run:
        result['dry_run'] = True
        result['wrote'] = False
        if not meta_only:
            result['body_changed'] = result.get('body_changed_planned')
        result['plan'] = {k: {'before_len': len('' if meta_in.get(k) is None else str(meta_in.get(k))),
                              'before': _preview(meta_in.get(k)),
                              'after_len': len(str(val)), 'after': _preview(val)}
                          for k, val in sorted(changed.items())}
        return result

    # ---- write
    body = {'meta': meta}
    # status echo: a meta-only PATCH without status can drop a published post to draft
    if p.get('status'):
        body['status'] = p['status']
    if not meta_only:
        body['content'] = raw.replace(find, repl, 1)
        if topic_readable:
            body[TOPIC_FIELD] = topic_before
    st2, j = _request('POST', '%s/wp-json/wp/v2/posts/%d' % (base, int(pid)), auth, body)
    result['http'] = st2
    result['wrote'] = (st2 == 200)
    if desc_forced and st2 == 200:
        result['desc_overwritten'] = {'before_len': len(desc_old), 'after_len': len(desc),
                                      'before_preview': desc_old[:120]}
        result['desc_log'] = log_force_desc(pid, desc_old, desc)
    if changed and st2 == 200:
        result.update(log_meta(pid, changed, meta_in))

    # ---- read back and verify
    st3, after = _request('GET', '%s/wp-json/wp/v2/posts/%d?context=edit&_fields=id,status,date,modified,meta,kh_topic,content' % (base, int(pid)), auth)
    am = (after.get('meta') if isinstance(after, dict) else {}) or {}
    result.update({
        'status': j.get('status') if isinstance(j, dict) else None,
        'status_after': after.get('status') if isinstance(after, dict) else None,
        'modified_local': after.get('modified') if isinstance(after, dict) else None,
        'modified_moved': (after.get('modified') if isinstance(after, dict) else None) != before,
        'kw': len(am.get('_kh_kw') or ''), 'desc': len(am.get('_kh_desc') or ''),
        'title': len(am.get('_kh_title') or ''), 'lang': am.get('_kh_lang') or am.get('_kh_lang'),
        'scope': len(am.get('_kh_scope') or ''), 'src': len(am.get('_td_src') or ''),
        'src_before': len(meta_in.get('_td_src') or ''),
    })
    topic_after = after.get(TOPIC_FIELD) if isinstance(after, dict) else None
    result['topic_after'] = topic_after
    if meta_only:
        raw_after = ((after.get('content') or {}).get('raw') or '') if isinstance(after, dict) else ''
        result['content_unchanged'] = (raw_after == raw)
        result['body_changed'] = False
    else:
        raw_after = ((after.get('content') or {}).get('raw') or '') if isinstance(after, dict) else ''
        result['body_len_after'] = len(raw_after)
        result['body_hash_after'] = hashlib.md5(raw_after.encode('utf-8')).hexdigest()[:12]
        result['body_changed'] = (result['body_hash_after'] != result.get('body_hash_before'))
        if result['body_changed'] and not result.get('modified_moved'):
            result['warning'] = 'modified_frozen_while_body_changed'
            result['warning_detail'] = ('المتن اتغيّر فعلاً (الهاش مختلف قبل/بعد) لكن modified ما اتحركش: '
                                        'الثيم/بلجن ماسك post_modified. متعتمدش على modified كدليل على '
                                        'إن حاجة اتغيّرت أو ما اتغيّرتش - اقرا الحقل اللي غيّرته.')

    # v8 verification
    not_saved = sorted(k for k, val in changed.items() if not _same(am.get(k), val))
    moved = sorted(k for k in meta_in
                   if k not in changed and k != '_kh_updated'
                   and not _same(meta_in.get(k), am.get(k)))
    # _yoast_* are mirrors the theme writes from _kh_*; a change there is the sync
    # doing its job, not damage. Anything else moving is collateral and a warning.
    synced = [k for k in moved if k.startswith('_yoast_')]
    collateral = [k for k in moved if not k.startswith('_yoast_')]
    result['meta_not_saved'] = not_saved
    result['meta_collateral'] = collateral
    result['meta_theme_synced'] = {k: {'before': _preview(meta_in.get(k), 60),
                                       'after': _preview(am.get(k), 60)} for k in synced}

    warns = []
    if result.get('status_after') and result['status_after'] != 'publish':
        warns.append('not_publish')
    if result.get('src_before') and not result.get('src'):
        warns.append('src_lost')
    if not topic_readable and not meta_only:
        warns.append('topic_not_readable')

    def _empty(v):
        return v is None or (isinstance(v, (list, dict)) and len(v) == 0)
    if not meta_only and topic_readable and not _empty(topic_before) and _empty(topic_after):
        warns.append('topic_lost')
    if desc and not desc_before and len(am.get('_kh_desc') or '') != len(desc):
        warns.append('desc_not_saved')
    if not_saved:
        warns.append('meta_not_saved')
    if collateral:
        warns.append('meta_collateral_change')
    if meta_only and result.get('content_unchanged') is False:
        warns.append('content_moved')
    result['warnings'] = warns
    result['warning'] = warns[0] if warns else 'none'
    return result


def main(argv):
    rest = False
    dry = False
    force_desc = False
    allow_any = False
    base = 'https://khafqa.com'
    desc = ''
    meta_pairs = []
    args = []
    i = 1
    while i < len(argv):
        a = argv[i]
        if a in ('--base', '--desc', '--meta'):
            if i + 1 >= len(argv):
                print(json.dumps({'error': 'missing_value', 'flag': a}, ensure_ascii=False, indent=1))
                return 2
            if a == '--base':
                base = argv[i + 1]
            elif a == '--desc':
                desc = argv[i + 1]
            else:
                meta_pairs.append(argv[i + 1])
            i += 2
            continue
        if a == '--rest':
            rest = True
        elif a == '--dry-run':
            dry = True
        elif a == '--force-desc':
            force_desc = True
        elif a == '--allow-any-meta':
            allow_any = True
        elif a.startswith('--'):
            pass                      # unknown flag: ignored, same as v5-v7
        else:
            args.append(a)
        i += 1

    meta_set, err = parse_meta_pairs(meta_pairs)
    if err:
        print(json.dumps(err, ensure_ascii=False, indent=1))
        return 2

    if not args:
        print(__doc__)
        return 2
    pid = args[0]
    # meta-only: just the post id plus --meta, no find/repl files
    if len(args) == 1 and meta_set:
        if rest:
            out = run_rest(pid, '', '', base, dry, desc, force_desc, meta_set, allow_any, meta_only=True)
        else:
            print('browser mode needs an output .js path (or use --rest)')
            return 2
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return 0 if not (isinstance(out, dict) and out.get('error')) else 1
    if len(args) < 3:
        print(__doc__)
        return 2
    find_path, repl_path = args[1], args[2]
    try:
        # v10: newline='' keeps CRLF. Article bodies are stored with \r\n, and
        # universal-newline reading turned every \r\n into \n, so any multi-line
        # find could never match and returned find_not_present for text that is there.
        find = open(find_path, encoding='utf-8', newline='').read()
        repl = open(repl_path, encoding='utf-8', newline='').read()
    except OSError as e:
        print(json.dumps({'error': 'file_not_found', 'file': getattr(e, 'filename', ''),
                          'detail': str(e)}, ensure_ascii=False, indent=1))
        return 1
    if rest:
        out = run_rest(pid, find, repl, base, dry, desc, force_desc, meta_set, allow_any, meta_only=False)
    else:
        if len(args) < 4:
            print('browser mode needs an output .js path (or use --rest)')
            return 2
        out = build_js(pid, find, repl, args[3], desc, force_desc, meta_set, False)
    print(json.dumps(out, ensure_ascii=False, indent=1))
    return 0 if not (isinstance(out, dict) and out.get('error')) else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv))

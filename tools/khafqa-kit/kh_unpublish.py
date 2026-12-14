#!/usr/bin/env python3
"""kh_unpublish.py - put ONE post back to status=draft (revert path for QA test step 5).

Why this exists: no desk tool can unpublish. patch_helper has no --status flag
(unknown flags are silently ignored and it exits 2 printing its doc), kh_drafts is
read-only, rest_publish only publishes, kh_pub_guard has no rollback, and kh_publish
only writes {'status':'publish'}.

What it does:
  1. GET  /wp-json/wp/v2/posts/<id>?context=edit&cb=<random>   (cache-buster, always)
  2. build the meta payload from what the post actually holds: every _kh_* / _td_* /
     kh_lang key EXCEPT _kh_updated (the theme stamp owns it). The set is echoed back
     exactly as read, because the theme rewrites _kh_title from the post title on any
     save whose meta payload leaves _kh_title out.
  3. POST {'status': 'draft', 'meta': <that set>}   (no title, no content: the body is
     never touched)
  4. read the post back and report status + the three named meta keys, old vs new.

Usage:
  kh_unpublish.py --post 12345 --vault /tmp/vault-kh/            # write
  kh_unpublish.py --post 12345 --vault /tmp/vault-kh/ --dry      # GET + print payload only

Exit: 0 ok (status now draft) · 1 read/write failed · 2 bad input · 3 status did not change
"""
import base64
import json
import random
import sys
import urllib.error
import urllib.request

BASE = 'https://khafqa.com'
UA = 'KhafqaEditorial/1.0'   # same UA as kh_publish: the site 403s an unknown one
KEEP = ('_kh_title', '_kh_kw', '_kh_desc')

HELP = """usage: kh_unpublish.py --post <id> --vault <folder> [--dry]

Put ONE post back to status=draft. Revert path for a post that was published by
mistake. No desk tool could unpublish: patch_helper has no --status flag,
kh_drafts is read-only, rest_publish only publishes, kh_pub_guard has no rollback,
kh_publish only writes {'status':'publish'}.

options:
  --post ID      the post to revert (required)
  --vault DIR    folder holding the app-password files 'username' and 'password'
                 (required) - same vault the other desk tools take
  --dry          GET the post and print the exact payload; write nothing

what it sends:
  POST /wp-json/wp/v2/posts/<id>  {"status": "draft", "meta": <set as read>}
  The meta set is every _kh_* / _td_* / kh_lang key the post already holds, echoed
  back exactly, except _kh_updated (the theme stamp owns it). No title and no
  content: the body is never touched. The read uses a cache-buster (&cb=).

reads back:
  status + _kh_title / _kh_kw / _kh_desc, before vs after, plus meta_survived.

exit: 0 status is now draft (and meta survived) | 3 status did not change
      1 read or write failed | 2 bad input
"""



def die(code, msg):
    print(json.dumps({'error': msg}, ensure_ascii=False, indent=1))
    sys.exit(code)


def main(argv):
    if len(argv) < 2 or '--help' in argv or '-h' in argv:
        print(HELP)
        return 0 if len(argv) >= 2 else 2
    pid = None
    vault = None
    dry = False
    i = 1
    while i < len(argv):
        a = argv[i]
        if a in ('--post', '--vault'):
            if i + 1 >= len(argv):
                die(2, 'missing_value:%s' % a)
            if a == '--post':
                pid = argv[i + 1]
            else:
                vault = argv[i + 1].rstrip('/')
            i += 2
            continue
        if a == '--dry':
            dry = True
        i += 1
    if not pid or not vault:
        die(2, 'need --post <id> and --vault <folder>')
    try:
        user = open(vault + '/username').read().strip()
        pwd = open(vault + '/password').read().strip()
    except OSError as e:
        die(2, 'vault unreadable: %s' % e)
    auth = 'Basic ' + base64.b64encode(('%s:%s' % (user, pwd)).encode()).decode()

    def req(method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(BASE + path, data=data, method=method)
        r.add_header('Authorization', auth)
        r.add_header('Content-Type', 'application/json')
        r.add_header('User-Agent', UA)
        try:
            with urllib.request.urlopen(r, timeout=45) as resp:
                return resp.status, json.loads(resp.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            return e.code, {'raw': e.read().decode('utf-8', 'replace')[:600]}
        except Exception as e:                                    # noqa: BLE001
            return 0, {'raw': str(e)}

    fields = 'id,status,title,meta,date,modified'
    st, post = req('GET', '/wp-json/wp/v2/posts/%s?context=edit&cb=%d&_fields=%s'
                   % (pid, random.randint(10 ** 8, 10 ** 9), fields))
    if st != 200 or not isinstance(post, dict) or 'meta' not in post:
        die(1, 'GET failed http=%s body=%s' % (st, json.dumps(post, ensure_ascii=False)[:400]))

    meta = post.get('meta') or {}
    send = {k: v for k, v in meta.items()
            if (k.startswith('_kh_') or k.startswith('_td_') or k == 'kh_lang') and k != '_kh_updated'}
    payload = {'status': 'draft', 'meta': send}
    before = {'status': post.get('status'), 'meta_keys': len(send)}
    for k in KEEP:
        before[k] = (meta.get(k) or '')[:80]

    if dry:
        print(json.dumps({'dry': True, 'post': post.get('id'), 'before': before,
                          'payload': payload}, ensure_ascii=False, indent=1))
        return 0

    st2, res = req('POST', '/wp-json/wp/v2/posts/%s' % pid, payload)
    st3, back = req('GET', '/wp-json/wp/v2/posts/%s?context=edit&cb=%d&_fields=%s'
                    % (pid, random.randint(10 ** 8, 10 ** 9), fields))
    after_meta = (back.get('meta') if isinstance(back, dict) else None) or {}
    after = {'status': (back.get('status') if isinstance(back, dict) else None),
             'http_readback': st3}
    for k in KEEP:
        after[k] = (after_meta.get(k) or '')[:80]
    out = {'post': int(pid) if str(pid).isdigit() else pid, 'write_http': st2,
           'write_body': res if st2 not in (200, 201) else 'ok',
           'before': before, 'after': after,
           'meta_survived': all(before[k] == after[k] for k in KEEP)}
    print(json.dumps(out, ensure_ascii=False, indent=1))
    return 0 if after['status'] == 'draft' else 3


if __name__ == '__main__':
    sys.exit(main(sys.argv))

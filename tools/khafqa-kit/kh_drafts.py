#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""kh_drafts.py v1.0 - count the drafts nobody finished. READ ONLY, it never deletes.

Why it exists (Main, 10 Dec 09:35): `kh_publish --create` makes the draft and uploads the
cover BEFORE the gate runs. When the gate refuses, the draft stays on the site. Most get
finished and published; some are abandoned (15647 was thrown away yesterday). Nobody could
say how many there are, so this counts them.

What it does: one authenticated GET on /wp/v2/posts?status=draft, page by page, and prints
every draft older than --hours, with its title, the date it was created and how old it is.
Nothing else. No POST, no DELETE, no status change - the decision stays with Main.

Reading the count:
  * `created` is the post's `date`, which a draft keeps from the moment it was created.
  * a post that was published and later set back to draft also appears here. `modified` is
    printed next to it so a recently-touched draft is visible as such - this tool cannot
    tell "never published" from "unpublished", only a human can.

Usage
  python3 kh_drafts.py --vault /home/sandbox/.vault/<desk>-app-password-<id>/
  python3 kh_drafts.py --vault ... --hours 48 --json

  --vault  (required)  folder with the WordPress application-password files
                       'username' and 'password'; also KH_VAULT
  --hours  (default 24) age in hours below which a draft is not listed
  --base   (default https://khafqa.com/wp-json) also KH_BASE
  --json   machine-readable output

Exit codes: 0 listed (even when the count is zero), 4 bad input or a refused request.
"""
import argparse, base64, datetime, json, os, sys, time
import urllib.request, urllib.error

VERSION = 'v1.0-2026-12-10'
UA = 'KhafqaEditorial/1.0'
SITE_TZ = datetime.timezone(datetime.timedelta(hours=2))   # khafqa runs on +02:00
PAGE_SLEEP = 1.1        # Main: one request at a time, at least a second apart
MAX_PAGES = 5           # 500 drafts is far past anything real; print when the cap is hit


def die(msg, code=4):
    print(msg, file=sys.stderr)
    return code


def creds(vault):
    vault = vault.rstrip('/') + '/'
    return (open(vault + 'username').read().strip(),
            open(vault + 'password').read().strip())


def api(base, vault, path):
    u, p = creds(vault)
    req = urllib.request.Request(base + path)
    req.add_header('Authorization',
                   'Basic ' + base64.b64encode(('%s:%s' % (u, p)).encode()).decode())
    req.add_header('User-Agent', UA)
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return r.status, json.loads(r.read()), dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, {'error': e.read()[:400].decode('utf-8', 'replace')}, dict(e.headers)


def parse_local(raw):
    """A WordPress local `date` ('2026-12-09T14:05:31') as a site-clock datetime."""
    try:
        return datetime.datetime.strptime(raw[:19], '%Y-%m-%dT%H:%M:%S').replace(tzinfo=SITE_TZ)
    except (TypeError, ValueError):
        return None


def main():
    ap = argparse.ArgumentParser(description='count drafts older than N hours (read only)')
    ap.add_argument('--vault', default=os.environ.get('KH_VAULT'))
    ap.add_argument('--base', default=os.environ.get('KH_BASE', 'https://khafqa.com/wp-json'))
    ap.add_argument('--hours', type=float, default=24)
    ap.add_argument('--json', action='store_true')
    a = ap.parse_args()

    if not a.vault:
        return die('BAD INPUT: no vault folder - pass --vault, e.g. '
                   '--vault /home/sandbox/.vault/<desk>-app-password-<id>/')
    vault = a.vault.rstrip('/')
    if not (os.path.isfile(vault + '/username') and os.path.isfile(vault + '/password')):
        return die('BAD INPUT: vault %r has no readable username/password files' % vault)

    fields = 'id,date,modified,title,link,author,status'
    rows, page, capped = [], 1, False
    while page <= MAX_PAGES:
        path = ('/wp/v2/posts?status=draft&per_page=100&page=%d&orderby=date&order=asc'
                '&_fields=%s' % (page, fields))
        code, body, headers = api(a.base, vault, path)
        if code == 400 and isinstance(body, dict) and 'rest_post_invalid_page_number' in str(body):
            break                                   # past the last page: normal end
        if code != 200:
            return die('READ FAILED (HTTP %s): %s' % (code, str(body)[:300]))
        if not isinstance(body, list) or not body:
            break
        rows += body
        total_pages = headers.get('X-WP-TotalPages') or headers.get('x-wp-totalpages')
        if total_pages and page >= int(total_pages):
            break
        if len(body) < 100:
            break
        page += 1
        if page > MAX_PAGES:
            capped = True
        time.sleep(PAGE_SLEEP)

    now = datetime.datetime.now(SITE_TZ)
    old = []
    for p in rows:
        created = parse_local(p.get('date'))
        if created is None:
            continue
        age_h = (now - created).total_seconds() / 3600.0
        if age_h < a.hours:
            continue
        mod = parse_local(p.get('modified'))
        old.append({
            'id': p.get('id'),
            'created': created.strftime('%Y-%m-%d %H:%M'),
            'modified': mod.strftime('%Y-%m-%d %H:%M') if mod else '',
            'age_days': round(age_h / 24.0, 1),
            'title': (p.get('title') or {}).get('rendered', '').strip(),
            'author': p.get('author'),
            'link': p.get('link'),
            'edit': '%s/wp-admin/post.php?post=%s&action=edit' % (a.base.split('/wp-json')[0], p.get('id')),
        })

    out = {'version': VERSION, 'read_only': True, 'hours': a.hours,
           'drafts_total': len(rows), 'older_than_hours': len(old),
           'capped_at_500': capped, 'drafts': old}
    if a.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return 0

    print('%s | READ ONLY - nothing is deleted or changed' % VERSION)
    print('drafts on the site: %d | older than %g h: %d%s'
          % (len(rows), a.hours, len(old), '  (listing capped at 500 drafts)' if capped else ''))
    if old:
        print('')
        print('%-6s %-16s %-16s %5s  %s' % ('id', 'created', 'modified', 'days', 'title'))
        for d in old:
            print('%-6s %-16s %-16s %5s  %s'
                  % (d['id'], d['created'], d['modified'], d['age_days'], d['title'][:60]))
        print('')
        print('a draft that was published and later set back to draft looks the same here - '
              'check `modified` before deciding.')
    return 0


if __name__ == '__main__':
    sys.exit(main())

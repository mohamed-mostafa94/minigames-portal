#!/usr/bin/env python3
"""kh_upload_cover.py - the one shared cover uploader for khafqa desks.

Why this exists (incident 2026-12-09 06:22): a cover upload returned 520, a follow-up
script then took "the newest media on the site" and set it as featured_media, and the
article ended up with another desk's image. The root cause was that uploaded media had
`post` and `post_parent` = null, so nothing could be verified against the article.

Rules this script enforces:
  1. every media row is created with `post=<post id>` so post_parent is recorded;
  2. the upload is verified: if the response `post` is not the post id, nothing is set
     as featured and the script exits non-zero;
  3. setting featured_media re-reads the media row and refuses unless post_parent is
     exactly the post id - never "the latest upload".

Usage (one cover per call):
    python3 kh_upload_cover.py --post 1234 --file cover.webp --alt "..." [--title T]
                               [--set-featured] [--json]
    # fallback when the media was uploaded before the post existed:
    python3 kh_upload_cover.py --post 1234 --attach-media 5678 [--set-featured] [--json]

v1.1 (9 Dec 12:40, Main): the alt gate. A cover upload is refused when --alt is empty or
shorter than 60 characters, because 314 of the 1,106 covers on the site carried a 22-56
character alt (28 with none at all) - the renderers print a ready `ALT:` line and the desks
were not taking it. The refusal prints that line back when it can find it (an --alt-file, or
a sidecar `<image>.alt` next to the file). --dry runs every check and stops before uploading.

Exit codes: 0 ok, 2 upload failed, 3 parent mismatch (refused), 4 featured refused,
5 alt refused (empty or under 60 characters), 6 bad input.
"""
import argparse, base64, json, mimetypes, os, sys, urllib.error, urllib.request, uuid

UA = 'KhafqaEditorial/1.0'
MIN_ALT = 60      # v1.1: a cover alt shorter than this is refused
MAX_ALT = 125     # WordPress-side cap kept from before
ALT_HINT = ("شيل سطر ALT اللي الرندرر طبعه (بيبدأ بـ'ALT:') وحطه في --alt، أو احفظه في "
            "ملف جانب الصورة باسم <اسم الصورة>.alt ومرّره بـ--alt-file")

# Desk-neutral (Main, 9 Dec 10:38): same config model as kh_publish.py.
#   --vault KH_VAULT (required)   folder with the app-password files username/password
#   --base  KH_BASE  default https://khafqa.com/wp-json
CFG = {'vault': None, 'base': 'https://khafqa.com/wp-json'}


def _auth():
    vault = (CFG.get('vault') or '').rstrip('/') + '/'
    u = open(vault + 'username').read().strip()
    p = open(vault + 'password').read().strip()
    return 'Basic ' + base64.b64encode(('%s:%s' % (u, p)).encode()).decode()


def _call(path, data=None, method=None, headers=None):
    r = urllib.request.Request(CFG['base'] + path, data=data, method=method or ('POST' if data is not None else 'GET'))
    r.add_header('Authorization', _auth())
    r.add_header('User-Agent', UA)
    for k, v in (headers or {}).items():
        r.add_header(k, v)
    try:
        with urllib.request.urlopen(r, timeout=120) as x:
            return x.status, json.loads(x.read())
    except urllib.error.HTTPError as e:
        body = e.read()[:300].decode('utf8', 'replace')
        return e.code, {'error': body}


def alt_suggestion(image_path, alt_file=None):
    """The renderer prints a ready `ALT: ...` line. Find it: an explicit --alt-file first,
    then a sidecar next to the image (<image>.alt, or the renderer's stdout saved there)."""
    cands = []
    if alt_file:
        cands.append(alt_file)
    if image_path:
        cands += [image_path + '.alt', os.path.splitext(image_path)[0] + '.alt']
    for c in cands:
        try:
            txt = open(c, encoding='utf-8').read()
        except OSError:
            continue
        for line in txt.splitlines():
            line = line.strip()
            if line.upper().startswith('ALT:'):
                line = line[4:].strip()
            if len(line) >= MIN_ALT:
                return line[:MAX_ALT]
    return ''


def alt_gate(alt, image_path, alt_file=None):
    """v1.1: returns (code, message). code 0 = pass. Never uploads anything."""
    a = ' '.join((alt or '').split())
    if len(a) < MIN_ALT:
        # v1.2: a human sidecar next to the cover is used as-is instead of refusing.
        # That is how a desk that renders a cover (and gets its `ALT:` line) can upload it
        # through kh_publish, which has no --alt flag yet.
        sc = alt_suggestion(image_path, alt_file)
        if sc:
            return 0, sc
        why = ('فاضي' if not a else '%d حرف بس' % len(a))
        msg = ['ALT REFUSED: الـalt %s — الحد الأدنى %d حرف.' % (why, MIN_ALT)]
        hint = ''
        if hint:
            msg.append('سطر الـALT من الرندرر: %s' % hint)
            msg.append('استخدمه: --alt "%s"' % hint.replace('"', "'"))
        else:
            msg.append(ALT_HINT)
        return 5, '\n'.join(msg)
    if len(a) > MAX_ALT:
        a = a[:MAX_ALT]
    return 0, a



def upload(post_id, path, alt='', title=''):
    post_id = int(post_id)
    mime = mimetypes.guess_type(path)[0] or 'image/webp'
    filename = os.path.basename(path)
    data = open(path, 'rb').read()
    status, media = _call(
        '/wp/v2/media?post=%d' % post_id,
        data=data,
        headers={
            'Content-Type': mime,
            'Content-Disposition': 'attachment; filename="%s"' % filename,
        },
    )
    if status not in (200, 201) or 'id' not in media:
        return 2, {'error': 'upload failed', 'status': status, 'body': media}
    mid = media['id']
    if media.get('post') != post_id:
        return 3, {'error': 'parent mismatch after upload', 'media': mid,
                   'post_parent': media.get('post'), 'expected': post_id}
    patch = {}
    if alt:
        patch['alt_text'] = alt[:125]
    if title:
        patch['title'] = title
    if patch:
        _call('/wp/v2/media/%d' % mid, data=json.dumps(patch).encode(),
              headers={'Content-Type': 'application/json'})
    return 0, {'media': mid, 'post_parent': post_id,
               'source_url': media.get('source_url')}


def attach(post_id, media_id):
    """Fallback when the upload had to happen before the post existed:
    PATCH /wp/v2/media/<id> with {"post": <post_id>}, then verify."""
    post_id, media_id = int(post_id), int(media_id)
    status, cur = _call('/wp/v2/media/%d?context=edit&_fields=id,post' % media_id)
    if status != 200:
        return 3, {'error': 'media read failed', 'status': status}
    owner = cur.get('post')
    if owner not in (None, 0, post_id):
        # never steal a media row that already belongs to another post
        return 3, {'error': 'refused: media already attached to another post',
                   'media': media_id, 'post': owner, 'expected': post_id}
    if owner == post_id:
        return 0, {'media': media_id, 'post_parent': post_id, 'already_attached': True}
    status, media = _call('/wp/v2/media/%d' % media_id,
                          data=json.dumps({'post': post_id}).encode(),
                          headers={'Content-Type': 'application/json'})
    if status not in (200, 201):
        return 3, {'error': 'attach failed', 'status': status, 'body': media}
    status, media = _call('/wp/v2/media/%d?context=edit&_fields=id,post' % media_id)
    if status != 200 or media.get('post') != post_id:
        return 3, {'error': 'parent not recorded after attach', 'media': media_id,
                   'post': media.get('post'), 'expected': post_id}
    return 0, {'media': media_id, 'post_parent': post_id}


def set_featured(post_id, media_id):
    post_id, media_id = int(post_id), int(media_id)
    status, media = _call('/wp/v2/media/%d?context=edit&_fields=id,post' % media_id)
    if status != 200:
        return 4, {'error': 'media read failed', 'status': status}
    if media.get('post') != post_id:
        return 4, {'error': 'refused: media is not attached to this post',
                   'media': media_id, 'post_parent': media.get('post'), 'expected': post_id}
    status, post = _call('/wp/v2/posts/%d' % post_id,
                         data=json.dumps({'featured_media': media_id}).encode(),
                         headers={'Content-Type': 'application/json'})
    if status != 200:
        return 4, {'error': 'set featured failed', 'status': status}
    return 0, {'post': post_id, 'featured_media': post.get('featured_media'),
               'modified': post.get('modified')}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--post', required=True, type=int)
    ap.add_argument('--file')
    ap.add_argument('--attach-media', type=int,
                    help='attach an already-uploaded media id to the post (fallback path)')
    ap.add_argument('--alt', default='')
    ap.add_argument('--alt-file', help='file holding the renderer ALT: line (or a sidecar <image>.alt)')
    ap.add_argument('--dry', action='store_true', help='run every check, stop before uploading')
    ap.add_argument('--title', default='')
    ap.add_argument('--set-featured', action='store_true')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--vault', help='folder with the app-password files username/password (required)')
    ap.add_argument('--base', help='REST base, default https://khafqa.com/wp-json')
    a = ap.parse_args()
    for key in CFG:
        val = getattr(a, key, None) or os.environ.get('KH_' + key.upper())
        if val:
            CFG[key] = val
    vault = (CFG.get('vault') or '').rstrip('/')
    if not vault:
        print('BAD INPUT: no vault folder - pass --vault (or KH_VAULT), e.g. '
              '--vault /home/sandbox/.vault/<desk>-app-password-<id>/', file=sys.stderr)
        return 4
    if not (os.path.isfile(vault + '/username') and os.path.isfile(vault + '/password')):
        print('BAD INPUT: vault %r has no username/password files - pass --vault (or KH_VAULT)'
              % vault, file=sys.stderr)
        return 4
    CFG['vault'] = vault
    if a.attach_media:
        code, out = attach(a.post, a.attach_media)
    elif a.file:
        if not os.path.isfile(a.file):
            print('BAD INPUT: %r is not a file' % a.file, file=sys.stderr)
            return 6
        gcode, gmsg = alt_gate(a.alt, a.file, a.alt_file)
        if gcode:
            print(gmsg, file=sys.stderr)
            print(json.dumps({'refused': 'alt', 'post': a.post, 'file': a.file,
                              'alt_len': len(' '.join((a.alt or '').split()))}, ensure_ascii=False))
            return gcode
        if a.dry:
            print('alt ok (%d chars); every check passed, nothing uploaded (--dry)' % len(gmsg))
            return 0
        code, out = upload(a.post, a.file, gmsg, a.title)
    else:
        ap.error('one of --file or --attach-media is required')
        return 2
    if code == 0 and a.set_featured:
        code, feat = set_featured(a.post, out['media'])
        out['featured'] = feat
    print(json.dumps(out, ensure_ascii=False))
    return code


if __name__ == '__main__':
    sys.exit(main())

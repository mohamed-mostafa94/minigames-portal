#!/usr/bin/env python3
"""Give a changed image a new name and repoint every reference to it.

`_headers` serves /assets/* as `immutable, max-age=31536000`: the URL is the version.
A new name is therefore the only way a changed image reaches a browser that already
holds the old bytes, and the only way a reviewer stops seeing art the site replaced.

    python3 tools/gen/rehash_asset.py assets/icons/v2/candy-bounce-240.webp

copies the file to `candy-bounce-240.<8 hex of its content>.webp`, rewrites every
reference in *.html, *.json, *.xml, *.txt, *.css and *.js, and leaves the old file on
disk (nothing is deleted, so a reference the rewrite missed still resolves).

Run it, then commit the new file and the rewritten references together.
"""
import argparse
import hashlib
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REF_EXTS = ('.html', '.json', '.xml', '.txt', '.css', '.js', '.mjs', '.csv', '.webmanifest')
SKIP_DIRS = {'.git', 'node_modules', 'tmpcopy'}
HASHED = re.compile(r'\.[0-9a-f]{8}$')


def content_hash(path, n=8):
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()[:n]


def new_name(rel):
    stem, ext = os.path.splitext(rel)
    stem = HASHED.sub('', stem)
    return '%s.%s%s' % (stem, content_hash(os.path.join(ROOT, rel)), ext)


def rewrite(old_rel, new_rel, dry_run):
    forms = ['/' + old_rel, old_rel]
    touched, replaced = [], 0
    for dirpath, dirnames, files in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in files:
            if not name.endswith(REF_EXTS):
                continue
            p = os.path.join(dirpath, name)
            try:
                with open(p, encoding='utf-8') as fh:
                    text = fh.read()
            except (OSError, UnicodeDecodeError):
                continue
            hits = text.count(forms[0]) + text.replace(forms[0], '').count(forms[1])
            if not hits:
                continue
            replaced += hits
            touched.append(os.path.relpath(p, ROOT))
            if dry_run:
                continue
            for f in forms:
                text = text.replace(f, '/' + new_rel if f.startswith('/') else new_rel)
            with open(p, 'w', encoding='utf-8') as fh:
                fh.write(text)
    return touched, replaced


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('paths', nargs='+', help='image paths relative to the repo root')
    ap.add_argument('--dry-run', action='store_true', help='say what would change, write nothing')
    args = ap.parse_args()

    failures = 0
    for raw in args.paths:
        rel = os.path.normpath(raw).lstrip('./')
        src = os.path.join(ROOT, rel)
        if not os.path.isfile(src):
            print('MISSING %s (nothing to rehash)' % rel)
            failures += 1
            continue
        if not rel.startswith('assets/'):
            print('REFUSED %s: only files under assets/ are served immutable' % rel)
            failures += 1
            continue
        dest_rel = new_name(rel)
        if dest_rel == rel:
            print('SKIP %s: the name already carries the content hash' % rel)
            continue
        dest = os.path.join(ROOT, dest_rel)
        if os.path.exists(dest):
            print('SKIP %s: %s already exists' % (rel, dest_rel))
            continue
        if not args.dry_run:
            shutil.copy2(src, dest)
        touched, replaced = rewrite(rel, dest_rel, args.dry_run)
        print('%s %s -> %s' % ('WOULD' if args.dry_run else 'REHASHED', rel, dest_rel))
        print('   %d reference(s) in %d file(s)' % (replaced, len(touched)))
        if replaced == 0:
            print('   WARNING: nothing referenced it; the old name is still on disk, so nothing breaks.')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())

#!/usr/bin/env python3
"""Refuse a push that changes an image without changing its URL.

`_headers` serves every /assets/*.webp as `immutable, max-age=31536000`, so a file
replaced under the same name never reaches a browser that already has it. By 16 Dec
2026 that had happened to 2476 images: reviewers working from a cached page were
looking at art the site had already replaced.

So a push may add an image, delete one, or rename one. It may not modify one in place.
When an image has to change, run `python3 tools/gen/rehash_asset.py <path>` and push the
new name.

Exit 0 = the range touches no image in place. Exit 1 = it does, or the check could not
run at all (fail closed: a gate that cannot answer must not let the push through).
"""
import argparse
import subprocess
import sys

IMAGE_EXTS = ('.webp', '.jpg', '.jpeg', '.png', '.avif', '.gif')


def git(*args):
    r = subprocess.run(['git'] + list(args), capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError('git %s failed: %s' % (' '.join(args), (r.stderr or r.stdout).strip()[:300]))
    return r.stdout


def parse(out):
    pairs = []
    for line in out.splitlines():
        parts = line.split('\t')
        if len(parts) < 2:
            continue
        status = parts[0]
        if status.startswith('R') and len(parts) >= 3:
            pairs.append(('R', parts[1], parts[2]))
        else:
            pairs.append((status[:1], parts[1], None))
    return pairs


def changed_pairs(base, head):
    return parse(git('diff', '--name-status', '-M', base, head))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--changed', action='store_true',
                    help='check what this branch adds on top of origin/main (the push gate)')
    ap.add_argument('--range', metavar='BASE..HEAD', help='check an explicit range, e.g. HEAD~1..HEAD')
    ap.add_argument('--staged', action='store_true', help='check the index against HEAD')
    args = ap.parse_args()

    if args.range:
        base, _, head = args.range.partition('..')
        pairs = changed_pairs(base or 'HEAD', head or 'HEAD')
    elif args.staged:
        pairs = parse(git('diff', '--name-status', '-M', '--cached'))
    else:
        try:
            git('rev-parse', '--verify', '--quiet', 'origin/main')
        except RuntimeError:
            print('ASSET-NAME: cannot read origin/main, refusing (fail closed).')
            return 1
        # three-dot: diff from the merge base, so a stale origin/main (other desks push to the
        # same main every few seconds) cannot make someone else's commit look like ours.
        pairs = parse(git('diff', '--name-status', '-M', 'origin/main...HEAD'))

    bad = []
    for status, path, dest in pairs:
        target = dest or path
        if status == 'M' and target.lower().endswith(IMAGE_EXTS) and target.startswith('assets/'):
            bad.append(target)

    if bad:
        print('ASSET-NAME: %d image(s) changed in place. /assets/* is immutable for a year, so the' % len(bad))
        print('            old bytes keep being served to every browser that already has them.')
        print('            Give each one a new name and repoint the references:')
        for p in sorted(bad):
            print('  python3 tools/gen/rehash_asset.py %s' % p)
        return 1

    print('ASSET-NAME: no image was modified in place (%d file(s) in the range).' % len(pairs))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as exc:  # fail closed: a gate that cannot answer must not pass
        print('ASSET-NAME: check failed (%s); refusing the push.' % exc)
        sys.exit(1)

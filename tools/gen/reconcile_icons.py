"""Reconcile assets/icons: quarantine only files that nothing references.

RULES (agreed with Main, 19 Dec, revised 20 Dec 02:54):
  - THE PAGE REFERENCE WINS. A file a page points at is current and is never archived, however many
    generations of the same slug+size also exist. Multiple referenced generations are a page
    problem, fixed later with a visual check - not by this tool.
  - Quarantine only what nothing points at. That is the whole safe set.
  - Move, never delete. Everything goes to assets/icons_archive/ with the original relative path.
  - Never touch the pixels of a b1-b9 house icon.

USAGE
  python3 reconcile_icons.py --refs refs.txt --tree /path/to/repo [--apply]

  refs.txt: one referenced path per line, as the pages write it. Produce it with subdirectories
  allowed and with non-HTML files swept too - a pattern without [._/-]+ misses assets/icons/v2/
  and made 14 games look iconless on 19 Dec:

    git grep -h -o -E 'assets/icons/[A-Za-z0-9._/-]+-(120|240|480)(\\.v[0-9]+)?\\.(webp|png|jpg)' \
        HEAD -- '*.html' '*.css' '*.js' '*.json' '*.svg' '*.xml' | sort -u

  Without --apply it prints the plan and writes two lists in the current directory:
    archive_list.txt   files that would move to assets/icons_archive/
    current_map.tsv    slug, size, the referenced files kept for it
  Nothing is moved until --apply is passed.

FIXED 20 Dec (both defects proved on a dry run before any move):
  1. the missing-reference counter counted the non-kept side of an AMBIGUOUS pair as a missing file;
     it now counts only references with no file on disk
  2. the archive list contained files pages point at; it now contains only unreferenced files, and
     the run refuses to finish unless the intersection with refs.txt is zero
"""
import argparse
import collections
import os
import re
import shutil
import sys

PAT = re.compile(r'^(?P<slug>.+)-(?P<size>120|240|480|512)(?:\.v(?P<ver>\d+))?\.(?:webp|png|jpg)$')
ARCHIVE = 'assets/icons_archive'


def scan(tree):
    root = os.path.join(tree, 'assets', 'icons')
    found = collections.defaultdict(list)
    for dirpath, _, files in os.walk(root):
        for f in files:
            m = PAT.match(f)
            if not m:
                continue
            rel = os.path.relpath(os.path.join(dirpath, f), tree)
            found[(m.group('slug'), m.group('size'))].append(rel)
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--refs', required=True)
    ap.add_argument('--tree', required=True)
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()

    refs = {l.strip() for l in open(a.refs) if l.strip()}
    found = scan(a.tree)

    keep, archive, ambiguous = {}, [], []
    for key, paths in sorted(found.items()):
        hit = [p for p in paths if p in refs]
        if hit:
            keep[key] = sorted(hit)          # every referenced file stays, whatever generation it is
            if len(hit) > 1:
                ambiguous.append((key, hit))
        archive += [p for p in paths if p not in refs]

    # a reference with no file on disk: the only honest "missing"
    missing = sorted(r for r in refs if not os.path.exists(os.path.join(a.tree, r)))
    overlap = sorted(set(archive) & refs)

    with open('archive_list.txt', 'w') as fh:
        fh.write('\n'.join(sorted(archive)) + ('\n' if archive else ''))
    with open('current_map.tsv', 'w') as fh:
        for (slug, size), ps in sorted(keep.items()):
            fh.write('%s\t%s\t%s\n' % (slug, size, ','.join(ps)))

    print('slugs+sizes with a page reference: %d' % len(keep))
    print('files to archive (nothing references them): %d' % len(archive))
    print('references with no file on disk:   %d' % len(missing))
    print('AMBIGUOUS pairs (2+ referenced copies, all kept): %d' % len(ambiguous))
    print('archive_list paths that refs.txt contains: %d' % len(overlap))
    for r in missing[:10]:
        print('  missing:', r)
    for (slug, size), hit in ambiguous[:5]:
        print('  ambiguous: %s-%s -> %s' % (slug, size, hit))

    if overlap:
        print('REFUSED: the archive list contains referenced files', file=sys.stderr)
        return 2

    if a.apply:
        for p in archive:
            dst = os.path.join(a.tree, ARCHIVE, p.split('assets/icons/', 1)[-1])
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.move(os.path.join(a.tree, p), dst)
        print('moved %d files to %s' % (len(archive), ARCHIVE))
    return 0


if __name__ == '__main__':
    sys.exit(main())

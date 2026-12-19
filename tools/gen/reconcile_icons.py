"""Reconcile assets/icons: one current copy per slug per size, orphans quarantined.

RULES (agreed with Main, 19 Dec):
  - THE PAGE REFERENCE WINS. The current copy of a slug+size is the file its pages point at,
    not the highest version number. An icon advances only by changing the page reference.
  - Quarantine only what nothing points at, and check references under unexpected names first.
  - Move, never delete. Everything goes to assets/icons_archive/ with the original relative path.
  - Never touch the pixels of a b1-b9 house icon.

USAGE
  python3 reconcile_icons.py --refs refs.txt --tree /path/to/repo [--apply]

  refs.txt: one referenced path per line, as the pages write it, e.g.
            assets/icons/war-the-knights-240.v1.webp
            Produce it with:  git grep -h -o -E 'assets/icons/[A-Za-z0-9._-]+-(120|240|480)(\\.v[0-9]+)?\\.(webp|png|jpg)' HEAD -- '*.html' | sort -u

  Without --apply it prints the plan and writes two lists beside the script:
    archive_list.txt   files that would move to assets/icons_archive/
    current_map.tsv    slug, size, kept file, archived files
  Nothing is moved until --apply is passed.
"""
import argparse, collections, os, re, shutil, sys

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
    keep, archive, unmatched_refs = {}, [], set(refs)
    for key, paths in sorted(found.items()):
        slug, size = key
        hit = [p for p in paths if p in refs]
        if len(hit) == 1:
            keep[key] = hit[0]
            unmatched_refs.discard(hit[0])
            archive += [p for p in paths if p != hit[0]]
        elif len(hit) > 1:
            print(f'AMBIGUOUS {slug}-{size}: pages reference {len(hit)} copies -> {hit}', file=sys.stderr)
            keep[key] = sorted(hit)[0]
            archive += [p for p in paths if p != keep[key]]
        else:
            archive += paths

    os.makedirs(ARCHIVE, exist_ok=True) if a.apply else None
    with open('archive_list.txt', 'w') as fh:
        fh.write('\n'.join(sorted(archive)) + '\n')
    with open('current_map.tsv', 'w') as fh:
        for (slug, size), p in sorted(keep.items()):
            fh.write(f'{slug}\t{size}\t{p}\n')

    print(f'slugs+sizes with a page reference: {len(keep)}')
    print(f'files to archive:                  {len(archive)}')
    print(f'references with no file on disk:   {len(unmatched_refs)}')
    for r in sorted(unmatched_refs)[:20]:
        print('  missing:', r)

    if a.apply:
        for p in archive:
            dst = os.path.join(a.tree, ARCHIVE, p.split('assets/icons/', 1)[-1])
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.move(os.path.join(a.tree, p), dst)
        print('moved', len(archive), 'files to', ARCHIVE)


if __name__ == '__main__':
    main()

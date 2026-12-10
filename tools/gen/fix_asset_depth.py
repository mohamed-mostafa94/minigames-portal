"""A relative asset path that points above the site root is rewritten to the file's real path.

302 pages carried ../../../../assets/... from a directory three levels deep, so the path climbed
past the root and the browser got a 404: the poster on the first screen of those pages. This
resolves each relative local reference against the tree and rewrites it to the shortest correct
relative path from the page's own directory. Idempotent: a correct path resolves and is left alone.
"""
import pathlib
import posixpath
import re
from urllib.parse import unquote

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF = re.compile(r'((?:src|href)=")(\.\.?/[^"]*)(")')
SKIP = ('//', 'data:')


def main():
    fixed_pages = fixed_refs = 0
    for p in sorted(ROOT.rglob('index.html')):
        if p.parts[0] in ('dist', 'proto', '.git'):
            continue
        s = p.read_text(encoding='utf-8', errors='ignore')
        page_dir = p.parent.relative_to(ROOT)

        def one(m):
            nonlocal fixed_refs
            raw = m.group(2)
            path = unquote(raw.split('?')[0].split('#')[0])
            if not path or path.startswith(SKIP):
                return m.group(0)
            joined = posixpath.normpath(posixpath.join(page_dir.as_posix(), path))
            if not joined.startswith('..') and (ROOT / joined).exists():
                return m.group(0)          # already right
            # a path that climbs past the root, or points at nothing: try dropping leading segments
            tail = [x for x in path.split('/') if x not in ('', '.')]
            while tail and tail[0] == '..':
                tail.pop(0)
            # find the same tail under the tree: the deepest suffix that exists
            parts = path.split('/')
            for cut in range(1, len(parts)):
                cand = '/'.join(parts[cut:])
                if (ROOT / cand).exists():
                    rel = posixpath.relpath(cand, page_dir.as_posix())
                    if raw.endswith('/') and not rel.endswith('/'):
                        rel += '/'
                    q = raw[len(path):]
                    fixed_refs += 1
                    return m.group(1) + rel + q + m.group(3)
            return m.group(0)

        new = REF.sub(one, s)
        if new != s:
            p.write_text(new, encoding='utf-8')
            fixed_pages += 1
    print('asset paths repaired: %d refs on %d pages' % (fixed_refs, fixed_pages))


if __name__ == '__main__':
    main()

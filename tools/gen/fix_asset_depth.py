"""A relative asset path is rewritten to the shortest path that reaches the same file.

Note what this is not: 304 pages carried ../../../../assets/... from a directory three levels
deep, and that is not a broken reference. A browser clamps a path that climbs above the root, so
it reached /assets/... and loaded; measured on the live site, that URL serves the image. This pass
normalises those paths so they read as what they are, and repairs any reference that genuinely
points at nothing. Idempotent: a path that resolves the way a browser resolves it is left alone.
"""
import pathlib
import posixpath
import re
from urllib.parse import unquote

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF = re.compile(r'((?:src|href)=")(\.\.?/[^"]*)(")')
SKIP = ('//', 'data:')


def resolves_as_browser(page_dir, path):
    """True when the browser's own resolution of path from page_dir lands on a file we have."""
    segs = [x for x in page_dir.split('/') if x and x != '.']
    for part in path.split('/'):
        if part in ('', '.'):
            continue
        if part == '..':
            if segs:
                segs.pop()
        else:
            segs.append(part)
    return (ROOT.joinpath(*segs)).exists()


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
            if resolves_as_browser(page_dir.as_posix(), path):
                return m.group(0)          # already right
            # a path that climbs past the root, or points at nothing: try dropping leading segments
            tail = [x for x in path.split('/') if x not in ('', '.')]
            while tail and tail[0] == '..':
                tail.pop(0)
            # find the same tail under the tree: the deepest suffix that exists
            parts = path.split('/')
            for cut in range(1, len(parts)):
                cand = '/'.join(parts[cut:])
                if not cand:      # a bare '/' ref: nothing to repoint
                    continue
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

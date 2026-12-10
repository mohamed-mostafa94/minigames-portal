"""Every asset a page points at is on disk. A hard stop, not a warning.

version_assets writes the hashed bundle and fix_asset_refs points the pages at it; run one
without the other and every page references a file that does not exist. That happened once, and
the site served 404s for its own JavaScript for four minutes. This makes that shape impossible to
push: resolve every local asset reference in every page, and fail the build if one is missing.
"""
import pathlib
import re
import sys
from urllib.parse import unquote

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF = re.compile(r'(?:src|href)="([^"]+)"')
SKIP = ('http://', 'https://', '//', 'data:', 'mailto:', '#', 'tel:', 'sms:')


def main():
    missing = {}
    checked = 0
    for p in sorted(ROOT.rglob('index.html')):
        if p.parts[0] in ('dist', 'proto', '.git'):
            continue
        s = p.read_text(encoding='utf-8', errors='ignore')
        for raw in REF.findall(s):
            if raw.startswith(SKIP) or not raw:
                continue
            path = unquote(raw.split('?')[0].split('#')[0])
            if not path or path.endswith('/'):
                continue
            if path.startswith('/'):
                target = ROOT / path.lstrip('/')
            else:
                target = (p.parent / path)
            checked += 1
            try:
                target = target.resolve()
            except OSError:
                missing.setdefault(raw, set()).add(str(p.relative_to(ROOT)))
                continue
            if not target.exists():
                missing.setdefault(raw, set()).add(str(p.relative_to(ROOT)))
    if missing:
        for raw, where in list(missing.items())[:20]:
            print('MISSING %s  (%d pages, e.g. %s)' % (raw, len(where), sorted(where)[0]))
        print('check_asset_refs: %d references checked, %d missing' % (checked, len(missing)))
        sys.exit(1)
    print('check_asset_refs: %d local references across the tree, every one resolves' % checked)


if __name__ == '__main__':
    main()

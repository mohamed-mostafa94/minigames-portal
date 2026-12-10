#!/usr/bin/env python3
"""add_boot.py - copy the theme bootstrap script from the home page into every
page that is missing it, so dark mode never flashes white. Idempotent."""
import os, re, sys

def run(root):
    home = os.path.join(root, 'index.html')
    h = open(home, encoding='utf-8').read()
    m = re.search(r'<script data-fx="themeboot">.*?</script>', h, re.S)
    if not m:
        return ('no bootstrap on index.html', 0)
    boot = m.group(0)
    n = 0
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ('.git', 'node_modules', 'dist', '.next', 'from-box-games')]
        for f in fn:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            s = open(p, encoding='utf-8').read()
            if 'data-fx="themeboot"' in s or 'data-fx="theme"' not in s or '<head>' not in s:
                continue
            open(p, 'w', encoding='utf-8').write(s.replace('<head>', '<head>' + boot, 1))
            n += 1
    return ('ok', n)

if __name__ == '__main__':
    print('bootstrapped %s pages' % (run(sys.argv[1] if len(sys.argv) > 1 else '.')[1],))

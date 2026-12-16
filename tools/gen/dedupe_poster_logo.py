#!/usr/bin/env python3
"""Take the second poster logo off the game pages.

The shell writes one <img class="poster-logo">. A production cleanup pass appended a second one
straight after it, so every game page showed the logo twice above the poster (measured in the DOM
at 1280 on five pages, all with two 107-160px logos stacked). The duplicate is the appended tag:
it carries loading="eager" fetchpriority="high" and follows another poster-logo image.

    python3 tools/gen/dedupe_poster_logo.py [--check]
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DUP = re.compile(r'(<img class="poster-logo"[^>]*>)\s*<img loading="eager" fetchpriority="high" class="poster-logo"[^>]*>')


def main():
    check = '--check' in sys.argv
    files = glob.glob(os.path.join(ROOT, '**', 'index.html'), recursive=True)
    touched, removed = [], 0
    for f in files:
        try:
            text = open(f, encoding='utf-8', errors='ignore').read()
        except OSError:
            continue
        if 'class="poster-logo"' not in text:
            continue
        new, n = DUP.subn(r'\1', text)
        if n:
            removed += n
            touched.append(os.path.relpath(f, ROOT))
            if not check:
                open(f, 'w', encoding='utf-8').write(new)
    print('pages: %d   duplicate logos removed: %d' % (len(touched), removed))
    if check and touched:
        print('FAIL: the poster logo is on the page twice')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())

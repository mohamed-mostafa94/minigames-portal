"""The search box on a game page must post to the site's own search, not to a path that does not exist.

A relative action is resolved against the page's own folder: ../search/ on /game/<slug>/ becomes
/game/search/ and ../../search/ on /ar/game/<slug>/ becomes /ar/game/search/ - both 404. The
categories and the home page already use the absolute path, so the game pages are the only place
this can go wrong, and a wrong action silently kills search for every visitor who lands on a game.

Exit 1 with the list when a page is wrong, so a build cannot ship it.
"""
import glob
import re
import sys

WANT = {'game': '/search/', 'ar/game': '/ar/search/', 'fr/game': '/fr/search/'}
FORM = re.compile(r'<form class="b2-srch"[^>]*action="([^"]*)"')


def main():
    bad = []
    checked = 0
    for d, want in WANT.items():
        for p in glob.glob(d + '/*/index.html'):
            s = open(p, encoding='utf-8').read()
            m = FORM.search(s)
            if not m:
                continue
            checked += 1
            if m.group(1) != want:
                bad.append('%s: action=%r, want %r' % (p, m.group(1), want))
    print('check_search_action: %d game page(s) checked, %d wrong' % (checked, len(bad)))
    for x in bad[:20]:
        print('  ' + x)
    return 0 if not bad else 1


if __name__ == '__main__':
    sys.exit(main())

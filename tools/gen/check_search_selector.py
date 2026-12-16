"""A selector list that leaves the input out of its own rule hides the search box for good.

.b2-gbar .b2-srch.b2-sqopen,.b2-hd .b2-srch.b2-sqopen input.b2-sq{display:block} reads as "the form
and the input", so on the inner pages, which use .b2-gbar, the input never leaves display:none: the
magnifier opens a box with no field and focus() lands on a hidden element. It shipped once; this
fails the build if it comes back in any form.
"""
import glob
import re
import sys

BAD = re.compile(r'\.b2-gbar \.b2-srch\.b2-sqopen,\s*\.b2-hd \.b2-srch\.b2-sqopen\s+(?:input\.b2-sq|svg)')


def main():
    bad = []
    for p in glob.glob('**/index.html', recursive=True):
        if p.startswith('dist/'):
            continue
        s = open(p, encoding='utf-8', errors='ignore').read()
        if BAD.search(s):
            bad.append(p)
    print('check_search_selector: %d page(s) with the broken selector list' % len(bad))
    for x in bad[:10]:
        print('  ' + x)
    return 0 if not bad else 1


if __name__ == '__main__':
    sys.exit(main())

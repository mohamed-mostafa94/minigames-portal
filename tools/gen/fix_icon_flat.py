#!/usr/bin/env python3
"""One frame per card: every icon used on a card or a poster is the flat, full-bleed artwork.

The tile and poster passes pick the newest .vN of a slug, and for a lot of games the newest
version is a masked one: rounded corners and a cream border baked into the image. The site
draws its own frame, so those cards carried two.

This pass reads every icon the pages reference, tests the four corner pixels against the four
edge midpoints, and for an asset whose corners are a uniform ring that sits far off its edges:
  - points the pages at a flat sibling at the same slug and size when one exists, else
  - crops the baked border off and writes a new version file, then points the pages at it.
An asset whose border is more than 6% of its width on any side is not cropped: it is listed for
a human, because cropping it would eat the artwork.
"""
import glob
import os
import re
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ICONS = os.path.join(ROOT, 'assets', 'icons')
PAGE_GLOBS = ('*.html', 'game/*/index.html', 'ar/**/*.html', 'fr/**/*.html',
              'category/*/index.html', 'tag/*/index.html', 'from-box-games/**/*.html')
REF = re.compile(r'/assets/icons/([A-Za-z0-9._-]+\.webp)')
NAME = re.compile(r'^(?P<slug>.+)-(?P<size>\d+)(?:\.v(?P<v>\d+))?\.webp$')
TOL = 30          # a border pixel is within this of the corner pixel
UNIFORM = 24      # the four corners agree with each other within this
OFF_EDGE = 90     # ... and sit this far from their edge midpoint
MAX_BORDER = 0.06  # never crop more than 6% of the width on any side


def px(im):
    return im.convert('RGB').load()


def corners_edges(im):
    w, h = im.size
    p = px(im)
    i = 1
    c = [p[i, i], p[w-1-i, i], p[i, h-1-i], p[w-1-i, h-1-i]]
    e = [p[w//2, i], p[w//2, h-1-i], p[i, h//2], p[w-1-i, h//2]]
    return c, e


def d(a, b):
    return max(abs(a[k]-b[k]) for k in range(3))


def framed(im):
    c, e = corners_edges(im)
    pairs = [(c[0], e[2]), (c[1], e[3]), (c[2], e[2]), (c[3], e[3])]
    worst = max(d(a, b) for a, b in pairs)
    spread = max(d(c[a], c[b]) for a in range(4) for b in range(a+1, 4))
    return spread <= UNIFORM and worst > OFF_EDGE


def border(im):
    w, h = im.size
    p = px(im)
    def run(start, step, fixed_axis, length):
        base = p[start[0], start[1]]
        n = 0
        for k in range(length):
            x, y = (start[0]+k*step, start[1]) if fixed_axis == 'x' else (start[0], start[1]+k*step)
            if d(p[x, y], base) <= TOL:
                n += 1
            else:
                break
        return n
    left = run((0, h//2), 1, 'x', w)
    right = run((w-1, h//2), -1, 'x', w)
    top = run((w//2, 0), 1, 'y', h)
    bottom = run((w//2, h-1), -1, 'y', h)
    return left, top, right, bottom


def refs():
    seen = {}
    for pat in PAGE_GLOBS:
        for path in glob.glob(os.path.join(ROOT, pat), recursive=True):
            if '/tools/' in path or '/proto/' in path:
                continue
            try:
                s = open(path, encoding='utf-8', errors='ignore').read()
            except OSError:
                continue
            for m in REF.finditer(s):
                seen.setdefault(m.group(1), set()).add(path)
    return seen


def main(write=False):
    used = refs()
    print('icon files referenced by pages: %d' % len(used))
    by_slug = {}
    for name in used:
        m = NAME.match(name)
        if m:
            by_slug.setdefault((m.group('slug'), m.group('size')), []).append(name)
    plan_swap, plan_crop, too_tight, already = [], [], [], []
    for (slug, size), names in sorted(by_slug.items()):
        flat = []
        bad = []
        for n in names:
            path = os.path.join(ICONS, n)
            if not os.path.exists(path):
                continue
            try:
                im = Image.open(path)
            except Exception:
                continue
            (bad if framed(im) else flat).append(n)
        for n in bad:
            if flat:
                plan_swap.append((n, sorted(flat)[-1]))
                continue
            im = Image.open(os.path.join(ICONS, n))
            l, t, r, b = border(im)
            if max(l, t, r, b) > MAX_BORDER * im.size[0]:
                too_tight.append((n, im.size, (l, t, r, b)))
            else:
                plan_crop.append((n, (l, t, r, b)))
        already.extend(flat)
    print('flat already: %d' % len(already))
    print('swap to a flat sibling: %d' % len(plan_swap))
    print('crop the baked border: %d' % len(plan_crop))
    print('border over 6%% of the width, listed not cropped: %d' % len(too_tight))
    for n, size, box in too_tight[:20]:
        print('   TOO TIGHT %s %s border %s' % (n, size, box))
    if not write:
        return
    changes = {}
    for old, new in plan_swap:
        changes[old] = new
    for n, (l, t, r, b) in plan_crop:
        path = os.path.join(ICONS, n)
        im = Image.open(path)
        w, h = im.size
        crop = im.crop((l, t, w-r, h-b))
        m = NAME.match(n)
        v = int(m.group('v') or 0) + 1
        new = '%s-%s.v%d.webp' % (m.group('slug'), m.group('size'), v)
        crop.save(os.path.join(ICONS, new), 'WEBP', quality=92, method=6)
        if framed(Image.open(os.path.join(ICONS, new))):
            print('   STILL FRAMED after crop: %s -> %s' % (n, new))
        changes[n] = new
    if not changes:
        print('nothing to rewrite')
        return
    touched = 0
    for name, paths in used.items():
        if name not in changes:
            continue
        new = changes[name]
        for path in paths:
            s = open(path, encoding='utf-8', errors='ignore').read()
            s2 = s.replace('/assets/icons/' + name, '/assets/icons/' + new)
            if s2 != s:
                open(path, 'w', encoding='utf-8').write(s2)
                touched += 1
    print('references rewritten: %d files, %d assets' % (touched, len(changes)))


if __name__ == '__main__':
    main(write='--write' in sys.argv)

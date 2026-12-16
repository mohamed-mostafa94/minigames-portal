#!/usr/bin/env python3
"""A poster may not go out with its own title running into the image's first row.

Measured on the live site on 15 Dec 2026: 16 of 543 play-button backgrounds had the game's title
cut at the top edge. The check belongs before the publish, not only in the next morning's audit.

The measurement (R12): the first row of the image, columns whose horizontal gradient exceeds 55.
Five or more such columns means text or hard art sits on row 0 and the container's top edge cuts it.

This reads the poster the LOCAL page points at, not the live one: a gate that ran before the push
would otherwise always measure yesterday's file.

  python3 tools/gen/poster_gate.py <slug> [<slug> ...]
  python3 tools/gen/poster_gate.py --changed     # the game pages this push touches
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
# CALIBRATION STATUS (Main, 15 Dec 2026 16:43): NOT calibrated against a real cut title - TENTATIVE.
# Measured over all 642 posters on 15 Dec 2026: exactly one image carries anything on row 0
# (war-tank-strategy-game, 82 edges / 75 clusters / span 0.97 - a decorated background, passes), and
# zero images would be rejected by the rule below. The only "title cut at the top edge" case that
# flags is the synthetic one in --selftest (27 edges / 18 clusters / span 0.81). So the thresholds
# below keep the gate from locking anyone out, but they have never been checked against a real
# poster with a cut title. If one shows up, measure it before trusting these numbers.
THRESHOLD = 5
LANGS = ("", "ar/", "fr/")

# False positives recorded with their evidence. A slug listed here is still measured and still
# printed, but it does not block the push: the judgement and the proof are on the line itself
# (Main, 16 Dec 2026 12:33 - the first two are HUD text inside the game's own screenshot, not titles).
ALLOW_FILE = ROOT / "tools/gen/poster_gate_allow.txt"


def allowed():
    out = {}
    if not ALLOW_FILE.exists():
        return out
    for line in ALLOW_FILE.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        parts = line.split("\t")
        if len(parts) >= 2:
            out[parts[0].strip()] = (parts[1].strip(), parts[2].strip() if len(parts) > 2 else "")
    return out


def changed_slugs():
    import subprocess
    out = subprocess.run(["git", "diff", "--name-only", "origin/main...HEAD"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    slugs = set()
    for line in out.splitlines():
        m = re.match(r"(?:ar/|fr/)?game/([^/]+)/", line.strip())
        if m:
            slugs.add(m.group(1))
    return sorted(slugs)


def poster_path(slug):
    for lang in LANGS:
        page = ROOT / lang / "game" / slug / "index.html"
        if not page.exists():
            continue
        m = re.search(r'<img class="poster-bg" src="([^"]+)"',
                      page.read_text(encoding="utf-8"))
        if not m:
            continue
        src = m.group(1)
        if src.startswith("http"):
            return None                       # a remote poster cannot be checked before the push
        p = (ROOT / src.lstrip("/")) if src.startswith("/") else (page.parent / src).resolve()
        return p if p.exists() else None
    return None


def measure(p):
    """(row-0 edge columns, cluster count, span ratio) for the poster's first pixel row.

    Main, 15 Dec 16:34: the raw edge count alone flags a decorated background as if it were a
    title. A cut title puts a handful of glyph strokes on row 0 - few clusters, limited span -
    while foliage, roots or a texture fill the row with dozens of single-column transitions
    across its whole width. Measured on 15 Dec 2026:
        a title cut at the top edge : 27 edges · 18 clusters · span 0.81
        war-tank roots (texture)    : 82 edges · 75 clusters · span 0.97
        two clean posters           :  0 edges ·  0 clusters · span 0.00
    So a flag needs edges, few clusters AND a span that stops short of the full width.
    """
    import numpy as np
    from PIL import Image
    a = np.asarray(Image.open(p).convert("L"), dtype=np.int16)
    row0 = np.abs(np.diff(a, axis=1))[0] > 55
    idx = np.where(row0)[0]
    if len(idx) == 0:
        return 0, 0, 0.0
    span = float(idx.max() - idx.min() + 1) / a.shape[1]
    clusters = 0
    prev = False
    for v in row0:
        if v and not prev:
            clusters += 1
        prev = bool(v)
    return int(row0.sum()), clusters, span


def score(p):
    """Kept for callers that want the old raw number."""
    return measure(p)[0]


TITLE_MAX_CLUSTERS = 40      # a title leaves glyph strokes, not a wall of transitions
TITLE_MAX_SPAN = 0.90        # a title sits somewhere on the row; texture fills it edge to edge


def verdict_of(p):
    n, clusters, span = measure(p)
    if n < THRESHOLD:
        return 'PASS', n, clusters, span, 'row 0 is clean'
    if clusters > TITLE_MAX_CLUSTERS or span > TITLE_MAX_SPAN:
        return 'PASS', n, clusters, span, ('row 0 is texture, not a title (%d clusters over %.0f%% of '
                                           'the width)' % (clusters, span * 100))
    return 'FLAG', n, clusters, span, 'a title sits on row 0 (%d clusters over %.0f%% of the width)' % (
        clusters, span * 100)


def selftest():
    """Two known cases: a title cut by the top edge must flag, a decorative row must not."""
    import tempfile
    from PIL import Image, ImageDraw, ImageFont
    cases = []
    im = Image.new('RGB', (1200, 630), 'white')
    dr = ImageDraw.Draw(im)
    try:
        fnt = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 120)
    except Exception:
        fnt = ImageFont.load_default()
    dr.text((80, -40), 'War Tank Strategy', fill='black', font=fnt)
    t1 = tempfile.mktemp(suffix='.png'); im.save(t1)
    cases.append(('title cut at the top edge', t1, 'FLAG'))
    import numpy as np
    rng = np.random.default_rng(7)
    arr = rng.integers(0, 60, (630, 1200, 3)).astype('uint8')
    t2 = tempfile.mktemp(suffix='.png'); Image.fromarray(arr).save(t2)
    cases.append(('texture with no title', t2, 'PASS'))
    im3 = Image.new('RGB', (1200, 630), 'white')
    t3 = tempfile.mktemp(suffix='.png'); im3.save(t3)
    cases.append(('clean top edge', t3, 'PASS'))
    bad = 0
    for name, path, want in cases:
        got = verdict_of(path)[0]
        ok = got == want
        bad += 0 if ok else 1
        print('  %s %-28s -> %s (want %s)' % ('OK  ' if ok else 'FAIL', name, got, want))
    print('SELFTEST poster_gate: %d/%d' % (len(cases) - bad, len(cases)))
    return 1 if bad else 0


def main():
    args = sys.argv[1:]
    if args[:1] == ['--selftest']:
        return selftest()
    if args[:1] == ['--poster-ok']:
        # Main, 15 Dec 16:34: a desk with a genuinely fine poster must not be locked out.
        # The override is recorded, never silent: it prints what it waived and why.
        reason = (args[1] if len(args) > 1 else '').strip()
        slugs = args[2:] or changed_slugs()
        if not reason:
            print('--poster-ok needs a reason')
            return 2
        for slug in slugs:
            print('POSTER-OK  %-42s waived: %s' % (slug, reason))
        return 0
    slugs = changed_slugs() if args[:1] == ["--changed"] else args
    if not slugs:
        print("poster-gate: no game page in this push")
        return 0
    allow = allowed()
    bad = 0
    for slug in slugs:
        p = poster_path(slug)
        if p is None:
            print("SKIP  %-42s no local poster-bg" % slug)
            continue
        try:
            verdict, n, clusters, span, why = verdict_of(p)
        except Exception as e:
            print("FLAG  %-42s could not read: %s" % (slug, str(e)[:50]))
            bad += 1
            continue
        print("%s  %-42s top0=%3d clusters=%3d span=%.2f  %s  | %s"
              % (verdict, slug, n, clusters, span, p.relative_to(ROOT), why))
        if verdict == "FLAG" and slug in allow:
            date, note = allow[slug]
            print("ALLOW %-42s recorded %s: %s" % (slug, date, note))
            continue
        bad += verdict == "FLAG"
    print("poster-gate: %d of %d flagged" % (bad, len(slugs)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

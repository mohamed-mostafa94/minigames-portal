#!/usr/bin/env python3
"""Find the browser's hand pointer left in our own poster captures.

The pointer is a fixed shape drawn by the browser: a white hand with a hard dark
outline. Colour tests fail on pale posters, so this matches the shape itself: the
template is the pointer's dark outline taken from one poster, and each poster is
scored by normalized cross-correlation over its edges.

    python3 tools/gen/find_pointer.py [slug ...]
"""
import pathlib, sys
import numpy as np
from PIL import Image

TEMPLATE = ("assets/shots/tiny-tomb-1-v1.webp", (383, 732, 509, 861))
MIN_SCORE = 0.45


def edges(gray):
    g = gray.astype(np.float32)
    dx = np.abs(np.diff(g, axis=1, prepend=g[:, :1]))
    dy = np.abs(np.diff(g, axis=0, prepend=g[:1, :]))
    return ((dx + dy) > 60).astype(np.float32)


def poster_for(slug):
    for rel in ("assets/shots/%s-1-v1.webp" % slug, "assets/shots/%s-1.webp" % slug,
                "assets/cards/%s-400.webp" % slug):
        p = pathlib.Path(rel)
        if p.exists():
            return p
    return None


def score_map(e, t):
    th, tw = t.shape
    fh, fw = e.shape
    H, W = 1 << int(np.ceil(np.log2(fh + th))), 1 << int(np.ceil(np.log2(fw + tw)))
    # cross-correlation: IFFT(FFT(a) * conj(FFT(t))), no reversal
    corr = np.fft.irfft2(np.fft.rfft2(e, (H, W)) * np.conj(np.fft.rfft2(t, (H, W))), (H, W))
    corr = corr[th - 1:fh, tw - 1:fw]
    # local energy of the poster under the template
    ones = np.ones_like(t)
    en = np.fft.irfft2(np.fft.rfft2(e * e, (H, W)) * np.conj(np.fft.rfft2(ones, (H, W))), (H, W))
    en = en[th - 1:fh, tw - 1:fw]
    tnorm = float(np.sqrt((t * t).sum())) + 1e-6
    return corr / (np.sqrt(np.clip(en, 0, None)) * tnorm + 1e-6)


def main():
    tp, tb = TEMPLATE
    t = edges(np.asarray(Image.open(tp).convert("L").crop(tb)))
    slugs = sys.argv[1:] or sorted(p.parent.name for p in pathlib.Path("game").glob("*/index.html"))
    hits = []
    for slug in slugs:
        src = poster_for(slug)
        if src is None:
            continue
        im = Image.open(src).convert("L")
        if im.width < t.shape[1] + 4 or im.height < t.shape[0] + 4:
            continue
        e = edges(np.asarray(im))
        m = score_map(e, t)
        y, x = np.unravel_index(int(np.argmax(m)), m.shape)
        hits.append((round(float(m[y, x]), 3), slug, int(x), int(y)))
    for s, slug, x, y in sorted(hits, reverse=True):
        flag = "  <-- match" if s >= MIN_SCORE else ""
        print("%.3f  %-30s x=%d y=%d%s" % (s, slug, x, y, flag))
    print("matches:", sum(1 for h in hits if h[0] >= MIN_SCORE), "of", len(hits))


if __name__ == "__main__":
    main()

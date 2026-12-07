#!/usr/bin/env python3
"""Find the browser's hand pointer left in our own poster captures.

The pointer is a fixed shape drawn by the browser: a white hand with a hard dark
outline. Colour tests fail on pale posters, so this matches the shape instead: the
template is the pointer's dark outline taken from one poster, and each candidate is
scored by how much of that outline it reproduces in the same arrangement.

    python3 tools/gen/find_pointer.py            # every poster, prints hits
"""
import pathlib, sys
import numpy as np
from PIL import Image

TEMPLATE = ("assets/shots/tiny-tomb-1-v1.webp", (386, 735, 506, 858))
MIN_SCORE = 0.55


def edges(gray):
    g = gray.astype(np.float32)
    dx = np.abs(np.diff(g, axis=1, prepend=g[:, :1]))
    dy = np.abs(np.diff(g, axis=0, prepend=g[:1, :]))
    e = (dx + dy) > 60
    return e.astype(np.float32)


def poster_for(slug):
    for rel in ("assets/shots/%s-1-v1.webp" % slug, "assets/shots/%s-1.webp" % slug,
                "assets/cards/%s-400.webp" % slug):
        p = pathlib.Path(rel)
        if p.exists():
            return p
    return None


def main():
    tp, tb = TEMPLATE
    t = edges(np.asarray(Image.open(tp).convert("L").crop(tb)))
    th, tw = t.shape
    tnorm = np.sqrt((t * t).sum()) + 1e-6
    slugs = sys.argv[1:] or sorted(p.parent.name for p in pathlib.Path("game").glob("*/index.html"))
    hits = []
    for slug in slugs:
        src = poster_for(slug)
        if src is None:
            continue
        im = Image.open(src).convert("L")
        if im.width < tw + 4 or im.height < th + 4:
            continue
        e = edges(np.asarray(im))
        fh, fw = e.shape
        H, W = 1 << int(np.ceil(np.log2(fh + th))), 1 << int(np.ceil(np.log2(fw + tw)))
        corr = np.fft.irfft2(np.fft.rfft2(e, (H, W)) * np.conj(np.fft.rfft2(t[::-1, ::-1], (H, W))), (H, W))
        corr = corr[:fh - th + 1, :fw - tw + 1]
        # local energy of the poster so a busy poster does not win on size alone
        en = np.fft.irfft2(np.fft.rfft2(e * e, (H, W)) * np.conj(np.fft.rfft2(np.ones_like(t), (H, W))), (H, W))
        en = np.sqrt(np.clip(en[:fh - th + 1, :fw - tw + 1], 0, None)) + 1e-6
        score = corr / (en * tnorm)
        i = int(np.argmax(score))
        y, x = divmod(i, score.shape[1])
        s = float(score[y, x])
        if s >= MIN_SCORE:
            hits.append((round(s, 3), slug, x, y, tw, th))
    for h in sorted(hits, reverse=True):
        print("%.3f  %-28s x=%d y=%d %dx%d" % h)
    print("hits:", len(hits), "of", len(slugs))


if __name__ == "__main__":
    main()

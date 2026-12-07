#!/usr/bin/env python3
"""Checks one built game page in all three languages against the page rules."""
import re, sys, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_gm import SPECS  # noqa: E402  the spec is the only source of a page's own title
# single words are matched whole (French "nécessaire" is not "essai"); phrases as substrings
BANNED_WORDS = ["reviewer", "package", "essai"]
BANNED_PHRASES = ["the writer", "the intake", "the evidence", "this page",
                  "cette page", "هذه الصفحة", "a été retenu"]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}

def img_px(path):
    """A poster's real pixel size: the file, not the spec and not the img attributes."""
    try:
        from PIL import Image
    except ImportError:
        raise SystemExit("Pillow is needed to read a poster's real pixel size")
    with Image.open(path) as im:
        return im.size


def check(slug):
    bad = []
    spec = SPECS.get(slug)
    title = spec["title"] if spec else None
    if spec is None:
        print("  note: no SPEC for %s, template checks skipped (geometry and prose still checked)" % slug)
    for lang, base in LANGS.items():
        p = ROOT / base / slug / "index.html"
        s = p.read_text(encoding="utf-8")
        rel = p.relative_to(ROOT)
        low = s.lower()
        for b in BANNED_WORDS:
            m = re.search(r"\b%s\b" % re.escape(b), low)
            if m:
                bad.append("%s: banned %r near %r" % (rel, b, s[max(0, m.start()-60):m.start()+40].replace("\n", " ")))
        for b in BANNED_PHRASES:
            if b in low:
                i = low.index(b)
                bad.append("%s: banned %r near %r" % (rel, b, s[max(0, i-60):i+40].replace("\n", " ")))
        # the poster this page actually loads, and its real pixels
        pw = ph = None
        pm = re.search(r'<img class="poster-bg"[^>]*src="([^"]+)"', s)
        if not pm:
            bad.append("%s: no poster-bg img" % rel)
        else:
            pf = (p.parent / pm.group(1)).resolve()
            if not pf.exists():
                bad.append("%s: poster file %s missing" % (rel, pf))
            else:
                pw, ph = img_px(pf)
                m2 = re.search(r'<img class="poster-bg"[^>]*width="(\d+)" height="(\d+)"', s)
                if not m2 or (int(m2.group(1)), int(m2.group(2))) != (pw, ph):
                    bad.append("%s: poster img attributes %s do not match the file %dx%d"
                               % (rel, m2.groups() if m2 else "missing", pw, ph))
        gar = re.findall(r"--gar:(\d+/\d+)", s); gpos = re.findall(r"--gpos:(\d+/\d+)", s)
        garp = re.findall(r"--garp:([\d.]+)", s); gposr = re.findall(r"--gposr:([\d.]+)", s)
        if not (len(gar) == len(gpos) == len(garp) == len(gposr) == 1):
            bad.append("%s: geometry declarations not single" % rel)
        else:
            # .stage-frame renders at aspect-ratio:var(--gpos), so --gpos must be the
            # poster file's own pixel pair: any other pair crops or letterboxes it.
            # --gar is the embed's declared size and may differ (snake: --gar 800/700
            # against --gpos 800/600, and that page is correct).
            gr = gpos[0].split("/")
            if pw and ph and (abs(int(gr[0]) / int(gr[1]) - pw / ph) > 0.00002
                              or abs(float(gposr[0]) - pw / ph) > 0.00002):
                bad.append("%s: frame renders at --gpos %s / --gposr %s but the poster file is "
                           "%dx%d (%.5f); --gar %s / --garp %s"
                           % (rel, gpos[0], gposr[0], pw, ph, pw / ph, gar[0], garp[0]))
            if spec and spec.get("w") and spec.get("h"):
                ar = gar[0].split("/")
                if (abs(int(ar[0]) / int(ar[1]) - spec["w"] / spec["h"]) > 0.00002
                        or abs(float(garp[0]) - spec["w"] / spec["h"]) > 0.00002):
                    bad.append("%s: --gar %s / --garp %s is not the embed's declared %dx%d"
                               % (rel, gar[0], garp[0], spec["w"], spec["h"]))
        if "namespace=" in s:
            bad.append("%s: namespace= in an embed url" % rel)
        if spec:
            host = spec["embed"].split("/")[2]
            if host not in s:
                bad.append("%s: stored embed host %s missing" % (rel, host))
            if "play.gamepix.com" in spec["embed"]:
                if ("play.gamepix.com%%2F%s%%2Fembed" % slug) not in s:
                    bad.append("%s: gamepix embed path missing" % rel)
                if "sid=99N79" not in s and "sid%%3D99N79" not in s:
                    bad.append("%s: gamepix sid missing" % rel)
        pre = "../../../" if lang in ("ar", "fr") else "../../"
        if spec and 'data-src="%splay-ext/' % pre not in s:
            bad.append("%s: play-ext path is not %s" % (rel, pre))
        if spec and 'href="../../category/puzzle/"' not in s:
            bad.append("%s: breadcrumb crumb is not ../../category/puzzle/" % rel)
        if spec and 'src="%sassets/shots/%s-1-v1.webp"' % (pre, slug) not in s:
            bad.append("%s: figure/poster asset path is not %sassets" % (rel, pre))
        figm = re.search(r"<figure>.*?</figure>", s, re.S)
        if not figm or 'alt=""' in figm.group(0):
            bad.append("%s: figure missing or empty alt" % rel)
        pm = re.search(r'<img class="poster-bg"[^>]*>', s)
        if not pm or 'loading="lazy"' in pm.group(0):
            bad.append("%s: poster is lazy or missing" % rel)
        m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        if not m:
            bad.append("%s: no ld+json" % rel)
        else:
            js = json.loads(m.group(1))
            kinds = {n.get("@type"): n for n in js["@graph"]}
            if title and kinds["BreadcrumbList"]["itemListElement"][-1]["name"] != title:
                bad.append("%s: ld+json crumb name wrong" % rel)
            if not kinds["VideoGame"].get("image"):
                bad.append("%s: ld+json image missing" % rel)
            if kinds["FAQPage"]["mainEntity"] and len(kinds["FAQPage"]["mainEntity"]) != 6:
                bad.append("%s: ld+json faq has %d questions" % (rel, len(kinds["FAQPage"]["mainEntity"])))
        if lang == "ar" and 'dir="rtl"' not in s:
            bad.append("%s: not rtl" % rel)
        if '<html lang="%s"' % lang not in s:
            bad.append("%s: html lang is not %s" % (rel, lang))
    return bad

if __name__ == "__main__":
    issues = check(sys.argv[1])
    print("%d issues" % len(issues))
    for i in issues:
        print(" ", i)
    sys.exit(1 if issues else 0)

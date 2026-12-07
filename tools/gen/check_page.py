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

def check(slug):
    bad = []
    title = SPECS[slug]["title"]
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
        gar = re.findall(r"--gar:(\d+/\d+)", s); gpos = re.findall(r"--gpos:(\d+/\d+)", s)
        garp = re.findall(r"--garp:([\d.]+)", s); gposr = re.findall(r"--gposr:([\d.]+)", s)
        if not (len(gar) == len(gpos) == len(garp) == len(gposr) == 1):
            bad.append("%s: geometry declarations not single" % rel)
        elif gar[0] != gpos[0] or garp[0] != gposr[0]:
            bad.append("%s: gpos %s/%s vs gar %s/%s" % (rel, gpos[0], gposr[0], gar[0], garp[0]))
        if "namespace=" in s:
            bad.append("%s: namespace= in an embed url" % rel)
        if ("play.gamepix.com%%2F%s%%2Fembed" % slug) not in s or "sid=99N79" not in s and "sid%%3D99N79" not in s:
            bad.append("%s: gamepix embed url missing" % rel)
        pre = "../../../" if lang in ("ar", "fr") else "../../"
        if 'data-src="%splay-ext/' % pre not in s:
            bad.append("%s: play-ext path is not %s" % (rel, pre))
        if 'href="../../category/puzzle/"' not in s:
            bad.append("%s: breadcrumb crumb is not ../../category/puzzle/" % rel)
        if 'src="%sassets/shots/%s-1-v1.webp"' % (pre, slug) not in s:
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
            if kinds["BreadcrumbList"]["itemListElement"][-1]["name"] != title:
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

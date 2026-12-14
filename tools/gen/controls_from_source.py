#!/usr/bin/env python3
"""Fill a game page's Controls block from the publisher's own instructions.

Main, 14 Dec 2026: 465 of 496 English game pages never tell the visitor how to play. GameMonetize
publishes an "Instructions" field on each game's page (and its real Size), so the build can read it.

    python3 tools/gen/controls_from_source.py boca-moca-freelancer
    python3 tools/gen/controls_from_source.py --all
"""
import html
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
UA = {"User-Agent": "Mozilla/5.0 (boxgames-build)"}
LANGS = {"": "en", "ar/": "ar", "fr/": "fr"}
HEAD = {"en": "Controls", "ar": "\u0627\u0644\u062a\u062d\u0643\u0645", "fr": "Commandes"}
PAD = {"en": "\U0001F3AE", "ar": "\U0001F3AE", "fr": "\U0001F3AE"}


def instructions(slug):
    url = "https://gamemonetize.com/%s-game" % slug
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as r:
        page = r.read().decode("utf-8", "ignore")
    txt = re.sub(r"<[^>]+>", " ", page)
    txt = re.sub(r"\s+", " ", txt)
    m = re.search(r"Instructions\s+(.{10,400}?)\s+Size\s+(\d+)\s*X\s*(\d+)", txt)
    if not m:
        return None, None
    return html.unescape(m.group(1)).strip(), (m.group(2), m.group(3))


def block(lang, text):
    h = HEAD[lang]
    return ('<div class="b2-ctl"><h2>%s</h2><div class="ctrl"><span>%s</span>'
            '<span>%s</span></div></div>' % (h, PAD[lang], html.escape(text, quote=False)))


def main(argv):
    slugs = [a for a in argv if not a.startswith("--")]
    if "--all" in argv:
        # Only pages whose player is a GameMonetize embed: the Instructions field belongs to
        # GameMonetize's own catalogue, and asking it about another publisher's slug would put
        # a stranger's text on our page.
        slugs = []
        for p in sorted((ROOT / "game").glob("*/index.html")):
            body = p.read_text(encoding="utf-8")
            if "html5.gamemonetize.co" in body and 'class="b2-ctl"' not in body:
                slugs.append(p.parent.name)
    done = miss = 0
    for slug in slugs:
        try:
            text, size = instructions(slug)
        except Exception as e:
            print("%-30s source error %s" % (slug, str(e)[:40]))
            miss += 1
            continue
        if not text:
            print("%-30s no instructions field" % slug)
            miss += 1
            continue
        for lang_dir, key in LANGS.items():
            p = ROOT / lang_dir / "game" / slug / "index.html"
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            if 'class="b2-ctl"' in s:
                continue
            fx = re.search(r'<div class="b2-fx"[^>]*>.*?</div></div>', s, re.S)
            if not fx:
                print("%-30s no b2-fx block (%s)" % (slug, key))
                continue
            s = s[:fx.end()] + block(key, text) + s[fx.end():]
            p.write_text(s, encoding="utf-8")
            done += 1
        print("%-30s %s" % (slug, text[:70]))
    print("controls_from_source: %d page(s) written, %d game(s) without a source" % (done, miss))


if __name__ == "__main__":
    main(sys.argv[1:])

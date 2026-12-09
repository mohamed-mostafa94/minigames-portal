#!/usr/bin/env python3
"""Every game page carries the styles for a search field but no field, so a visitor on a game
page has no way to search without going back. The form is copied from that language's listing
page, so the placeholder and the action are the site's own words, not new ones."""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"": "games/index.html", "ar": "ar/games/index.html", "fr": "fr/games/index.html"}


def form_for(lang: str) -> str:
    t = (ROOT / LANGS[lang]).read_text(encoding="utf-8", errors="ignore")
    m = re.search(r'<form[^>]*b2-srch[^>]*>.*?</form>', t, re.S)
    return m.group(0) if m else ""


def main() -> int:
    added = pages = 0
    for lang in LANGS:
        form = form_for(lang)
        if not form:
            print("no form found for", lang or "en"); continue
        base = ROOT / lang if lang else ROOT
        for p in sorted(base.rglob("game/*/index.html")):
            pages += 1
            t = p.read_text(encoding="utf-8", errors="ignore")
            if 'type="search"' in t or 'b2-gbar' not in t:
                continue
            depth = len(p.relative_to(base).parts) - 2   # game/<slug>/index.html
            rel = "../" * depth
            f = form.replace('action="/', 'action="%s' % rel).replace('action="%s%s' % (rel, lang + "/" if lang else ""), 'action="%s%s' % (rel, lang + "/" if lang else ""))
            f = re.sub(r'action="([^"]*)"', lambda m: 'action="%s"' % m.group(1).lstrip('/') if m.group(1).startswith('/') else m.group(0), f)
            f = f.replace('action="', 'action="' + rel, 1) if 'action="' + rel not in f else f
            t = t.replace('</a><span class="b2-lgs"', '</a>' + f + '<span class="b2-lgs"', 1)
            p.write_text(t, encoding="utf-8")
            added += 1
    print("fix_gbar_search: %d game pages, %d now carry the search field" % (pages, added))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

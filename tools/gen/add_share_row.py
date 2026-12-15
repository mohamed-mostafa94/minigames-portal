#!/usr/bin/env python3
"""Share row + collapsed embed control under the player on every game page.

Main, 15 Dec 2026 (Mohamed): the big "Embed X on your site" block is retired - it took space,
nobody lifts code from a site still building its audience, and it pulled the eye away from Play.
What ships instead is one compact row under the title:
  * a share row: copy link, WhatsApp, X, Facebook;
  * a small collapsed control («ضمّن اللعبة» / "Embed this game" / "Intégrer ce jeu") that opens
    the embed code only when a visitor asks for it. Nothing extra loads before that click.

Idempotent: the row sits between the two markers and is rewritten in place.
Run: python3 tools/gen/add_share_row.py [--check]
"""
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
START = "<!-- share-embed:start -->"
END = "<!-- share-embed:end -->"
BASE = "https://boxgames.online"

COPY = {
    'en': {'dir': 'ltr', 'embed': 'Embed this game', 'copy': 'Copy link', 'copied': 'Copied',
           'wa': 'WhatsApp', 'x': 'X', 'fb': 'Facebook',
           'hint': 'Paste this where you want the game to appear. The game keeps running from Box Games.'},
    'ar': {'dir': 'rtl', 'embed': 'ضمّن اللعبة', 'copy': 'انسخ اللينك', 'copied': 'اتنسخ',
           'wa': 'واتساب', 'x': 'إكس', 'fb': 'فيسبوك',
           'hint': 'الصق الكود في المكان اللي عايز اللعبة تظهر فيه. اللعبة بتشتغل من بوكس جيمز.'},
    'fr': {'dir': 'ltr', 'embed': 'Intégrer ce jeu', 'copy': 'Copier le lien', 'copied': 'Copié',
           'wa': 'WhatsApp', 'x': 'X', 'fb': 'Facebook',
           'hint': "Collez ce code là où le jeu doit apparaître. Le jeu reste servi par Box Games."},
}

CSS = """<style data-fx="share">.gse{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px auto 2px;width:min(calc(100% - 24px),760px);font-size:13px}
.gse a,.gse button{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--txt);text-decoration:none;font:inherit;cursor:pointer;line-height:1.4}
.gse a:hover,.gse button:hover{border-color:var(--acc)}
.gse summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card)}
.gse summary::-webkit-details-marker{display:none}
.gse details[open]{flex:1 1 100%}
.gse .gse-code{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.gse textarea{width:100%;box-sizing:border-box;min-height:74px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--txt);font:12px/1.5 ui-monospace,Menlo,monospace;direction:ltr;text-align:left}
.gse .gse-hint{color:var(--mut);font-size:12px;margin:0}</style>"""

ROW = """{start}
<div class="gse" dir="{dir}">
<a href="https://wa.me/?text={enc_url}" target="_blank" rel="noopener">{wa}</a>
<a href="https://twitter.com/intent/tweet?url={enc_url}&amp;text={enc_name}" target="_blank" rel="noopener">{x}</a>
<a href="https://www.facebook.com/sharer/sharer.php?u={enc_url}" target="_blank" rel="noopener">{fb}</a>
<button type="button" class="gse-copy" data-copied="{copied}" onclick="var u='{url}';try{{navigator.clipboard.writeText(u)}}catch(e){{}};var o=this.textContent;this.textContent=this.dataset.copied;setTimeout(function(){{}},0)">{copy}</button>
<details><summary>{embed}</summary><div class="gse-code"><textarea readonly spellcheck="false" aria-label="{embed}">{code}</textarea><p class="gse-hint">{hint}</p></div></details>
</div>
{end}
"""


def page_path(lang, slug):
    return ROOT / (('game' if lang == 'en' else lang + '/game') + '/' + slug) / 'index.html'


def frame_of(page):
    m = re.search(r'<iframe[^>]*id="gameFrame"[^>]*>', page)
    if not m:
        return None
    tag = m.group(0)
    gw = re.search(r'data-gw="(\d+)"', tag)
    gh = re.search(r'data-gh="(\d+)"', tag)
    return (gw.group(1) if gw else '800', gh.group(1) if gh else '600')


def name_of(page):
    m = re.search(r'<div class="b2-gh"><h1>(.*?)</h1>', page, re.S)
    return html.unescape(re.sub(r'<[^>]+>', '', m.group(1))).strip() if m else ''


def url_of(lang, slug):
    return BASE + ('/game/' if lang == 'en' else '/%s/game/' % lang) + slug + '/'


def main():
    check = '--check' in sys.argv
    slugs = sorted(p.name for p in (ROOT / 'game').iterdir() if (p / 'index.html').exists())
    written, skipped = 0, []
    for slug in slugs:
        for lang in ('en', 'ar', 'fr'):
            p = page_path(lang, slug)
            if not p.exists():
                continue
            page = p.read_text(encoding='utf-8')
            fr = frame_of(page)
            name = name_of(page)
            if not fr or not name:
                skipped.append(str(p.relative_to(ROOT)))
                continue
            url = url_of(lang, slug)
            code = ('<iframe src="%s/embed/%s/" width="%s" height="%s" '
                    'style="max-width:100%%;border:0;border-radius:14px" loading="lazy" '
                    'allow="fullscreen; autoplay; gamepad; clipboard-write" allowfullscreen '
                    'title="%s - Box Games"></iframe>' % (BASE, slug, fr[0], fr[1], name))
            c = COPY[lang]
            row = ROW.format(start=START, end=END, dir=c['dir'], enc_url=url, enc_name=name.replace(' ', '+'),
                             wa=c['wa'], x=c['x'], fb=c['fb'], copy=c['copy'], copied=c['copied'],
                             embed=c['embed'], code=html.escape(code), hint=c['hint'], url=url)
            page = re.sub(re.escape(START) + r'.*?' + re.escape(END) + r'\n?', '', page, flags=re.S)
            anchor = '<table class="b2-info"'
            if anchor not in page:
                skipped.append(str(p.relative_to(ROOT)) + ' (no b2-info)')
                continue
            new = page.replace(anchor, CSS + '\n' + row + anchor, 1) if '<style data-fx="share">' not in page \
                else page.replace(anchor, row + anchor, 1)
            if not check and new != page:
                p.write_text(new, encoding='utf-8')
            written += 1
    print('pages with the share row: %d' % written)
    print('skipped: %d' % len(skipped))
    for s in skipped[:10]:
        print('  ' + s)


if __name__ == '__main__':
    main()

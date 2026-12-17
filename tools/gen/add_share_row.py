#!/usr/bin/env python3
"""Share row + collapsed embed control under the player on every game page.

Main, 15 Dec 2026 (Mohamed): the big "Embed X on your site" block is retired - it took space,
nobody lifts code from a site still building its audience, and it pulled the eye away from Play.
What ships instead is one compact row under the title:
  * one share row: WhatsApp, X, Facebook, Telegram, copy link, the page's own QR code, and a
    collapsed control («ضمّن اللعبة» / "Embed this game" / "Intégrer ce jeu") that opens the embed
    code only when a visitor asks for it. Nothing extra loads before that click.
  * the older share strip that sat under the info table (class "shr") is removed: the page keeps
    one share row, under the title, not two. Its QR svg is the page's own, so it moves into the row.
Main, 15 Dec 2026 (Mohamed): the open embed panel must not push its own button onto a second
line, and the code box must show all three lines of the snippet.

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
           'wa': 'WhatsApp', 'x': 'X', 'fb': 'Facebook', 'tg': 'Telegram', 'qr': 'QR',
           'qr_hint': 'Open it on your phone',
           'hint': 'Paste this where you want the game to appear. The game keeps running from Box Games.'},
    'ar': {'dir': 'rtl', 'embed': 'ضمّن اللعبة', 'copy': 'انسخ الرابط', 'copied': 'تم النسخ',
           'wa': 'واتساب', 'x': 'إكس', 'fb': 'فيسبوك', 'tg': 'تيليجرام', 'qr': 'QR',
           'qr_hint': 'افتحها على موبايلك',
           'hint': 'الصق الكود في المكان الذي تريد أن تظهر فيه اللعبة. اللعبة تعمل من بوكس جيمز.'},
    'fr': {'dir': 'ltr', 'embed': 'Intégrer ce jeu', 'copy': 'Copier le lien', 'copied': 'Copié',
           'wa': 'WhatsApp', 'x': 'X', 'fb': 'Facebook', 'tg': 'Telegram', 'qr': 'QR',
           'qr_hint': 'Ouvrez-le sur votre téléphone',
           'hint': "Collez ce code là où le jeu doit apparaître. Le jeu reste servi par Box Games."},
}

CSS = """<style data-fx="share">.gse-wrap{margin:10px auto 2px;width:min(calc(100% - 24px),760px)}
.gse{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px}
.gse a,.gse button{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--txt);text-decoration:none;font:inherit;cursor:pointer;line-height:1.4;white-space:nowrap}
.gse a:hover,.gse button:hover{border-color:var(--acc)}
.gse button[aria-expanded="true"]{border-color:var(--acc)}
.gse-wrap .gse-panel,.gse-wrap .gse-qrp{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.gse-wrap .gse-panel[hidden],.gse-wrap .gse-qrp[hidden]{display:none}
.gse-wrap textarea{width:100%;box-sizing:border-box;min-height:96px;height:96px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--txt);font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.5;direction:ltr;text-align:left;resize:vertical}
.gse-wrap .gse-hint{color:var(--mut);font-size:12px;margin:0}
.gse-wrap .gse-qrp svg{width:132px;height:132px;display:block}</style>"""

ROW = """{start}
<div class="gse-wrap" dir="{dir}">
<div class="gse">
<a href="https://wa.me/?text={enc_url}" target="_blank" rel="noopener">{wa}</a>
<a href="https://twitter.com/intent/tweet?url={enc_url}&amp;text={enc_name}" target="_blank" rel="noopener">{x}</a>
<a href="https://www.facebook.com/sharer/sharer.php?u={enc_url}" target="_blank" rel="noopener">{fb}</a>
<a href="https://t.me/share/url?url={enc_url}&amp;text={enc_name}" target="_blank" rel="noopener">{tg}</a>
<button type="button" class="gse-copy" data-copied="{copied}" onclick="var u='{url}';try{{navigator.clipboard.writeText(u)}}catch(e){{}};var o=this.textContent;this.textContent=this.dataset.copied;setTimeout(function(){{}},0)">{copy}</button>
<button type="button" class="gse-qr-b" aria-expanded="false" onclick="var p=this.closest('.gse-wrap').querySelector('.gse-qrp');var h=p.hasAttribute('hidden');if(h)p.removeAttribute('hidden');else p.setAttribute('hidden','');this.setAttribute('aria-expanded',h)">{qr}</button>
<button type="button" class="gse-emb" aria-expanded="false" onclick="var p=this.closest('.gse-wrap').querySelector('.gse-panel');var h=p.hasAttribute('hidden');if(h){{p.removeAttribute('hidden');var t=p.querySelector('textarea');if(t){{t.style.height='auto';t.style.height=(t.scrollHeight+2)+'px';}}}}else p.setAttribute('hidden','');this.setAttribute('aria-expanded',h)">{embed}</button>
</div>
<div class="gse-panel" hidden><textarea readonly spellcheck="false" aria-label="{embed}">{code}</textarea><p class="gse-hint">{hint}</p></div>
<div class="gse-qrp" hidden>{qrsvg}<p class="gse-hint">{qr_hint}</p></div>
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


def strip_old_strip(page):
    """Remove the pre-title share strip (div.shr) and return (page, qr svg or '')."""
    i = page.find('<div class="shr"')
    if i < 0:
        # a rerun after the strip is gone keeps the QR the row already carries
        m = re.search(r'<div class="gse-qrp"[^>]*>\s*(<svg.*?</svg>)', page, re.S)
        return page, (m.group(1) if m else '')
    qr = re.search(r'<div class="shr-qr"[^>]*>\s*(<svg.*?</svg>)', page[i:], re.S)
    svg = qr.group(1) if qr else ''
    depth = 0
    for m in re.finditer(r'<(/?)div\b[^>]*>', page[i:], re.I):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            end = i + m.end()
            return page[:i] + page[end:], svg
    return page, svg


def main():
    check = '--check' in sys.argv
    only = None
    for a in sys.argv[1:]:
        if a.startswith('--only='):
            only = a.split('=', 1)[1]
    slugs = sorted(p.name for p in (ROOT / 'game').iterdir() if (p / 'index.html').exists())
    if only:
        slugs = [s for s in slugs if s == only]
    written, skipped, merged = 0, [], 0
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
            page, qrsvg = strip_old_strip(page)
            if qrsvg:
                merged += 1
            row = ROW.format(start=START, end=END, dir=c['dir'], enc_url=url, enc_name=name.replace(' ', '+'),
                             wa=c['wa'], x=c['x'], fb=c['fb'], tg=c['tg'], qr=c['qr'], qr_hint=c['qr_hint'],
                             copy=c['copy'], copied=c['copied'], embed=c['embed'], code=html.escape(code),
                             hint=c['hint'], url=url, qrsvg=qrsvg)
            page = re.sub(re.escape(START) + r'.*?' + re.escape(END) + r'\n?', '', page, flags=re.S)
            # the sheet is rewritten in place so a new row never inherits the old one's CSS
            page = re.sub(r'<style data-fx="share">.*?</style>\n?', '', page, flags=re.S)
            anchor = '<table class="b2-info"'
            if anchor not in page:
                skipped.append(str(p.relative_to(ROOT)) + ' (no b2-info)')
                continue
            new = page.replace(anchor, CSS + '\n' + row + anchor, 1)
            if not check and new != page:
                p.write_text(new, encoding='utf-8')
            written += 1
    print('pages with the share row: %d' % written)
    print('old strips merged away: %d' % merged)
    print('skipped: %d' % len(skipped))
    for s in skipped[:10]:
        print('  ' + s)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Game page signal layer: the game's own artwork as the page backdrop, a star rating and like/dislike.

The widgets stay hidden until /api/sig answers, so a page whose store is not live yet shows no broken
control. Markup and copy are written per language here; the numbers are filled by site.js.
"""
import pathlib, re, html

L = {
 'en': {'rate':'Rate this game','like':'Like','dislike':'Dislike'},
 'ar': {'rate':'قيّم هذه اللعبة','like':'أعجبني','dislike':'لم يعجبني'},
 'fr': {'rate':'Notez ce jeu','like':"J'aime",'dislike':"Je n'aime pas"},
}

THUMB_UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11h3v10H2zM7 21h9.6a3 3 0 0 0 2.9-2.3l1.4-6A2 2 0 0 0 19 10h-4.6l.7-3.6A2.5 2.5 0 0 0 12.7 3L7 11z"/></svg>'
THUMB_DN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 13h-3V3h3zM17 3H7.4a3 3 0 0 0-2.9 2.3l-1.4 6A2 2 0 0 0 5 14h4.6l-.7 3.6A2.5 2.5 0 0 0 11.3 21L17 13z"/></svg>'

CSS = ('<style data-fx="sig">'
 '/* the game\'s own artwork is the page backdrop, veiled so the copy keeps its contrast */'
 # the page-wide artwork backdrop and its veil are not emitted here any more: the owner had them
 # removed, and this step used to put them back on every build after the pass that took them out.
 '.b2-sig{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 12px 2px}'
 '.b2-sig[hidden]{display:none}',
 # an average with no votes yet must not print a placeholder dash on its own line
 '.b2-avg b:empty,.b2-avg span:empty{display:none}'
 '.b2-stars{display:flex;align-items:center;gap:1px}'
 '.b2-star{background:none;border:0;padding:3px 2px;font-size:23px;line-height:1;color:rgba(255,255,255,.26);'
 'cursor:pointer;font-family:inherit;touch-action:manipulation}'
 '.b2-star.on{color:#ffca28}'
 '.b2-star:focus-visible{outline:2px solid var(--acc2,#8b5cf6);outline-offset:1px;border-radius:6px}'
 '.b2-avg{display:flex;align-items:baseline;gap:6px;margin-inline-start:6px}'
 '.b2-avg b{font-size:14px;font-weight:800}'
 '.b2-avg span{font-size:11.5px;color:var(--mut,#b9aee8)}'
 '.b2-react{display:flex;gap:8px;margin-inline-start:auto}'
 '.b2-react button{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.06);'
 'border:1px solid var(--line,#3d2a7d);color:inherit;font:inherit;font-size:12.5px;padding:6px 11px;'
 'border-radius:999px;cursor:pointer;touch-action:manipulation}'
 '.b2-react button[aria-pressed="true"]{border-color:var(--acc,#ff7a45);background:rgba(255,122,69,.18)}'
 '.b2-react svg{width:15px;height:15px;fill:currentColor}'
 '.b2-react span{font-variant-numeric:tabular-nums;opacity:.85}'
 '@media (max-width:420px){.b2-react{margin-inline-start:0}}'
 '/* a rotate instruction is only for a game we have confirmed needs it: data-rot on <html>. */'
 'html:not([data-rot]) .turn-cue,html:not([data-rot]) .up-cue{display:none!important}'
 '</style>')


def block(slug, lang):
    t = L[lang]
    stars = ''.join('<button type="button" class="b2-star" data-v="%d" aria-label="%d/5">★</button>' % (i, i)
                    for i in range(1, 6))
    return ('<div class="b2-sig" id="sig" data-g="%s" hidden>'
            '<div class="b2-stars" role="group" aria-label="%s">%s</div>'
            '<div class="b2-avg"><b data-avg></b><span data-cnt></span></div>'
            '<div class="b2-react">'
            '<button type="button" class="b2-vote" data-v="1" aria-pressed="false" aria-label="%s">%s<span data-like>0</span></button>'
            '<button type="button" class="b2-vote" data-v="-1" aria-pressed="false" aria-label="%s">%s<span data-dislike>0</span></button>'
            '</div></div>') % (slug, html.escape(t['rate'], quote=True), stars,
                               html.escape(t['like'], quote=True), THUMB_UP,
                               html.escape(t['dislike'], quote=True), THUMB_DN)


def main():
    n = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue
        parts = p.parts
        if 'game' not in parts:
            continue
        slug = parts[-2]
        lang = parts[0] if parts[0] in ('ar', 'fr') else 'en'
        s = p.read_text(encoding='utf-8')
        # the cue gate is not part of the widget: a page that already carries the widget was
        # skipped here and never got the rule, so 39 pages showed the cue and 123 hid it
        if 'html:not([data-rot]) .turn-cue' not in s and 'class="turn-cue"' in s:
            s = s.replace('</head>', CSS[CSS.index('/* a rotate instruction'):], 1)
            p.write_text(s, encoding='utf-8')
        # pages that carry the widget keep it; pages that do not are left alone, because adding
        # it to 424 more pages is a decision the owner has parked, not a build step
        if 'b2-gcard' not in s or 'id="sig"' in s or 'b2-sig' not in s:
            continue
        m = re.search(r'class="poster-bg" src="([^"]+)"', s)
        art = m.group(1) if m else ''
        # backdrop right after <body ...>
        b = re.search(r'<body[^>]*>', s)
        if not b:
            continue
        back = ''
        s = s[:b.end()] + back + s[b.end():]
        # widget before the facts grid; the older template has no facts grid, so it goes above the layout
        i = s.find('<div class="b2-fx">')
        if i < 0:
            i = s.find('<div class="layout">')
        if i < 0:
            continue
        s = s[:i] + block(slug, lang) + s[i:]
        s = s.replace('</head>', CSS + '</head>', 1)
        p.write_text(s, encoding='utf-8')
        n += 1
    print('game pages with the signal layer:', n)


if __name__ == '__main__':
    main()

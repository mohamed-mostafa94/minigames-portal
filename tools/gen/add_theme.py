#!/usr/bin/env python3
"""add_theme.py - put the colour-theme bootstrap, a header toggle and one sync
script on every page, all languages. Idempotent: re-running changes nothing."""
import os, re, sys

BOOT = ("<script data-fx=\"themeboot\">try{var m=localStorage.getItem('bg_theme');"
        "if(m!=='light'&&m!=='dark'){m=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';}"
        "document.documentElement.setAttribute('data-theme',m);}catch(e){}</script>")

L = {
 'en': ('System', 'Light', 'Dark'),
 'ar': ('النظام', 'فاتح', 'غامق'),
 'fr': ('Système', 'Clair', 'Sombre'),
}
ICON = {
 'system': '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
 'light': '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.4v2.6M12 19v2.6M2.4 12H5M19 12h2.6M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2L17 7M7 17l-1.8 1.8"/>',
 'dark': '<path d="M20.2 14.6A8.3 8.3 0 1 1 9.4 3.8a6.6 6.6 0 0 0 10.8 10.8z"/>',
}

def seg(lang):
    t = L[lang]
    b = ''.join(
        '<button type="button" class="thm-b" data-t="%s" aria-pressed="%s" title="%s" aria-label="%s">'
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg></button>'
        % (k, 'true' if k == 'system' else 'false', t[i], t[i], ICON[k])
        for i, k in enumerate(('system', 'light', 'dark')))
    return ('<div class="thm" id="thmSeg" role="group" aria-label="Colour theme" '
            'data-l="%s">%s</div>' % (lang, b))

CSS = """<style data-fx="theme">.thm{display:flex;align-items:center;gap:2px;margin-inline-start:6px}
.thm .thm-b{width:28px;height:28px;display:grid;place-items:center;padding:0;border:0;background:transparent;color:var(--mut,#5A6270);border-radius:6px;cursor:pointer;line-height:1}
.thm .thm-b svg{width:16px;height:16px}
.thm .thm-b:hover{color:var(--txt,#15181D)}
.thm .thm-b[aria-pressed="true"]{color:var(--txt,#15181D);background:var(--glass,rgba(127,127,127,.16))}
@media(max-width:759px){.thm{position:relative;min-width:44px;min-height:44px;justify-content:center}
.thm .thm-b{display:none}
.thm .thm-b[aria-pressed="true"]{display:grid;width:44px;height:44px;background:transparent}
.thm .thm-b[aria-pressed="true"] svg{width:20px;height:20px}
.thm[data-open="1"]{z-index:70}
.thm[data-open="1"] .thm-b{display:grid;position:absolute;top:100%;inset-inline-end:0;width:44px;height:44px;background:var(--card,#fff);border:1px solid var(--line,#DDE1E8);border-radius:8px;z-index:71}
.thm[data-open="1"] .thm-b[data-t="light"]{top:calc(100% + 46px)}
.thm[data-open="1"] .thm-b[data-t="dark"]{top:calc(100% + 92px)}}</style>"""

JS = """<script data-fx="themesync">(function(){var K='bg_theme';
function groups(){return [].slice.call(document.querySelectorAll('#thmSeg,#themeSeg'))}
function mode(){try{var v=localStorage.getItem(K);return (v==='light'||v==='dark')?v:'system'}catch(e){return 'system'}}
function resolve(m){if(m==='light'||m==='dark')return m;return (window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}
function paint(){var c=mode();groups().forEach(function(g){[].forEach.call(g.querySelectorAll('[data-t]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-t')===c?'true':'false')})})}
function apply(m){try{if(m==='system')localStorage.removeItem(K);else localStorage.setItem(K,m)}catch(e){}
document.documentElement.setAttribute('data-theme',resolve(m));paint()}
document.addEventListener('click',function(e){
var b=e.target.closest?e.target.closest('[data-t]'):null;if(!b)return;var g=b.closest('#thmSeg,#themeSeg');if(!g)return;
var s=b.closest('#thmSeg');
if(s&&!s.hasAttribute('data-open')&&b.getAttribute('aria-pressed')==='true'&&window.innerWidth<760){s.setAttribute('data-open','1');return}
e.preventDefault();apply(b.getAttribute('data-t'));groups().forEach(function(x){x.removeAttribute('data-open')})},false);
document.addEventListener('click',function(e){var s=document.getElementById('thmSeg');
if(s&&!(e.target.closest&&e.target.closest('#thmSeg')))s.removeAttribute('data-open')},false);
paint();
if(window.matchMedia){var mq=matchMedia('(prefers-color-scheme: dark)');
var on=function(){if(mode()==='system')document.documentElement.setAttribute('data-theme',resolve('system'))};
if(mq.addEventListener)mq.addEventListener('change',on);else if(mq.addListener)mq.addListener(on)}})();</script>"""

OLD = re.compile(r"<script>\(function\(\)\{var g=document\.getElementById\('themeSeg'\);.*?\}\)\(\);</script>", re.S)

def div_close(h, i):
    """index of the </div> that closes the <div ...> starting at i"""
    d = 0
    for m in re.finditer(r'<div\b|</div>', h[i:]):
        d += 1 if m.group(0) == '<div' else -1
        if d == 0:
            return i + m.start()
    return -1

def lang_of(rel):
    p = rel.replace(os.sep, '/')
    if p.startswith('ar/'):
        return 'ar'
    if p.startswith('fr/'):
        return 'fr'
    return 'en'

def run(root):
    stats = {'pages': 0, 'boot': 0, 'seg': 0, 'css': 0, 'js': 0, 'old': 0, 'noanchor': []}
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ('.git', 'node_modules', 'dist', '.next', 'tools')]
        for f in fn:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            rel = os.path.relpath(p, root)
            h = open(p, encoding='utf-8').read()
            o = h
            lang = lang_of(rel)
            n = len(OLD.findall(h))
            if n:
                h = OLD.sub('', h)
                stats['old'] += n
            if not re.search(r"getItem\('bg_theme'\)[\s\S]{0,300}?setAttribute\('data-theme'", h):
                h = re.sub(r'(<head[^>]*>)', lambda m: m.group(1) + BOOT, h, count=1)
                stats['boot'] += 1
            if 'id="thmSeg"' not in h:
                a = h.find('<header class="b2-hd"')
                if a >= 0:
                    c = h.find('</header>', a)
                    h = h[:c] + seg(lang) + h[c:]
                    stats['seg'] += 1
                else:
                    g = h.find('<div class="b2-gbar"')
                    if g >= 0:
                        c = div_close(h, g)
                        h = h[:c] + seg(lang) + h[c:]
                        stats['seg'] += 1
                    else:
                        stats['noanchor'].append(rel)
            if 'data-fx="theme"' not in h:
                h = h.replace('</head>', CSS + '</head>', 1)
                stats['css'] += 1
            if 'data-fx="themesync"' not in h:
                h = h.replace('</body>', JS + '</body>', 1)
                stats['js'] += 1
            if h != o:
                open(p, 'w', encoding='utf-8').write(h)
                stats['pages'] += 1
    return stats

if __name__ == '__main__':
    s = run(sys.argv[1] if len(sys.argv) > 1 else '.')
    print('pages changed %d | boot %d | header seg %d | css %d | sync %d | old footer scripts removed %d'
          % (s['pages'], s['boot'], s['seg'], s['css'], s['js'], s['old']))
    if s['noanchor']:
        print('NO ANCHOR (%d):' % len(s['noanchor']))
        for r in s['noanchor'][:40]:
            print(' ', r)

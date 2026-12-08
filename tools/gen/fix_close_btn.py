#!/usr/bin/env python3
"""Close control in the player: a real X glyph, a 44px target, and a safe-area inset.

The rendered CSS carried content:"\u00b95" (a Python octal escape in b2.py ate the
backslash of CSS \2715), so the Close button drew two junk characters in a 32x32
translucent box at 8px from the corner, with no safe-area inset. Same edit is
applied to tools/gen/b2.py so a rebuild keeps it.
"""
import re, pathlib

CSS = [
 # 44px target, opaque enough to read over any game art
 (r'\.b2-gcard \.stage-bar \.bar-btn\{background:rgba\(9,14,26,\.55\);[^}]*\}',
  '.b2-gcard .stage-bar .bar-btn{background:rgba(9,14,26,.55);border:1px solid rgba(255,255,255,.16);border-radius:12px;\n'
  ' width:44px;height:44px;display:grid;place-items:center;color:#EAF0F7;backdrop-filter:blur(6px);font-size:12px;padding:0}'),
 (r'\.b2-gcard \.stage-bar #closeBtn\{font-size:0\}',
  '.b2-gcard .stage-bar #closeBtn{font-size:0;background:rgba(9,14,26,.88);border-color:rgba(255,255,255,.45);'
  'box-shadow:0 4px 16px rgba(0,0,0,.5)}'),
 (r'\.b2-gcard \.stage-bar #closeBtn::before\{content:"[^"]*";font-size:12px\}',
  '.b2-gcard .stage-bar #closeBtn::before{content:"\\2715";font-size:19px;line-height:1;font-weight:600}'),
 # bar clears the status bar / cutout
 (r'\.b2-gcard \.stage-bar\{position:absolute;inset:0 0 auto 0;[^}]*\}',
  '.b2-gcard .stage-bar{position:absolute;inset:0 0 auto 0;z-index:5;background:linear-gradient(180deg,rgba(4,5,7,.62),rgba(4,5,7,0));\n'
  ' border:0;padding:calc(8px + env(safe-area-inset-top)) calc(9px + env(safe-area-inset-right)) 8px calc(9px + env(safe-area-inset-left));'
  'justify-content:flex-end;gap:7px}'),
 # landscape phone: floating buttons clear the cutout and keep the 44px target
 (r'body\.playing \.stage \.stage-bar \.bar-btn\{position:fixed;top:8px;inset-inline-end:8px;[^}]*\}',
  'body.playing .stage .stage-bar .bar-btn{position:fixed;top:calc(8px + env(safe-area-inset-top));'
  'inset-inline-end:calc(8px + env(safe-area-inset-right));z-index:2147483000;width:44px;height:44px;padding:0;'
  'font-size:13px;opacity:1;background:rgba(13,11,30,.92);color:#fff;border:1px solid rgba(255,255,255,.45);'
  'border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.5)}'),
]


EXTRA = ('/* Close is a real touch target on a phone: the in-flow bar clears the status bar and cutout '
 'in portrait, the floating buttons clear the cutout in landscape. */'
 '@media (max-width:820px) and (orientation:portrait){body.playing .b2-gcard .stage-bar{padding:calc(8px + env(safe-area-inset-top)) calc(9px + env(safe-area-inset-right)) 8px calc(9px + env(safe-area-inset-left))!important}}'
 '@media (orientation:landscape) and (max-height:520px){'
 'body.playing .stage .stage-bar .expand-btn{top:calc(8px + env(safe-area-inset-top));inset-inline-end:calc(104px + env(safe-area-inset-right))}'
 'body.playing .stage .stage-bar .mute-btn{top:calc(8px + env(safe-area-inset-top));inset-inline-end:calc(92px + env(safe-area-inset-right))}}')

def extend_stage_block(text):
    if 'expand-btn{top:calc(8px' in text:
        return text
    i = text.find('<style data-fx="stage">')
    if i < 0:
        return text
    j = text.find('</style>', i)
    return text[:j] + EXTRA + text[j:]

def patch(text, label):
    n = 0
    for pat, rep in CSS:
        text, k = re.subn(pat, lambda m, r=rep: r, text, count=1)
        n += k
    return text, n

def main():
    files, total = 0, 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue  # build output, regenerated
        s = p.read_text(encoding='utf-8')
        if '#closeBtn' not in s:
            continue
        new, n = patch(s, str(p))
        new = extend_stage_block(new)
        if n and new != s:
            p.write_text(new, encoding='utf-8')
            files += 1; total += n
    print('pages touched:', files, 'rules replaced:', total)
    # keep the generator in step
    b = pathlib.Path('tools/gen/b2.py')
    src = b.read_text(encoding='utf-8')
    for pat, rep in CSS:
        # b2.py holds the same text; write the escape so CSS sees \2715
        src = re.sub(pat, lambda m, r=rep: r, src, count=1)
    b.write_text(src, encoding='utf-8')
    print('b2.py patched; octal escape left:', 'content:"\u00b95"' in src)

if __name__ == '__main__':
    main()

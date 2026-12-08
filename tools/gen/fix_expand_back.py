"""The exit control is there before the game starts, and it is tappable.

Reported: in the pre-play poster state at 390 fullscreen the top left is empty. Expand puts the stage in
real fullscreen, but the close control only appears once the game is started, so a visitor who expands
and then changes their mind has no visible way out at the top left. The button is in the stage bar, so
the bar is its containing block and 12,8 is where it belongs.

Two parts:
- site.js shows the close control whenever the stage is expanded, not only while playing, and hides it
  again when an expansion is collapsed without playing.
- the style block places it at the top left of the bar in that state, above the bar's own content.

Idempotent.
"""
import pathlib
import re

CSS = ('<style data-fx="backctl">'
 '/* expanded but not yet playing: the exit control is at the top left of the bar and it is on top */'
 'body.expanded:not(.playing) #closeBtn{position:absolute!important;left:12px!important;right:auto!important;'
 'top:8px!important;bottom:auto!important;z-index:7!important;display:grid!important}'
 '</style>')

OLD = re.compile(r'<style data-fx="backctl">.*?</style>', re.S)


def patch_js():
    p = pathlib.Path('assets/site.js')
    s = p.read_text(encoding='utf-8')
    o = s
    a = "      requestFS(stage);\n      if(landscapeGame()) lockOrient(true);\n      return;"
    b = ("      requestFS(stage);\n      if(landscapeGame()) lockOrient(true);\n"
         "      // before Play there is still a fullscreen to leave, so the exit control is there too\n"
         "      if(closeBtn) closeBtn.hidden=false;\n      return;")
    if a in s:
        s = s.replace(a, b, 1)
    elif 'closeBtn.hidden=false;\n      return;' not in s:
        raise SystemExit('anchor missing: setExpanded on-branch')
    a2 = "    document.body.classList.remove('expanded');\n    paintExpand(false)"
    b2 = ("    document.body.classList.remove('expanded');\n"
          "    if(closeBtn && !document.body.classList.contains('playing')) closeBtn.hidden=true;\n"
          "    paintExpand(false)")
    if a2 in s:
        s = s.replace(a2, b2, 1)
    elif 'closeBtn && !document.body.classList.contains' not in s:
        raise SystemExit('anchor missing: setExpanded off-branch')
    if s != o:
        p.write_text(s, encoding='utf-8')
        print('site.js patched')
    else:
        print('site.js already patched')


def patch_pages():
    added = replaced = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue
        s = p.read_text(encoding='utf-8')
        if 'id="closeBtn"' not in s:
            continue
        if OLD.search(s):
            new = OLD.sub(lambda m: CSS, s, count=1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</head>', CSS + '</head>', 1), encoding='utf-8')
            added += 1
    print('back control rule added:', added, 'replaced:', replaced)


if __name__ == '__main__':
    patch_js()
    patch_pages()

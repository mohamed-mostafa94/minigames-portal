"""One desktop density for every grid on the site.

The card ladder in b2.py stops at three across, and the ten-across rule that was written for
desktop never reached the browser: the style element it sits in drops it, so a 1440 window drew
three 465px cards. This pass writes the density as its own style block at the end of the page,
where nothing can shadow it, and every grid picks it up.

Cards stay around 115px wide from 760 up, which is the density the owner asked for: ten across
at 1280 and wider. Idempotent.
"""
import pathlib

CSS = ('<style data-fx="density">'
       '@media(min-width:760px){.b2-g{grid-template-columns:repeat(6,minmax(0,1fr));gap:12px 10px;padding:0 12px 16px}'
       '.b2-g .b2-c .b2-nm{font-size:11.5px}}'
       '@media(min-width:1024px){.b2-g{grid-template-columns:repeat(8,minmax(0,1fr))}}'
       '@media(min-width:1280px){.b2-g{grid-template-columns:repeat(10,minmax(0,1fr));gap:14px 10px;padding:0 24px 24px}}'
       '</style>')
MARK = '<style data-fx="density">'


def main():
    added = replaced = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] in ('dist', 'proto'):
            continue
        s = p.read_text(encoding='utf-8')
        if 'b2-g' not in s:
            continue
        i = s.find(MARK)
        if i >= 0:
            j = s.find('</style>', i) + len('</style>')
            new = s[:i] + CSS + s[j:]
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</body>', CSS + '</body>', 1), encoding='utf-8')
            added += 1
    print('density rule added: %d replaced: %d' % (added, replaced))


if __name__ == '__main__':
    main()
